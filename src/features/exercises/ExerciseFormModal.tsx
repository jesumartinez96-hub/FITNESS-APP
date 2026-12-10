import { AlertCircle, Clock, FileText, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  archiveCustomExercise,
  createCustomExercise,
  updateExercise
} from '../../db/repositories/exerciseRepository';
import {
  EQUIPMENT_TYPES,
  MUSCLE_GROUPS,
  type EquipmentType,
  type Exercise,
  type MuscleGroup
} from '../../domain/models';
import { parseRepsInput } from '../../services/numberParser';
import { ExerciseVisualCard } from './ExerciseVisualCard';

interface ExerciseFormModalProps {
  isOpen: boolean;
  exerciseToEdit: Exercise | null;
  initialName?: string;
  initialMuscleGroup?: MuscleGroup;
  onClose: () => void;
  onSaved?: (saved: Exercise) => void;
}

const REST_PRESETS_SECONDS = [60, 75, 90, 120, 150, 180] as const;

export function formatRestSecondsLabel(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  if (mins === 0) return `${seconds} s`;
  if (rem === 0) return `${mins} min`;
  return `${mins}:${String(rem).padStart(2, '0')} min`;
}

export const ExerciseFormModal: React.FC<ExerciseFormModalProps> = ({
  isOpen,
  exerciseToEdit,
  initialName = '',
  initialMuscleGroup = 'Pecho',
  onClose,
  onSaved
}) => {
  const isEditing = exerciseToEdit !== null;
  const isBaseCatalogExercise = isEditing && !exerciseToEdit.isCustom;

  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('Pecho');
  const [equipment, setEquipment] = useState<EquipmentType>('Barra');
  const [restSecondsText, setRestSecondsText] = useState('90');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setConfirmArchive(false);

    if (exerciseToEdit) {
      setName(exerciseToEdit.name);
      setMuscleGroup(exerciseToEdit.muscleGroup);
      setEquipment(exerciseToEdit.equipment);
      setRestSecondsText(String(exerciseToEdit.defaultRestSeconds));
      setNotes(exerciseToEdit.notes);
    } else {
      setName(initialName);
      setMuscleGroup(initialMuscleGroup);
      setEquipment('Barra');
      setRestSecondsText('90');
      setNotes('');
    }
  }, [isOpen, exerciseToEdit, initialName, initialMuscleGroup]);

  if (!isOpen) {
    return null;
  }

  const parsedRestSeconds = parseRepsInput(restSecondsText) ?? 90;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const restSeconds = Math.max(15, Math.min(600, parsedRestSeconds));
      let saved: Exercise;

      if (exerciseToEdit) {
        saved = await updateExercise(exerciseToEdit.id, {
          name: exerciseToEdit.isCustom ? name : undefined,
          muscleGroup: exerciseToEdit.isCustom ? muscleGroup : undefined,
          equipment: exerciseToEdit.isCustom ? equipment : undefined,
          defaultRestSeconds: restSeconds,
          notes
        });
      } else {
        saved = await createCustomExercise({
          name,
          muscleGroup,
          equipment,
          defaultRestSeconds: restSeconds,
          notes
        });
      }

      onSaved?.(saved);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo guardar el ejercicio.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArchive = async () => {
    if (!exerciseToEdit || !exerciseToEdit.isCustom) return;
    if (!confirmArchive) {
      setConfirmArchive(true);
      return;
    }

    setIsSubmitting(true);
    try {
      await archiveCustomExercise(exerciseToEdit.id);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo eliminar el ejercicio.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exercise-modal-title"
    >
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-900 px-4 pt-4 pb-safe shadow-2xl sm:rounded-3xl sm:pb-6">
        {/* Cabecera del Bottom Sheet */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="exercise-modal-title" className="text-lg font-bold text-zinc-100">
              {!isEditing
                ? 'Nuevo ejercicio propio'
                : isBaseCatalogExercise
                  ? 'Ajustes del ejercicio'
                  : 'Editar ejercicio propio'}
            </h2>
            <p className="text-xs text-zinc-400">
              {isBaseCatalogExercise
                ? 'Personaliza tu descanso habitual y notas técnicas'
                : 'Se guardará de inmediato en tu dispositivo'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-zinc-300 active:bg-zinc-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pb-3">
          {/* Imagen estilo Hevy + mapa muscular interactivo */}
          <ExerciseVisualCard
            exerciseId={exerciseToEdit?.id ?? 'ex_custom_preview'}
            name={isBaseCatalogExercise ? exerciseToEdit.name : name}
            muscleGroup={isBaseCatalogExercise ? exerciseToEdit.muscleGroup : muscleGroup}
            secondaryMuscles={exerciseToEdit?.secondaryMuscles}
            equipment={isBaseCatalogExercise ? exerciseToEdit.equipment : equipment}
          />

          {isBaseCatalogExercise ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3.5">
              <div className="text-base font-semibold text-zinc-100">
                {exerciseToEdit.name}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                <span className="rounded-md bg-zinc-800 px-2.5 py-1 text-zinc-300">
                  {exerciseToEdit.muscleGroup}
                </span>
                <span className="rounded-md bg-zinc-800 px-2.5 py-1 text-zinc-400">
                  {exerciseToEdit.equipment}
                </span>
                <span className="rounded-md bg-zinc-800/60 px-2.5 py-1 text-zinc-500">
                  Catálogo base
                </span>
              </div>
            </div>
          ) : (
            <>
              <div>
                <label
                  htmlFor="exercise-name-input"
                  className="mb-1.5 block text-sm font-medium text-zinc-300"
                >
                  Nombre del ejercicio
                </label>
                <input
                  id="exercise-name-input"
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Press Vikingo en Multipower"
                  className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="exercise-muscle-select"
                    className="mb-1.5 block text-sm font-medium text-zinc-300"
                  >
                    Grupo muscular
                  </label>
                  <select
                    id="exercise-muscle-select"
                    value={muscleGroup}
                    onChange={(e) => setMuscleGroup(e.target.value as MuscleGroup)}
                    className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base text-zinc-100 focus:border-blue-500 focus:outline-none"
                  >
                    {MUSCLE_GROUPS.map((group) => (
                      <option key={group} value={group}>
                        {group}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="exercise-equipment-select"
                    className="mb-1.5 block text-sm font-medium text-zinc-300"
                  >
                    Equipamiento
                  </label>
                  <select
                    id="exercise-equipment-select"
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value as EquipmentType)}
                    className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base text-zinc-100 focus:border-blue-500 focus:outline-none"
                  >
                    {EQUIPMENT_TYPES.map((eq) => (
                      <option key={eq} value={eq}>
                        {eq}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Descanso por defecto con chips rápidos a una mano */}
          <div>
            <label
              htmlFor="exercise-rest-input"
              className="mb-1.5 flex items-center justify-between text-sm font-medium text-zinc-300"
            >
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-blue-400" />
                Descanso automático al completar serie
              </span>
              <span className="text-xs font-semibold text-blue-400">
                {formatRestSecondsLabel(parsedRestSeconds)}
              </span>
            </label>

            <div className="mb-2.5 grid grid-cols-3 gap-2">
              {REST_PRESETS_SECONDS.map((preset) => {
                const isSelected = parsedRestSeconds === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRestSecondsText(String(preset))}
                    className={`min-h-11 rounded-xl border text-sm font-semibold ${
                      isSelected
                        ? 'border-blue-500 bg-blue-600/20 text-blue-300'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-300 active:bg-zinc-800'
                    }`}
                  >
                    {formatRestSecondsLabel(preset)}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <input
                id="exercise-rest-input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={restSecondsText}
                onChange={(e) => setRestSecondsText(e.target.value)}
                aria-label="Descanso personalizado en segundos"
                className="h-12 w-28 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-center text-base font-semibold tabular-nums text-zinc-100 focus:border-blue-500 focus:outline-none"
              />
              <span className="text-sm text-zinc-400">segundos (entre 15 y 600 s)</span>
            </div>
          </div>

          {/* Notas fijas del ejercicio */}
          <div>
            <label
              htmlFor="exercise-notes-textarea"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-300"
            >
              <FileText className="h-4 w-4 text-zinc-400" />
              Notas fijas del ejercicio (opcional)
            </label>
            <textarea
              id="exercise-notes-textarea"
              rows={2}
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Asiento en punto 4, agarre neutro cerrado, controlar bajada 2 s"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-base font-semibold text-white shadow-lg shadow-blue-600/20 active:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting
                ? 'Guardando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Crear ejercicio'}
            </button>

            {isEditing && exerciseToEdit.isCustom && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleArchive}
                className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                  confirmArchive
                    ? 'border-rose-500 bg-rose-600 text-white'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300 active:bg-rose-500/20'
                }`}
              >
                <Trash2 className="h-4 w-4" />
                {confirmArchive
                  ? 'Pulsa otra vez para confirmar eliminación'
                  : 'Eliminar ejercicio propio'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
