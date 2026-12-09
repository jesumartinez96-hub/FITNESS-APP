import Dexie from 'dexie';
import { calculateWorkoutTotals } from '../../domain/formulas';
import type {
  ActiveWorkoutState,
  Exercise,
  ExerciseLogEntry,
  ExercisePRBaseline,
  PerformedSet,
  Workout,
  WorkoutExerciseBlock
} from '../../domain/models';
import {
  buildPRBaselineFromLogs,
  evaluateSessionSetsPRs
} from '../../domain/prDetector';
import {
  canCompleteSet,
  createEmptyPerformedSet,
  instantiateSetFromTemplate
} from '../../domain/setFactories';
import { db, type HevyLocalPWA_DB } from '../database';

/**
 * Consulta en < 5 ms la última sesión registrada de un ejercicio usando el índice compuesto
 * [exerciseId+performedAt] para poblar la columna "Anterior" (ADR-006).
 */
export async function getLatestExerciseLog(
  exerciseId: string,
  targetDb: HevyLocalPWA_DB = db
): Promise<ExerciseLogEntry | undefined> {
  return targetDb.exerciseLogs
    .where('[exerciseId+performedAt]')
    .between([exerciseId, Dexie.minKey], [exerciseId, Dexie.maxKey])
    .last();
}

export async function getLatestLogsByExerciseIds(
  exerciseIds: string[],
  targetDb: HevyLocalPWA_DB = db
): Promise<Record<string, ExerciseLogEntry | undefined>> {
  const uniqueIds = [...new Set(exerciseIds)];
  const entries = await Promise.all(
    uniqueIds.map(async (id) => [id, await getLatestExerciseLog(id, targetDb)] as const)
  );
  return Object.fromEntries(entries);
}

/**
 * Calcula la línea base histórica completa de récords (PRs) para un conjunto de ejercicios,
 * permitiendo mostrar insignias de PR en tiempo real al marcar series durante el entreno.
 */
export async function getPRBaselinesByExerciseIds(
  exerciseIds: string[],
  targetDb: HevyLocalPWA_DB = db
): Promise<Record<string, ExercisePRBaseline>> {
  const uniqueIds = [...new Set(exerciseIds)];
  if (uniqueIds.length === 0) return {};

  const logs = await targetDb.exerciseLogs
    .where('exerciseId')
    .anyOf(uniqueIds)
    .toArray();

  const grouped = new Map<string, ExerciseLogEntry[]>();
  for (const id of uniqueIds) {
    grouped.set(id, []);
  }
  for (const log of logs) {
    grouped.get(log.exerciseId)?.push(log);
  }

  const result: Record<string, ExercisePRBaseline> = {};
  for (const [id, exLogs] of grouped.entries()) {
    result[id] = buildPRBaselineFromLogs(exLogs);
  }
  return result;
}

/**
 * Construye un bloque de ejercicio para un entrenamiento activo.
 * Si existe historial previo ("Anterior"), prepara la misma estructura de tipos de serie
 * con casillas listas para confirmar o editar; si es nuevo, crea 3 series normales.
 */
export function createWorkoutBlockForExercise(
  exercise: Exercise,
  previousLog?: ExerciseLogEntry
): WorkoutExerciseBlock {
  let sets: PerformedSet[];

  if (previousLog && previousLog.sets.length > 0) {
    sets = previousLog.sets.map((prevSet) => {
      const empty = createEmptyPerformedSet(prevSet.type);
      if (prevSet.type === 'dropset' && prevSet.drops && prevSet.drops.length >= 2) {
        return {
          ...empty,
          drops: prevSet.drops.map(() => ({
            id: `drop_${crypto.randomUUID()}`,
            weightKg: null,
            reps: null
          }))
        };
      }
      if (
        (prevSet.type === 'rest_pause' || prevSet.type === 'myo_reps') &&
        prevSet.miniSetsReps &&
        prevSet.miniSetsReps.length > 0
      ) {
        return {
          ...empty,
          miniSetsReps: prevSet.miniSetsReps.map(() => null)
        };
      }
      return empty;
    });
  } else {
    sets = [
      createEmptyPerformedSet('normal'),
      createEmptyPerformedSet('normal'),
      createEmptyPerformedSet('normal')
    ];
  }

  return {
    id: `wblock_${crypto.randomUUID()}`,
    exerciseId: exercise.id,
    restSeconds: exercise.defaultRestSeconds || 90,
    notes: exercise.notes || '',
    sets
  };
}

export async function startEmptyWorkout(
  title = 'Entrenamiento libre',
  targetDb: HevyLocalPWA_DB = db
): Promise<ActiveWorkoutState> {
  const settings = await targetDb.appSettings.get('default');
  const now = Date.now();
  const active: ActiveWorkoutState = {
    id: 'current',
    routineId: null,
    title: title.trim() || 'Entrenamiento libre',
    startedAt: now,
    notes: '',
    wakeLockEnabled: settings?.wakeLockDefault ?? true,
    restTimer: null,
    exercises: [],
    updatedAt: now
  };

  await targetDb.activeWorkout.put(active);
  return active;
}

export async function startWorkoutFromRoutine(
  routineId: string,
  targetDb: HevyLocalPWA_DB = db
): Promise<ActiveWorkoutState> {
  const routine = await targetDb.routines.get(routineId);
  if (!routine) {
    throw new Error('No se encontró la rutina seleccionada.');
  }

  const settings = await targetDb.appSettings.get('default');
  const exerciseIds = routine.exercises.map((item) => item.exerciseId);
  const latestLogsMap = await getLatestLogsByExerciseIds(exerciseIds, targetDb);
  const exercisesCatalog = await targetDb.exercises.bulkGet(exerciseIds);
  const catalogMap = new Map<string, Exercise>();
  for (const ex of exercisesCatalog) {
    if (ex) catalogMap.set(ex.id, ex);
  }

  const blocks: WorkoutExerciseBlock[] = routine.exercises.map((item) => {
    const prevLog = latestLogsMap[item.exerciseId];
    const catalogEx = catalogMap.get(item.exerciseId);
    const sets = item.sets.map((tpl, index) =>
      instantiateSetFromTemplate(tpl, prevLog?.sets[index])
    );

    return {
      id: `wblock_${crypto.randomUUID()}`,
      exerciseId: item.exerciseId,
      restSeconds: item.restSeconds || catalogEx?.defaultRestSeconds || 90,
      notes: item.notes || catalogEx?.notes || '',
      sets: sets.length > 0 ? sets : [createEmptyPerformedSet('normal')]
    };
  });

  const now = Date.now();
  const active: ActiveWorkoutState = {
    id: 'current',
    routineId: routine.id,
    title: routine.name,
    startedAt: now,
    notes: '',
    wakeLockEnabled: settings?.wakeLockDefault ?? true,
    restTimer: null,
    exercises: blocks,
    updatedAt: now
  };

  await targetDb.activeWorkout.put(active);
  return active;
}

/**
 * Auto-guardado inmediato del entrenamiento activo en IndexedDB (Regla 8 de GEMINI.md).
 */
export async function saveActiveWorkout(
  state: ActiveWorkoutState,
  targetDb: HevyLocalPWA_DB = db
): Promise<void> {
  await targetDb.activeWorkout.put({
    ...state,
    id: 'current',
    updatedAt: Date.now()
  });
}

export async function discardActiveWorkout(
  targetDb: HevyLocalPWA_DB = db
): Promise<void> {
  await targetDb.activeWorkout.delete('current');
}

/**
 * Finaliza el entrenamiento activo en una transacción atómica de 4 tablas:
 * 1. Filtra series válidas completadas (✓)
 * 2. Evalúa PRs reales por ejercicio excluyendo calentamiento
 * 3. Guarda Workout en `workouts` y registros indexados en `exerciseLogs`
 * 4. Actualiza `routines.lastPerformedAt` y limpia `activeWorkout`
 */
export async function finishActiveWorkout(
  finishedAtOverride?: number,
  targetDb: HevyLocalPWA_DB = db
): Promise<Workout> {
  return targetDb.transaction(
    'rw',
    [targetDb.activeWorkout, targetDb.workouts, targetDb.exerciseLogs, targetDb.routines],
    async () => {
      const active = await targetDb.activeWorkout.get('current');
      if (!active) {
        throw new Error('No hay ningún entrenamiento activo en curso.');
      }

      const completedBlocks: WorkoutExerciseBlock[] = [];
      for (const block of active.exercises) {
        const validCompletedSets = block.sets
          .filter((s) => s.completed && canCompleteSet(s))
          .map((s) => {
            if (s.type === 'rest_pause' || s.type === 'myo_reps') {
              // Limpiar casillas vacías (null) de mini-series antes de archivar en historial
              const cleanMini = (s.miniSetsReps ?? []).filter(
                (r): r is number => typeof r === 'number' && Number.isFinite(r) && r > 0
              );
              return { ...s, miniSetsReps: cleanMini };
            }
            if (s.type === 'dropset') {
              const cleanDrops = (s.drops ?? []).filter(
                (d) =>
                  d.weightKg !== null &&
                  d.weightKg >= 0 &&
                  d.reps !== null &&
                  d.reps > 0
              );
              return { ...s, drops: cleanDrops };
            }
            return s;
          });

        if (validCompletedSets.length > 0) {
          completedBlocks.push({
            ...block,
            sets: validCompletedSets
          });
        }
      }

      if (completedBlocks.length === 0) {
        throw new Error(
          'Marca al menos una serie completada (✓) con peso y repeticiones antes de finalizar.'
        );
      }

      const finishedAt = Math.max(
        active.startedAt + 1000,
        finishedAtOverride ?? Date.now()
      );
      const durationSeconds = Math.max(
        1,
        Math.round((finishedAt - active.startedAt) / 1000)
      );
      const workoutId = `workout_${crypto.randomUUID()}`;

      const baselineCache = new Map<string, ExercisePRBaseline>();
      const annotatedBlocks: WorkoutExerciseBlock[] = [];
      const newLogEntries: ExerciseLogEntry[] = [];
      let totalPRsCount = 0;

      for (const block of completedBlocks) {
        let baseline = baselineCache.get(block.exerciseId);
        if (!baseline) {
          const priorLogs = await targetDb.exerciseLogs
            .where('exerciseId')
            .equals(block.exerciseId)
            .toArray();
          baseline = buildPRBaselineFromLogs(priorLogs);
        }

        const prResult = evaluateSessionSetsPRs(block.sets, baseline);
        baselineCache.set(block.exerciseId, prResult.updatedBaseline);
        totalPRsCount += prResult.totalPRsCount;

        const annotatedBlock: WorkoutExerciseBlock = {
          ...block,
          sets: prResult.annotatedSets
        };
        annotatedBlocks.push(annotatedBlock);

        newLogEntries.push({
          id: `${workoutId}_${block.id}`,
          workoutId,
          exerciseId: block.exerciseId,
          performedAt: finishedAt,
          notesSnapshot: block.notes,
          sets: prResult.annotatedSets,
          bestWeightKg: prResult.sessionStats.bestWeightKg,
          bestEstimated1RMKg: prResult.sessionStats.bestEstimated1RMKg,
          bestSetVolumeKg: prResult.sessionStats.bestSetVolumeKg,
          totalEffectiveVolumeKg: prResult.sessionStats.totalEffectiveVolumeKg
        });
      }

      const totals = calculateWorkoutTotals(annotatedBlocks);

      const workout: Workout = {
        id: workoutId,
        routineId: active.routineId,
        title: active.title.trim() || 'Entrenamiento',
        startedAt: active.startedAt,
        finishedAt,
        durationSeconds,
        notes: active.notes.trim(),
        totalVolumeKg: totals.totalVolumeKg,
        effectiveSetsCount: totals.effectiveSetsCount,
        prsCount: totalPRsCount,
        exercises: annotatedBlocks
      };

      await targetDb.workouts.add(workout);
      await targetDb.exerciseLogs.bulkPut(newLogEntries);

      if (active.routineId) {
        await targetDb.routines.update(active.routineId, {
          lastPerformedAt: finishedAt
        });
      }

      await targetDb.activeWorkout.delete('current');
      return workout;
    }
  );
}

export async function listFinishedWorkouts(
  targetDb: HevyLocalPWA_DB = db
): Promise<Workout[]> {
  return targetDb.workouts.orderBy('finishedAt').reverse().toArray();
}

export async function deleteFinishedWorkout(
  workoutId: string,
  targetDb: HevyLocalPWA_DB = db
): Promise<void> {
  await targetDb.transaction('rw', [targetDb.workouts, targetDb.exerciseLogs], async () => {
    await targetDb.workouts.delete(workoutId);
    await targetDb.exerciseLogs.where('workoutId').equals(workoutId).delete();
  });
}
