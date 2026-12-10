import { useLiveQuery } from 'dexie-react-hooks';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Edit3,
  FileText,
  Trash2,
  Trophy
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { db } from '../../db/database';
import {
  deleteExerciseBlockFromFinishedWorkout,
  deleteFinishedWorkout,
  deleteSetFromFinishedWorkout,
  listFinishedWorkouts,
  updateFinishedWorkoutNotes
} from '../../db/repositories/workoutRepository';
import {
  formatPreviousSetReference,
  formatWeightKg
} from '../../domain/formulas';
import type { PRBadgeType } from '../../domain/models';
import { getSetBadgeAppearance } from '../workout/SetTypePickerSheet';

const PR_LABELS: Record<PRBadgeType, string> = {
  max_weight: 'PR Peso',
  max_1rm: 'PR 1RM',
  max_volume: 'PR Volumen'
};

function formatSpanishDateTime(ts: number): string {
  return new Date(ts).toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatDuration(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}

export const HistoryView: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
  const [draftSessionNotes, setDraftSessionNotes] = useState('');
  const [savedNotesWorkoutId, setSavedNotesWorkoutId] = useState<string | null>(null);
  const [confirmDeleteItemKey, setConfirmDeleteItemKey] = useState<string | null>(null);

  const workouts = useLiveQuery(async () => listFinishedWorkouts(), [], []);
  const allExercises = useLiveQuery(async () => db.exercises.toArray(), [], []);

  const exercisesById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises]
  );

  const totalHistoricalVolume = useMemo(
    () => workouts.reduce((acc, w) => acc + w.totalVolumeKg, 0),
    [workouts]
  );

  const handleDelete = async (workoutId: string) => {
    if (confirmDeleteId !== workoutId) {
      setConfirmDeleteId(workoutId);
      return;
    }
    await deleteFinishedWorkout(workoutId);
    setConfirmDeleteId(null);
    if (expandedId === workoutId) {
      setExpandedId(null);
    }
    if (editingWorkoutId === workoutId) {
      setEditingWorkoutId(null);
    }
  };

  const handleDeleteBlock = async (workoutId: string, blockId: string) => {
    const key = `block:${blockId}`;
    if (confirmDeleteItemKey !== key) {
      setConfirmDeleteItemKey(key);
      return;
    }
    const updated = await deleteExerciseBlockFromFinishedWorkout(workoutId, blockId);
    setConfirmDeleteItemKey(null);
    if (!updated) {
      setExpandedId(null);
      setEditingWorkoutId(null);
    }
  };

  const handleDeleteSet = async (workoutId: string, blockId: string, setId: string) => {
    const key = `set:${setId}`;
    if (confirmDeleteItemKey !== key) {
      setConfirmDeleteItemKey(key);
      return;
    }
    const updated = await deleteSetFromFinishedWorkout(workoutId, blockId, setId);
    setConfirmDeleteItemKey(null);
    if (!updated) {
      setExpandedId(null);
      setEditingWorkoutId(null);
    }
  };

  const handleSaveSessionNotes = async (workoutId: string) => {
    await updateFinishedWorkoutNotes(workoutId, draftSessionNotes);
    setSavedNotesWorkoutId(workoutId);
  };

  return (
    <section aria-label="Historial de entrenamientos" className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
          Historial
        </h1>
        <p className="text-xs text-zinc-400">
          {workouts.length}{' '}
          {workouts.length === 1
            ? 'entrenamiento completado'
            : 'entrenamientos completados'}{' '}
          · {formatWeightKg(totalHistoricalVolume)} kg efectivos acumulados
        </p>
      </div>

      {workouts.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center">
          <Clock className="mx-auto mb-3 h-8 w-8 text-zinc-500" />
          <p className="text-base font-semibold text-zinc-200">
            Aún no hay entrenamientos finalizados
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            Completa tu primera sesión en la pestaña «Entrenar» para ver aquí tu
            registro completo sin límite de antigüedad.
          </p>
        </div>
      ) : (
        <div className="space-y-3" data-testid="history-list">
          {workouts.map((workout) => {
            const isExpanded = expandedId === workout.id;

            return (
              <article
                key={workout.id}
                className="overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/90"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId(isExpanded ? null : workout.id)
                  }
                  className="w-full p-4 text-left active:bg-zinc-800/70"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-base font-bold text-zinc-100">
                        {workout.title}
                      </h2>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-400">
                        <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                        <span>{formatSpanishDateTime(workout.finishedAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {workout.prsCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                          <Trophy className="h-3 w-3" />
                          <span>{workout.prsCount}</span>
                        </span>
                      )}
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5 text-zinc-500" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-zinc-500" />
                      )}
                    </div>
                  </div>

                  {/* Métricas resumen de la sesión */}
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-zinc-950/70 p-2.5 text-center">
                    <div>
                      <div className="text-[11px] text-zinc-500">Duración</div>
                      <div className="text-xs font-bold text-zinc-200">
                        {formatDuration(workout.durationSeconds)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-zinc-500">Volumen efec.</div>
                      <div className="text-xs font-bold tabular-nums text-zinc-200">
                        {formatWeightKg(workout.totalVolumeKg)} kg
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-zinc-500">Series efec.</div>
                      <div className="text-xs font-bold tabular-nums text-zinc-200">
                        {workout.effectiveSetsCount}
                      </div>
                    </div>
                  </div>

                  {/* Vista compacta de nota de sesión y ejercicios si no está expandido */}
                  {!isExpanded && (workout.notes ?? '').trim().length > 0 && (
                    <div
                      data-testid={`history-session-notes-preview-${workout.id}`}
                      className="mt-2.5 flex items-start gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/60 px-2.5 py-2 text-xs text-zinc-300"
                    >
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
                      <span className="line-clamp-2">{workout.notes}</span>
                    </div>
                  )}

                  {!isExpanded && (
                    <ul className="mt-3 space-y-1 text-xs text-zinc-300">
                      {workout.exercises.map((block) => {
                        const exName =
                          exercisesById.get(block.exerciseId)?.name ?? 'Ejercicio';
                        return (
                          <li
                            key={block.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="flex min-w-0 items-center gap-1.5 truncate">
                              <Dumbbell className="h-3 w-3 shrink-0 text-blue-400" />
                              <span className="truncate">
                                {block.sets.length} × {exName}
                              </span>
                            </span>
                            <span className="shrink-0 tabular-nums text-zinc-400">
                              {formatPreviousSetReference(
                                block.sets[block.sets.length - 1]
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </button>

                {/* Detalle completo expandido */}
                {isExpanded && (
                  <div className="space-y-3 border-t border-zinc-800 px-4 pt-3 pb-4">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        data-testid={`history-edit-toggle-${workout.id}`}
                        onClick={() => {
                          setConfirmDeleteItemKey(null);
                          setSavedNotesWorkoutId(null);
                          if (editingWorkoutId === workout.id) {
                            setEditingWorkoutId(null);
                          } else {
                            setDraftSessionNotes(workout.notes ?? '');
                            setEditingWorkoutId(workout.id);
                          }
                        }}
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                          editingWorkoutId === workout.id
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : 'border-zinc-700 bg-zinc-950 text-zinc-200 active:bg-zinc-800'
                        }`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>
                          {editingWorkoutId === workout.id
                            ? 'Terminar edición'
                            : 'Editar / Eliminar series'}
                        </span>
                      </button>
                    </div>

                    {/* Notas de la sesión (lectura o edición) */}
                    {editingWorkoutId === workout.id ? (
                      <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
                        <label
                          htmlFor={`history-notes-${workout.id}`}
                          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300"
                        >
                          <FileText className="h-3.5 w-3.5 text-blue-400" />
                          <span>Notas de la sesión</span>
                        </label>
                        <textarea
                          id={`history-notes-${workout.id}`}
                          rows={2}
                          data-testid={`history-edit-notes-input-${workout.id}`}
                          value={draftSessionNotes}
                          onChange={(e) => {
                            setDraftSessionNotes(e.target.value);
                            if (savedNotesWorkoutId === workout.id) {
                              setSavedNotesWorkoutId(null);
                            }
                          }}
                          placeholder="Añadir o editar notas de esta sesión..."
                          className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          data-testid={`history-save-notes-btn-${workout.id}`}
                          onClick={() => void handleSaveSessionNotes(workout.id)}
                          className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-600/20 px-3 text-xs font-semibold text-blue-200 active:bg-blue-600/30"
                        >
                          <Check className="h-4 w-4" />
                          <span>
                            {savedNotesWorkoutId === workout.id
                              ? 'Nota guardada'
                              : 'Guardar nota de sesión'}
                          </span>
                        </button>
                      </div>
                    ) : (
                      (workout.notes ?? '').trim().length > 0 && (
                        <div
                          data-testid={`history-session-notes-${workout.id}`}
                          className="rounded-xl border border-blue-500/20 bg-blue-950/20 p-3"
                        >
                          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-blue-300">
                            <FileText className="h-3.5 w-3.5" />
                            <span>Notas de la sesión</span>
                          </div>
                          <p className="whitespace-pre-line text-sm text-zinc-200">
                            {workout.notes}
                          </p>
                        </div>
                      )
                    )}

                    {workout.exercises.map((block) => {
                      const exName =
                        exercisesById.get(block.exerciseId)?.name ?? 'Ejercicio';
                      const isEditingThisWorkout = editingWorkoutId === workout.id;
                      const blockConfirmKey = `block:${block.id}`;
                      let normalIdx = 0;

                      return (
                        <div
                          key={block.id}
                          className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1 truncate text-sm font-bold text-blue-400">
                              {exName}
                            </div>
                            {isEditingThisWorkout && (
                              <button
                                type="button"
                                data-testid={`history-delete-block-${block.id}`}
                                onClick={() =>
                                  void handleDeleteBlock(workout.id, block.id)
                                }
                                className={`flex min-h-11 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-xs font-bold ${
                                  confirmDeleteItemKey === blockConfirmKey
                                    ? 'border-rose-500 bg-rose-600 text-white'
                                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                                }`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>
                                  {confirmDeleteItemKey === blockConfirmKey
                                    ? 'Confirmar'
                                    : 'Quitar'}
                                </span>
                              </button>
                            )}
                          </div>
                          {(block.notes ?? '').trim().length > 0 && (
                            <p className="mt-1 text-xs text-zinc-400">
                              Nota: {block.notes}
                            </p>
                          )}
                          {(block.sessionNotes ?? '').trim().length > 0 && (
                            <p
                              data-testid={`history-block-session-note-${block.id}`}
                              className="mt-1 text-xs text-amber-300/90"
                            >
                              Nota de sesión: {block.sessionNotes}
                            </p>
                          )}

                          <ul className="mt-2 space-y-1.5">
                            {block.sets.map((set) => {
                              if (set.type !== 'warmup') normalIdx += 1;
                              const badge = getSetBadgeAppearance(
                                set.type,
                                set.type === 'warmup' ? 0 : normalIdx
                              );
                              const setConfirmKey = `set:${set.id}`;

                              return (
                                <li
                                  key={set.id}
                                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`inline-flex h-6 min-w-7 items-center justify-center rounded-md border px-1.5 text-[11px] font-bold ${badge.className}`}
                                    >
                                      {badge.label}
                                    </span>
                                    <span className="font-medium tabular-nums text-zinc-200">
                                      {formatPreviousSetReference(set)}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    {set.achievedPRs && set.achievedPRs.length > 0 && (
                                      <div className="flex flex-wrap gap-1">
                                        {set.achievedPRs.map((pr) => (
                                          <span
                                            key={pr}
                                            className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300"
                                          >
                                            <Trophy className="h-2.5 w-2.5" />
                                            {PR_LABELS[pr]}
                                          </span>
                                        ))}
                                      </div>
                                    )}

                                    {isEditingThisWorkout && (
                                      <button
                                        type="button"
                                        data-testid={`history-delete-set-${set.id}`}
                                        onClick={() =>
                                          void handleDeleteSet(
                                            workout.id,
                                            block.id,
                                            set.id
                                          )
                                        }
                                        aria-label="Eliminar serie del historial"
                                        className={`flex h-11 min-w-11 items-center justify-center rounded-xl border px-2 text-xs font-bold ${
                                          confirmDeleteItemKey === setConfirmKey
                                            ? 'border-rose-500 bg-rose-600 text-white'
                                            : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                                        }`}
                                      >
                                        {confirmDeleteItemKey === setConfirmKey ? (
                                          'Borrar'
                                        ) : (
                                          <Trash2 className="h-4 w-4" />
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => void handleDelete(workout.id)}
                      className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold ${
                        confirmDeleteId === workout.id
                          ? 'border-rose-500 bg-rose-600 text-white'
                          : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                      }`}
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>
                        {confirmDeleteId === workout.id
                          ? 'Pulsa de nuevo para eliminar este entrenamiento'
                          : 'Eliminar entrenamiento del historial'}
                      </span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
