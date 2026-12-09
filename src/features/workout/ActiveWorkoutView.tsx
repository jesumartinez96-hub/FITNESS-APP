import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Plus,
  Sun,
  Timer,
  Trash2
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { db } from '../../db/database';
import {
  createWorkoutBlockForExercise,
  discardActiveWorkout,
  finishActiveWorkout,
  getLatestLogsByExerciseIds,
  saveActiveWorkout
} from '../../db/repositories/workoutRepository';
import { calculateWorkoutTotals, formatWeightKg } from '../../domain/formulas';
import type {
  ActiveRestTimer,
  ActiveWorkoutState,
  Exercise,
  ExerciseLogEntry,
  PerformedSet,
  Workout,
  WorkoutExerciseBlock
} from '../../domain/models';
import { createEmptyPerformedSet } from '../../domain/setFactories';
import { unlockAudioForIOS } from '../../services/audioAlert';
import { syncScreenWakeLock } from '../../services/wakeLock';
import { formatRestSecondsLabel } from '../exercises/ExerciseFormModal';
import { ExercisePickerModal } from '../exercises/ExercisePickerModal';
import { formatClockMMSS, RestTimerBar } from './RestTimerBar';
import { SetRowEditor } from './SetRowEditor';

interface ActiveWorkoutViewProps {
  activeWorkout: ActiveWorkoutState;
  onWorkoutFinished: (completedWorkout: Workout) => void;
}

const QUICK_REST_OPTIONS = [60, 90, 120, 150, 180] as const;

export const ActiveWorkoutView: React.FC<ActiveWorkoutViewProps> = ({
  activeWorkout,
  onWorkoutFinished
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [editingRestBlockId, setEditingRestBlockId] = useState<string | null>(null);
  const [previousLogsMap, setPreviousLogsMap] = useState<
    Record<string, ExerciseLogEntry | undefined>
  >({});

  const settings = useLiveQuery(async () => db.appSettings.get('default'), []);
  const allExercises = useLiveQuery(async () => db.exercises.toArray(), [], []);

  const exercisesById = useMemo(() => {
    return new Map(allExercises.map((ex) => [ex.id, ex]));
  }, [allExercises]);

  // Cronómetro de sesión basado en timestamp real (Date.now() - startedAt)
  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const id = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  // Sincronizar Screen Wake Lock con la preferencia del entrenamiento activo (Decisión 4A)
  useEffect(() => {
    void syncScreenWakeLock(activeWorkout.wakeLockEnabled);
    return () => {
      void syncScreenWakeLock(false);
    };
  }, [activeWorkout.wakeLockEnabled]);

  // Cargar referencia "Anterior" para todos los ejercicios presentes en la sesión
  const exerciseIdsKey = useMemo(
    () =>
      [...new Set(activeWorkout.exercises.map((b) => b.exerciseId))]
        .sort()
        .join('|'),
    [activeWorkout.exercises]
  );

  useEffect(() => {
    let mounted = true;
    const ids = exerciseIdsKey ? exerciseIdsKey.split('|') : [];
    if (ids.length === 0) {
      setPreviousLogsMap({});
      return;
    }

    void getLatestLogsByExerciseIds(ids).then((logsMap) => {
      if (mounted) {
        setPreviousLogsMap(logsMap);
      }
    });

    return () => {
      mounted = false;
    };
  }, [exerciseIdsKey]);

  const persistPatch = useCallback(
    async (patch: Partial<ActiveWorkoutState>) => {
      await saveActiveWorkout({
        ...activeWorkout,
        ...patch
      });
    },
    [activeWorkout]
  );

  const startRestTimer = useCallback(
    (durationSeconds: number, exerciseId: string): ActiveRestTimer => {
      const safeDuration = Math.max(15, Math.round(durationSeconds || 90));
      return {
        isRunning: true,
        durationSeconds: safeDuration,
        targetEndTimeMs: Date.now() + safeDuration * 1000,
        exerciseId,
        alertTriggered: false
      };
    },
    []
  );

  const handleUpdateSet = async (
    blockId: string,
    exerciseId: string,
    restSeconds: number,
    setIdx: number,
    updatedSet: PerformedSet,
    justCompleted: boolean
  ) => {
    unlockAudioForIOS();
    setNoticeMsg(null);

    const nextBlocks = activeWorkout.exercises.map((b) => {
      if (b.id !== blockId) return b;
      const nextSets = b.sets.map((s, idx) => (idx === setIdx ? updatedSet : s));
      return { ...b, sets: nextSets };
    });

    // Auto-iniciar temporizador de descanso al marcar ✓ (Decisión 4A)
    const nextTimer = justCompleted
      ? startRestTimer(restSeconds, exerciseId)
      : activeWorkout.restTimer;

    await persistPatch({
      exercises: nextBlocks,
      restTimer: nextTimer
    });
  };

  const handleAddSet = async (block: WorkoutExerciseBlock) => {
    const lastSet = block.sets[block.sets.length - 1];
    // Si la última serie era calentamiento y es la única, la siguiente pasa a normal
    const nextType =
      lastSet && lastSet.type !== 'warmup' ? lastSet.type : 'normal';
    const created = createEmptyPerformedSet(nextType);

    // Pre-cargar el mismo peso de la serie anterior completada del bloque si aplica
    if (
      lastSet &&
      lastSet.type !== 'warmup' &&
      lastSet.weightKg !== null &&
      created.type !== 'dropset'
    ) {
      created.weightKg = lastSet.weightKg;
    }

    const nextBlocks = activeWorkout.exercises.map((b) =>
      b.id === block.id ? { ...b, sets: [...b.sets, created] } : b
    );
    await persistPatch({ exercises: nextBlocks });
  };

  const handleDeleteSet = async (blockId: string, setIdx: number) => {
    const nextBlocks = activeWorkout.exercises.map((b) => {
      if (b.id !== blockId || b.sets.length <= 1) return b;
      return {
        ...b,
        sets: b.sets.filter((_, idx) => idx !== setIdx)
      };
    });
    await persistPatch({ exercises: nextBlocks });
  };

  const handleRemoveExerciseBlock = async (blockId: string) => {
    const nextBlocks = activeWorkout.exercises.filter((b) => b.id !== blockId);
    await persistPatch({ exercises: nextBlocks });
  };

  const handleAddSelectedExercises = async (selected: Exercise[]) => {
    const logsMap = await getLatestLogsByExerciseIds(selected.map((e) => e.id));
    const newBlocks = selected.map((ex) =>
      createWorkoutBlockForExercise(ex, logsMap[ex.id])
    );
    await persistPatch({
      exercises: [...activeWorkout.exercises, ...newBlocks]
    });
  };

  const handleAdjustRestTimer = useCallback(
    async (deltaSeconds: number) => {
      if (!activeWorkout.restTimer) return;
      unlockAudioForIOS();
      const now = Date.now();
      const currentRemainingMs = Math.max(
        0,
        activeWorkout.restTimer.targetEndTimeMs - now
      );
      const nextRemainingMs = Math.max(0, currentRemainingMs + deltaSeconds * 1000);
      const nextDuration = Math.max(
        15,
        activeWorkout.restTimer.durationSeconds +
          (deltaSeconds > 0 ? deltaSeconds : 0)
      );

      await persistPatch({
        restTimer: {
          ...activeWorkout.restTimer,
          durationSeconds: nextDuration,
          targetEndTimeMs: now + nextRemainingMs,
          alertTriggered: nextRemainingMs <= 0
        }
      });
    },
    [activeWorkout.restTimer, persistPatch]
  );

  const handleMarkAlertTriggered = useCallback(async () => {
    if (!activeWorkout.restTimer || activeWorkout.restTimer.alertTriggered) {
      return;
    }
    await persistPatch({
      restTimer: {
        ...activeWorkout.restTimer,
        alertTriggered: true
      }
    });
  }, [activeWorkout.restTimer, persistPatch]);

  const handleFinish = async () => {
    setNoticeMsg(null);
    setIsFinishing(true);
    try {
      const completed = await finishActiveWorkout();
      onWorkoutFinished(completed);
    } catch (err) {
      setNoticeMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo finalizar el entrenamiento.'
      );
    } finally {
      setIsFinishing(false);
    }
  };

  const handleDiscard = async () => {
    if (!confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    await discardActiveWorkout();
  };

  const elapsedSeconds = Math.max(
    0,
    Math.floor((nowMs - activeWorkout.startedAt) / 1000)
  );
  const liveTotals = useMemo(
    () => calculateWorkoutTotals(activeWorkout.exercises),
    [activeWorkout.exercises]
  );

  return (
    <section
      aria-label="Entrenamiento activo"
      className={`space-y-4 ${activeWorkout.restTimer ? 'pb-24' : ''}`}
    >
      {/* Barra de mando superior del entrenamiento activo */}
      <div className="rounded-2xl border border-blue-500/30 bg-zinc-900/95 p-3.5 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            aria-label="Título del entrenamiento"
            value={activeWorkout.title}
            onChange={(e) => void persistPatch({ title: e.target.value })}
            className="h-11 min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-2 text-lg font-bold text-zinc-100 focus:border-zinc-700 focus:bg-zinc-950 focus:outline-none"
          />

          <button
            type="button"
            data-testid="btn-finish-workout"
            disabled={isFinishing}
            onClick={() => void handleFinish()}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-zinc-950 shadow-md shadow-emerald-500/20 active:bg-emerald-400 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4 stroke-[2.5]" />
            <span>{isFinishing ? 'Guardando...' : 'Finalizar'}</span>
          </button>
        </div>

        {/* Métricas en vivo + Wake Lock + Temporizador manual */}
        <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-zinc-800 pt-2.5 text-center">
          <div className="rounded-xl bg-zinc-950/70 px-2 py-1.5">
            <div className="text-[11px] text-zinc-400">Duración</div>
            <div
              data-testid="workout-elapsed-timer"
              className="text-sm font-bold tabular-nums text-blue-400"
            >
              {formatClockMMSS(elapsedSeconds)}
            </div>
          </div>
          <div className="rounded-xl bg-zinc-950/70 px-2 py-1.5">
            <div className="text-[11px] text-zinc-400">Volumen efec.</div>
            <div
              data-testid="workout-live-volume"
              className="text-sm font-bold tabular-nums text-zinc-100"
            >
              {formatWeightKg(liveTotals.totalVolumeKg)} kg
            </div>
          </div>
          <div className="rounded-xl bg-zinc-950/70 px-2 py-1.5">
            <div className="text-[11px] text-zinc-400">Series efec.</div>
            <div
              data-testid="workout-live-sets"
              className="text-sm font-bold tabular-nums text-zinc-100"
            >
              {liveTotals.effectiveSetsCount}
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="btn-toggle-wakelock"
            onClick={() =>
              void persistPatch({
                wakeLockEnabled: !activeWorkout.wakeLockEnabled
              })
            }
            className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
              activeWorkout.wakeLockEnabled
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                : 'border-zinc-800 bg-zinc-950 text-zinc-400'
            }`}
          >
            <Sun className="h-4 w-4 shrink-0" />
            <span>
              {activeWorkout.wakeLockEnabled
                ? 'Pantalla activa: Sí'
                : 'Pantalla activa: No'}
            </span>
          </button>

          <button
            type="button"
            data-testid="btn-manual-rest"
            onClick={() => {
              unlockAudioForIOS();
              const secs = settings?.defaultRestSeconds ?? 90;
              void persistPatch({
                restTimer: startRestTimer(secs, 'manual')
              });
            }}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 active:bg-zinc-800"
          >
            <Timer className="h-4 w-4 text-blue-400" />
            <span>Descanso</span>
          </button>
        </div>
      </div>

      {noticeMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{noticeMsg}</span>
        </div>
      )}

      {/* Bloques de ejercicios del entrenamiento activo */}
      {activeWorkout.exercises.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/50 p-6 text-center">
          <p className="text-base font-semibold text-zinc-200">
            Añade tu primer ejercicio para empezar
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Cada serie que registres se guarda al instante en tu iPhone.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeWorkout.exercises.map((block, blockIdx) => {
            const exercise = exercisesById.get(block.exerciseId);
            const previousLog = previousLogsMap[block.exerciseId];
            const isEditingRest = editingRestBlockId === block.id;
            let runningNormalCount = 0;

            return (
              <article
                key={block.id}
                data-testid={`workout-block-${blockIdx}`}
                className="rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-3"
              >
                {/* Cabecera del ejercicio */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-bold text-blue-400">
                      {exercise?.name ?? 'Ejercicio'}
                    </h2>
                    <div className="mt-0.5 text-xs text-zinc-400">
                      {exercise?.muscleGroup ?? ''} · {exercise?.equipment ?? ''}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingRestBlockId(isEditingRest ? null : block.id)
                      }
                      aria-label="Cambiar descanso del ejercicio"
                      className="flex min-h-11 items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 text-xs font-semibold text-blue-300"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>{formatRestSecondsLabel(block.restSeconds)}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleRemoveExerciseBlock(block.id)}
                      aria-label={`Quitar ${exercise?.name ?? 'ejercicio'} del entreno`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-500 active:bg-zinc-800 active:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Selector desplegable rápido de tiempo de descanso para este ejercicio */}
                {isEditingRest && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 p-2">
                    {QUICK_REST_OPTIONS.map((secs) => (
                      <button
                        key={secs}
                        type="button"
                        onClick={() => {
                          const nextBlocks = activeWorkout.exercises.map((b) =>
                            b.id === block.id ? { ...b, restSeconds: secs } : b
                          );
                          void persistPatch({ exercises: nextBlocks });
                          setEditingRestBlockId(null);
                        }}
                        className={`min-h-11 flex-1 rounded-lg border px-2 text-xs font-semibold ${
                          block.restSeconds === secs
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-300'
                        }`}
                      >
                        {formatRestSecondsLabel(secs)}
                      </button>
                    ))}
                  </div>
                )}

                {/* Notas del ejercicio visibles y editables durante el entreno */}
                <div className="mt-2.5 relative">
                  <FileText className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-zinc-500" />
                  <input
                    type="text"
                    value={block.notes}
                    onChange={(e) => {
                      const nextNotes = e.target.value;
                      const nextBlocks = activeWorkout.exercises.map((b) =>
                        b.id === block.id ? { ...b, notes: nextNotes } : b
                      );
                      void persistPatch({ exercises: nextBlocks });
                    }}
                    placeholder="Añadir nota del ejercicio..."
                    aria-label={`Notas para ${exercise?.name ?? 'ejercicio'}`}
                    className="h-11 w-full rounded-xl border border-zinc-800/80 bg-zinc-950/60 pr-3 pl-9 text-base text-zinc-200 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Encabezado de columnas estilo Hevy */}
                <div className="mt-3 mb-1.5 flex items-center gap-1.5 px-2 text-[11px] font-semibold tracking-wide text-zinc-500 uppercase">
                  <span className="w-11 shrink-0 text-center">Serie</span>
                  <span className="min-w-0 flex-1 text-center">Anterior</span>
                  <span className="w-16 shrink-0 text-center">kg</span>
                  <span className="w-14 shrink-0 text-center">Reps</span>
                  <span className="w-11 shrink-0 text-center">✓</span>
                </div>

                {/* Filas de series */}
                <div className="space-y-2">
                  {block.sets.map((set, setIdx) => {
                    if (set.type !== 'warmup') {
                      runningNormalCount += 1;
                    }
                    const orderNum =
                      set.type === 'warmup' ? 0 : runningNormalCount;

                    return (
                      <SetRowEditor
                        key={set.id}
                        set={set}
                        setIndex={setIdx}
                        normalOrderNumber={orderNum}
                        previousSet={previousLog?.sets[setIdx]}
                        canDelete={block.sets.length > 1}
                        onValidationNotice={setNoticeMsg}
                        onUpdateSet={(updated, justCompleted) =>
                          void handleUpdateSet(
                            block.id,
                            block.exerciseId,
                            block.restSeconds,
                            setIdx,
                            updated,
                            justCompleted
                          )
                        }
                        onDeleteSet={() =>
                          void handleDeleteSet(block.id, setIdx)
                        }
                      />
                    );
                  })}
                </div>

                {/* Botón + Añadir serie a una mano */}
                <button
                  type="button"
                  data-testid={`block-${blockIdx}-add-set`}
                  onClick={() => void handleAddSet(block)}
                  className="mt-2.5 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/70 text-sm font-semibold text-zinc-300 active:bg-zinc-800"
                >
                  <Plus className="h-4 w-4" />
                  <span>Añadir serie</span>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Acciones inferiores del entrenamiento */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          data-testid="btn-add-workout-exercise"
          onClick={() => setPickerOpen(true)}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-base font-semibold text-white shadow-lg shadow-blue-600/20 active:bg-blue-700"
        >
          <Plus className="h-5 w-5" />
          <span>Añadir ejercicio</span>
        </button>

        <button
          type="button"
          data-testid="btn-discard-workout"
          onClick={() => void handleDiscard()}
          className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold ${
            confirmDiscard
              ? 'border-rose-500 bg-rose-600 text-white'
              : 'border-rose-500/25 bg-rose-500/10 text-rose-300 active:bg-rose-500/20'
          }`}
        >
          <Trash2 className="h-4 w-4" />
          <span>
            {confirmDiscard
              ? 'Pulsa otra vez para descartar el entreno'
              : 'Descartar entrenamiento'}
          </span>
        </button>
      </div>

      {/* Barra flotante inferior de descanso (fija encima de la barra de navegación) */}
      {activeWorkout.restTimer && (
        <div
          className="fixed inset-x-0 z-40 mx-auto max-w-lg px-3"
          style={{
            bottom: 'calc(4.35rem + env(safe-area-inset-bottom, 0px))'
          }}
        >
          <RestTimerBar
            timer={activeWorkout.restTimer}
            soundEnabled={settings?.soundEnabled ?? true}
            onAdjustSeconds={(delta) => void handleAdjustRestTimer(delta)}
            onDismiss={() => void persistPatch({ restTimer: null })}
            onMarkAlertTriggered={() => void handleMarkAlertTriggered()}
          />
        </div>
      )}

      <ExercisePickerModal
        isOpen={pickerOpen}
        title="Añadir al entrenamiento"
        onClose={() => setPickerOpen(false)}
        onConfirmSelection={(selected) =>
          void handleAddSelectedExercises(selected)
        }
      />
    </section>
  );
};
