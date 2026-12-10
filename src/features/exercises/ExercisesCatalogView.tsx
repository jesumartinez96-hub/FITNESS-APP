import { useLiveQuery } from 'dexie-react-hooks';
import {
  ChevronRight,
  Clock,
  Dumbbell,
  FileText,
  Plus,
  Search,
  Sparkles,
  X
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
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
import {
  ExerciseFormModal,
  formatRestSecondsLabel
} from './ExerciseFormModal';
import { ExerciseIllustration } from './ExerciseIllustration';
import { PredictiveSearchChips } from './PredictiveSearchChips';

export const ExercisesCatalogView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'Todos'>('Todos');
  const [onlyCustom, setOnlyCustom] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [prefillName, setPrefillName] = useState('');

  const allExercises = useLiveQuery(
    async () => db.exercises.toArray(),
    [],
    null
  );

  const filteredExercises = useMemo(() => {
    if (!allExercises) return [];
    return filterExercisesInMemory(allExercises, {
      query: searchQuery,
      muscleGroup: selectedMuscle,
      onlyCustom
    });
  }, [allExercises, searchQuery, selectedMuscle, onlyCustom]);

  const predictiveSuggestions = useMemo(
    () => getPredictiveSuggestions(filteredExercises, searchQuery),
    [filteredExercises, searchQuery]
  );

  const customCount = useMemo(() => {
    if (!allExercises) return 0;
    return allExercises.filter((ex) => !ex.isArchived && ex.isCustom).length;
  }, [allExercises]);

  const openCreateModal = (suggestedName = '') => {
    setEditingExercise(null);
    setPrefillName(suggestedName);
    setModalOpen(true);
  };

  const openEditModal = (exercise: Exercise) => {
    setEditingExercise(exercise);
    setPrefillName('');
    setModalOpen(true);
  };

  return (
    <section aria-label="Catálogo de ejercicios" className="space-y-4">
      {/* Cabecera de sección con botón táctil >= 44x44px */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
            Ejercicios
          </h1>
          <p className="text-xs text-zinc-400">
            {allExercises === null
              ? 'Cargando catálogo local...'
              : `${filteredExercises.length} ${
                  filteredExercises.length === 1 ? 'disponible' : 'disponibles'
                } · ${customCount} ${customCount === 1 ? 'propio' : 'propios'}`}
          </p>
        </div>

        <button
          type="button"
          data-testid="btn-new-exercise"
          onClick={() => openCreateModal('')}
          className="flex min-h-11 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-md shadow-blue-600/20 active:bg-blue-700"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Nuevo</span>
        </button>
      </div>

      {/* Buscador predictivo tolerante a erratas, prefijos y sinónimos (font-size >= 16px) */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            inputMode="search"
            data-testid="search-exercises-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar (ej. banca mancuerna, rdl, smith...)"
            aria-label="Buscar ejercicio"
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

      {/* Carrusel táctil horizontal de filtros por músculo */}
      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1">
        <button
          type="button"
          onClick={() => {
            setSelectedMuscle('Todos');
            setOnlyCustom(false);
          }}
          className={`min-h-11 shrink-0 rounded-xl border px-3.5 text-sm font-medium ${
            selectedMuscle === 'Todos' && !onlyCustom
              ? 'border-blue-500 bg-blue-600 text-white'
              : 'border-zinc-800 bg-zinc-900 text-zinc-300 active:bg-zinc-800'
          }`}
        >
          Todos
        </button>

        <button
          type="button"
          data-testid="filter-only-custom"
          onClick={() => setOnlyCustom((prev) => !prev)}
          className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium ${
            onlyCustom
              ? 'border-blue-500 bg-blue-600 text-white'
              : 'border-zinc-800 bg-zinc-900 text-zinc-300 active:bg-zinc-800'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Mis ejercicios</span>
        </button>

        {MUSCLE_GROUPS.map((muscle) => {
          const active = selectedMuscle === muscle;
          return (
            <button
              key={muscle}
              type="button"
              onClick={() => setSelectedMuscle(muscle)}
              className={`min-h-11 shrink-0 rounded-xl border px-3.5 text-sm font-medium ${
                active
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 active:bg-zinc-800'
              }`}
            >
              {muscle}
            </button>
          );
        })}
      </div>

      {/* Lista de tarjetas táctiles */}
      {allExercises !== null && filteredExercises.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800 text-zinc-400">
            <Dumbbell className="h-6 w-6" />
          </div>
          <p className="text-base font-semibold text-zinc-200">
            No encontramos ejercicios con ese filtro
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            Puedes añadirlo a tu catálogo personal en un toque.
          </p>
          <button
            type="button"
            onClick={() => openCreateModal(searchQuery.trim())}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white active:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            <span>
              {searchQuery.trim().length > 0
                ? `Crear "${searchQuery.trim()}"`
                : 'Crear ejercicio propio'}
            </span>
          </button>
        </div>
      ) : (
        <ul className="space-y-2.5" data-testid="exercises-list">
          {filteredExercises.map((exercise) => (
            <li key={exercise.id}>
              <button
                type="button"
                onClick={() => openEditModal(exercise)}
                className="flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/90 px-3.5 py-3 text-left transition-colors active:bg-zinc-800/90"
              >
                <ExerciseIllustration exercise={exercise} variant="thumb" />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-base font-semibold text-zinc-100">
                      {exercise.name}
                    </span>
                    {exercise.isCustom && (
                      <span className="shrink-0 rounded-md border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 text-[11px] font-semibold text-blue-300">
                        Propio
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
                    <span className="font-medium text-zinc-300">
                      {exercise.muscleGroup}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{exercise.equipment}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-zinc-400">
                      <Clock className="h-3 w-3 text-zinc-500" />
                      {formatRestSecondsLabel(exercise.defaultRestSeconds)}
                    </span>
                  </div>

                  {exercise.notes.length > 0 && (
                    <div className="mt-1.5 flex items-center gap-1.5 truncate text-xs text-blue-300/90">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                      <span className="truncate">{exercise.notes}</span>
                    </div>
                  )}
                </div>

                <ChevronRight className="h-5 w-5 shrink-0 text-zinc-600" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <ExerciseFormModal
        isOpen={modalOpen}
        exerciseToEdit={editingExercise}
        initialName={prefillName}
        initialMuscleGroup={selectedMuscle !== 'Todos' ? selectedMuscle : 'Pecho'}
        onClose={() => setModalOpen(false)}
      />
    </section>
  );
};
