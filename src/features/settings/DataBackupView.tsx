import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Share2,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload,
  Volume2,
  VolumeX
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { db } from '../../db/database';
import {
  buildBackupJsonExport,
  restoreFromValidatedBackup,
  updateAppSettings
} from '../../db/repositories/backupRepository';
import { parseAndValidateBackupJson } from '../../domain/backupSchema';
import type { BackupPayloadV1 } from '../../domain/models';
import {
  triggerRestFinishedAlert,
  unlockAudioForIOS
} from '../../services/audioAlert';
import type { PersistentStorageStatus } from '../../services/pwaStorage';
import { formatRestSecondsLabel } from '../exercises/ExerciseFormModal';

interface DataBackupViewProps {
  storageStatus: PersistentStorageStatus;
}

const DEFAULT_REST_OPTIONS = [60, 90, 120, 150, 180] as const;

function formatBackupDate(tsOrIso: number | string | null): string {
  if (!tsOrIso) return 'Aún sin exportar';
  const d = new Date(tsOrIso);
  if (Number.isNaN(d.getTime())) return 'Fecha desconocida';
  return d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function canUseNativeFileShare(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const testFile = new File(['{}'], 'backup.json', {
      type: 'application/json'
    });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export const DataBackupView: React.FC<DataBackupViewProps> = ({
  storageStatus
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pendingImport, setPendingImport] = useState<BackupPayloadV1 | null>(
    null
  );
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const settings = useLiveQuery(async () => db.appSettings.get('default'), []);
  const counts = useLiveQuery(
    async () => {
      const allExercises = await db.exercises.toArray();
      const activeExercises = allExercises.filter((e) => !e.isArchived);
      const customExercises = activeExercises.filter((e) => e.isCustom);
      const routinesCount = await db.routines.count();
      const workoutsCount = await db.workouts.count();
      return {
        totalExercises: activeExercises.length,
        customExercises: customExercises.length,
        routinesCount,
        workoutsCount
      };
    },
    [],
    {
      totalExercises: 0,
      customExercises: 0,
      routinesCount: 0,
      workoutsCount: 0
    }
  );

  const supportsFileShare = canUseNativeFileShare();

  const handleDownloadBackup = async () => {
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const { filename, jsonText } = await buildBackupJsonExport();
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);

      setStatusNotice({
        type: 'success',
        text: `Copia de seguridad descargada (${filename}). Guárdala en Archivos o iCloud Drive.`
      });
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No se pudo generar la copia de seguridad.'
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleShareBackupIOS = async () => {
    setStatusNotice(null);
    setIsBusy(true);
    try {
      const { filename, jsonText } = await buildBackupJsonExport();
      const file = new File([jsonText], filename, {
        type: 'application/json'
      });
      await navigator.share({
        title: 'Copia de seguridad Fuerza',
        files: [file]
      });
      setStatusNotice({
        type: 'success',
        text: 'Copia compartida correctamente.'
      });
    } catch (err) {
      // Si el usuario cierra la hoja compartir de iOS (AbortError), no mostrar error
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      setStatusNotice({
        type: 'error',
        text: 'No se pudo abrir el menú Compartir. Usa el botón de descarga directa.'
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setStatusNotice(null);
    try {
      const rawText = await file.text();
      const result = parseAndValidateBackupJson(rawText);
      if (!result.ok) {
        setPendingImport(null);
        setStatusNotice({
          type: 'error',
          text: result.error
        });
        return;
      }

      setPendingImport(result.payload);
    } catch {
      setStatusNotice({
        type: 'error',
        text: 'No se pudo leer el archivo seleccionado.'
      });
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingImport) return;
    setIsBusy(true);
    setStatusNotice(null);
    try {
      await restoreFromValidatedBackup(pendingImport);
      const summary = pendingImport.summary;
      setPendingImport(null);
      setStatusNotice({
        type: 'success',
        text: `Datos restaurados con éxito: ${summary.workoutsCount} entrenamientos y ${summary.routinesCount} rutinas.`
      });
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Error al restaurar la copia. Tus datos previos siguen intactos.'
      });
    } finally {
      setIsBusy(false);
    }
  };

  const soundEnabled = settings?.soundEnabled ?? true;
  const wakeLockDefault = settings?.wakeLockDefault ?? true;
  const defaultRestSeconds = settings?.defaultRestSeconds ?? 90;

  return (
    <section aria-label="Copia de seguridad y ajustes" className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
          Datos y Ajustes
        </h1>
        <p className="text-xs text-zinc-400">
          Copia de seguridad local en JSON y preferencias para tu iPhone
        </p>
      </div>

      {statusNotice && (
        <div
          role="alert"
          data-testid="backup-status-notice"
          className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-sm ${
            statusNotice.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
          }`}
        >
          {statusNotice.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span>{statusNotice.text}</span>
        </div>
      )}

      {/* Cuadro de confirmación previa antes de restaurar copia JSON */}
      {pendingImport && (
        <div
          data-testid="backup-confirm-card"
          className="space-y-3 rounded-2xl border border-amber-500/50 bg-amber-950/30 p-4"
        >
          <div>
            <h2 className="text-base font-bold text-amber-200">
              Confirmar restauración de copia
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-amber-100/80">
              Archivo exportado el{' '}
              <strong>{formatBackupDate(pendingImport.exportedAt)}</strong>. Al
              confirmar, reemplazará el historial actual de este dispositivo por:
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl bg-zinc-950/80 p-2.5">
              <div className="text-zinc-400">Entrenos</div>
              <div className="mt-0.5 text-sm font-bold text-zinc-100">
                {pendingImport.summary.workoutsCount}
              </div>
            </div>
            <div className="rounded-xl bg-zinc-950/80 p-2.5">
              <div className="text-zinc-400">Rutinas</div>
              <div className="mt-0.5 text-sm font-bold text-zinc-100">
                {pendingImport.summary.routinesCount}
              </div>
            </div>
            <div className="rounded-xl bg-zinc-950/80 p-2.5">
              <div className="text-zinc-400">Ej. propios</div>
              <div className="mt-0.5 text-sm font-bold text-zinc-100">
                {pendingImport.summary.customExercisesCount}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPendingImport(null)}
              className="min-h-11 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-200"
            >
              Cancelar
            </button>
            <button
              type="button"
              data-testid="btn-confirm-restore"
              disabled={isBusy}
              onClick={() => void handleConfirmRestore()}
              className="min-h-11 flex-1 rounded-xl bg-amber-500 px-3 text-sm font-bold text-zinc-950 active:bg-amber-400 disabled:opacity-50"
            >
              {isBusy ? 'Restaurando...' : 'Restaurar datos'}
            </button>
          </div>
        </div>
      )}

      {/* Bloque 1: Copia de seguridad JSON */}
      <article className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-zinc-100">
              Copia de seguridad (.json)
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Última copia: {formatBackupDate(settings?.lastBackupAt ?? null)}
            </p>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-zinc-400">
          Tus datos viven exclusivamente en este iPhone. Descarga una copia
          periódicamente en la app «Archivos» (iCloud Drive) para conservar tu
          historial siempre seguro o llevarlo a otro teléfono.
        </p>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            data-testid="btn-export-backup"
            disabled={isBusy}
            onClick={() => void handleDownloadBackup()}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-base font-bold text-white shadow-lg shadow-blue-600/20 active:bg-blue-700 disabled:opacity-50"
          >
            <Download className="h-5 w-5 shrink-0" />
            <span>Exportar copia (.json)</span>
          </button>

          {supportsFileShare && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleShareBackupIOS()}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 text-sm font-semibold text-blue-300"
            >
              <Share2 className="h-4 w-4 shrink-0" />
              <span>Compartir copia (Archivos / AirDrop)</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            data-testid="backup-file-input"
            onChange={(e) => void handleFileSelected(e)}
            className="hidden"
          />

          <button
            type="button"
            data-testid="btn-trigger-import"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-base font-semibold text-zinc-200 active:bg-zinc-800 disabled:opacity-50"
          >
            <Upload className="h-5 w-5 shrink-0 text-zinc-400" />
            <span>Importar copia (.json)</span>
          </button>
        </div>
      </article>

      {/* Bloque 2: Preferencias de entrenamiento para el gimnasio */}
      <article className="space-y-3.5 rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-4">
        <h2 className="text-base font-bold text-zinc-100">
          Preferencias en el gimnasio
        </h2>

        {/* Sonido del temporizador */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-zinc-200">
              Aviso sonoro de descanso
            </div>
            <div className="text-xs text-zinc-400">
              Doble tono limpio al terminar la cuenta atrás
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                unlockAudioForIOS();
                triggerRestFinishedAlert(true);
              }}
              className="min-h-11 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-300 active:bg-zinc-800"
            >
              Probar
            </button>
            <button
              type="button"
              onClick={() =>
                void updateAppSettings({ soundEnabled: !soundEnabled })
              }
              className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                soundEnabled
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-zinc-700 bg-zinc-950 text-zinc-400'
              }`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-4 w-4" />
                  <span>Activo</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4" />
                  <span>Silencio</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Pantalla encendida por defecto */}
        <div className="flex items-center justify-between gap-2 border-t border-zinc-800 pt-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-zinc-200">
              Mantener pantalla encendida
            </div>
            <div className="text-xs text-zinc-400">
              Evita que el iPhone se bloquee durante el entreno
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              void updateAppSettings({ wakeLockDefault: !wakeLockDefault })
            }
            className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
              wakeLockDefault
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                : 'border-zinc-700 bg-zinc-950 text-zinc-400'
            }`}
          >
            <Sun className="h-4 w-4" />
            <span>{wakeLockDefault ? 'Sí, por defecto' : 'Desactivado'}</span>
          </button>
        </div>

        {/* Descanso general por defecto */}
        <div className="border-t border-zinc-800 pt-3">
          <label
            htmlFor="settings-default-rest"
            className="mb-1.5 block text-sm font-semibold text-zinc-200"
          >
            Descanso manual rápido por defecto
          </label>
          <select
            id="settings-default-rest"
            value={defaultRestSeconds}
            onChange={(e) =>
              void updateAppSettings({
                defaultRestSeconds: Number(e.target.value) || 90
              })
            }
            className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base text-zinc-100"
          >
            {DEFAULT_REST_OPTIONS.map((secs) => (
              <option key={secs} value={secs}>
                {formatRestSecondsLabel(secs)}
              </option>
            ))}
          </select>
        </div>
      </article>

      {/* Bloque 3: Salud de almacenamiento local e instalación iOS */}
      <article className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-100">
              Almacenamiento 100% local
            </h2>
            <p className="text-xs text-zinc-400">
              Sin suscripciones · Sin límites · Sin conexión necesaria
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <div className="text-xs text-zinc-400">Entrenamientos</div>
            <div
              data-testid="settings-workouts-count"
              className="mt-0.5 text-lg font-bold tabular-nums text-emerald-400"
            >
              {counts.workoutsCount}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <div className="text-xs text-zinc-400">Rutinas</div>
            <div
              data-testid="settings-routines-count"
              className="mt-0.5 text-lg font-bold tabular-nums text-blue-400"
            >
              {counts.routinesCount}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <div className="text-xs text-zinc-400">Ejercicios activos</div>
            <div className="mt-0.5 text-lg font-bold tabular-nums text-zinc-100">
              {counts.totalExercises}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <div className="text-xs text-zinc-400">Ejercicios propios</div>
            <div className="mt-0.5 text-lg font-bold tabular-nums text-zinc-100">
              {counts.customExercises}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 text-xs leading-relaxed text-zinc-400">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-zinc-200">
            <Smartphone className="h-4 w-4 text-blue-400" />
            <span>Instalación en pantalla de inicio (iPhone)</span>
          </div>
          <p>
            Abre tu enlace en <strong>Safari</strong>, pulsa el botón{' '}
            <strong>Compartir</strong> y elige{' '}
            <strong>«Añadir a pantalla de inicio»</strong> para usarla a pantalla
            completa y blindar tus datos locales (
            {storageStatus.persisted ? 'persistencia activa' : 'modo local activo'}
            ).
          </p>
        </div>

        <p className="pt-1 text-[11px] leading-relaxed text-zinc-500">
          Ilustraciones anatómicas de ejercicios derivadas de Everkinetic /
          open-exercise-muscles (CC BY-SA 4.0), open-exercise-illustrations (CC0) y mapa muscular basado en
          react-body-highlighter (MIT), almacenadas 100 % en local.
        </p>
      </article>
    </section>
  );
};
