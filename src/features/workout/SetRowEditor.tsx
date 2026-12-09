import { Check, Plus, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  calculateSetVolumeKg,
  formatPreviousSetReference,
  formatWeightKg
} from '../../domain/formulas';
import type { PerformedSet, SetType } from '../../domain/models';
import {
  canCompleteSet,
  convertPerformedSetType,
  createDropsetStep,
  hydrateEmptySetFromPrevious
} from '../../domain/setFactories';
import { parseRepsInput, parseWeightInputKg } from '../../services/numberParser';
import {
  getSetBadgeAppearance,
  SetTypePickerSheet
} from './SetTypePickerSheet';

interface DecimalKgInputProps {
  value: number | null;
  placeholder?: string;
  ariaLabel: string;
  testId?: string;
  className?: string;
  onChange: (nextKg: number | null) => void;
}

/**
 * Input numérico decimal optimizado para Safari iOS:
 * Conserva la coma o punto intermedio ("82,") mientras el usuario escribe sin saltos de cursor
 * y sincroniza cada valor válido en kg con IndexedDB.
 */
export const DecimalKgInput: React.FC<DecimalKgInputProps> = ({
  value,
  placeholder = 'kg',
  ariaLabel,
  testId,
  className = '',
  onChange
}) => {
  const [text, setText] = useState<string>(
    value !== null ? formatWeightKg(value) : ''
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.activeElement === inputRef.current) {
      return;
    }
    setText(value !== null ? formatWeightKg(value) : '');
  }, [value]);

  const handleChange = (raw: string) => {
    // Permitir vacío o dígitos con una coma/punto opcional mientras se teclea
    if (raw !== '' && !/^\d*[.,]?\d*$/.test(raw)) {
      return;
    }
    setText(raw);

    if (raw.trim() === '') {
      onChange(null);
      return;
    }
    // Si termina en coma o punto ("82,"), esperar al siguiente dígito antes de sobreescribir
    if (raw.endsWith(',') || raw.endsWith('.')) {
      return;
    }

    const parsed = parseWeightInputKg(raw);
    if (parsed !== null) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    if (text.trim() === '') {
      setText('');
      onChange(null);
      return;
    }
    const cleaned = text.endsWith(',') || text.endsWith('.') ? text.slice(0, -1) : text;
    const parsed = parseWeightInputKg(cleaned);
    if (parsed !== null) {
      setText(formatWeightKg(parsed));
      onChange(parsed);
    } else {
      setText(value !== null ? formatWeightKg(value) : '');
    }
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      data-testid={testId}
      aria-label={ariaLabel}
      value={text}
      placeholder={placeholder}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={handleBlur}
      className={`h-11 rounded-xl border border-zinc-700/90 bg-zinc-950 px-2 text-center text-base font-semibold tabular-nums text-zinc-100 placeholder:font-normal placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none ${className}`}
    />
  );
};

interface IntegerRepsInputProps {
  value: number | null;
  placeholder?: string;
  ariaLabel: string;
  testId?: string;
  className?: string;
  onChange: (nextReps: number | null) => void;
}

export const IntegerRepsInput: React.FC<IntegerRepsInputProps> = ({
  value,
  placeholder = 'Reps',
  ariaLabel,
  testId,
  className = '',
  onChange
}) => {
  const handleChange = (raw: string) => {
    if (raw === '') {
      onChange(null);
      return;
    }
    if (!/^\d+$/.test(raw)) {
      return;
    }
    const parsed = parseRepsInput(raw);
    onChange(parsed);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      data-testid={testId}
      aria-label={ariaLabel}
      value={value !== null ? String(value) : ''}
      placeholder={placeholder}
      onChange={(e) => handleChange(e.target.value)}
      className={`h-11 rounded-xl border border-zinc-700/90 bg-zinc-950 px-1.5 text-center text-base font-semibold tabular-nums text-zinc-100 placeholder:font-normal placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none ${className}`}
    />
  );
};

interface SetRowEditorProps {
  set: PerformedSet;
  setIndex: number;
  normalOrderNumber: number;
  previousSet?: PerformedSet;
  canDelete: boolean;
  onUpdateSet: (updated: PerformedSet, justCompleted: boolean) => void;
  onDeleteSet: () => void;
  onValidationNotice?: (msg: string) => void;
}

export const SetRowEditor: React.FC<SetRowEditorProps> = ({
  set,
  setIndex,
  normalOrderNumber,
  previousSet,
  canDelete,
  onUpdateSet,
  onDeleteSet,
  onValidationNotice
}) => {
  const [typeSheetOpen, setTypeSheetOpen] = useState(false);

  const badge = getSetBadgeAppearance(set.type, normalOrderNumber);
  const previousText = formatPreviousSetReference(previousSet);

  const handleToggleComplete = () => {
    if (set.completed) {
      onUpdateSet({ ...set, completed: false, completedAt: undefined }, false);
      return;
    }

    // Si hay casillas vacías pero existe referencia "Anterior", hidratar en 1 toque estilo Hevy
    const candidate = canCompleteSet(set)
      ? set
      : hydrateEmptySetFromPrevious(set, previousSet);

    if (!canCompleteSet(candidate)) {
      onValidationNotice?.(
        'Introduce peso (kg) y repeticiones (> 0) antes de completar la serie.'
      );
      return;
    }

    onUpdateSet(
      {
        ...candidate,
        completed: true,
        completedAt: Date.now()
      },
      true
    );
  };

  const handleTypeChange = (nextType: SetType) => {
    const converted = convertPerformedSetType(set, nextType);
    onUpdateSet(converted, false);
  };

  const handleCopyFromPrevious = () => {
    if (!previousSet) return;
    const hydrated = hydrateEmptySetFromPrevious(set, previousSet);
    onUpdateSet(hydrated, false);
  };

  // Renderizado especializado para DROPSET (Decisión 1A: sub-escalones peso + reps)
  if (set.type === 'dropset') {
    const steps = set.drops ?? [];
    const previewVolume = calculateSetVolumeKg({ ...set, completed: true });

    return (
      <div
        data-testid={`set-row-${setIndex}`}
        className={`rounded-2xl border p-2.5 ${
          set.completed
            ? 'border-emerald-500/40 bg-emerald-500/10'
            : 'border-sky-500/25 bg-zinc-950/60'
        }`}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              data-testid={`set-type-btn-${setIndex}`}
              onClick={() => setTypeSheetOpen(true)}
              aria-label="Cambiar tipo de serie"
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-bold ${badge.className}`}
            >
              {badge.label}
            </button>
            <div className="min-w-0">
              <div className="text-xs font-bold text-sky-300">
                Dropset ({steps.length} escalones)
              </div>
              <button
                type="button"
                disabled={!previousSet}
                onClick={handleCopyFromPrevious}
                className="truncate text-left text-[11px] text-zinc-400 active:text-zinc-200"
              >
                Ant: {previousText}
              </button>
            </div>
          </div>

          <button
            type="button"
            data-testid={`set-complete-btn-${setIndex}`}
            onClick={handleToggleComplete}
            aria-label={set.completed ? 'Desmarcar serie' : 'Completar serie Dropset'}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-bold ${
              set.completed
                ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                : 'border-zinc-700 bg-zinc-900 text-zinc-400 active:bg-zinc-800'
            }`}
          >
            <Check className="h-5 w-5 stroke-[2.6]" />
          </button>
        </div>

        <div className="space-y-2">
          {steps.map((step, stepIdx) => {
            const prevStep =
              previousSet?.type === 'dropset' ? previousSet.drops?.[stepIdx] : undefined;

            return (
              <div key={step.id} className="flex items-center gap-2">
                <span className="w-16 shrink-0 text-xs font-medium text-zinc-400">
                  Bajada {stepIdx + 1}
                </span>
                <DecimalKgInput
                  value={step.weightKg}
                  placeholder={
                    prevStep?.weightKg !== null && prevStep?.weightKg !== undefined
                      ? formatWeightKg(prevStep.weightKg)
                      : 'kg'
                  }
                  ariaLabel={`Peso bajada ${stepIdx + 1} en kg`}
                  testId={`set-${setIndex}-drop-${stepIdx}-kg`}
                  className="min-w-0 flex-1"
                  onChange={(nextKg) => {
                    const nextDrops = steps.map((s, idx) =>
                      idx === stepIdx ? { ...s, weightKg: nextKg } : s
                    );
                    onUpdateSet({ ...set, drops: nextDrops }, false);
                  }}
                />
                <span className="text-xs text-zinc-500">×</span>
                <IntegerRepsInput
                  value={step.reps}
                  placeholder={
                    prevStep?.reps !== null && prevStep?.reps !== undefined
                      ? String(prevStep.reps)
                      : 'Reps'
                  }
                  ariaLabel={`Repeticiones bajada ${stepIdx + 1}`}
                  testId={`set-${setIndex}-drop-${stepIdx}-reps`}
                  className="w-16 shrink-0"
                  onChange={(nextReps) => {
                    const nextDrops = steps.map((s, idx) =>
                      idx === stepIdx ? { ...s, reps: nextReps } : s
                    );
                    onUpdateSet({ ...set, drops: nextDrops }, false);
                  }}
                />
                {steps.length > 2 && (
                  <button
                    type="button"
                    aria-label={`Quitar bajada ${stepIdx + 1}`}
                    onClick={() => {
                      const nextDrops = steps.filter((_, idx) => idx !== stepIdx);
                      onUpdateSet({ ...set, drops: nextDrops }, false);
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid={`set-${setIndex}-add-drop`}
            onClick={() => {
              onUpdateSet(
                { ...set, drops: [...steps, createDropsetStep()] },
                false
              );
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 text-xs font-semibold text-sky-300 active:bg-sky-500/20"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Bajada</span>
          </button>

          {previewVolume > 0 && (
            <span className="text-xs font-medium tabular-nums text-zinc-400">
              Volumen: {formatWeightKg(previewVolume)} kg
            </span>
          )}
        </div>

        <SetTypePickerSheet
          isOpen={typeSheetOpen}
          currentType={set.type}
          canDelete={canDelete}
          onSelectType={handleTypeChange}
          onDeleteSet={onDeleteSet}
          onClose={() => setTypeSheetOpen(false)}
        />
      </div>
    );
  }

  // Fila principal común para Normal, Calentamiento, Fallo, Rest-Pause y Myo-Reps
  const isMiniSetMode = set.type === 'rest_pause' || set.type === 'myo_reps';
  const miniSets = set.miniSetsReps ?? [];
  const totalMiniReps =
    (set.reps ?? 0) +
    miniSets.reduce<number>(
      (acc, r) => acc + (typeof r === 'number' && r > 0 ? r : 0),
      0
    );

  return (
    <div
      data-testid={`set-row-${setIndex}`}
      className={`rounded-2xl border p-2 ${
        set.completed
          ? 'border-emerald-500/40 bg-emerald-500/10'
          : isMiniSetMode
            ? 'border-violet-500/25 bg-zinc-950/60'
            : 'border-zinc-800/80 bg-zinc-950/40'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          data-testid={`set-type-btn-${setIndex}`}
          onClick={() => setTypeSheetOpen(true)}
          aria-label="Cambiar tipo de serie"
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-bold ${badge.className}`}
        >
          {badge.label}
        </button>

        <button
          type="button"
          disabled={!previousSet}
          onClick={handleCopyFromPrevious}
          title="Toca para copiar valores anteriores"
          className="flex h-11 min-w-0 flex-1 items-center justify-center rounded-xl px-0.5 text-center text-[11px] font-medium tabular-nums text-zinc-400 active:bg-zinc-800/60 disabled:pointer-events-none"
        >
          <span className="truncate">{previousText}</span>
        </button>

        <DecimalKgInput
          value={set.weightKg}
          placeholder={
            previousSet?.weightKg !== null && previousSet?.weightKg !== undefined
              ? formatWeightKg(previousSet.weightKg)
              : 'kg'
          }
          ariaLabel={`Peso serie ${setIndex + 1} en kg`}
          testId={`set-${setIndex}-kg`}
          className="w-16 shrink-0"
          onChange={(nextKg) => onUpdateSet({ ...set, weightKg: nextKg }, false)}
        />

        <IntegerRepsInput
          value={set.reps}
          placeholder={
            previousSet?.reps !== null && previousSet?.reps !== undefined
              ? String(previousSet.reps)
              : isMiniSetMode
                ? '1ª'
                : 'Reps'
          }
          ariaLabel={
            isMiniSetMode
              ? `Repeticiones tramo principal serie ${setIndex + 1}`
              : `Repeticiones serie ${setIndex + 1}`
          }
          testId={`set-${setIndex}-reps`}
          className="w-14 shrink-0"
          onChange={(nextReps) => onUpdateSet({ ...set, reps: nextReps }, false)}
        />

        <button
          type="button"
          data-testid={`set-complete-btn-${setIndex}`}
          onClick={handleToggleComplete}
          aria-label={set.completed ? 'Desmarcar serie' : 'Completar serie'}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-bold ${
            set.completed
              ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
              : 'border-zinc-700 bg-zinc-900 text-zinc-400 active:bg-zinc-800'
          }`}
        >
          <Check className="h-5 w-5 stroke-[2.6]" />
        </button>
      </div>

      {/* Chips rápidos de Mini-series para Rest-Pause (RP) y Myo-Reps (MYO) — Decisión 1A */}
      {isMiniSetMode && (
        <div className="mt-2 border-t border-zinc-800/80 pt-2">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-zinc-400">
            <span className="font-semibold text-zinc-300">
              {set.type === 'rest_pause'
                ? 'Mini-series Rest-Pause (mismo peso)'
                : 'Mini-series Myo-Reps (mismo peso)'}
            </span>
            {totalMiniReps > 0 && (
              <span className="tabular-nums text-zinc-300">
                Total: {totalMiniReps} reps
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {miniSets.map((miniRep, miniIdx) => (
              <div
                key={miniIdx}
                className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900/90 pl-2 pr-1 py-0.5"
              >
                <span className="text-xs font-bold text-zinc-400">+</span>
                <IntegerRepsInput
                  value={miniRep}
                  placeholder="Reps"
                  ariaLabel={`Mini-serie ${miniIdx + 1}`}
                  testId={`set-${setIndex}-mini-${miniIdx}`}
                  className="w-13 border-0 bg-transparent px-1"
                  onChange={(val) => {
                    const nextMini = miniSets.map((m, idx) =>
                      idx === miniIdx ? val : m
                    );
                    onUpdateSet({ ...set, miniSetsReps: nextMini }, false);
                  }}
                />
                {miniSets.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Quitar mini-serie ${miniIdx + 1}`}
                    onClick={() => {
                      const nextMini = miniSets.filter((_, idx) => idx !== miniIdx);
                      onUpdateSet({ ...set, miniSetsReps: nextMini }, false);
                    }}
                    className="flex h-9 w-8 items-center justify-center rounded-lg text-zinc-500 active:text-zinc-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              data-testid={`set-${setIndex}-add-mini`}
              onClick={() =>
                onUpdateSet(
                  { ...set, miniSetsReps: [...miniSets, null] },
                  false
                )
              }
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-violet-500/35 bg-violet-500/15 px-3 text-xs font-semibold text-violet-200 active:bg-violet-500/25"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Mini-serie</span>
            </button>
          </div>
        </div>
      )}

      <SetTypePickerSheet
        isOpen={typeSheetOpen}
        currentType={set.type}
        canDelete={canDelete}
        onSelectType={handleTypeChange}
        onDeleteSet={onDeleteSet}
        onClose={() => setTypeSheetOpen(false)}
      />
    </div>
  );
};
