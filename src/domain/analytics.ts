import {
  calculateWorkoutTotals,
  estimateSet1RMKg,
  getSetMaxWeightKg,
  isEffectiveSet,
  roundTo1Decimal
} from './formulas';
import type {
  ExerciseLogEntry,
  MonthlyVolumePoint,
  OneRMHistoryPoint,
  Workout
} from './models';

const SPANISH_SHORT_MONTHS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic'
] as const;

function formatShortSpanishDate(timestampMs: number): string {
  const d = new Date(timestampMs);
  const day = d.getDate();
  const month = SPANISH_SHORT_MONTHS[d.getMonth()] ?? '';
  return `${day} ${month}`;
}

function getLocalMonthKeyAndLabel(timestampMs: number): { monthKey: string; monthLabel: string } {
  const d = new Date(timestampMs);
  const year = d.getFullYear();
  const monthIndex = d.getMonth();
  const monthNumber = String(monthIndex + 1).padStart(2, '0');
  const monthName = SPANISH_SHORT_MONTHS[monthIndex] ?? '';
  return {
    monthKey: `${year}-${monthNumber}`,
    monthLabel: `${monthName} ${year}`
  };
}

/**
 * Genera la serie temporal ordenada cronológicamente del mejor 1RM estimado (Epley)
 * por sesión para un ejercicio dado, excluyendo sesiones de solo calentamiento o 0 kg.
 */
export function buildExercise1RMTimeline(logs: ExerciseLogEntry[]): OneRMHistoryPoint[] {
  const sortedLogs = [...logs].sort((a, b) => a.performedAt - b.performedAt);
  const points: OneRMHistoryPoint[] = [];

  for (const log of sortedLogs) {
    let best1RM = 0;
    let bestWeight = 0;

    for (const set of log.sets) {
      if (!isEffectiveSet(set)) continue;
      const set1RM = estimateSet1RMKg(set);
      const setWeight = getSetMaxWeightKg(set);
      if (set1RM > best1RM) best1RM = set1RM;
      if (setWeight > bestWeight) bestWeight = setWeight;
    }

    if (best1RM > 0) {
      points.push({
        workoutId: log.workoutId,
        performedAt: log.performedAt,
        dateLabel: formatShortSpanishDate(log.performedAt),
        estimated1RMKg: roundTo1Decimal(best1RM),
        bestWeightKg: roundTo1Decimal(bestWeight)
      });
    }
  }

  return points;
}

/**
 * Agrupa el historial de entrenamientos por mes natural (YYYY-MM en hora local)
 * calculando tonelaje efectivo en kg (excluyendo siempre calentamiento), sesiones y series efectivas.
 */
export function aggregateMonthlyVolume(workouts: Workout[]): MonthlyVolumePoint[] {
  const buckets = new Map<string, MonthlyVolumePoint>();

  for (const workout of workouts) {
    const { monthKey, monthLabel } = getLocalMonthKeyAndLabel(workout.finishedAt);
    // Recalcular totales desde workout.exercises para garantizar exclusión estricta de calentamiento
    const { totalVolumeKg, effectiveSetsCount } = calculateWorkoutTotals(workout.exercises);

    const existing = buckets.get(monthKey);
    if (existing) {
      existing.totalVolumeKg = roundTo1Decimal(existing.totalVolumeKg + totalVolumeKg);
      existing.workoutsCount += 1;
      existing.effectiveSetsCount += effectiveSetsCount;
    } else {
      buckets.set(monthKey, {
        monthKey,
        monthLabel,
        totalVolumeKg: roundTo1Decimal(totalVolumeKg),
        workoutsCount: 1,
        effectiveSetsCount
      });
    }
  }

  return [...buckets.values()].sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}
