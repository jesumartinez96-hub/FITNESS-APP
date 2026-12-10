import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { formatPreviousSetReference } from '../../domain/formulas';
import { createRoutineSetTemplate } from '../../domain/setFactories';
import { HevyLocalPWA_DB } from '../database';
import {
  createRoutine,
  deleteRoutine,
  duplicateRoutine,
  listRoutines,
  updateRoutineFromWorkout
} from '../repositories/routineRepository';
import {
  deleteExerciseBlockFromFinishedWorkout,
  deleteFinishedWorkout,
  deleteSetFromFinishedWorkout,
  finishActiveWorkout,
  getLatestExerciseLog,
  getLatestRoutineWorkoutSessionNotes,
  listFinishedWorkouts,
  saveActiveWorkout,
  startEmptyWorkout,
  startWorkoutFromRoutine,
  updateFinishedWorkoutNotes
} from '../repositories/workoutRepository';
import {
  hasRoutineDivergence,
  reorderWorkoutExercises,
  replaceExerciseInWorkoutBlock
} from '../../domain/routineSync';
import { ensureDatabaseSeeded } from '../seedExercises';

describe('Rutinas ilimitadas y ciclo transaccional de Entrenamiento Activo -> Historial', () => {
  let testDb: HevyLocalPWA_DB;

  beforeEach(async () => {
    testDb = new HevyLocalPWA_DB(`TestWorkoutDB_${crypto.randomUUID()}`);
    await ensureDatabaseSeeded(testDb);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('permite crear más de 12 rutinas sin ningún límite de uso freemium y duplicarlas', async () => {
    for (let i = 1; i <= 12; i++) {
      await createRoutine(
        {
          name: `Rutina Fuerza #${i}`,
          exercises: [
            {
              id: `item_${i}`,
              exerciseId: 'ex_press_banca_barra',
              restSeconds: 120,
              notes: '',
              sets: [createRoutineSetTemplate('normal'), createRoutineSetTemplate('failure')]
            }
          ]
        },
        testDb
      );
    }

    const all = await listRoutines(testDb);
    expect(all).toHaveLength(12);

    const duplicated = await duplicateRoutine(all[0]!.id, testDb);
    expect(duplicated.name).toContain('(Copia)');

    const afterDup = await listRoutines(testDb);
    expect(afterDup).toHaveLength(13);

    await deleteRoutine(duplicated.id, testDb);
    expect(await listRoutines(testDb)).toHaveLength(12);
  });

  it('guarda entreno con los 6 tipos de serie, excluye calentamiento, recupera "Anterior" y detecta PRs en la 2ª sesión', async () => {
    const routine = await createRoutine(
      {
        name: 'Empuje A',
        exercises: [
          {
            id: 'ri_1',
            exerciseId: 'ex_press_banca_barra',
            restSeconds: 120,
            notes: 'Retracción escapular',
            sets: [
              createRoutineSetTemplate('warmup'),
              createRoutineSetTemplate('normal'),
              createRoutineSetTemplate('rest_pause'),
              createRoutineSetTemplate('dropset')
            ]
          }
        ]
      },
      testDb
    );

    // Sesión 1 desde rutina
    const active1 = await startWorkoutFromRoutine(routine.id, testDb);
    expect(active1.wakeLockEnabled).toBe(true);
    const block1 = active1.exercises[0]!;

    // 1. Calentamiento: 50 kg x 10 (500 kg ignorados del volumen efectivo)
    block1.sets[0] = {
      ...block1.sets[0]!,
      weightKg: 50,
      reps: 10,
      completed: true
    };
    // 2. Normal: 80 kg x 8 (vol = 640, 1RM = 101.33)
    block1.sets[1] = {
      ...block1.sets[1]!,
      weightKg: 80,
      reps: 8,
      completed: true
    };
    // 3. Rest-Pause: 80 kg x 8 + 3 + 2 (vol = 80 * 13 = 1040, 1RM solo sobre 80x8 = 101.33)
    block1.sets[2] = {
      ...block1.sets[2]!,
      weightKg: 80,
      reps: 8,
      miniSetsReps: [3, 2, null],
      completed: true
    };
    // 4. Dropset: 70x10 -> 55x10 (vol = 700 + 550 = 1250, 1RM = 93.33)
    block1.sets[3] = {
      ...block1.sets[3]!,
      drops: [
        { id: 'd1', weightKg: 70, reps: 10 },
        { id: 'd2', weightKg: 55, reps: 10 }
      ],
      completed: true
    };

    await saveActiveWorkout(active1, testDb);
    const finished1 = await finishActiveWorkout(active1.startedAt + 2400_000, testDb);

    // El entreno activo se limpia tras finalizar
    expect(await testDb.activeWorkout.get('current')).toBeUndefined();
    // 3 series efectivas (calentamiento excluido), volumen = 640 + 1040 + 1250 = 2930 kg
    expect(finished1.effectiveSetsCount).toBe(3);
    expect(finished1.totalVolumeKg).toBe(2930);
    expect(finished1.prsCount).toBe(0); // Primera sesión establece línea base

    // Comprobar que "Anterior" devuelve exactamente las series de la Sesión 1
    const lastLog = await getLatestExerciseLog('ex_press_banca_barra', testDb);
    expect(lastLog).toBeDefined();
    expect(formatPreviousSetReference(lastLog?.sets[0])).toBe('50 kg × 10');
    expect(formatPreviousSetReference(lastLog?.sets[2])).toBe('80 kg × 8+3+2');
    expect(formatPreviousSetReference(lastLog?.sets[3])).toBe('70×10 → 55×10');

    // Sesión 2 libre batiendo récord con serie al Fallo y Myo-Reps
    const active2 = await startEmptyWorkout('Empuje Libre', testDb);
    active2.exercises.push({
      id: 'b2',
      exerciseId: 'ex_press_banca_barra',
      restSeconds: 120,
      notes: '',
      sets: [
        {
          id: 's_fail',
          type: 'failure',
          weightKg: 85,
          reps: 9,
          completed: true
        },
        {
          id: 's_myo',
          type: 'myo_reps',
          weightKg: 70,
          reps: 14,
          miniSetsReps: [5, 5, 4],
          completed: true
        }
      ]
    });

    await saveActiveWorkout(active2, testDb);
    const finished2 = await finishActiveWorkout(active2.startedAt + 1800_000, testDb);

    // 85x9 supera peso (85 > 80) y 1RM (110.5 > 101.33); Myo-Reps 70*(14+5+5+4)=1960 supera volumen de serie (1960 > 1250)
    expect(finished2.prsCount).toBe(3);

    const history = await listFinishedWorkouts(testDb);
    expect(history).toHaveLength(2);

    // Eliminar sesión 2 limpia también su exerciseLog de forma transaccional
    await deleteFinishedWorkout(finished2.id, testDb);
    expect(await listFinishedWorkouts(testDb)).toHaveLength(1);
    const restoredLastLog = await getLatestExerciseLog('ex_press_banca_barra', testDb);
    expect(restoredLastLog?.workoutId).toBe(finished1.id);
  });

  it('permite eliminar series individuales o bloques completos de un entreno finalizado recalculando volumen, PRs y logs', async () => {
    const active = await startEmptyWorkout('Torso completo', testDb);
    active.exercises.push(
      {
        id: 'blk_bench',
        exerciseId: 'ex_press_banca_barra',
        restSeconds: 120,
        notes: '',
        sets: [
          { id: 's_b1', type: 'normal', weightKg: 80, reps: 10, completed: true },
          { id: 's_b2', type: 'normal', weightKg: 100, reps: 5, completed: true }
        ]
      },
      {
        id: 'blk_row',
        exerciseId: 'ex_remo_con_barra',
        restSeconds: 120,
        notes: '',
        sets: [{ id: 's_r1', type: 'normal', weightKg: 70, reps: 10, completed: true }]
      }
    );

    await saveActiveWorkout(active, testDb);
    const saved = await finishActiveWorkout(active.startedAt + 1200_000, testDb);
    expect(saved.totalVolumeKg).toBe(2000); // 800 + 500 + 700
    expect(saved.effectiveSetsCount).toBe(3);

    // 1. Eliminar la serie s_b2 (100x5 = 500 kg) -> volumen baja a 1500 kg y bestWeight baja a 80
    const afterSetDelete = await deleteSetFromFinishedWorkout(
      saved.id,
      'blk_bench',
      's_b2',
      testDb
    );
    expect(afterSetDelete).not.toBeNull();
    expect(afterSetDelete?.totalVolumeKg).toBe(1500);
    expect(afterSetDelete?.effectiveSetsCount).toBe(2);

    const benchLogAfter = await getLatestExerciseLog('ex_press_banca_barra', testDb);
    expect(benchLogAfter?.bestWeightKg).toBe(80);
    expect(benchLogAfter?.totalEffectiveVolumeKg).toBe(800);

    // 2. Eliminar el bloque completo de remo -> solo queda banca (800 kg) y se borra su exerciseLog
    const afterBlockDelete = await deleteExerciseBlockFromFinishedWorkout(
      saved.id,
      'blk_row',
      testDb
    );
    expect(afterBlockDelete).not.toBeNull();
    expect(afterBlockDelete?.totalVolumeKg).toBe(800);
    expect(afterBlockDelete?.exercises).toHaveLength(1);
    expect(await getLatestExerciseLog('ex_remo_con_barra', testDb)).toBeUndefined();

    // 3. Eliminar la última serie restante elimina el entrenamiento completo
    const afterLastSet = await deleteSetFromFinishedWorkout(
      saved.id,
      'blk_bench',
      's_b1',
      testDb
    );
    expect(afterLastSet).toBeNull();
    expect(await listFinishedWorkouts(testDb)).toHaveLength(0);
    expect(await getLatestExerciseLog('ex_press_banca_barra', testDb)).toBeUndefined();
  });

  it('persiste notas de sesión, reemplazo y reordenación en rutina activa y actualiza permanentemente la rutina original', async () => {
    const routine = await createRoutine(
      {
        name: 'Torso Fuerza',
        exercises: [
          {
            id: 'ri_bench',
            exerciseId: 'ex_press_banca_barra',
            restSeconds: 120,
            notes: '',
            sets: [
              createRoutineSetTemplate('warmup'),
              createRoutineSetTemplate('normal'),
              createRoutineSetTemplate('normal')
            ]
          },
          {
            id: 'ri_row',
            exerciseId: 'ex_remo_con_barra',
            restSeconds: 120,
            notes: '',
            sets: [createRoutineSetTemplate('normal'), createRoutineSetTemplate('normal')]
          }
        ]
      },
      testDb
    );

    const active = await startWorkoutFromRoutine(routine.id, testDb);
    expect(hasRoutineDivergence(routine, active.exercises, active.title)).toBe(false);

    // 1. Añadir notas de sesión
    active.notes = 'Sensaciones excelentes, sueño 8h';

    // 2. Reemplazar Press de Banca con Barra -> Press Inclinado en Multipower
    const smithEx = await testDb.exercises.get('ex_press_inclinado_multipower');
    expect(smithEx).toBeDefined();
    active.exercises[0] = replaceExerciseInWorkoutBlock(active.exercises[0]!, smithEx!);

    // 3. Reordenar: Remo con Barra primero, Press Inclinado en Multipower segundo
    active.exercises = reorderWorkoutExercises(active.exercises, 0, 1);
    expect(active.exercises.map((b) => b.exerciseId)).toEqual([
      'ex_remo_con_barra',
      'ex_press_inclinado_multipower'
    ]);
    expect(hasRoutineDivergence(routine, active.exercises, active.title)).toBe(true);

    // 4. Actualizar permanentemente la rutina original en vivo
    const updatedRoutine = await updateRoutineFromWorkout(
      routine.id,
      { title: active.title, exercises: active.exercises },
      testDb
    );
    expect(updatedRoutine.exercises.map((e) => e.exerciseId)).toEqual([
      'ex_remo_con_barra',
      'ex_press_inclinado_multipower'
    ]);
    expect(updatedRoutine.exercises[1]?.sets.map((s) => s.type)).toEqual([
      'warmup',
      'normal',
      'normal'
    ]);
    expect(hasRoutineDivergence(updatedRoutine, active.exercises, active.title)).toBe(false);

    // 5. Finalizar entrenamiento y verificar notas de sesión + edición posterior en historial
    active.exercises[0]!.sets[0] = {
      ...active.exercises[0]!.sets[0]!,
      weightKg: 70,
      reps: 10,
      completed: true
    };
    await saveActiveWorkout(active, testDb);
    const finished = await finishActiveWorkout(active.startedAt + 1800_000, testDb);
    expect(finished.notes).toBe('Sensaciones excelentes, sueño 8h');

    const editedNotesWorkout = await updateFinishedWorkoutNotes(
      finished.id,
      'Sensaciones excelentes, sueño 8h + cardio 10 min',
      testDb
    );
    expect(editedNotesWorkout?.notes).toBe(
      'Sensaciones excelentes, sueño 8h + cardio 10 min'
    );

    // 6. Iniciar de nuevo la rutina original -> refleja el reemplazo y nuevo orden permanentes
    const nextSession = await startWorkoutFromRoutine(routine.id, testDb);
    expect(nextSession.exercises.map((b) => b.exerciseId)).toEqual([
      'ex_remo_con_barra',
      'ex_press_inclinado_multipower'
    ]);
  });

  it('muestra las notas de sesión de cada ejercicio solo al día siguiente en que se haga la rutina y no en los posteriores', async () => {
    const routine = await createRoutine(
      {
        name: 'Empuje Notas Ciclo',
        exercises: [
          {
            id: 'ri_banca',
            exerciseId: 'ex_press_banca_barra',
            restSeconds: 120,
            notes: 'Agarre anillos',
            sets: [createRoutineSetTemplate('normal')]
          },
          {
            id: 'ri_remo',
            exerciseId: 'ex_remo_con_barra',
            restSeconds: 120,
            notes: '',
            sets: [createRoutineSetTemplate('normal')]
          }
        ]
      },
      testDb
    );

    // Día 1 de la rutina: escribe nota de sesión en Press de Banca (completado) y en Remo (sin series completadas)
    const day1 = await startWorkoutFromRoutine(routine.id, testDb);
    day1.exercises[0]!.sessionNotes = 'Subir a 82.5 kg el próximo día';
    day1.exercises[1]!.sessionNotes = 'Empezar por remo el próximo día';
    // Escribir notas de sesión por ejercicio NO debe marcar divergencia en la plantilla fija de la rutina
    expect(hasRoutineDivergence(routine, day1.exercises, day1.title)).toBe(false);

    day1.exercises[0]!.sets[0] = {
      ...day1.exercises[0]!.sets[0]!,
      weightKg: 80,
      reps: 10,
      completed: true
    };
    await saveActiveWorkout(day1, testDb);
    const finishedDay1 = await finishActiveWorkout(undefined, testDb);
    expect(finishedDay1.exercises[0]?.sessionNotes).toBe(
      'Subir a 82.5 kg el próximo día'
    );

    // Día 2 ("al día siguiente en que se haga la rutina"): SÍ muestra ambas notas del Día 1
    const notesForDay2 = await getLatestRoutineWorkoutSessionNotes(routine.id, testDb);
    expect(notesForDay2).toEqual({
      ex_press_banca_barra: 'Subir a 82.5 kg el próximo día',
      ex_remo_con_barra: 'Empezar por remo el próximo día'
    });

    const day2 = await startWorkoutFromRoutine(routine.id, testDb);
    // El campo editable del Día 2 arranca vacío para no arrastrarse automáticamente
    expect(day2.exercises[0]?.sessionNotes).toBe('');
    day2.exercises[0]!.sets[0] = {
      ...day2.exercises[0]!.sets[0]!,
      weightKg: 82.5,
      reps: 10,
      completed: true
    };
    await saveActiveWorkout(day2, testDb);
    await finishActiveWorkout(undefined, testDb);

    // Día 3 ("pero no en los posteriores"): ya NO muestra las notas del Día 1
    const notesForDay3 = await getLatestRoutineWorkoutSessionNotes(routine.id, testDb);
    expect(notesForDay3).toEqual({});
  });
});
