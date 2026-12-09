import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseAndValidateBackupJson } from '../../domain/backupSchema';
import { createRoutineSetTemplate } from '../../domain/setFactories';
import { HevyLocalPWA_DB } from '../database';
import {
  buildBackupJsonExport,
  restoreFromValidatedBackup
} from '../repositories/backupRepository';
import { createCustomExercise } from '../repositories/exerciseRepository';
import { createRoutine, listRoutines } from '../repositories/routineRepository';
import {
  finishActiveWorkout,
  getLatestExerciseLog,
  listFinishedWorkouts,
  saveActiveWorkout,
  startWorkoutFromRoutine
} from '../repositories/workoutRepository';
import { ensureDatabaseSeeded } from '../seedExercises';

describe('Copia de seguridad completa JSON: Exportación -> Borrado -> Restauración Atómica', () => {
  let testDb: HevyLocalPWA_DB;

  beforeEach(async () => {
    testDb = new HevyLocalPWA_DB(`TestBackupDB_${crypto.randomUUID()}`);
    await ensureDatabaseSeeded(testDb);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('exporta e importa ejercicios propios, rutinas, historial e índices de Anterior al 100%', async () => {
    const customEx = await createCustomExercise(
      {
        name: 'Remo Pendlay Explosivo',
        muscleGroup: 'Espalda',
        equipment: 'Barra',
        defaultRestSeconds: 120,
        notes: 'Salir desde el suelo en cada rep'
      },
      testDb
    );

    const routine = await createRoutine(
      {
        name: 'Tirón Pesado',
        exercises: [
          {
            id: 'ri_pendlay',
            exerciseId: customEx.id,
            restSeconds: 120,
            notes: '',
            sets: [createRoutineSetTemplate('normal')]
          }
        ]
      },
      testDb
    );

    const active = await startWorkoutFromRoutine(routine.id, testDb);
    active.exercises[0]!.sets[0] = {
      ...active.exercises[0]!.sets[0]!,
      weightKg: 90,
      reps: 6,
      completed: true
    };
    await saveActiveWorkout(active, testDb);
    await finishActiveWorkout(active.startedAt + 1800_000, testDb);

    // 1. Exportar todo a JSON
    const exported = await buildBackupJsonExport(testDb);
    expect(exported.filename).toMatch(/^fuerza-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(exported.payload.summary.customExercisesCount).toBe(1);
    expect(exported.payload.summary.routinesCount).toBe(1);
    expect(exported.payload.summary.workoutsCount).toBe(1);

    // 2. Vaciar por completo las tablas para simular un iPhone nuevo
    await testDb.routines.clear();
    await testDb.workouts.clear();
    await testDb.exerciseLogs.clear();
    await testDb.exercises.clear();
    expect(await listRoutines(testDb)).toHaveLength(0);
    expect(await listFinishedWorkouts(testDb)).toHaveLength(0);

    // 3. Validar JSON e importar de forma transaccional
    const validation = parseAndValidateBackupJson(exported.jsonText);
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;

    await restoreFromValidatedBackup(validation.payload, testDb);

    // 4. Comprobar restauración íntegra
    const restoredRoutines = await listRoutines(testDb);
    expect(restoredRoutines).toHaveLength(1);
    expect(restoredRoutines[0]?.name).toBe('Tirón Pesado');

    const restoredWorkouts = await listFinishedWorkouts(testDb);
    expect(restoredWorkouts).toHaveLength(1);
    expect(restoredWorkouts[0]?.totalVolumeKg).toBe(540);

    const restoredCustom = await testDb.exercises.get(customEx.id);
    expect(restoredCustom?.name).toBe('Remo Pendlay Explosivo');

    const restoredLog = await getLatestExerciseLog(customEx.id, testDb);
    expect(restoredLog?.bestWeightKg).toBe(90);
  });
});
