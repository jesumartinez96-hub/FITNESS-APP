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
import { extractNextDayRoutineSessionNotes } from '../../domain/routineSync';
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
 * Devuelve las notas de sesión por ejercicio únicamente de la última vez que se completó
 * una rutina concreta, para mostrarlas solo en la siguiente ejecución y no en las posteriores.
 */
export async function getLatestRoutineWorkoutSessionNotes(
  routineId: string,
  targetDb: HevyLocalPWA_DB = db
): Promise<Record<string, string>> {
  const workouts = await targetDb.workouts
    .where('routineId')
    .equals(routineId)
    .toArray();
  if (workouts.length === 0) {
    return {};
  }

  workouts.sort(
    (a, b) => b.finishedAt - a.finishedAt || b.startedAt - a.startedAt
  );
  return extractNextDayRoutineSessionNotes(workouts[0]);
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
    sessionNotes: '',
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
      sessionNotes: '',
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
      const exerciseSessionNotes: Record<string, string> = {};

      for (const block of active.exercises) {
        const cleanSessionNote = (block.sessionNotes ?? '').trim();
        if (cleanSessionNote.length > 0) {
          exerciseSessionNotes[block.exerciseId] = cleanSessionNote;
        }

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
            sessionNotes: cleanSessionNote,
            sets: validCompletedSets
          });
        }
      }

      if (completedBlocks.length === 0) {
        throw new Error(
          'Marca al menos una serie completada (✓) con peso y repeticiones antes de finalizar.'
        );
      }

      let finishedAt: number;
      if (finishedAtOverride !== undefined) {
        finishedAt = Math.max(active.startedAt + 1000, finishedAtOverride);
      } else {
        const latestSaved = await targetDb.workouts.orderBy('finishedAt').last();
        finishedAt = Math.max(
          active.startedAt + 1000,
          (latestSaved?.finishedAt ?? 0) + 1,
          Date.now()
        );
      }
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
          sessionNotesSnapshot: (block.sessionNotes ?? '').trim(),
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
        notes: (active.notes ?? '').trim(),
        exerciseSessionNotes:
          Object.keys(exerciseSessionNotes).length > 0
            ? exerciseSessionNotes
            : undefined,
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

/**
 * Actualiza las notas generales de sesión de un entrenamiento ya finalizado en el historial.
 */
export async function updateFinishedWorkoutNotes(
  workoutId: string,
  notes: string,
  targetDb: HevyLocalPWA_DB = db
): Promise<Workout | null> {
  return targetDb.transaction('rw', targetDb.workouts, async () => {
    const existing = await targetDb.workouts.get(workoutId);
    if (!existing) return null;

    const updated: Workout = {
      ...existing,
      notes: notes.trim()
    };
    await targetDb.workouts.put(updated);
    return updated;
  });
}

/**
 * Reconstruye un bloque anotado con PRs y su ExerciseLogEntry frente al historial previo
 * al instante del entrenamiento (`performedAt < finishedAt`).
 */
async function rebuildExerciseBlockAndLog(
  workoutId: string,
  finishedAt: number,
  block: WorkoutExerciseBlock,
  priorBaselineOverride: ExercisePRBaseline | undefined,
  targetDb: HevyLocalPWA_DB
): Promise<{
  annotatedBlock: WorkoutExerciseBlock;
  logEntry: ExerciseLogEntry;
  updatedBaseline: ExercisePRBaseline;
  prsCount: number;
}> {
  let baseline = priorBaselineOverride;
  if (!baseline) {
    const allLogs = await targetDb.exerciseLogs
      .where('exerciseId')
      .equals(block.exerciseId)
      .toArray();
    const priorLogs = allLogs.filter(
      (l) => l.workoutId !== workoutId && l.performedAt < finishedAt
    );
    baseline = buildPRBaselineFromLogs(priorLogs);
  }

  const prResult = evaluateSessionSetsPRs(block.sets, baseline);
  const annotatedBlock: WorkoutExerciseBlock = {
    ...block,
    sets: prResult.annotatedSets
  };
  const logEntry: ExerciseLogEntry = {
    id: `${workoutId}_${block.id}`,
    workoutId,
    exerciseId: block.exerciseId,
    performedAt: finishedAt,
    notesSnapshot: block.notes,
    sessionNotesSnapshot: (block.sessionNotes ?? '').trim(),
    sets: prResult.annotatedSets,
    bestWeightKg: prResult.sessionStats.bestWeightKg,
    bestEstimated1RMKg: prResult.sessionStats.bestEstimated1RMKg,
    bestSetVolumeKg: prResult.sessionStats.bestSetVolumeKg,
    totalEffectiveVolumeKg: prResult.sessionStats.totalEffectiveVolumeKg
  };

  return {
    annotatedBlock,
    logEntry,
    updatedBaseline: prResult.updatedBaseline,
    prsCount: prResult.totalPRsCount
  };
}

/**
 * Elimina de forma transaccional una serie concreta de un entrenamiento finalizado
 * y recalcula volumen efectivo, PRs y exerciseLogs. Si el bloque o el entreno quedan vacíos,
 * los elimina limpiamente.
 */
export async function deleteSetFromFinishedWorkout(
  workoutId: string,
  blockId: string,
  setId: string,
  targetDb: HevyLocalPWA_DB = db
): Promise<Workout | null> {
  return targetDb.transaction(
    'rw',
    [targetDb.workouts, targetDb.exerciseLogs],
    async () => {
      const workout = await targetDb.workouts.get(workoutId);
      if (!workout) return null;

      const updatedBlocks: WorkoutExerciseBlock[] = [];
      for (const block of workout.exercises) {
        if (block.id !== blockId) {
          updatedBlocks.push(block);
          continue;
        }
        const remainingSets = block.sets.filter((s) => s.id !== setId);
        if (remainingSets.length > 0) {
          updatedBlocks.push({ ...block, sets: remainingSets });
        }
      }

      if (updatedBlocks.length === 0) {
        await targetDb.workouts.delete(workoutId);
        await targetDb.exerciseLogs.where('workoutId').equals(workoutId).delete();
        return null;
      }

      await targetDb.exerciseLogs.where('workoutId').equals(workoutId).delete();

      const baselineCache = new Map<string, ExercisePRBaseline>();
      const annotatedBlocks: WorkoutExerciseBlock[] = [];
      const newLogs: ExerciseLogEntry[] = [];
      let totalPRs = 0;

      for (const block of updatedBlocks) {
        const rebuilt = await rebuildExerciseBlockAndLog(
          workoutId,
          workout.finishedAt,
          block,
          baselineCache.get(block.exerciseId),
          targetDb
        );
        baselineCache.set(block.exerciseId, rebuilt.updatedBaseline);
        annotatedBlocks.push(rebuilt.annotatedBlock);
        newLogs.push(rebuilt.logEntry);
        totalPRs += rebuilt.prsCount;
      }

      const totals = calculateWorkoutTotals(annotatedBlocks);
      const nextWorkout: Workout = {
        ...workout,
        totalVolumeKg: totals.totalVolumeKg,
        effectiveSetsCount: totals.effectiveSetsCount,
        prsCount: totalPRs,
        exercises: annotatedBlocks
      };

      await targetDb.workouts.put(nextWorkout);
      await targetDb.exerciseLogs.bulkPut(newLogs);
      return nextWorkout;
    }
  );
}

/**
 * Elimina de forma transaccional un bloque completo de ejercicio de un entrenamiento
 * finalizado y recalcula totales y registros indexados.
 */
export async function deleteExerciseBlockFromFinishedWorkout(
  workoutId: string,
  blockId: string,
  targetDb: HevyLocalPWA_DB = db
): Promise<Workout | null> {
  return targetDb.transaction(
    'rw',
    [targetDb.workouts, targetDb.exerciseLogs],
    async () => {
      const workout = await targetDb.workouts.get(workoutId);
      if (!workout) return null;

      const removedBlock = workout.exercises.find((b) => b.id === blockId);
      const updatedBlocks = workout.exercises.filter((b) => b.id !== blockId);
      if (updatedBlocks.length === 0) {
        await targetDb.workouts.delete(workoutId);
        await targetDb.exerciseLogs.where('workoutId').equals(workoutId).delete();
        return null;
      }

      let nextExerciseSessionNotes = workout.exerciseSessionNotes
        ? { ...workout.exerciseSessionNotes }
        : undefined;
      if (
        removedBlock &&
        nextExerciseSessionNotes &&
        !updatedBlocks.some((b) => b.exerciseId === removedBlock.exerciseId)
      ) {
        delete nextExerciseSessionNotes[removedBlock.exerciseId];
        if (Object.keys(nextExerciseSessionNotes).length === 0) {
          nextExerciseSessionNotes = undefined;
        }
      }

      await targetDb.exerciseLogs.where('workoutId').equals(workoutId).delete();

      const baselineCache = new Map<string, ExercisePRBaseline>();
      const annotatedBlocks: WorkoutExerciseBlock[] = [];
      const newLogs: ExerciseLogEntry[] = [];
      let totalPRs = 0;

      for (const block of updatedBlocks) {
        const rebuilt = await rebuildExerciseBlockAndLog(
          workoutId,
          workout.finishedAt,
          block,
          baselineCache.get(block.exerciseId),
          targetDb
        );
        baselineCache.set(block.exerciseId, rebuilt.updatedBaseline);
        annotatedBlocks.push(rebuilt.annotatedBlock);
        newLogs.push(rebuilt.logEntry);
        totalPRs += rebuilt.prsCount;
      }

      const totals = calculateWorkoutTotals(annotatedBlocks);
      const nextWorkout: Workout = {
        ...workout,
        exerciseSessionNotes: nextExerciseSessionNotes,
        totalVolumeKg: totals.totalVolumeKg,
        effectiveSetsCount: totals.effectiveSetsCount,
        prsCount: totalPRs,
        exercises: annotatedBlocks
      };

      await targetDb.workouts.put(nextWorkout);
      await targetDb.exerciseLogs.bulkPut(newLogs);
      return nextWorkout;
    }
  );
}
