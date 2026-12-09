import {
  EQUIPMENT_TYPES,
  MUSCLE_GROUPS,
  SET_TYPES,
  type AppSettings,
  type BackupPayloadV1,
  type EquipmentType,
  type Exercise,
  type ExerciseLogEntry,
  type MuscleGroup,
  type Routine,
  type SetType,
  type Workout
} from './models';

export type BackupValidationResult =
  | { ok: true; payload: BackupPayloadV1 }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidMuscleGroup(value: unknown): value is MuscleGroup {
  return typeof value === 'string' && (MUSCLE_GROUPS as readonly string[]).includes(value);
}

function isValidEquipmentType(value: unknown): value is EquipmentType {
  return typeof value === 'string' && (EQUIPMENT_TYPES as readonly string[]).includes(value);
}

function isValidSetType(value: unknown): value is SetType {
  return typeof value === 'string' && (SET_TYPES as readonly string[]).includes(value);
}

export function createBackupPayload(params: {
  exercises: Exercise[];
  routines: Routine[];
  workouts: Workout[];
  exerciseLogs: ExerciseLogEntry[];
  appSettings: AppSettings | null;
  exportedAtIso?: string;
}): BackupPayloadV1 {
  const customExercisesCount = params.exercises.filter((e) => e.isCustom && !e.isArchived).length;
  return {
    app: 'pwa-fuerza-ios',
    schemaVersion: 1,
    exportedAt: params.exportedAtIso ?? new Date().toISOString(),
    summary: {
      exercisesCount: params.exercises.length,
      customExercisesCount,
      routinesCount: params.routines.length,
      workoutsCount: params.workouts.length
    },
    data: {
      exercises: params.exercises,
      routines: params.routines,
      workouts: params.workouts,
      exerciseLogs: params.exerciseLogs,
      appSettings: params.appSettings
    }
  };
}

/**
 * Valida de forma estricta un archivo JSON de copia de seguridad antes de tocar IndexedDB.
 */
export function parseAndValidateBackupJson(rawJson: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'El archivo seleccionado no es un JSON válido o está dañado.'
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error: 'La estructura raíz del archivo de copia de seguridad no es válida.'
    };
  }

  if (parsed.app !== 'pwa-fuerza-ios') {
    return {
      ok: false,
      error: 'Este archivo no pertenece a esta aplicación de entrenamientos.'
    };
  }

  if (parsed.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Versión de copia de seguridad no compatible (${String(parsed.schemaVersion)}).`
    };
  }

  if (!isRecord(parsed.data)) {
    return {
      ok: false,
      error: 'El archivo no contiene el bloque "data" con tus entrenamientos.'
    };
  }

  const { exercises, routines, workouts, exerciseLogs, appSettings } = parsed.data;

  if (
    !Array.isArray(exercises) ||
    !Array.isArray(routines) ||
    !Array.isArray(workouts) ||
    !Array.isArray(exerciseLogs)
  ) {
    return {
      ok: false,
      error: 'Faltan colecciones esenciales (ejercicios, rutinas o entrenamientos) en la copia.'
    };
  }

  // Validar ejercicios
  const knownExerciseIds = new Set<string>();
  for (const ex of exercises) {
    if (
      !isRecord(ex) ||
      typeof ex.id !== 'string' ||
      ex.id.trim().length === 0 ||
      typeof ex.name !== 'string' ||
      ex.name.trim().length === 0 ||
      !isValidMuscleGroup(ex.muscleGroup) ||
      !isValidEquipmentType(ex.equipment) ||
      typeof ex.defaultRestSeconds !== 'number' ||
      ex.defaultRestSeconds < 0
    ) {
      return {
        ok: false,
        error: 'Uno o más ejercicios de la copia contienen datos corruptos o incompletos.'
      };
    }
    knownExerciseIds.add(ex.id);
  }

  // Validar rutinas
  for (const routine of routines) {
    if (
      !isRecord(routine) ||
      typeof routine.id !== 'string' ||
      typeof routine.name !== 'string' ||
      !Array.isArray(routine.exercises)
    ) {
      return {
        ok: false,
        error: 'Una o más rutinas de la copia tienen un formato inválido.'
      };
    }
  }

  // Validar entrenamientos y tipos de serie
  for (const workout of workouts) {
    if (
      !isRecord(workout) ||
      typeof workout.id !== 'string' ||
      typeof workout.title !== 'string' ||
      typeof workout.startedAt !== 'number' ||
      typeof workout.finishedAt !== 'number' ||
      workout.finishedAt < workout.startedAt ||
      !Array.isArray(workout.exercises)
    ) {
      return {
        ok: false,
        error: 'Uno o más entrenamientos del historial contienen fechas o estructuras inválidas.'
      };
    }

    for (const block of workout.exercises) {
      if (!isRecord(block) || typeof block.exerciseId !== 'string' || !Array.isArray(block.sets)) {
        return {
          ok: false,
          error: 'Un bloque de ejercicio dentro del historial está dañado.'
        };
      }
      for (const set of block.sets) {
        if (!isRecord(set) || !isValidSetType(set.type) || typeof set.completed !== 'boolean') {
          return {
            ok: false,
            error: 'Una serie registrada contiene un tipo desconocido o corrupto.'
          };
        }
      }
    }
  }

  if (appSettings !== null && appSettings !== undefined && !isRecord(appSettings)) {
    return {
      ok: false,
      error: 'Las preferencias incluidas en la copia de seguridad no tienen un formato válido.'
    };
  }

  return {
    ok: true,
    payload: createBackupPayload({
      exercises: exercises as Exercise[],
      routines: routines as Routine[],
      workouts: workouts as Workout[],
      exerciseLogs: exerciseLogs as ExerciseLogEntry[],
      appSettings: (appSettings as AppSettings | null) ?? null,
      exportedAtIso: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : undefined
    })
  };
}
