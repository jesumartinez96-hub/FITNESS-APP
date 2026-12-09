import type { DropsetStep, PerformedSet, WorkoutExerciseBlock } from './models';

/**
 * Redondea un número a 1 decimal para visualización limpia de 1RM y volúmenes.
 */
export function roundTo1Decimal(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10) / 10;
}

/**
 * Formatea pesos introducidos en kg conservando hasta 2 decimales exactos (p. ej. discos de 1.25 kg)
 * sin ceros finales innecesarios (80 -> "80", 82.5 -> "82.5", 1.25 -> "1.25").
 */
export function formatWeightKg(weightKg: number): string {
  if (!Number.isFinite(weightKg) || weightKg < 0) return '0';
  const rounded = Math.round(weightKg * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

/**
 * Formatea valores estimados de 1RM a un máximo de 1 decimal.
 */
export function formatEstimated1RMKg(value: number): string {
  const rounded = roundTo1Decimal(value);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * Fórmula clásica de Epley para estimar el 1RM (ADR-002):
 * - Si W <= 0 o R <= 0 -> 0 (peso corporal 0 kg sin lastre no genera 1RM en kg)
 * - Si R === 1 -> W
 * - Si R > 1 -> W * (1 + R / 30)
 */
export function epley1RM(weightKg: number, reps: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(reps)) {
    return 0;
  }
  if (weightKg <= 0 || reps <= 0) {
    return 0;
  }
  if (reps === 1) {
    return weightKg;
  }
  return weightKg * (1 + reps / 30);
}

function isValidWeight(weightKg: number | null | undefined): weightKg is number {
  return typeof weightKg === 'number' && Number.isFinite(weightKg) && weightKg >= 0;
}

function isValidPositiveReps(reps: number | null | undefined): reps is number {
  return typeof reps === 'number' && Number.isFinite(reps) && reps > 0;
}

function isValidDropsetStep(step: DropsetStep): step is { id: string; weightKg: number; reps: number } {
  return isValidWeight(step.weightKg) && isValidPositiveReps(step.reps);
}

/**
 * Determina si una serie es una serie efectiva de trabajo (ADR-002):
 * - Debe estar completada (completed === true)
 * - NO puede ser de Calentamiento (type !== 'warmup')
 * - Debe contener peso (>= 0 kg) y repeticiones (> 0) válidas
 */
export function isEffectiveSet(set: PerformedSet): boolean {
  if (!set.completed || set.type === 'warmup') {
    return false;
  }

  if (set.type === 'dropset') {
    return Array.isArray(set.drops) && set.drops.some(isValidDropsetStep);
  }

  return isValidWeight(set.weightKg) && isValidPositiveReps(set.reps);
}

/**
 * Calcula el 1RM estimado (Epley) de una serie efectiva evitando inflado artificial (ADR-002):
 * - Calentamiento o incompleta -> 0
 * - Normal y Fallo -> Epley(weightKg, reps)
 * - Rest-Pause y Myo-Reps -> Epley(weightKg, reps) usando SOLO el primer tramo/activación
 * - Dropset -> Máximo Epley individual entre sus sub-escalones válidos
 */
export function estimateSet1RMKg(set: PerformedSet): number {
  if (!isEffectiveSet(set)) {
    return 0;
  }

  if (set.type === 'dropset') {
    const validSteps = (set.drops ?? []).filter(isValidDropsetStep);
    let max1RM = 0;
    for (const step of validSteps) {
      const step1RM = epley1RM(step.weightKg, step.reps);
      if (step1RM > max1RM) {
        max1RM = step1RM;
      }
    }
    return max1RM;
  }

  // Para normal, failure, rest_pause y myo_reps se usa exclusivamente set.reps (primer tramo)
  return epley1RM(set.weightKg!, set.reps!);
}

/**
 * Obtiene el mayor peso efectivo movido en la serie (para PR de Mayor Peso).
 */
export function getSetMaxWeightKg(set: PerformedSet): number {
  if (!isEffectiveSet(set)) {
    return 0;
  }

  if (set.type === 'dropset') {
    const validSteps = (set.drops ?? []).filter(isValidDropsetStep);
    let maxWeight = 0;
    for (const step of validSteps) {
      if (step.weightKg > maxWeight) {
        maxWeight = step.weightKg;
      }
    }
    return maxWeight;
  }

  return set.weightKg ?? 0;
}

/**
 * Calcula el volumen/tonelaje efectivo en kg de una serie (ADR-001 y ADR-002):
 * - Calentamiento o incompleta -> 0
 * - Normal / Fallo -> weightKg * reps
 * - Rest-Pause / Myo-Reps -> weightKg * (reps + suma de miniSetsReps válidas)
 * - Dropset -> suma de (step.weightKg * step.reps) de todos los escalones válidos
 */
export function calculateSetVolumeKg(set: PerformedSet): number {
  if (!isEffectiveSet(set)) {
    return 0;
  }

  if (set.type === 'dropset') {
    const validSteps = (set.drops ?? []).filter(isValidDropsetStep);
    return validSteps.reduce((acc, step) => acc + step.weightKg * step.reps, 0);
  }

  if (set.type === 'rest_pause' || set.type === 'myo_reps') {
    const extraMiniReps = (set.miniSetsReps ?? [])
      .filter((r): r is number => typeof r === 'number' && Number.isFinite(r) && r > 0)
      .reduce((acc, r) => acc + r, 0);
    return set.weightKg! * (set.reps! + extraMiniReps);
  }

  return set.weightKg! * set.reps!;
}

/**
 * Calcula el tonelaje total y número de series efectivas de un entrenamiento completo
 * excluyendo estrictamente las series de calentamiento y las no completadas.
 */
export function calculateWorkoutTotals(blocks: WorkoutExerciseBlock[]): {
  totalVolumeKg: number;
  effectiveSetsCount: number;
} {
  let totalVolumeKg = 0;
  let effectiveSetsCount = 0;

  for (const block of blocks) {
    for (const set of block.sets) {
      if (isEffectiveSet(set)) {
        effectiveSetsCount += 1;
        totalVolumeKg += calculateSetVolumeKg(set);
      }
    }
  }

  return {
    totalVolumeKg: Math.round(totalVolumeKg * 100) / 100,
    effectiveSetsCount
  };
}

/**
 * Formatea una serie previa para mostrarla de forma compacta en la columna "Anterior" estilo Hevy.
 * Incluye también series de calentamiento previas para servir de referencia al calentar.
 */
export function formatPreviousSetReference(set: PerformedSet | undefined): string {
  if (!set) {
    return '—';
  }

  if (set.type === 'dropset') {
    const validSteps = (set.drops ?? []).filter(isValidDropsetStep);
    if (validSteps.length === 0) return '—';
    return validSteps.map((s) => `${formatWeightKg(s.weightKg)}×${s.reps}`).join(' → ');
  }

  if (!isValidWeight(set.weightKg) || !isValidPositiveReps(set.reps)) {
    return '—';
  }

  if (set.type === 'rest_pause' || set.type === 'myo_reps') {
    const validMini = (set.miniSetsReps ?? []).filter(
      (r): r is number => typeof r === 'number' && Number.isFinite(r) && r > 0
    );
    const allReps = [set.reps, ...validMini].join('+');
    return `${formatWeightKg(set.weightKg)} kg × ${allReps}`;
  }

  return `${formatWeightKg(set.weightKg)} kg × ${set.reps}`;
}
