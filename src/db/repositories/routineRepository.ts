import type {
  Routine,
  RoutineExerciseItem,
  WorkoutExerciseBlock
} from '../../domain/models';
import { buildRoutineExercisesFromWorkoutBlocks } from '../../domain/routineSync';
import { createRoutineSetTemplate } from '../../domain/setFactories';
import { db, type HevyLocalPWA_DB } from '../database';

export interface SaveRoutineInput {
  name: string;
  exercises: RoutineExerciseItem[];
}

/**
 * Devuelve todas las rutinas del usuario ordenadas sin ningún límite artificial de cantidad.
 */
export async function listRoutines(targetDb: HevyLocalPWA_DB = db): Promise<Routine[]> {
  const all = await targetDb.routines.toArray();
  return all.sort((a, b) => a.order - b.order || b.createdAt - a.createdAt);
}

/**
 * Crea una nueva rutina reutilizable (sin límite máximo de rutinas ni de ejercicios).
 */
export async function createRoutine(
  input: SaveRoutineInput,
  targetDb: HevyLocalPWA_DB = db
): Promise<Routine> {
  const cleanName = input.name.trim().replace(/\s+/g, ' ');
  if (cleanName.length === 0) {
    throw new Error('Escribe un nombre para la rutina.');
  }
  if (input.exercises.length === 0) {
    throw new Error('Añade al menos un ejercicio a la rutina.');
  }

  return targetDb.transaction('rw', targetDb.routines, async () => {
    const count = await targetDb.routines.count();
    const now = Date.now();

    const sanitizedExercises: RoutineExerciseItem[] = input.exercises.map((item) => ({
      ...item,
      id: item.id || `ritem_${crypto.randomUUID()}`,
      restSeconds: Math.max(15, Math.min(600, Math.round(item.restSeconds || 90))),
      notes: (item.notes ?? '').trim(),
      sets:
        item.sets.length > 0
          ? item.sets
          : [createRoutineSetTemplate('normal'), createRoutineSetTemplate('normal'), createRoutineSetTemplate('normal')]
    }));

    const routine: Routine = {
      id: `routine_${crypto.randomUUID()}`,
      name: cleanName,
      order: count,
      exercises: sanitizedExercises,
      lastPerformedAt: null,
      createdAt: now,
      updatedAt: now
    };

    await targetDb.routines.add(routine);
    return routine;
  });
}

export async function updateRoutine(
  routineId: string,
  input: SaveRoutineInput,
  targetDb: HevyLocalPWA_DB = db
): Promise<Routine> {
  const cleanName = input.name.trim().replace(/\s+/g, ' ');
  if (cleanName.length === 0) {
    throw new Error('Escribe un nombre para la rutina.');
  }
  if (input.exercises.length === 0) {
    throw new Error('La rutina debe conservar al menos un ejercicio.');
  }

  return targetDb.transaction('rw', targetDb.routines, async () => {
    const existing = await targetDb.routines.get(routineId);
    if (!existing) {
      throw new Error('No se encontró la rutina que intentas editar.');
    }

    const updated: Routine = {
      ...existing,
      name: cleanName,
      exercises: input.exercises.map((item) => ({
        ...item,
        restSeconds: Math.max(15, Math.min(600, Math.round(item.restSeconds || 90))),
        notes: (item.notes ?? '').trim(),
        sets:
          item.sets.length > 0
            ? item.sets
            : [createRoutineSetTemplate('normal')]
      })),
      updatedAt: Date.now()
    };

    await targetDb.routines.put(updated);
    return updated;
  });
}

export async function duplicateRoutine(
  routineId: string,
  targetDb: HevyLocalPWA_DB = db
): Promise<Routine> {
  const source = await targetDb.routines.get(routineId);
  if (!source) {
    throw new Error('No se encontró la rutina a duplicar.');
  }

  const clonedExercises: RoutineExerciseItem[] = source.exercises.map((item) => ({
    ...item,
    id: `ritem_${crypto.randomUUID()}`,
    sets: item.sets.map((s) => ({
      ...s,
      id: `rset_${crypto.randomUUID()}`
    }))
  }));

  return createRoutine(
    {
      name: `${source.name} (Copia)`,
      exercises: clonedExercises
    },
    targetDb
  );
}

export async function deleteRoutine(
  routineId: string,
  targetDb: HevyLocalPWA_DB = db
): Promise<void> {
  await targetDb.routines.delete(routineId);
}

/**
 * Actualiza permanentemente la rutina original con las modificaciones realizadas
 * en vivo durante un entrenamiento activo (o justo tras finalizarlo).
 */
export async function updateRoutineFromWorkout(
  routineId: string,
  input: {
    title: string;
    exercises: WorkoutExerciseBlock[];
  },
  targetDb: HevyLocalPWA_DB = db
): Promise<Routine> {
  if (input.exercises.length === 0) {
    throw new Error('Añade al menos un ejercicio antes de actualizar la rutina.');
  }

  return targetDb.transaction('rw', targetDb.routines, async () => {
    const existing = await targetDb.routines.get(routineId);
    if (!existing) {
      throw new Error('No se encontró la rutina original que intentas actualizar.');
    }

    const nextName =
      input.title.trim().replace(/\s+/g, ' ') || existing.name;
    const nextExercises = buildRoutineExercisesFromWorkoutBlocks(
      input.exercises,
      existing
    );

    const updated: Routine = {
      ...existing,
      name: nextName,
      exercises: nextExercises,
      updatedAt: Date.now()
    };

    await targetDb.routines.put(updated);
    return updated;
  });
}
