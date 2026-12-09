import type { EquipmentType, Exercise, MuscleGroup } from '../../domain/models';
import { normalizeSearchText } from '../../services/numberParser';
import { db, type HevyLocalPWA_DB } from '../database';

export interface ExerciseFilterOptions {
  query?: string;
  muscleGroup?: MuscleGroup | 'Todos';
  onlyCustom?: boolean;
}

export interface CreateCustomExerciseInput {
  name: string;
  muscleGroup: MuscleGroup;
  equipment: EquipmentType;
  defaultRestSeconds?: number;
  notes?: string;
}

export interface UpdateExerciseInput {
  name?: string;
  muscleGroup?: MuscleGroup;
  equipment?: EquipmentType;
  defaultRestSeconds?: number;
  notes?: string;
}

function clampRestSeconds(seconds: number | undefined): number {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)) {
    return 90;
  }
  return Math.max(15, Math.min(600, Math.round(seconds)));
}

export function filterExercisesInMemory(
  exercises: Exercise[],
  options: ExerciseFilterOptions = {}
): Exercise[] {
  const normalizedQuery = options.query ? normalizeSearchText(options.query) : '';
  const muscleFilter = options.muscleGroup && options.muscleGroup !== 'Todos'
    ? options.muscleGroup
    : null;

  return exercises
    .filter((ex) => {
      if (ex.isArchived) return false;
      if (options.onlyCustom && !ex.isCustom) return false;
      if (muscleFilter && ex.muscleGroup !== muscleFilter) return false;

      if (normalizedQuery.length > 0) {
        const haystack = normalizeSearchText(
          `${ex.name} ${ex.muscleGroup} ${ex.equipment}`
        );
        return haystack.includes(normalizedQuery);
      }

      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export async function listActiveExercises(
  options: ExerciseFilterOptions = {},
  targetDb: HevyLocalPWA_DB = db
): Promise<Exercise[]> {
  const all = await targetDb.exercises.toArray();
  return filterExercisesInMemory(all, options);
}

export async function createCustomExercise(
  input: CreateCustomExerciseInput,
  targetDb: HevyLocalPWA_DB = db
): Promise<Exercise> {
  const cleanName = input.name.trim().replace(/\s+/g, ' ');
  if (cleanName.length < 2) {
    throw new Error('El nombre del ejercicio debe tener al menos 2 caracteres.');
  }

  const normalizedCandidate = normalizeSearchText(cleanName);
  const existing = await targetDb.exercises.toArray();
  const duplicate = existing.find(
    (ex) => !ex.isArchived && normalizeSearchText(ex.name) === normalizedCandidate
  );

  if (duplicate) {
    throw new Error(`Ya existe un ejercicio activo llamado "${duplicate.name}".`);
  }

  const now = Date.now();
  const created: Exercise = {
    id: `ex_custom_${crypto.randomUUID()}`,
    name: cleanName,
    muscleGroup: input.muscleGroup,
    equipment: input.equipment,
    isCustom: true,
    isArchived: false,
    defaultRestSeconds: clampRestSeconds(input.defaultRestSeconds),
    notes: (input.notes ?? '').trim(),
    createdAt: now,
    updatedAt: now
  };

  await targetDb.exercises.add(created);
  return created;
}

export async function updateExercise(
  exerciseId: string,
  patch: UpdateExerciseInput,
  targetDb: HevyLocalPWA_DB = db
): Promise<Exercise> {
  return targetDb.transaction('rw', targetDb.exercises, async () => {
    const current = await targetDb.exercises.get(exerciseId);
    if (!current || current.isArchived) {
      throw new Error('No se encontró el ejercicio solicitado.');
    }

    let nextName = current.name;
    let nextMuscle = current.muscleGroup;
    let nextEquipment = current.equipment;

    // Solo los ejercicios personalizados pueden cambiar nombre, músculo o equipamiento
    if (current.isCustom) {
      if (patch.name !== undefined) {
        const cleanName = patch.name.trim().replace(/\s+/g, ' ');
        if (cleanName.length < 2) {
          throw new Error('El nombre del ejercicio debe tener al menos 2 caracteres.');
        }

        const normalizedCandidate = normalizeSearchText(cleanName);
        const all = await targetDb.exercises.toArray();
        const duplicate = all.find(
          (ex) =>
            ex.id !== exerciseId &&
            !ex.isArchived &&
            normalizeSearchText(ex.name) === normalizedCandidate
        );
        if (duplicate) {
          throw new Error(`Ya existe otro ejercicio llamado "${duplicate.name}".`);
        }
        nextName = cleanName;
      }

      if (patch.muscleGroup !== undefined) {
        nextMuscle = patch.muscleGroup;
      }
      if (patch.equipment !== undefined) {
        nextEquipment = patch.equipment;
      }
    }

    const updated: Exercise = {
      ...current,
      name: nextName,
      muscleGroup: nextMuscle,
      equipment: nextEquipment,
      defaultRestSeconds:
        patch.defaultRestSeconds !== undefined
          ? clampRestSeconds(patch.defaultRestSeconds)
          : current.defaultRestSeconds,
      notes: patch.notes !== undefined ? patch.notes.trim() : current.notes,
      updatedAt: Date.now()
    };

    await targetDb.exercises.put(updated);
    return updated;
  });
}

export async function archiveCustomExercise(
  exerciseId: string,
  targetDb: HevyLocalPWA_DB = db
): Promise<void> {
  const current = await targetDb.exercises.get(exerciseId);
  if (!current) {
    throw new Error('El ejercicio no existe.');
  }
  if (!current.isCustom) {
    throw new Error('Los ejercicios del catálogo base no pueden eliminarse.');
  }

  await targetDb.exercises.update(exerciseId, {
    isArchived: true,
    updatedAt: Date.now()
  });
}
