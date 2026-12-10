import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Plus, Search, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../../db/database';
import { filterExercisesInMemory } from '../../db/repositories/exerciseRepository';
import {
  applyPredictiveSuggestion,
  getPredictiveSuggestions
} from '../../domain/exerciseSearch';
import {
  MUSCLE_GROUPS,
  type Exercise,
  type MuscleGroup
} from '../../domain/models';
import { ExerciseFormModal } from './ExerciseFormModal';
import { ExerciseIllustration } from './ExerciseIllustration';
import { PredictiveSearchChips } from './PredictiveSearchChips';

interface ExercisePickerModalProps {
  isOpen: boolean;
  title?: string;
  selectionMode?: 'multiple' | 'single';
  excludeExerciseId?: string;
  confirmLabelSingle?: string;
  onClose: () => void;
  onConfirmSelection: (selectedExercises: Exercise[]) => void;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  isOpen,
  title = 'Añadir ejercicios',
  selectionMode = 'multiple',
  excludeExerciseId,
  confirmLabelSingle = 'Reemplazar ejercicio',
  onClose,
  onConfirmSelection
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'Todos'>('Todos');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedMuscle('Todos');
      setSelectedIds([]);
    }
  }, [isOpen]);

  const allExercises = useLiveQuery(async () => db.exercises.toArray(), [], []);

  const filteredExercises = useMemo(() => {
    return filterExercisesInMemory(allExercises, {
      query: searchQuery,
      muscleGroup: selectedMuscle
    });
  }, [allExercises, searchQuery, selectedMuscle]);

  const predictiveSuggestions = useMemo(
    () => getPredictiveSuggestions(filteredExercises, searchQuery),
    [filteredExercises, searchQuery]
  );

  if (!isOpen) return null;

  const toggleSelect = (exerciseId: string) => {
    if (excludeExerciseId && exerciseId === excludeExerciseId) {
      return;
    }
    if (selectionMode === 'single') {
      setSelectedIds((prev) => (prev[0] === exerciseId ? [] : [exerciseId]));
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(exerciseId)
        ? prev.filter((id) => id !== exerciseId)
        : [...prev, exerciseId]
    );
  };

  const handleConfirm = () => {
    if (selectedIds.length === 0) return;
    const byId = new Map(allExercises.map((ex) => [ex.id, ex]));
    const orderedSelection = selectedIds
      .map((id) => byId.get(id))
      .filter((ex): ex is Exercise => ex !== undefined);
    onConfirmSelection(orderedSelection);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-zinc-950 pt-safe pb-safe"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="mx-auto flex h-full w-full max-w-lg flex-col px-4">
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-2 py-3">
          <h2 className="text-lg font-bold text-zinc-100">{title}</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="flex min-h-11 items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-blue-300 active:bg-zinc-800"
            >
              <Plus className="h-4 w-4" />
              <span>Crear propio</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar selector"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-900 text-zinc-300 active:bg-zinc-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Buscador predictivo */}
        <div className="mb-2.5 shrink-0 space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              inputMode="search"
              data-testid="picker-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar (ej. banca mancuerna, rdl, smith...)"
              className={`h-12 w-full rounded-2xl border border-zinc-800 bg-zinc-900 pl-11 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none ${
                searchQuery.length > 0 ? 'pr-12' : 'pr-4'
              }`}
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-zinc-400 active:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <PredictiveSearchChips
            suggestions={predictiveSuggestions}
            onSelectSuggestion={(word) =>
              setSearchQuery((prev) => applyPredictiveSuggestion(prev, word))
            }
          />
        </div>

        {/* Filtro rápido por grupo muscular */}
        <div className="no-scrollbar -mx-4 mb-3 flex shrink-0 items-center gap-2 overflow-x-auto px-4 pb-1">
          <button
            type="button"
            onClick={() => setSelectedMuscle('Todos')}
            className={`min-h-11 shrink-0 rounded-xl border px-3.5 text-sm font-medium ${
              selectedMuscle === 'Todos'
                ? 'border-blue-500 bg-blue-600 text-white'
                : 'border-zinc-800 bg-zinc-900 text-zinc-300'
            }`}
          >
            Todos
          </button>
          {MUSCLE_GROUPS.map((muscle) => (
            <button
              key={muscle}
              type="button"
              onClick={() => setSelectedMuscle(muscle)}
              className={`min-h-11 shrink-0 rounded-xl border px-3.5 text-sm font-medium ${
                selectedMuscle === muscle
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300'
              }`}
            >
              {muscle}
            </button>
          ))}
        </div>

        {/* Lista desplazable */}
        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
          <ul className="space-y-2">
            {filteredExercises.map((exercise) => {
              const isExcluded = Boolean(
                excludeExerciseId && exercise.id === excludeExerciseId
              );
              const isSelected = !isExcluded && selectedIds.includes(exercise.id);
              const selectionOrder = selectedIds.indexOf(exercise.id) + 1;

              return (
                <li key={exercise.id}>
                  <button
                    type="button"
                    disabled={isExcluded}
                    data-testid={`picker-item-${exercise.id}`}
                    onClick={() => toggleSelect(exercise.id)}
                    className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left ${
                      isExcluded
                        ? 'cursor-not-allowed border-zinc-800/60 bg-zinc-900/40 opacity-60'
                        : isSelected
                          ? 'border-blue-500 bg-blue-600/15'
                          : 'border-zinc-800/90 bg-zinc-900/90 active:bg-zinc-800'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <ExerciseIllustration exercise={exercise} variant="thumb" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-base font-semibold text-zinc-100">
                          {exercise.name}
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-400">
                          {exercise.muscleGroup} · {exercise.equipment}
                        </div>
                      </div>
                    </div>

                    {isExcluded ? (
                      <span className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-semibold text-zinc-400">
                        Actual
                      </span>
                    ) : (
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          isSelected
                            ? 'border-blue-400 bg-blue-600 text-white'
                            : 'border-zinc-700 bg-zinc-950 text-transparent'
                        }`}
                      >
                        {isSelected ? (
                          selectionMode === 'single' ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            selectionOrder
                          )
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Botón inferior fijo a una mano */}
        <div className="border-t border-zinc-800 pt-3 pb-2">
          <button
            type="button"
            data-testid="picker-confirm-btn"
            disabled={selectedIds.length === 0}
            onClick={handleConfirm}
            className="flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-base font-semibold text-white shadow-lg shadow-blue-600/25 active:bg-blue-700 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none"
          >
            {selectionMode === 'single'
              ? selectedIds.length === 0
                ? 'Selecciona un ejercicio para reemplazar'
                : confirmLabelSingle
              : selectedIds.length === 0
                ? 'Selecciona al menos un ejercicio'
                : selectedIds.length === 1
                  ? 'Añadir 1 ejercicio'
                  : `Añadir ${selectedIds.length} ejercicios`}
          </button>
        </div>
      </div>

      <ExerciseFormModal
        isOpen={createModalOpen}
        exerciseToEdit={null}
        initialName={searchQuery.trim()}
        onClose={() => setCreateModalOpen(false)}
        onSaved={(created) => {
          setSelectedIds((prev) =>
            selectionMode === 'single' ? [created.id] : [...prev, created.id]
          );
        }}
      />
    </div>
  );
};
