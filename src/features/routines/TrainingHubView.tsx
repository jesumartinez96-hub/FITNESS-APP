import { useLiveQuery } from 'dexie-react-hooks';
import {
  CheckCircle2,
  Copy,
  Edit3,
  FileText,
  Infinity as InfinityIcon,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Trophy,
  X
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { db } from '../../db/database';
import {
  deleteRoutine,
  duplicateRoutine,
  listRoutines,
  updateRoutineFromWorkout
} from '../../db/repositories/routineRepository';
import {
  startEmptyWorkout,
  startWorkoutFromRoutine
} from '../../db/repositories/workoutRepository';
import { formatWeightKg } from '../../domain/formulas';
import type { Routine, Workout } from '../../domain/models';
import { hasRoutineDivergence } from '../../domain/routineSync';
import { unlockAudioForIOS } from '../../services/audioAlert';
import { ActiveWorkoutView } from '../workout/ActiveWorkoutView';
import { RoutineEditorModal } from './RoutineEditorModal';

function formatShortDate(ts: number | null): string {
  if (!ts) return 'Sin estrenar';
  return new Date(ts).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short'
  });
}

function formatDurationMinutes(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}

interface TrainingHubViewProps {
  onOpenHistory?: () => void;
}

export const TrainingHubView: React.FC<TrainingHubViewProps> = ({
  onOpenHistory
}) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [justCompletedWorkout, setJustCompletedWorkout] =
    useState<Workout | null>(null);
  const [postSyncStatus, setPostSyncStatus] = useState<'idle' | 'saving' | 'done'>('idle');

  const activeWorkout = useLiveQuery(
    async () => db.activeWorkout.get('current'),
    []
  );
  const routines = useLiveQuery(async () => listRoutines(), [], []);
  const allExercises = useLiveQuery(async () => db.exercises.toArray(), [], []);

  const exercisesById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises]
  );

  const completedLinkedRoutine = useMemo(() => {
    if (!justCompletedWorkout?.routineId) return undefined;
    return routines.find((r) => r.id === justCompletedWorkout.routineId);
  }, [justCompletedWorkout, routines]);

  const canSyncCompletedToRoutine = useMemo(() => {
    if (
      !justCompletedWorkout ||
      !completedLinkedRoutine ||
      justCompletedWorkout.exercises.length === 0
    ) {
      return false;
    }
    return hasRoutineDivergence(
      completedLinkedRoutine,
      justCompletedWorkout.exercises,
      justCompletedWorkout.title,
      exercisesById
    );
  }, [justCompletedWorkout, completedLinkedRoutine, exercisesById]);

  // Si hay un entrenamiento en curso, mostrar de inmediato la pantalla activa
  if (activeWorkout) {
    return (
      <ActiveWorkoutView
        activeWorkout={activeWorkout}
        onWorkoutFinished={(completed) => {
          setPostSyncStatus('idle');
          setJustCompletedWorkout(completed);
        }}
      />
    );
  }

  const handleSyncCompletedWorkoutToRoutine = async () => {
    if (!justCompletedWorkout || !completedLinkedRoutine) return;
    setPostSyncStatus('saving');
    try {
      await updateRoutineFromWorkout(completedLinkedRoutine.id, {
        title: justCompletedWorkout.title,
        exercises: justCompletedWorkout.exercises
      });
      setPostSyncStatus('done');
    } catch {
      setPostSyncStatus('idle');
    }
  };

  const handleStartFreeWorkout = async () => {
    unlockAudioForIOS();
    setJustCompletedWorkout(null);
    await startEmptyWorkout('Entrenamiento libre');
  };

  const handleStartRoutine = async (routineId: string) => {
    unlockAudioForIOS();
    setJustCompletedWorkout(null);
    await startWorkoutFromRoutine(routineId);
  };

  const handleDeleteRoutine = async (routineId: string) => {
    if (confirmDeleteId !== routineId) {
      setConfirmDeleteId(routineId);
      return;
    }
    await deleteRoutine(routineId);
    setConfirmDeleteId(null);
  };

  return (
    <section aria-label="Centro de entrenamiento y rutinas" className="space-y-5">
      {/* Tarjeta de celebración tras finalizar un entrenamiento */}
      {justCompletedWorkout && (
        <div
          data-testid="workout-completed-summary"
          className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-emerald-200">
                  ¡Entrenamiento guardado!
                </h2>
                <p className="text-xs text-emerald-300/80">
                  {justCompletedWorkout.title} ·{' '}
                  {formatDurationMinutes(justCompletedWorkout.durationSeconds)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setJustCompletedWorkout(null)}
              aria-label="Cerrar resumen"
              className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-zinc-950/70 p-2">
              <div className="text-[11px] text-zinc-400">Volumen efec.</div>
              <div className="text-sm font-bold tabular-nums text-zinc-100">
                {formatWeightKg(justCompletedWorkout.totalVolumeKg)} kg
              </div>
            </div>
            <div className="rounded-xl bg-zinc-950/70 p-2">
              <div className="text-[11px] text-zinc-400">Series efec.</div>
              <div className="text-sm font-bold tabular-nums text-zinc-100">
                {justCompletedWorkout.effectiveSetsCount}
              </div>
            </div>
            <div className="rounded-xl bg-zinc-950/70 p-2">
              <div className="text-[11px] text-zinc-400">Récords (PRs)</div>
              <div className="text-sm font-bold tabular-nums text-amber-300">
                {justCompletedWorkout.prsCount}
              </div>
            </div>
          </div>

          {(justCompletedWorkout.notes ?? '').trim().length > 0 && (
            <div
              data-testid="completed-summary-session-notes"
              className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-200"
            >
              <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <p className="whitespace-pre-line">{justCompletedWorkout.notes}</p>
            </div>
          )}

          {canSyncCompletedToRoutine && completedLinkedRoutine && (
            <button
              type="button"
              data-testid="btn-update-routine-post-workout"
              disabled={postSyncStatus === 'saving'}
              onClick={() => void handleSyncCompletedWorkoutToRoutine()}
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white active:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              <span>
                {postSyncStatus === 'saving'
                  ? 'Actualizando rutina...'
                  : 'Actualizar rutina original con estos cambios'}
              </span>
            </button>
          )}

          {postSyncStatus === 'done' && !canSyncCompletedToRoutine && (
            <div
              data-testid="post-workout-routine-synced"
              className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Rutina original actualizada permanentemente</span>
            </div>
          )}

          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-xs font-semibold text-emerald-200"
            >
              Ver detalle en Historial
            </button>
          )}
        </div>
      )}

      {/* Acción rápida: Entrenamiento libre */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
          Entrenar
        </h1>
        <p className="mt-0.5 text-xs text-zinc-400">
          Inicia una sesión vacía o arranca cualquiera de tus rutinas
        </p>

        <button
          type="button"
          data-testid="btn-start-free-workout"
          onClick={() => void handleStartFreeWorkout()}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 text-base font-bold text-white shadow-lg shadow-blue-600/25 active:bg-blue-700"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>Iniciar entrenamiento libre</span>
        </button>
      </div>

      {/* Sección Mis Rutinas (Sin límites de cantidad) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-zinc-100">Mis Rutinas</h2>
            <p className="inline-flex items-center gap-1 text-xs text-zinc-400">
              <InfinityIcon className="h-3.5 w-3.5 text-blue-400" />
              <span>
                {routines.length}{' '}
                {routines.length === 1 ? 'rutina guardada' : 'rutinas guardadas'} ·
                Sin límites
              </span>
            </p>
          </div>

          <button
            type="button"
            data-testid="btn-new-routine"
            onClick={() => {
              setEditingRoutine(null);
              setEditorOpen(true);
            }}
            className="flex min-h-11 items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-600/15 px-3.5 text-sm font-semibold text-blue-300 active:bg-blue-600/25"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva rutina</span>
          </button>
        </div>

        {routines.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6 text-center">
            <p className="text-base font-semibold text-zinc-200">
              Crea tu primera rutina personalizada
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Organiza tus días (Empuje, Tirón, Pierna, Torso...) con tus series,
              tiempos de descanso y notas listas para el gimnasio.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingRoutine(null);
                setEditorOpen(true);
              }}
              className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-zinc-800 px-4 text-sm font-semibold text-zinc-100 active:bg-zinc-700"
            >
              <Plus className="h-4 w-4" />
              <span>Crear rutina</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3" data-testid="routines-list">
            {routines.map((routine) => {
              const totalPlannedSets = routine.exercises.reduce(
                (acc, item) => acc + item.sets.length,
                0
              );
              const previewNames = routine.exercises
                .map((item) => exercisesById.get(item.exerciseId)?.name ?? 'Ejercicio')
                .join(' · ');

              return (
                <article
                  key={routine.id}
                  className="rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-bold text-zinc-100">
                        {routine.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                        {previewNames}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                        <span className="rounded-md bg-zinc-800 px-2 py-0.5 font-medium text-zinc-300">
                          {routine.exercises.length}{' '}
                          {routine.exercises.length === 1
                            ? 'ejercicio'
                            : 'ejercicios'}
                        </span>
                        <span className="rounded-md bg-zinc-800 px-2 py-0.5 font-medium text-zinc-300">
                          {totalPlannedSets} series
                        </span>
                        <span>Última: {formatShortDate(routine.lastPerformedAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-2">
                    <button
                      type="button"
                      data-testid={`start-routine-${routine.id}`}
                      onClick={() => void handleStartRoutine(routine.id)}
                      className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-sm font-bold text-white active:bg-blue-700"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Iniciar rutina</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingRoutine(routine);
                        setEditorOpen(true);
                      }}
                      aria-label={`Editar rutina ${routine.name}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 active:bg-zinc-800"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void duplicateRoutine(routine.id)}
                      aria-label={`Duplicar rutina ${routine.name}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 active:bg-zinc-800"
                    >
                      <Copy className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeleteRoutine(routine.id)}
                      aria-label={`Eliminar rutina ${routine.name}`}
                      className={`flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border px-2 text-xs font-bold ${
                        confirmDeleteId === routine.id
                          ? 'border-rose-500 bg-rose-600 text-white'
                          : 'border-zinc-800 bg-zinc-950 text-rose-300 active:bg-zinc-800'
                      }`}
                    >
                      {confirmDeleteId === routine.id ? (
                        'Borrar'
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <RoutineEditorModal
        isOpen={editorOpen}
        routineToEdit={editingRoutine}
        onClose={() => setEditorOpen(false)}
      />
    </section>
  );
};
