import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Clock,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../../db/database';
import {
  createRoutine,
  deleteRoutine,
  updateRoutine
} from '../../db/repositories/routineRepository';
import {
  SET_TYPES,
  SET_TYPE_METADATA,
  type Exercise,
  type Routine,
  type RoutineExerciseItem,
  type RoutineSetTemplate,
  type SetType
} from '../../domain/models';
import { createRoutineSetTemplate } from '../../domain/setFactories';
import { formatRestSecondsLabel } from '../exercises/ExerciseFormModal';
import { ExerciseIllustration } from '../exercises/ExerciseIllustration';
import { ExercisePickerModal } from '../exercises/ExercisePickerModal';
import { DecimalKgInput, IntegerRepsInput } from '../workout/SetRowEditor';

interface RoutineEditorModalProps {
  isOpen: boolean;
  routineToEdit: Routine | null;
  onClose: () => void;
  onSaved?: (routine: Routine) => void;
}

const ROUTINE_REST_OPTIONS = [60, 90, 120, 150, 180] as const;

export const RoutineEditorModal: React.FC<RoutineEditorModalProps> = ({
  isOpen,
  routineToEdit,
  onClose,
  onSaved
}) => {
  const [name, setName] = useState('');
  const [items, setItems] = useState<RoutineExerciseItem[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const allExercises = useLiveQuery(async () => db.exercises.toArray(), [], []);
  const exercisesById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises]
  );

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setConfirmDelete(false);

    if (routineToEdit) {
      setName(routineToEdit.name);
      setItems(
        routineToEdit.exercises.map((item) => ({
          ...item,
          sets: item.sets.map((s) => ({ ...s }))
        }))
      );
    } else {
      setName('');
      setItems([]);
    }
  }, [isOpen, routineToEdit]);

  if (!isOpen) return null;

  const handleAddExercises = (selected: Exercise[]) => {
    const newItems: RoutineExerciseItem[] = selected.map((ex) => ({
      id: `ritem_${crypto.randomUUID()}`,
      exerciseId: ex.id,
      restSeconds: ex.defaultRestSeconds || 90,
      notes: ex.notes || '',
      sets: [
        createRoutineSetTemplate('normal'),
        createRoutineSetTemplate('normal'),
        createRoutineSetTemplate('normal')
      ]
    }));
    setItems((prev) => [...prev, ...newItems]);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    if (!moved) return;
    copy.splice(target, 0, moved);
    setItems(copy);
  };

  const updateSetTemplate = (
    itemId: string,
    setIdx: number,
    patch: Partial<RoutineSetTemplate>
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const nextSets = item.sets.map((s, idx) =>
          idx === setIdx ? { ...s, ...patch } : s
        );
        return { ...item, sets: nextSets };
      })
    );
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setIsSaving(true);

    try {
      const saved = routineToEdit
        ? await updateRoutine(routineToEdit.id, { name, exercises: items })
        : await createRoutine({ name, exercises: items });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo guardar la rutina.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRoutine = async () => {
    if (!routineToEdit) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setIsSaving(true);
    try {
      await deleteRoutine(routineToEdit.id);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo eliminar la rutina.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-zinc-950 pt-safe pb-safe"
      role="dialog"
      aria-modal="true"
      aria-label={routineToEdit ? 'Editar rutina' : 'Nueva rutina'}
    >
      <form
        onSubmit={(e) => void handleSave(e)}
        className="mx-auto flex h-full w-full max-w-lg flex-col px-4"
      >
        {/* Cabecera fija */}
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800 py-3">
          <h2 className="text-lg font-bold text-zinc-100">
            {routineToEdit ? 'Editar rutina' : 'Nueva rutina'}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Cancelar edición de rutina"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-900 text-zinc-300"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Contenido desplazable */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-4">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="routine-name-input"
              className="mb-1.5 block text-sm font-medium text-zinc-300"
            >
              Nombre de la rutina
            </label>
            <input
              id="routine-name-input"
              data-testid="routine-name-input"
              type="text"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Empuje A — Pecho, Hombro y Tríceps"
              className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/50 p-6 text-center">
              <p className="text-sm font-semibold text-zinc-300">
                Tu rutina aún no tiene ejercicios
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Puedes añadir tantos ejercicios y series como necesites, sin límites.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {items.map((item, itemIdx) => {
                const exercise = exercisesById.get(item.exerciseId);

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        {exercise && (
                          <ExerciseIllustration exercise={exercise} variant="thumb" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-base font-bold text-blue-400">
                            {exercise?.name ?? 'Ejercicio'}
                          </div>
                          <div className="text-xs text-zinc-400">
                            {exercise?.muscleGroup} · {exercise?.equipment}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={itemIdx === 0}
                          onClick={() => moveItem(itemIdx, -1)}
                          aria-label="Subir ejercicio"
                          className="flex h-11 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300 disabled:opacity-30"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={itemIdx === items.length - 1}
                          onClick={() => moveItem(itemIdx, 1)}
                          aria-label="Bajar ejercicio"
                          className="flex h-11 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300 disabled:opacity-30"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setItems((prev) =>
                              prev.filter((it) => it.id !== item.id)
                            )
                          }
                          aria-label="Quitar ejercicio de la rutina"
                          className="flex h-11 w-10 items-center justify-center rounded-xl bg-zinc-800 text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Descanso y nota de este ejercicio en la rutina */}
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 shrink-0 text-blue-400" />
                        <select
                          aria-label="Descanso en esta rutina"
                          value={item.restSeconds}
                          onChange={(e) => {
                            const nextSecs = Number(e.target.value) || 90;
                            setItems((prev) =>
                              prev.map((it) =>
                                it.id === item.id
                                  ? { ...it, restSeconds: nextSecs }
                                  : it
                              )
                            );
                          }}
                          className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base text-zinc-100"
                        >
                          {ROUTINE_REST_OPTIONS.map((secs) => (
                            <option key={secs} value={secs}>
                              Descanso: {formatRestSecondsLabel(secs)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <input
                        type="text"
                        value={item.notes}
                        onChange={(e) => {
                          const nextNotes = e.target.value;
                          setItems((prev) =>
                            prev.map((it) =>
                              it.id === item.id ? { ...it, notes: nextNotes } : it
                            )
                          );
                        }}
                        placeholder="Nota opcional en rutina..."
                        aria-label="Nota del ejercicio en la rutina"
                        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base text-zinc-100 placeholder:text-zinc-500"
                      />
                    </div>

                    {/* Series objetivo */}
                    <div className="mt-3 space-y-2">
                      {item.sets.map((setTpl, setIdx) => (
                        <div
                          key={setTpl.id}
                          className="flex items-center gap-1.5"
                        >
                          <select
                            aria-label={`Tipo de serie ${setIdx + 1}`}
                            value={setTpl.type}
                            onChange={(e) => {
                              const nextType = e.target.value as SetType;
                              updateSetTemplate(item.id, setIdx, {
                                type: nextType,
                                targetDropsCount:
                                  nextType === 'dropset' ? 2 : undefined,
                                targetMiniSetsCount:
                                  nextType === 'rest_pause' ||
                                  nextType === 'myo_reps'
                                    ? 2
                                    : undefined
                              });
                            }}
                            className="h-11 min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 text-base font-medium text-zinc-200"
                          >
                            {SET_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {SET_TYPE_METADATA[t].shortLabel} ·{' '}
                                {SET_TYPE_METADATA[t].fullName}
                              </option>
                            ))}
                          </select>

                          <DecimalKgInput
                            value={setTpl.targetWeightKg}
                            placeholder="kg"
                            ariaLabel={`Peso objetivo serie ${setIdx + 1}`}
                            className="w-16 shrink-0"
                            onChange={(kg) =>
                              updateSetTemplate(item.id, setIdx, {
                                targetWeightKg: kg
                              })
                            }
                          />

                          <IntegerRepsInput
                            value={setTpl.targetReps}
                            placeholder="Reps"
                            ariaLabel={`Repeticiones objetivo serie ${setIdx + 1}`}
                            className="w-14 shrink-0"
                            onChange={(reps) =>
                              updateSetTemplate(item.id, setIdx, {
                                targetReps: reps
                              })
                            }
                          />

                          {item.sets.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Quitar serie ${setIdx + 1}`}
                              onClick={() =>
                                setItems((prev) =>
                                  prev.map((it) =>
                                    it.id === item.id
                                      ? {
                                          ...it,
                                          sets: it.sets.filter(
                                            (_, idx) => idx !== setIdx
                                          )
                                        }
                                      : it
                                  )
                                )
                              }
                              className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) =>
                            prev.map((it) =>
                              it.id === item.id
                                ? {
                                    ...it,
                                    sets: [
                                      ...it.sets,
                                      createRoutineSetTemplate('normal')
                                    ]
                                  }
                                : it
                            )
                          )
                        }
                        className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 text-xs font-semibold text-zinc-300"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Añadir serie a este ejercicio</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            data-testid="routine-add-exercises-btn"
            onClick={() => setPickerOpen(true)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-blue-500/40 bg-blue-500/15 px-4 text-sm font-semibold text-blue-300 active:bg-blue-500/25"
          >
            <Plus className="h-4 w-4" />
            <span>Añadir ejercicios a la rutina</span>
          </button>
        </div>

        {/* Botón fijo inferior para guardar rutina y eliminarla si se edita */}
        <div className="space-y-2 border-t border-zinc-800 pt-3 pb-2">
          <button
            type="submit"
            data-testid="routine-save-btn"
            disabled={isSaving}
            className="flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-base font-semibold text-white shadow-lg shadow-blue-600/25 active:bg-blue-700 disabled:opacity-50"
          >
            {isSaving
              ? 'Guardando...'
              : routineToEdit
                ? 'Guardar cambios de rutina'
                : 'Guardar rutina'}
          </button>

          {routineToEdit && (
            <button
              type="button"
              data-testid="routine-editor-delete-btn"
              disabled={isSaving}
              onClick={() => void handleDeleteRoutine()}
              className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                confirmDelete
                  ? 'border-rose-500 bg-rose-600 text-white'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300 active:bg-rose-500/20'
              }`}
            >
              <Trash2 className="h-4 w-4" />
              <span>
                {confirmDelete
                  ? 'Pulsa de nuevo para eliminar rutina'
                  : 'Eliminar rutina'}
              </span>
            </button>
          )}
        </div>
      </form>

      <ExercisePickerModal
        isOpen={pickerOpen}
        title="Añadir a la rutina"
        onClose={() => setPickerOpen(false)}
        onConfirmSelection={handleAddExercises}
      />
    </div>
  );
};
