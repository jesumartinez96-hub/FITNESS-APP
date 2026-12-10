import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Plus,
  RefreshCw,
  StickyNote,
  Sun,
  Timer,
  Trash2
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../../db/database';
import { updateRoutineFromWorkout } from '../../db/repositories/routineRepository';
import {
  createWorkoutBlockForExercise,
  discardActiveWorkout,
  finishActiveWorkout,
  getLatestLogsByExerciseIds,
  getLatestRoutineWorkoutSessionNotes,
  getPRBaselinesByExerciseIds,
  saveActiveWorkout
} from '../../db/repositories/workoutRepository';
import { calculateWorkoutTotals, formatWeightKg } from '../../domain/formulas';
import type {
  ActiveRestTimer,
  ActiveWorkoutState,
  Exercise,
  ExerciseLogEntry,
  ExercisePRBaseline,
  PRBadgeType,
  PerformedSet,
  Workout,
  WorkoutExerciseBlock
} from '../../domain/models';
import { evaluateSessionSetsPRs } from '../../domain/prDetector';
import {
  hasRoutineDivergence,
  reorderWorkoutExercises,
  replaceExerciseInWorkoutBlock
} from '../../domain/routineSync';
import { createEmptyPerformedSet } from '../../domain/setFactories';
import { unlockAudioForIOS } from '../../services/audioAlert';
import { syncScreenWakeLock } from '../../services/wakeLock';
import {
  formatRestSecondsLabel,
  ExerciseFormModal
} from '../exercises/ExerciseFormModal';
import { ExerciseIllustration } from '../exercises/ExerciseIllustration';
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
  // Estado local optimista sincronizado con cola FIFO hacia IndexedDB para eliminar cualquier condición de carrera en toques rápidos
  const [workoutState, setWorkoutState] =
    useState<ActiveWorkoutState>(activeWorkout);
  const latestWorkoutRef = useRef<ActiveWorkoutState>(activeWorkout);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    // Si cambia la sesión activa (nuevo startedAt), resincronizar inmediatamente desde IndexedDB
    if (activeWorkout.startedAt !== latestWorkoutRef.current.startedAt) {
      latestWorkoutRef.current = activeWorkout;
      setWorkoutState(activeWorkout);
    }
  }, [activeWorkout]);

  const applyWorkoutUpdate = useCallback(
    (updater: (prev: ActiveWorkoutState) => ActiveWorkoutState) => {
      const next = updater(latestWorkoutRef.current);
      latestWorkoutRef.current = next;
      setWorkoutState(next);

      writeQueueRef.current = writeQueueRef.current
        .then(() => saveActiveWorkout(next))
        .catch(() => {
          // Mantener viva la cola ante cualquier eventualidad
        });
    },
    []
  );

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [replacingBlockId, setReplacingBlockId] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isUpdatingRoutine, setIsUpdatingRoutine] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [editingRestBlockId, setEditingRestBlockId] = useState<string | null>(
    null
  );
  const [deleteSetsBlockId, setDeleteSetsBlockId] = useState<string | null>(
    null
  );
  const [confirmRemoveBlockId, setConfirmRemoveBlockId] = useState<string | null>(
    null
  );
  const [inspectingExercise, setInspectingExercise] = useState<Exercise | null>(
    null
  );
  const [previousLogsMap, setPreviousLogsMap] = useState<
    Record<string, ExerciseLogEntry | undefined>
  >({});
  const [prBaselinesMap, setPrBaselinesMap] = useState<
    Record<string, ExercisePRBaseline>
  >({});

  const settings = useLiveQuery(async () => db.appSettings.get('default'), []);
  const allExercises = useLiveQuery(async () => db.exercises.toArray(), [], []);
  const linkedRoutine = useLiveQuery(
    async () =>
      workoutState.routineId
        ? db.routines.get(workoutState.routineId)
        : undefined,
    [workoutState.routineId]
  );
  const routinePrevExerciseNotes = useLiveQuery<
    Record<string, string>,
    Record<string, string>
  >(
    async () =>
      workoutState.routineId
        ? getLatestRoutineWorkoutSessionNotes(workoutState.routineId)
        : {},
    [workoutState.routineId],
    {}
  );

  const exercisesById = useMemo(() => {
    return new Map(allExercises.map((ex) => [ex.id, ex]));
  }, [allExercises]);

  const hasLiveRoutineChanges = useMemo(() => {
    if (!linkedRoutine) return false;
    return hasRoutineDivergence(
      linkedRoutine,
      workoutState.exercises,
      workoutState.title,
      exercisesById
    );
  }, [linkedRoutine, workoutState.exercises, workoutState.title, exercisesById]);

  const replacingBlock = useMemo(
    () =>
      replacingBlockId
        ? workoutState.exercises.find((b) => b.id === replacingBlockId) ?? null
        : null,
    [replacingBlockId, workoutState.exercises]
  );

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
    void syncScreenWakeLock(workoutState.wakeLockEnabled);
    return () => {
      void syncScreenWakeLock(false);
    };
  }, [workoutState.wakeLockEnabled]);

  // Cargar referencia "Anterior" y línea base de PRs para todos los ejercicios en la sesión
  const exerciseIdsKey = useMemo(
    () =>
      [...new Set(workoutState.exercises.map((b) => b.exerciseId))]
        .sort()
        .join('|'),
    [workoutState.exercises]
  );

  useEffect(() => {
    let mounted = true;
    const ids = exerciseIdsKey ? exerciseIdsKey.split('|') : [];
    if (ids.length === 0) {
      setPreviousLogsMap({});
      setPrBaselinesMap({});
      return;
    }

    void Promise.all([
      getLatestLogsByExerciseIds(ids),
      getPRBaselinesByExerciseIds(ids)
    ]).then(([logsMap, baselines]) => {
      if (mounted) {
        setPreviousLogsMap(logsMap);
        setPrBaselinesMap(baselines);
      }
    });

    return () => {
      mounted = false;
    };
  }, [exerciseIdsKey]);

  const livePRsBySetId = useMemo(() => {
    const map = new Map<string, PRBadgeType[]>();
    const runningBaselines = new Map<string, ExercisePRBaseline>();

    for (const block of workoutState.exercises) {
      const initialBaseline = runningBaselines.get(block.exerciseId) ??
        prBaselinesMap[block.exerciseId] ?? {
          hasPriorHistory: false,
          maxWeightKg: 0,
          max1RMKg: 0,
          maxSetVolumeKg: 0
        };

      const evaluated = evaluateSessionSetsPRs(block.sets, initialBaseline);
      runningBaselines.set(block.exerciseId, evaluated.updatedBaseline);

      for (const s of evaluated.annotatedSets) {
        if (s.achievedPRs && s.achievedPRs.length > 0) {
          map.set(s.id, s.achievedPRs);
        }
      }
    }

    return map;
  }, [workoutState.exercises, prBaselinesMap]);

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

  const handleUpdateSet = (
    blockId: string,
    exerciseId: string,
    restSeconds: number,
    setIdx: number,
    setUpdater: (current: PerformedSet) => PerformedSet,
    wantsRestTimer: boolean
  ) => {
    unlockAudioForIOS();
    setNoticeMsg(null);

    applyWorkoutUpdate((prev) => {
      let didCompleteNow = false;
      const nextBlocks = prev.exercises.map((b) => {
        if (b.id !== blockId) return b;
        const nextSets = b.sets.map((s, idx) => {
          if (idx !== setIdx) return s;
          const updated = setUpdater(s);
          if (!s.completed && updated.completed) {
            didCompleteNow = true;
          }
          return updated;
        });
        return { ...b, sets: nextSets };
      });

      const nextTimer =
        wantsRestTimer && didCompleteNow
          ? startRestTimer(restSeconds, exerciseId)
          : prev.restTimer;

      return {
        ...prev,
        exercises: nextBlocks,
        restTimer: nextTimer
      };
    });
  };

  const handleAddSet = (blockId: string) => {
    applyWorkoutUpdate((prev) => ({
      ...prev,
      exercises: prev.exercises.map((b) => {
        if (b.id !== blockId) return b;
        const lastSet = b.sets[b.sets.length - 1];
        const nextType =
          lastSet && lastSet.type !== 'warmup' ? lastSet.type : 'normal';
        const created = createEmptyPerformedSet(nextType);

        if (
          lastSet &&
          lastSet.type !== 'warmup' &&
          lastSet.weightKg !== null &&
          created.type !== 'dropset'
        ) {
          created.weightKg = lastSet.weightKg;
        }
        return { ...b, sets: [...b.sets, created] };
      })
    }));
  };

  const handleDeleteSet = (blockId: string, setIdx: number) => {
    applyWorkoutUpdate((prev) => ({
      ...prev,
      exercises: prev.exercises.map((b) => {
        if (b.id !== blockId) return b;
        return {
          ...b,
          sets: b.sets.filter((_, idx) => idx !== setIdx)
        };
      })
    }));
  };

  const handleRemoveExerciseBlock = (blockId: string) => {
    if (confirmRemoveBlockId !== blockId) {
      setConfirmRemoveBlockId(blockId);
      return;
    }
    setConfirmRemoveBlockId(null);
    if (deleteSetsBlockId === blockId) {
      setDeleteSetsBlockId(null);
    }
    applyWorkoutUpdate((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((b) => b.id !== blockId)
    }));
  };

  const handleUnlinkRoutine = () => {
    setSuccessMsg(null);
    applyWorkoutUpdate((prev) => ({
      ...prev,
      routineId: null
    }));
    setNoticeMsg(
      'Rutina desvinculada de esta sesión. Continúas en entrenamiento libre.'
    );
  };

  const handleMoveExerciseBlock = (fromIndex: number, toIndex: number) => {
    setSuccessMsg(null);
    setNoticeMsg(null);
    applyWorkoutUpdate((prev) => ({
      ...prev,
      exercises: reorderWorkoutExercises(prev.exercises, fromIndex, toIndex)
    }));
  };

  const handleReplaceExercise = async (blockId: string, newExercise: Exercise) => {
    setSuccessMsg(null);
    setNoticeMsg(null);
    const logsMap = await getLatestLogsByExerciseIds([newExercise.id]);
    applyWorkoutUpdate((prev) => ({
      ...prev,
      exercises: prev.exercises.map((b) =>
        b.id === blockId
          ? replaceExerciseInWorkoutBlock(b, newExercise, logsMap[newExercise.id])
          : b
      )
    }));
    if (editingRestBlockId === blockId) setEditingRestBlockId(null);
    if (deleteSetsBlockId === blockId) setDeleteSetsBlockId(null);
    if (confirmRemoveBlockId === blockId) setConfirmRemoveBlockId(null);
    setReplacingBlockId(null);
  };

  const handleUpdateOriginalRoutineLive = async () => {
    const routineId = latestWorkoutRef.current.routineId;
    if (!routineId) return;
    setNoticeMsg(null);
    setSuccessMsg(null);
    setIsUpdatingRoutine(true);
    try {
      await writeQueueRef.current;
      const current = latestWorkoutRef.current;
      const updated = await updateRoutineFromWorkout(routineId, {
        title: current.title,
        exercises: current.exercises
      });
      setSuccessMsg(
        `Rutina «${updated.name}» actualizada permanentemente con tus cambios.`
      );
    } catch (err) {
      setNoticeMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar la rutina original.'
      );
    } finally {
      setIsUpdatingRoutine(false);
    }
  };

  const handleAddSelectedExercises = async (selected: Exercise[]) => {
    setSuccessMsg(null);
    const logsMap = await getLatestLogsByExerciseIds(selected.map((e) => e.id));
    const newBlocks: WorkoutExerciseBlock[] = selected.map((ex) =>
      createWorkoutBlockForExercise(ex, logsMap[ex.id])
    );
    applyWorkoutUpdate((prev) => ({
      ...prev,
      exercises: [...prev.exercises, ...newBlocks]
    }));
  };

  const handleAdjustRestTimer = useCallback(
    (deltaSeconds: number) => {
      unlockAudioForIOS();
      applyWorkoutUpdate((prev) => {
        if (!prev.restTimer) return prev;
        const now = Date.now();
        const currentRemainingMs = Math.max(
          0,
          prev.restTimer.targetEndTimeMs - now
        );
        const nextRemainingMs = Math.max(
          0,
          currentRemainingMs + deltaSeconds * 1000
        );
        const nextDuration = Math.max(
          15,
          prev.restTimer.durationSeconds +
            (deltaSeconds > 0 ? deltaSeconds : 0)
        );

        return {
          ...prev,
          restTimer: {
            ...prev.restTimer,
            durationSeconds: nextDuration,
            targetEndTimeMs: now + nextRemainingMs,
            alertTriggered: nextRemainingMs <= 0
          }
        };
      });
    },
    [applyWorkoutUpdate]
  );

  const handleMarkAlertTriggered = useCallback(() => {
    applyWorkoutUpdate((prev) => {
      if (!prev.restTimer || prev.restTimer.alertTriggered) {
        return prev;
      }
      return {
        ...prev,
        restTimer: {
          ...prev.restTimer,
          alertTriggered: true
        }
      };
    });
  }, [applyWorkoutUpdate]);

  const handleFinish = async () => {
    setNoticeMsg(null);
    setIsFinishing(true);
    try {
      // Asegurar que toda escritura optimista pendiente esté confirmada en IndexedDB
      await writeQueueRef.current;
      await saveActiveWorkout(latestWorkoutRef.current);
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
    await writeQueueRef.current;
    await discardActiveWorkout();
  };

  const elapsedSeconds = Math.max(
    0,
    Math.floor((nowMs - workoutState.startedAt) / 1000)
  );
  const liveTotals = useMemo(
    () => calculateWorkoutTotals(workoutState.exercises),
    [workoutState.exercises]
  );

  return (
    <section
      aria-label="Entrenamiento activo"
      className={`space-y-4 ${workoutState.restTimer ? 'pb-24' : ''}`}
    >
      {/* Barra de mando superior del entrenamiento activo */}
      <div className="rounded-2xl border border-blue-500/30 bg-zinc-900/95 p-3.5 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            aria-label="Título del entrenamiento"
            value={workoutState.title}
            onChange={(e) => {
              const nextTitle = e.target.value;
              applyWorkoutUpdate((prev) => ({ ...prev, title: nextTitle }));
            }}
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
              applyWorkoutUpdate((prev) => ({
                ...prev,
                wakeLockEnabled: !prev.wakeLockEnabled
              }))
            }
            className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
              workoutState.wakeLockEnabled
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                : 'border-zinc-800 bg-zinc-950 text-zinc-400'
            }`}
          >
            <Sun className="h-4 w-4 shrink-0" />
            <span>
              {workoutState.wakeLockEnabled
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
              applyWorkoutUpdate((prev) => ({
                ...prev,
                restTimer: startRestTimer(secs, 'manual')
              }));
            }}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 active:bg-zinc-800"
          >
            <Timer className="h-4 w-4 text-blue-400" />
            <span>Descanso</span>
          </button>
        </div>

        {/* Notas generales de la sesión */}
        <div className="mt-2.5 border-t border-zinc-800 pt-2.5">
          <div className="relative">
            <FileText className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-zinc-500" />
            <textarea
              rows={2}
              data-testid="workout-session-notes"
              aria-label="Notas de la sesión"
              value={workoutState.notes ?? ''}
              onChange={(e) => {
                const nextNotes = e.target.value;
                applyWorkoutUpdate((prev) => ({ ...prev, notes: nextNotes }));
              }}
              placeholder="Añadir notas de la sesión (energía, sensaciones, molestias...)"
              className="w-full resize-none rounded-xl border border-zinc-800/90 bg-zinc-950/75 py-2 pr-3 pl-9 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {workoutState.routineId && (
          <div className="mt-2.5 space-y-2 border-t border-zinc-800 pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs text-zinc-400">
                Sesión iniciada desde rutina
              </span>
              <span
                data-testid="routine-live-status"
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                  !linkedRoutine
                    ? 'border-zinc-700 bg-zinc-800 text-zinc-400'
                    : hasLiveRoutineChanges
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                      : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {!linkedRoutine
                  ? 'Rutina eliminada'
                  : hasLiveRoutineChanges
                    ? 'Cambios en vivo'
                    : 'Rutina al día'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {linkedRoutine && (
                <button
                  type="button"
                  data-testid="btn-update-routine-live"
                  disabled={
                    !hasLiveRoutineChanges ||
                    workoutState.exercises.length === 0 ||
                    isUpdatingRoutine
                  }
                  onClick={() => void handleUpdateOriginalRoutineLive()}
                  className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    hasLiveRoutineChanges && workoutState.exercises.length > 0
                      ? 'border-blue-500 bg-blue-600 text-white active:bg-blue-700'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-500'
                  }`}
                >
                  {hasLiveRoutineChanges ? (
                    <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {isUpdatingRoutine
                      ? 'Actualizando...'
                      : hasLiveRoutineChanges
                        ? 'Actualizar rutina'
                        : 'Rutina al día'}
                  </span>
                </button>
              )}

              <button
                type="button"
                data-testid="btn-unlink-routine"
                onClick={handleUnlinkRoutine}
                className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-semibold text-rose-300 active:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Quitar rutina</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {successMsg && (
        <div
          role="status"
          data-testid="workout-success-notice"
          className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-sm text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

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
      {workoutState.exercises.length === 0 ? (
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
          {workoutState.exercises.map((block, blockIdx) => {
            const exercise = exercisesById.get(block.exerciseId);
            const previousLog = previousLogsMap[block.exerciseId];
            const prevExerciseSessionNote = workoutState.routineId
              ? (routinePrevExerciseNotes[block.exerciseId] ?? '').trim()
              : (previousLog?.sessionNotesSnapshot ?? '').trim();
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
                  <button
                    type="button"
                    data-testid={`workout-block-${blockIdx}-open-exercise`}
                    disabled={!exercise}
                    onClick={() => {
                      if (exercise) setInspectingExercise(exercise);
                    }}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left active:opacity-80 disabled:pointer-events-none"
                  >
                    {exercise && (
                      <ExerciseIllustration exercise={exercise} variant="thumb" />
                    )}
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-base font-bold text-blue-400">
                        {exercise?.name ?? 'Ejercicio'}
                      </h2>
                      <div className="mt-0.5 text-xs text-zinc-400">
                        {exercise?.muscleGroup ?? ''} · {exercise?.equipment ?? ''}
                      </div>
                    </div>
                  </button>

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
                      data-testid={`block-${blockIdx}-remove-btn`}
                      onClick={() => handleRemoveExerciseBlock(block.id)}
                      aria-label={`Quitar ${exercise?.name ?? 'ejercicio'} del entreno`}
                      className={`flex h-11 min-w-11 items-center justify-center rounded-xl px-2 text-xs font-bold ${
                        confirmRemoveBlockId === block.id
                          ? 'border border-rose-500 bg-rose-600 text-white'
                          : 'text-zinc-500 active:bg-zinc-800 active:text-rose-300'
                      }`}
                    >
                      {confirmRemoveBlockId === block.id ? (
                        'Quitar'
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Acciones rápidas del ejercicio: Reemplazar y Reordenar */}
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    data-testid={`block-${blockIdx}-replace-btn`}
                    onClick={() => setReplacingBlockId(block.id)}
                    aria-label={`Reemplazar ${exercise?.name ?? 'ejercicio'}`}
                    className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 text-xs font-semibold text-zinc-200 active:bg-zinc-800"
                  >
                    <ArrowLeftRight className="h-4 w-4 text-blue-400" />
                    <span>Reemplazar</span>
                  </button>

                  <button
                    type="button"
                    data-testid={`block-${blockIdx}-move-up`}
                    disabled={blockIdx === 0}
                    onClick={() => handleMoveExerciseBlock(blockIdx, blockIdx - 1)}
                    aria-label={`Subir ${exercise?.name ?? 'ejercicio'}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/80 text-zinc-200 active:bg-zinc-800 disabled:opacity-35"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    data-testid={`block-${blockIdx}-move-down`}
                    disabled={blockIdx === workoutState.exercises.length - 1}
                    onClick={() => handleMoveExerciseBlock(blockIdx, blockIdx + 1)}
                    aria-label={`Bajar ${exercise?.name ?? 'ejercicio'}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/80 text-zinc-200 active:bg-zinc-800 disabled:opacity-35"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>

                {/* Selector desplegable rápido de tiempo de descanso para este ejercicio */}
                {isEditingRest && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 p-2">
                    {QUICK_REST_OPTIONS.map((secs) => (
                      <button
                        key={secs}
                        type="button"
                        onClick={() => {
                          applyWorkoutUpdate((prev) => ({
                            ...prev,
                            exercises: prev.exercises.map((b) =>
                              b.id === block.id
                                ? { ...b, restSeconds: secs }
                                : b
                            )
                          }));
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

                {/* Recordatorio de nota de sesión del ejercicio (solo de la última ejecución de la rutina) */}
                {prevExerciseSessionNote.length > 0 && (
                  <div
                    data-testid={`block-${blockIdx}-prev-session-note`}
                    className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-100"
                  >
                    <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-amber-300">
                        Nota de la sesión anterior (solo hoy)
                      </div>
                      <p className="mt-0.5 whitespace-pre-line text-xs text-amber-100/95">
                        {prevExerciseSessionNote}
                      </p>
                    </div>
                  </div>
                )}

                {/* Notas fijas del ejercicio visibles y editables durante el entreno */}
                <div className="mt-2.5 relative">
                  <FileText className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-zinc-500" />
                  <input
                    type="text"
                    value={block.notes ?? ''}
                    onChange={(e) => {
                      const nextNotes = e.target.value;
                      applyWorkoutUpdate((prev) => ({
                        ...prev,
                        exercises: prev.exercises.map((b) =>
                          b.id === block.id ? { ...b, notes: nextNotes } : b
                        )
                      }));
                    }}
                    placeholder="Nota fija del ejercicio (asiento, agarre)..."
                    aria-label={`Notas para ${exercise?.name ?? 'ejercicio'}`}
                    className="h-11 w-full rounded-xl border border-zinc-800/80 bg-zinc-950/60 pr-3 pl-9 text-base text-zinc-200 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Nota efímera de esta sesión para este ejercicio (se mostrará solo la próxima vez que hagas la rutina) */}
                <div className="mt-2 relative">
                  <StickyNote className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-amber-400/80" />
                  <input
                    type="text"
                    data-testid={`block-${blockIdx}-session-note-input`}
                    value={block.sessionNotes ?? ''}
                    onChange={(e) => {
                      const nextSessionNote = e.target.value;
                      applyWorkoutUpdate((prev) => ({
                        ...prev,
                        exercises: prev.exercises.map((b) =>
                          b.id === block.id
                            ? { ...b, sessionNotes: nextSessionNote }
                            : b
                        )
                      }));
                    }}
                    placeholder="Nota de sesión para el próximo día..."
                    aria-label={`Nota de sesión para ${exercise?.name ?? 'ejercicio'}`}
                    className="h-11 w-full rounded-xl border border-amber-500/25 bg-zinc-950/60 pr-3 pl-9 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {/* Encabezado de columnas estilo Hevy */}
                <div className="mt-3 mb-1.5 flex items-center gap-1.5 px-2 text-[11px] font-semibold tracking-wide text-zinc-500 uppercase">
                  <span className="w-11 shrink-0 text-center">Serie</span>
                  <span className="min-w-0 flex-1 text-center">Anterior</span>
                  <span className="w-16 shrink-0 text-center">kg</span>
                  <span className="w-14 shrink-0 text-center">Reps</span>
                  <span className="w-11 shrink-0 text-center">
                    {deleteSetsBlockId === block.id ? 'Quitar' : '✓'}
                  </span>
                </div>

                {/* Filas de series */}
                {block.sets.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/40 px-3 py-3 text-center text-xs text-zinc-400">
                    Sin series en este ejercicio. Pulsa «Añadir serie» o quita el ejercicio.
                  </p>
                ) : (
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
                          livePRs={livePRsBySetId.get(set.id)}
                          canDelete={true}
                          isDeleteMode={deleteSetsBlockId === block.id}
                          onValidationNotice={setNoticeMsg}
                          onUpdateSet={(setUpdater, wantsRest) =>
                            handleUpdateSet(
                              block.id,
                              block.exerciseId,
                              block.restSeconds,
                              setIdx,
                              setUpdater,
                              wantsRest
                            )
                          }
                          onDeleteSet={() => handleDeleteSet(block.id, setIdx)}
                        />
                      );
                    })}
                  </div>
                )}

                {/* Botones inferiores del bloque: + Añadir serie y Quitar serie */}
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    data-testid={`block-${blockIdx}-add-set`}
                    onClick={() => handleAddSet(block.id)}
                    className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/70 text-sm font-semibold text-zinc-300 active:bg-zinc-800"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Añadir serie</span>
                  </button>

                  {block.sets.length > 0 && (
                    <button
                      type="button"
                      data-testid={`block-${blockIdx}-toggle-delete-sets`}
                      onClick={() =>
                        setDeleteSetsBlockId((curr) =>
                          curr === block.id ? null : block.id
                        )
                      }
                      className={`flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                        deleteSetsBlockId === block.id
                          ? 'border-blue-500 bg-blue-600 text-white'
                          : 'border-rose-500/30 bg-rose-500/10 text-rose-300 active:bg-rose-500/20'
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>
                        {deleteSetsBlockId === block.id ? 'Listo' : 'Quitar serie'}
                      </span>
                    </button>
                  )}
                </div>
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
      {workoutState.restTimer && (
        <div
          className="fixed inset-x-0 z-40 mx-auto max-w-lg px-3"
          style={{
            bottom: 'calc(4.35rem + env(safe-area-inset-bottom, 0px))'
          }}
        >
          <RestTimerBar
            timer={workoutState.restTimer}
            soundEnabled={settings?.soundEnabled ?? true}
            onAdjustSeconds={handleAdjustRestTimer}
            onDismiss={() =>
              applyWorkoutUpdate((prev) => ({ ...prev, restTimer: null }))
            }
            onMarkAlertTriggered={handleMarkAlertTriggered}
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

      <ExercisePickerModal
        isOpen={replacingBlockId !== null}
        title="Reemplazar ejercicio"
        selectionMode="single"
        excludeExerciseId={replacingBlock?.exerciseId}
        confirmLabelSingle="Reemplazar ejercicio"
        onClose={() => setReplacingBlockId(null)}
        onConfirmSelection={(selected) => {
          const chosen = selected[0];
          if (chosen && replacingBlockId) {
            void handleReplaceExercise(replacingBlockId, chosen);
          }
        }}
      />

      <ExerciseFormModal
        isOpen={inspectingExercise !== null}
        exerciseToEdit={inspectingExercise}
        onClose={() => setInspectingExercise(null)}
        onSaved={(saved) => {
          applyWorkoutUpdate((prev) => ({
            ...prev,
            exercises: prev.exercises.map((b) =>
              b.exerciseId === saved.id
                ? {
                    ...b,
                    restSeconds: saved.defaultRestSeconds,
                    notes: b.notes || saved.notes
                  }
                : b
            )
          }));
        }}
      />
    </section>
  );
};
