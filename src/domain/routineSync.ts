import type {
  Exercise,
  ExerciseLogEntry,
  PerformedSet,
  Routine,
  RoutineExerciseItem,
  RoutineSetTemplate,
  Workout,
  WorkoutExerciseBlock
} from './models';
import {
  createDropsetStep,
  createEmptyPerformedSet,
  createRoutineSetTemplate
} from './setFactories';

/**
 * Reordena inmutablemente los bloques de ejercicios de un entrenamiento activo.
 */
export function reorderWorkoutExercises(
  exercises: WorkoutExerciseBlock[],
  fromIndex: number,
  toIndex: number
): WorkoutExerciseBlock[] {
  if (
    fromIndex < 0 ||
    fromIndex >= exercises.length ||
    toIndex < 0 ||
    toIndex >= exercises.length ||
    fromIndex === toIndex
  ) {
    return exercises;
  }

  const next = [...exercises];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) {
    return exercises;
  }
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Reemplaza un ejercicio dentro de un bloque activo conservando su posición y estructura
 * de tipos de serie planificados, pero limpiando pesos, repeticiones y estado completado
 * para que la columna "Anterior" del nuevo ejercicio guíe la ejecución.
 */
export function replaceExerciseInWorkoutBlock(
  currentBlock: WorkoutExerciseBlock,
  newExercise: Exercise,
  previousLog?: ExerciseLogEntry
): WorkoutExerciseBlock {
  let nextSets: PerformedSet[];

  if (currentBlock.sets.length > 0) {
    nextSets = currentBlock.sets.map((oldSet, idx) => {
      const prevSet = previousLog?.sets[idx];
      const fresh = createEmptyPerformedSet(oldSet.type);

      if (oldSet.type === 'dropset') {
        const dropsCount = Math.max(
          2,
          prevSet?.type === 'dropset' && prevSet.drops && prevSet.drops.length >= 2
            ? prevSet.drops.length
            : (oldSet.drops?.length ?? 2)
        );
        return {
          ...fresh,
          drops: Array.from({ length: dropsCount }, () => createDropsetStep())
        };
      }

      if (oldSet.type === 'rest_pause' || oldSet.type === 'myo_reps') {
        const miniCount = Math.max(
          1,
          prevSet?.type === oldSet.type &&
            prevSet.miniSetsReps &&
            prevSet.miniSetsReps.length > 0
            ? prevSet.miniSetsReps.length
            : (oldSet.miniSetsReps?.length ?? 1)
        );
        return {
          ...fresh,
          miniSetsReps: Array.from({ length: miniCount }, () => null)
        };
      }

      return fresh;
    });
  } else if (previousLog && previousLog.sets.length > 0) {
    nextSets = previousLog.sets.map((prevSet) => {
      const fresh = createEmptyPerformedSet(prevSet.type);
      if (prevSet.type === 'dropset' && prevSet.drops && prevSet.drops.length >= 2) {
        return {
          ...fresh,
          drops: prevSet.drops.map(() => createDropsetStep())
        };
      }
      if (
        (prevSet.type === 'rest_pause' || prevSet.type === 'myo_reps') &&
        prevSet.miniSetsReps &&
        prevSet.miniSetsReps.length > 0
      ) {
        return {
          ...fresh,
          miniSetsReps: prevSet.miniSetsReps.map(() => null)
        };
      }
      return fresh;
    });
  } else {
    nextSets = [
      createEmptyPerformedSet('normal'),
      createEmptyPerformedSet('normal'),
      createEmptyPerformedSet('normal')
    ];
  }

  return {
    id: `wblock_${crypto.randomUUID()}`,
    exerciseId: newExercise.id,
    restSeconds: newExercise.defaultRestSeconds || currentBlock.restSeconds || 90,
    notes: newExercise.notes || '',
    sessionNotes: '',
    sets: nextSets
  };
}

/**
 * Convierte los bloques actuales de un entrenamiento (en vivo o finalizado) en elementos
 * de plantilla para actualizar permanentemente la rutina original.
 */
export function buildRoutineExercisesFromWorkoutBlocks(
  blocks: WorkoutExerciseBlock[],
  existingRoutine?: Routine
): RoutineExerciseItem[] {
  const usedExistingIds = new Set<string>();

  return blocks.map((block, blockIdx) => {
    let matchedItem: RoutineExerciseItem | undefined;

    const samePositionItem = existingRoutine?.exercises[blockIdx];
    if (
      samePositionItem &&
      samePositionItem.exerciseId === block.exerciseId &&
      !usedExistingIds.has(samePositionItem.id)
    ) {
      matchedItem = samePositionItem;
    } else if (existingRoutine) {
      matchedItem = existingRoutine.exercises.find(
        (item) =>
          item.exerciseId === block.exerciseId && !usedExistingIds.has(item.id)
      );
    }

    if (matchedItem) {
      usedExistingIds.add(matchedItem.id);
    }

    const sets: RoutineSetTemplate[] =
      block.sets.length === 0
        ? [createRoutineSetTemplate('normal')]
        : block.sets.map((set, setIdx) => {
            const matchedSet =
              matchedItem?.sets[setIdx]?.type === set.type
                ? matchedItem.sets[setIdx]
                : undefined;

            return {
              id: matchedSet?.id ?? `rset_${crypto.randomUUID()}`,
              type: set.type,
              targetWeightKg: matchedSet ? matchedSet.targetWeightKg : null,
              targetReps: matchedSet ? matchedSet.targetReps : null,
              targetDropsCount:
                set.type === 'dropset'
                  ? Math.max(2, set.drops?.length ?? 2)
                  : undefined,
              targetMiniSetsCount:
                set.type === 'rest_pause' || set.type === 'myo_reps'
                  ? Math.max(1, set.miniSetsReps?.length ?? 1)
                  : undefined
            };
          });

    return {
      id: matchedItem?.id ?? `ritem_${crypto.randomUUID()}`,
      exerciseId: block.exerciseId,
      restSeconds: Math.max(15, Math.min(600, Math.round(block.restSeconds || 90))),
      notes: (block.notes ?? '').trim(),
      sets
    };
  });
}

/**
 * Detecta si los bloques o el título de un entrenamiento presentan modificaciones
 * respecto a la plantilla guardada en la rutina original.
 */
export function hasRoutineDivergence(
  routine: Routine,
  blocks: WorkoutExerciseBlock[],
  currentTitle: string,
  catalogExercisesById?: ReadonlyMap<string, Exercise>
): boolean {
  const cleanTitle = currentTitle.trim();
  if (cleanTitle.length > 0 && cleanTitle !== routine.name.trim()) {
    return true;
  }

  if (blocks.length !== routine.exercises.length) {
    return true;
  }

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const rItem = routine.exercises[i];
    if (!block || !rItem) return true;

    if (block.exerciseId !== rItem.exerciseId) {
      return true;
    }

    if (Math.round(block.restSeconds || 90) !== Math.round(rItem.restSeconds || 90)) {
      return true;
    }

    const expectedNotes = (
      rItem.notes ||
      catalogExercisesById?.get(rItem.exerciseId)?.notes ||
      ''
    ).trim();
    if ((block.notes ?? '').trim() !== expectedNotes) {
      return true;
    }

    if (block.sets.length !== rItem.sets.length) {
      return true;
    }

    for (let j = 0; j < block.sets.length; j++) {
      const bSet = block.sets[j];
      const rSet = rItem.sets[j];
      if (!bSet || !rSet) return true;

      if (bSet.type !== rSet.type) {
        return true;
      }

      if (
        bSet.type === 'dropset' &&
        rSet.targetDropsCount !== undefined &&
        Math.max(2, bSet.drops?.length ?? 2) !== rSet.targetDropsCount
      ) {
        return true;
      }

      if (
        (bSet.type === 'rest_pause' || bSet.type === 'myo_reps') &&
        rSet.targetMiniSetsCount !== undefined &&
        Math.max(1, bSet.miniSetsReps?.length ?? 1) !== rSet.targetMiniSetsCount
      ) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Extrae únicamente las notas de sesión por ejercicio del último entrenamiento finalizado
 * de una rutina, para mostrarlas como recordatorio solo en la siguiente ejecución y nunca
 * en las posteriores si no se volvió a escribir una nota.
 */
export function extractNextDayRoutineSessionNotes(
  latestRoutineWorkout: Workout | undefined
): Record<string, string> {
  if (!latestRoutineWorkout) {
    return {};
  }

  const result: Record<string, string> = {};

  if (latestRoutineWorkout.exerciseSessionNotes) {
    for (const [exerciseId, rawNote] of Object.entries(
      latestRoutineWorkout.exerciseSessionNotes
    )) {
      const clean = (rawNote ?? '').trim();
      if (clean.length > 0) {
        result[exerciseId] = clean;
      }
    }
  }

  for (const block of latestRoutineWorkout.exercises) {
    const clean = (block.sessionNotes ?? '').trim();
    if (clean.length > 0) {
      result[block.exerciseId] = clean;
    }
  }

  return result;
}
