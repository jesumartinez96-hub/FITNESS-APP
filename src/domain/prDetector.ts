import {
  calculateSetVolumeKg,
  estimateSet1RMKg,
  getSetMaxWeightKg,
  isEffectiveSet
} from './formulas';
import type {
  ExerciseLogEntry,
  ExercisePRBaseline,
  PRBadgeType,
  PerformedSet
} from './models';

const EPSILON = 1e-6;

/**
 * Construye la línea base histórica de récords de un ejercicio a partir de sus sesiones previas.
 * Solo considera métricas efectivas (las series de calentamiento jamás contaminan los récords).
 */
export function buildPRBaselineFromLogs(previousLogs: ExerciseLogEntry[]): ExercisePRBaseline {
  if (previousLogs.length === 0) {
    return {
      hasPriorHistory: false,
      maxWeightKg: 0,
      max1RMKg: 0,
      maxSetVolumeKg: 0
    };
  }

  let hasAnyEffectiveHistory = false;
  let maxWeightKg = 0;
  let max1RMKg = 0;
  let maxSetVolumeKg = 0;

  for (const log of previousLogs) {
    // Recalcular siempre desde las series del log por máxima seguridad e integridad
    for (const set of log.sets) {
      if (!isEffectiveSet(set)) continue;
      hasAnyEffectiveHistory = true;

      const weight = getSetMaxWeightKg(set);
      const oneRM = estimateSet1RMKg(set);
      const volume = calculateSetVolumeKg(set);

      if (weight > maxWeightKg) maxWeightKg = weight;
      if (oneRM > max1RMKg) max1RMKg = oneRM;
      if (volume > maxSetVolumeKg) maxSetVolumeKg = volume;
    }
  }

  return {
    hasPriorHistory: hasAnyEffectiveHistory,
    maxWeightKg,
    max1RMKg,
    maxSetVolumeKg
  };
}

export interface SessionPREvaluationResult {
  annotatedSets: PerformedSet[];
  totalPRsCount: number;
  sessionStats: {
    bestWeightKg: number;
    bestEstimated1RMKg: number;
    bestSetVolumeKg: number;
    totalEffectiveVolumeKg: number;
  };
  updatedBaseline: ExercisePRBaseline;
}

/**
 * Evalúa todas las series de un ejercicio dentro de una sesión de entrenamiento:
 * - Excluye estrictamente series de calentamiento e incompletas.
 * - Si ya existe historial efectivo previo (hasPriorHistory === true), asigna insignias PR
 *   ('max_weight', 'max_1rm', 'max_volume') cada vez que una serie supera estrictamente el récord
 *   vigente, elevando el listón para las siguientes series de la misma sesión.
 * - Si es la primera sesión histórica del ejercicio, establece la marca base sin inundar
 *   de medallas cada serie de aproximación.
 */
export function evaluateSessionSetsPRs(
  sets: PerformedSet[],
  baseline: ExercisePRBaseline
): SessionPREvaluationResult {
  let runningMaxWeight = baseline.maxWeightKg;
  let runningMax1RM = baseline.max1RMKg;
  let runningMaxVolume = baseline.maxSetVolumeKg;

  let bestWeightKg = 0;
  let bestEstimated1RMKg = 0;
  let bestSetVolumeKg = 0;
  let totalEffectiveVolumeKg = 0;
  let totalPRsCount = 0;
  let sawEffectiveSet = false;

  const annotatedSets: PerformedSet[] = sets.map((set) => {
    if (!isEffectiveSet(set)) {
      return {
        ...set,
        achievedPRs: []
      };
    }

    sawEffectiveSet = true;
    const weight = getSetMaxWeightKg(set);
    const oneRM = estimateSet1RMKg(set);
    const volume = calculateSetVolumeKg(set);

    totalEffectiveVolumeKg += volume;
    if (weight > bestWeightKg) bestWeightKg = weight;
    if (oneRM > bestEstimated1RMKg) bestEstimated1RMKg = oneRM;
    if (volume > bestSetVolumeKg) bestSetVolumeKg = volume;

    const achievedPRs: PRBadgeType[] = [];

    if (baseline.hasPriorHistory) {
      if (weight > 0 && weight > runningMaxWeight + EPSILON) {
        achievedPRs.push('max_weight');
        runningMaxWeight = weight;
      }
      if (oneRM > 0 && oneRM > runningMax1RM + EPSILON) {
        achievedPRs.push('max_1rm');
        runningMax1RM = oneRM;
      }
      if (volume > 0 && volume > runningMaxVolume + EPSILON) {
        achievedPRs.push('max_volume');
        runningMaxVolume = volume;
      }
    } else {
      if (weight > runningMaxWeight) runningMaxWeight = weight;
      if (oneRM > runningMax1RM) runningMax1RM = oneRM;
      if (volume > runningMaxVolume) runningMaxVolume = volume;
    }

    totalPRsCount += achievedPRs.length;

    return {
      ...set,
      achievedPRs
    };
  });

  return {
    annotatedSets,
    totalPRsCount,
    sessionStats: {
      bestWeightKg,
      bestEstimated1RMKg,
      bestSetVolumeKg,
      totalEffectiveVolumeKg: Math.round(totalEffectiveVolumeKg * 100) / 100
    },
    updatedBaseline: {
      hasPriorHistory: baseline.hasPriorHistory || sawEffectiveSet,
      maxWeightKg: runningMaxWeight,
      max1RMKg: runningMax1RM,
      maxSetVolumeKg: runningMaxVolume
    }
  };
}
