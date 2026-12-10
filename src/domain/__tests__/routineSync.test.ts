import { describe, expect, it } from 'vitest';
import type {
  Exercise,
  ExerciseLogEntry,
  Routine,
  WorkoutExerciseBlock
} from '../models';
import {
  buildRoutineExercisesFromWorkoutBlocks,
  extractNextDayRoutineSessionNotes,
  hasRoutineDivergence,
  reorderWorkoutExercises,
  replaceExerciseInWorkoutBlock
} from '../routineSync';
import { createRoutineSetTemplate, instantiateSetFromTemplate } from '../setFactories';

const EX_BENCH: Exercise = {
  id: 'ex_press_banca_barra',
  name: 'Press de Banca con Barra',
  muscleGroup: 'Pecho',
  equipment: 'Barra',
  isCustom: false,
  isArchived: false,
  defaultRestSeconds: 120,
  notes: '',
  createdAt: 1,
  updatedAt: 1
};

const EX_SMITH_INCLINE: Exercise = {
  id: 'ex_press_inclinado_multipower',
  name: 'Press Inclinado en Multipower',
  muscleGroup: 'Pecho',
  equipment: 'Máquina',
  isCustom: false,
  isArchived: false,
  defaultRestSeconds: 90,
  notes: 'Banco a 30 grados',
  createdAt: 1,
  updatedAt: 1
};

const EX_ROW: Exercise = {
  id: 'ex_remo_con_barra',
  name: 'Remo con Barra',
  muscleGroup: 'Espalda',
  equipment: 'Barra',
  isCustom: false,
  isArchived: false,
  defaultRestSeconds: 120,
  notes: '',
  createdAt: 1,
  updatedAt: 1
};

describe('Dominio puro de rutina activa (reordenar, reemplazar y detectar divergencias)', () => {
  it('reordena ejercicios inmutablemente y respeta límites fuera de rango', () => {
    const blocks: WorkoutExerciseBlock[] = [
      { id: 'b1', exerciseId: EX_BENCH.id, restSeconds: 120, notes: '', sets: [] },
      { id: 'b2', exerciseId: EX_ROW.id, restSeconds: 120, notes: '', sets: [] },
      { id: 'b3', exerciseId: EX_SMITH_INCLINE.id, restSeconds: 90, notes: '', sets: [] }
    ];

    const movedDown = reorderWorkoutExercises(blocks, 0, 1);
    expect(movedDown.map((b) => b.id)).toEqual(['b2', 'b1', 'b3']);
    // Original intacto
    expect(blocks.map((b) => b.id)).toEqual(['b1', 'b2', 'b3']);

    const movedUp = reorderWorkoutExercises(movedDown, 2, 1);
    expect(movedUp.map((b) => b.id)).toEqual(['b2', 'b3', 'b1']);

    // Índices inválidos o iguales devuelven la misma referencia
    expect(reorderWorkoutExercises(blocks, -1, 0)).toBe(blocks);
    expect(reorderWorkoutExercises(blocks, 0, 5)).toBe(blocks);
    expect(reorderWorkoutExercises(blocks, 1, 1)).toBe(blocks);
  });

  it('reemplaza un ejercicio conservando cantidad y tipos de serie, limpiando pesos/reps/completado y tomando descanso/notas del nuevo ejercicio', () => {
    const currentBlock: WorkoutExerciseBlock = {
      id: 'b_old',
      exerciseId: EX_BENCH.id,
      restSeconds: 120,
      notes: 'Nota vieja de barra',
      sets: [
        { id: 's1', type: 'warmup', weightKg: 50, reps: 10, completed: true },
        { id: 's2', type: 'normal', weightKg: 90, reps: 8, completed: true },
        {
          id: 's3',
          type: 'dropset',
          weightKg: null,
          reps: null,
          drops: [
            { id: 'd1', weightKg: 80, reps: 8 },
            { id: 'd2', weightKg: 60, reps: 10 },
            { id: 'd3', weightKg: 45, reps: 12 }
          ],
          completed: true
        }
      ]
    };

    const replaced = replaceExerciseInWorkoutBlock(currentBlock, EX_SMITH_INCLINE);

    expect(replaced.id).not.toBe('b_old');
    expect(replaced.exerciseId).toBe(EX_SMITH_INCLINE.id);
    expect(replaced.restSeconds).toBe(90);
    expect(replaced.notes).toBe('Banco a 30 grados');
    expect(replaced.sets).toHaveLength(3);
    expect(replaced.sets.map((s) => s.type)).toEqual(['warmup', 'normal', 'dropset']);
    expect(replaced.sets.every((s) => !s.completed)).toBe(true);
    expect(replaced.sets[0]?.weightKg).toBeNull();
    expect(replaced.sets[1]?.reps).toBeNull();
    expect(replaced.sets[2]?.drops).toHaveLength(3);
    expect(replaced.sets[2]?.drops?.[0]?.weightKg).toBeNull();
  });

  it('al reemplazar un bloque sin series usa la estructura de previousLog o 3 series normales', () => {
    const emptyBlock: WorkoutExerciseBlock = {
      id: 'b_empty',
      exerciseId: EX_BENCH.id,
      restSeconds: 120,
      notes: '',
      sets: []
    };

    const prevLog: ExerciseLogEntry = {
      id: 'log_1',
      workoutId: 'w1',
      exerciseId: EX_SMITH_INCLINE.id,
      performedAt: 1000,
      notesSnapshot: '',
      sets: [
        {
          id: 'ps1',
          type: 'rest_pause',
          weightKg: 70,
          reps: 10,
          miniSetsReps: [4, 3],
          completed: true
        }
      ],
      bestWeightKg: 70,
      bestEstimated1RMKg: 93.3,
      bestSetVolumeKg: 1190,
      totalEffectiveVolumeKg: 1190
    };

    const fromPrev = replaceExerciseInWorkoutBlock(emptyBlock, EX_SMITH_INCLINE, prevLog);
    expect(fromPrev.sets).toHaveLength(1);
    expect(fromPrev.sets[0]?.type).toBe('rest_pause');
    expect(fromPrev.sets[0]?.miniSetsReps).toEqual([null, null]);

    const fromDefault = replaceExerciseInWorkoutBlock(emptyBlock, EX_ROW);
    expect(fromDefault.sets).toHaveLength(3);
    expect(fromDefault.sets.every((s) => s.type === 'normal' && !s.completed)).toBe(true);
  });

  it('detecta divergencias con precisión: false sin cambios y true ante cualquier cambio en vivo, volviendo a false tras sincronizar', () => {
    const routine: Routine = {
      id: 'r1',
      name: 'Torso A',
      order: 0,
      exercises: [
        {
          id: 'ri_1',
          exerciseId: EX_BENCH.id,
          restSeconds: 120,
          notes: '',
          sets: [
            createRoutineSetTemplate('warmup'),
            createRoutineSetTemplate('normal'),
            createRoutineSetTemplate('rest_pause')
          ]
        },
        {
          id: 'ri_2',
          exerciseId: EX_ROW.id,
          restSeconds: 120,
          notes: '',
          sets: [createRoutineSetTemplate('normal'), createRoutineSetTemplate('dropset')]
        }
      ],
      lastPerformedAt: null,
      createdAt: 1,
      updatedAt: 1
    };

    const initialBlocks: WorkoutExerciseBlock[] = routine.exercises.map((item) => ({
      id: `wb_${item.id}`,
      exerciseId: item.exerciseId,
      restSeconds: item.restSeconds,
      notes: item.notes,
      sets: item.sets.map((tpl) => instantiateSetFromTemplate(tpl))
    }));

    // Recién iniciada: sin divergencia
    expect(hasRoutineDivergence(routine, initialBlocks, 'Torso A')).toBe(false);

    // 1. Reordenar -> diverge
    const reordered = reorderWorkoutExercises(initialBlocks, 0, 1);
    expect(hasRoutineDivergence(routine, reordered, 'Torso A')).toBe(true);

    // 2. Reemplazar -> diverge
    const replaced = [
      replaceExerciseInWorkoutBlock(initialBlocks[0]!, EX_SMITH_INCLINE),
      initialBlocks[1]!
    ];
    expect(hasRoutineDivergence(routine, replaced, 'Torso A')).toBe(true);

    // 3. Cambiar título -> diverge
    expect(hasRoutineDivergence(routine, initialBlocks, 'Torso A Pesado')).toBe(true);

    // 4. Cambiar descanso -> diverge
    const restChanged = initialBlocks.map((b, i) =>
      i === 0 ? { ...b, restSeconds: 150 } : b
    );
    expect(hasRoutineDivergence(routine, restChanged, 'Torso A')).toBe(true);

    // 5. Cambiar tipo de serie -> diverge
    const typeChanged = initialBlocks.map((b, i) =>
      i === 0
        ? {
            ...b,
            sets: b.sets.map((s, si) => (si === 1 ? { ...s, type: 'failure' as const } : s))
          }
        : b
    );
    expect(hasRoutineDivergence(routine, typeChanged, 'Torso A')).toBe(true);

    // 6. Tras construir la nueva plantilla desde los bloques modificados, ya NO diverge
    const syncedRoutine: Routine = {
      ...routine,
      name: 'Torso A Pesado',
      exercises: buildRoutineExercisesFromWorkoutBlocks(replaced, routine)
    };
    expect(hasRoutineDivergence(syncedRoutine, replaced, 'Torso A Pesado')).toBe(false);
  });

  it('extrae notas de sesión por ejercicio únicamente del último entrenamiento de la rutina', () => {
    expect(extractNextDayRoutineSessionNotes(undefined)).toEqual({});

    const withNotes = extractNextDayRoutineSessionNotes({
      id: 'w1',
      routineId: 'r1',
      title: 'Torso A',
      startedAt: 1000,
      finishedAt: 2000,
      durationSeconds: 1000,
      notes: '',
      exerciseSessionNotes: {
        [EX_ROW.id]: 'Máquina ocupada, empezar aquí próximo día'
      },
      totalVolumeKg: 800,
      effectiveSetsCount: 1,
      prsCount: 0,
      exercises: [
        {
          id: 'b1',
          exerciseId: EX_BENCH.id,
          restSeconds: 120,
          notes: 'Agarre medio',
          sessionNotes: 'Subir a 82.5 kg',
          sets: []
        }
      ]
    });

    expect(withNotes).toEqual({
      [EX_BENCH.id]: 'Subir a 82.5 kg',
      [EX_ROW.id]: 'Máquina ocupada, empezar aquí próximo día'
    });

    const withoutNotes = extractNextDayRoutineSessionNotes({
      id: 'w2',
      routineId: 'r1',
      title: 'Torso A',
      startedAt: 3000,
      finishedAt: 4000,
      durationSeconds: 1000,
      notes: '',
      totalVolumeKg: 825,
      effectiveSetsCount: 1,
      prsCount: 0,
      exercises: [
        {
          id: 'b2',
          exerciseId: EX_BENCH.id,
          restSeconds: 120,
          notes: 'Agarre medio',
          sessionNotes: '',
          sets: []
        }
      ]
    });
    expect(withoutNotes).toEqual({});
  });
});
