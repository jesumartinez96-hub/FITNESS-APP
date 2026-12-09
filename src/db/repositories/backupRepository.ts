import {
  createBackupPayload
} from '../../domain/backupSchema';
import {
  calculateSetVolumeKg,
  estimateSet1RMKg,
  getSetMaxWeightKg,
  isEffectiveSet
} from '../../domain/formulas';
import type {
  AppSettings,
  BackupPayloadV1,
  Exercise,
  ExerciseLogEntry
} from '../../domain/models';
import { db, type HevyLocalPWA_DB } from '../database';
import { INITIAL_EXERCISES_SEED } from '../seedExercises';

function buildDateStamp(ts: number): string {
  const d = new Date(ts);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export interface GeneratedBackupFile {
  filename: string;
  jsonText: string;
  payload: BackupPayloadV1;
}

/**
 * Exporta la totalidad de la base de datos local (ejercicios, rutinas, entrenamientos,
 * registros indexados y preferencias) a un objeto JSON validado y fechado.
 */
export async function buildBackupJsonExport(
  targetDb: HevyLocalPWA_DB = db
): Promise<GeneratedBackupFile> {
  const now = Date.now();

  const payload = await targetDb.transaction(
    'rw',
    [
      targetDb.exercises,
      targetDb.routines,
      targetDb.workouts,
      targetDb.exerciseLogs,
      targetDb.appSettings
    ],
    async () => {
      const currentSettings = (await targetDb.appSettings.get('default')) ?? {
        id: 'default' as const,
        defaultRestSeconds: 90,
        soundEnabled: true,
        wakeLockDefault: true,
        lastBackupAt: null
      };

      const updatedSettings: AppSettings = {
        ...currentSettings,
        lastBackupAt: now
      };
      await targetDb.appSettings.put(updatedSettings);

      const [exercises, routines, workouts, exerciseLogs] = await Promise.all([
        targetDb.exercises.toArray(),
        targetDb.routines.toArray(),
        targetDb.workouts.toArray(),
        targetDb.exerciseLogs.toArray()
      ]);

      return createBackupPayload({
        exercises,
        routines,
        workouts,
        exerciseLogs,
        appSettings: updatedSettings,
        exportedAtIso: new Date(now).toISOString()
      });
    }
  );

  const filename = `fuerza-backup-${buildDateStamp(now)}.json`;
  const jsonText = JSON.stringify(payload, null, 2);

  return {
    filename,
    jsonText,
    payload
  };
}

/**
 * Restaura de forma 100% atómica una copia de seguridad previamente validada.
 * Si ocurriera cualquier fallo durante la escritura, IndexedDB revierte todo sin pérdida.
 */
export async function restoreFromValidatedBackup(
  payload: BackupPayloadV1,
  targetDb: HevyLocalPWA_DB = db
): Promise<void> {
  const now = Date.now();

  await targetDb.transaction(
    'rw',
    [
      targetDb.exercises,
      targetDb.routines,
      targetDb.workouts,
      targetDb.exerciseLogs,
      targetDb.activeWorkout,
      targetDb.appSettings
    ],
    async () => {
      await Promise.all([
        targetDb.exercises.clear(),
        targetDb.routines.clear(),
        targetDb.workouts.clear(),
        targetDb.exerciseLogs.clear(),
        targetDb.activeWorkout.clear()
      ]);

      if (payload.data.exercises.length > 0) {
        await targetDb.exercises.bulkPut(payload.data.exercises);
      }

      // Garantizar que ningún ejercicio del catálogo base quede ausente
      const importedExerciseIds = new Set(
        payload.data.exercises.map((e) => e.id)
      );
      const missingSeedExercises: Exercise[] = INITIAL_EXERCISES_SEED.filter(
        (seed) => !importedExerciseIds.has(seed.id)
      ).map((seed) => ({
        id: seed.id,
        name: seed.name,
        muscleGroup: seed.muscleGroup,
        secondaryMuscles: seed.secondaryMuscles,
        equipment: seed.equipment,
        isCustom: false,
        isArchived: false,
        defaultRestSeconds: seed.defaultRestSeconds,
        notes: '',
        createdAt: now,
        updatedAt: now
      }));

      if (missingSeedExercises.length > 0) {
        await targetDb.exercises.bulkPut(missingSeedExercises);
      }

      if (payload.data.routines.length > 0) {
        await targetDb.routines.bulkPut(payload.data.routines);
      }

      if (payload.data.workouts.length > 0) {
        await targetDb.workouts.bulkPut(payload.data.workouts);
      }

      // Si el backup incluye exerciseLogs los restauramos; si estuviera vacío pero hay workouts, los reconstruimos
      if (payload.data.exerciseLogs.length > 0) {
        await targetDb.exerciseLogs.bulkPut(payload.data.exerciseLogs);
      } else if (payload.data.workouts.length > 0) {
        const rebuiltLogs: ExerciseLogEntry[] = [];
        const sortedWorkouts = [...payload.data.workouts].sort(
          (a, b) => a.finishedAt - b.finishedAt
        );
        for (const w of sortedWorkouts) {
          for (const block of w.exercises) {
            let bestW = 0;
            let best1RM = 0;
            let bestVol = 0;
            let totalVol = 0;
            for (const set of block.sets) {
              if (!isEffectiveSet(set)) continue;
              const sw = getSetMaxWeightKg(set);
              const s1 = estimateSet1RMKg(set);
              const sv = calculateSetVolumeKg(set);
              totalVol += sv;
              if (sw > bestW) bestW = sw;
              if (s1 > best1RM) best1RM = s1;
              if (sv > bestVol) bestVol = sv;
            }
            rebuiltLogs.push({
              id: `${w.id}_${block.id}`,
              workoutId: w.id,
              exerciseId: block.exerciseId,
              performedAt: w.finishedAt,
              notesSnapshot: block.notes,
              sets: block.sets,
              bestWeightKg: bestW,
              bestEstimated1RMKg: best1RM,
              bestSetVolumeKg: bestVol,
              totalEffectiveVolumeKg: Math.round(totalVol * 100) / 100
            });
          }
        }
        if (rebuiltLogs.length > 0) {
          await targetDb.exerciseLogs.bulkPut(rebuiltLogs);
        }
      }

      const restoredSettings: AppSettings = {
        id: 'default',
        defaultRestSeconds: payload.data.appSettings?.defaultRestSeconds ?? 90,
        soundEnabled: payload.data.appSettings?.soundEnabled ?? true,
        wakeLockDefault: payload.data.appSettings?.wakeLockDefault ?? true,
        lastBackupAt: payload.data.appSettings?.lastBackupAt ?? now
      };
      await targetDb.appSettings.put(restoredSettings);
    }
  );
}

export async function updateAppSettings(
  patch: Partial<Omit<AppSettings, 'id'>>,
  targetDb: HevyLocalPWA_DB = db
): Promise<AppSettings> {
  return targetDb.transaction('rw', targetDb.appSettings, async () => {
    const existing = (await targetDb.appSettings.get('default')) ?? {
      id: 'default' as const,
      defaultRestSeconds: 90,
      soundEnabled: true,
      wakeLockDefault: true,
      lastBackupAt: null
    };
    const next: AppSettings = {
      ...existing,
      ...patch,
      id: 'default'
    };
    await targetDb.appSettings.put(next);
    return next;
  });
}
