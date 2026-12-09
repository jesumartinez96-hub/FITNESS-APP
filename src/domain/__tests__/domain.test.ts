import { describe, expect, it } from 'vitest';
import {
  normalizeSearchText,
  parseRepsInput,
  parseWeightInputKg
} from '../../services/numberParser';
import { aggregateMonthlyVolume, buildExercise1RMTimeline } from '../analytics';
import { createBackupPayload, parseAndValidateBackupJson } from '../backupSchema';
import {
  calculateSetVolumeKg,
  calculateWorkoutTotals,
  epley1RM,
  estimateSet1RMKg,
  formatEstimated1RMKg,
  formatPreviousSetReference,
  formatWeightKg,
  isEffectiveSet
} from '../formulas';
import type { ExerciseLogEntry, PerformedSet, Workout } from '../models';
import { buildPRBaselineFromLogs, evaluateSessionSetsPRs } from '../prDetector';

describe('Parser numérico iOS y normalización de búsqueda en español', () => {
  it('convierte pesos con punto y coma decimal (teclado español iOS) y soporta 0 kg', () => {
    expect(parseWeightInputKg('80')).toBe(80);
    expect(parseWeightInputKg('82,5')).toBe(82.5);
    expect(parseWeightInputKg('82.5')).toBe(82.5);
    expect(parseWeightInputKg(' 1,25 ')).toBe(1.25);
    expect(parseWeightInputKg('0')).toBe(0);
    expect(parseWeightInputKg(0)).toBe(0);
  });

  it('rechaza entradas de peso vacías, negativas o mal formadas', () => {
    expect(parseWeightInputKg('')).toBeNull();
    expect(parseWeightInputKg('   ')).toBeNull();
    expect(parseWeightInputKg('-10')).toBeNull();
    expect(parseWeightInputKg(-2.5)).toBeNull();
    expect(parseWeightInputKg('80,5,2')).toBeNull();
    expect(parseWeightInputKg('abc')).toBeNull();
    expect(parseWeightInputKg(Number.NaN)).toBeNull();
  });

  it('valida repeticiones enteras y normaliza tildes en búsquedas en español', () => {
    expect(parseRepsInput('12')).toBe(12);
    expect(parseRepsInput('0')).toBe(0);
    expect(parseRepsInput('12.5')).toBeNull();
    expect(parseRepsInput('-3')).toBeNull();

    expect(normalizeSearchText('  Jalón al Pecho  ')).toBe('jalon al pecho');
    expect(normalizeSearchText('Extensión de Cuádriceps')).toBe('extension de cuadriceps');
  });
});

describe('Fórmulas de 1RM Epley, Volumen y Exclusión de Calentamiento', () => {
  it('calcula Epley exactamente (1 rep = peso directo, >1 rep = W*(1+R/30), 0 kg = 0)', () => {
    expect(epley1RM(100, 1)).toBe(100);
    expect(epley1RM(100, 10)).toBeCloseTo(133.3333, 3);
    expect(formatEstimated1RMKg(epley1RM(100, 10))).toBe('133.3');
    expect(epley1RM(0, 15)).toBe(0);
    expect(epley1RM(80, 0)).toBe(0);
    expect(formatWeightKg(1.25)).toBe('1.25');
    expect(formatWeightKg(80)).toBe('80');
  });

  it('excluye siempre las series de Calentamiento y las incompletas de 1RM y volumen', () => {
    const warmupSet: PerformedSet = {
      id: 's1',
      type: 'warmup',
      weightKg: 60,
      reps: 10,
      completed: true
    };
    const incompleteNormal: PerformedSet = {
      id: 's2',
      type: 'normal',
      weightKg: 100,
      reps: 8,
      completed: false
    };

    expect(isEffectiveSet(warmupSet)).toBe(false);
    expect(estimateSet1RMKg(warmupSet)).toBe(0);
    expect(calculateSetVolumeKg(warmupSet)).toBe(0);

    expect(isEffectiveSet(incompleteNormal)).toBe(false);
    expect(estimateSet1RMKg(incompleteNormal)).toBe(0);
    expect(calculateSetVolumeKg(incompleteNormal)).toBe(0);
  });

  it('evita inflar el 1RM en Rest-Pause y Myo-Reps (usa solo tramo 1) pero sí suma todo su volumen', () => {
    const restPauseSet: PerformedSet = {
      id: 'rp1',
      type: 'rest_pause',
      weightKg: 80,
      reps: 10,
      miniSetsReps: [4, 3],
      completed: true
    };
    const myoSet: PerformedSet = {
      id: 'myo1',
      type: 'myo_reps',
      weightKg: 50,
      reps: 15,
      miniSetsReps: [5, 5, 4],
      completed: true
    };

    // 1RM toma solo 80 x 10 (= 106.67), jamás 80 x 17 (= 125.33)
    expect(estimateSet1RMKg(restPauseSet)).toBeCloseTo(80 * (1 + 10 / 30), 4);
    // Volumen sí suma 80 * (10 + 4 + 3) = 80 * 17 = 1360 kg
    expect(calculateSetVolumeKg(restPauseSet)).toBe(1360);

    // Myo-Reps: 1RM sobre 50 x 15 (= 75 kg), volumen sobre 50 * (15 + 5 + 5 + 4) = 1450 kg
    expect(estimateSet1RMKg(myoSet)).toBeCloseTo(75, 4);
    expect(calculateSetVolumeKg(myoSet)).toBe(1450);

    expect(formatPreviousSetReference(restPauseSet)).toBe('80 kg × 10+4+3');
  });

  it('evalúa Dropsets tomando el máximo 1RM entre escalones y sumando el tonelaje de todos', () => {
    const dropset: PerformedSet = {
      id: 'd1',
      type: 'dropset',
      weightKg: null,
      reps: null,
      drops: [
        { id: 'st1', weightKg: 80, reps: 10 }, // 1RM = 106.67, vol = 800
        { id: 'st2', weightKg: 60, reps: 10 }, // 1RM = 80.00,  vol = 600
        { id: 'st3', weightKg: 45, reps: 12 }  // 1RM = 63.00,  vol = 540
      ],
      completed: true
    };

    expect(isEffectiveSet(dropset)).toBe(true);
    expect(estimateSet1RMKg(dropset)).toBeCloseTo(80 * (1 + 10 / 30), 4);
    expect(calculateSetVolumeKg(dropset)).toBe(800 + 600 + 540);
    expect(formatPreviousSetReference(dropset)).toBe('80×10 → 60×10 → 45×12');
  });

  it('permite series de peso corporal (0 kg) como series efectivas sin generar falso tonelaje en kg', () => {
    const pullups: PerformedSet = {
      id: 'bw1',
      type: 'normal',
      weightKg: 0,
      reps: 12,
      completed: true
    };

    expect(isEffectiveSet(pullups)).toBe(true);
    expect(estimateSet1RMKg(pullups)).toBe(0);
    expect(calculateSetVolumeKg(pullups)).toBe(0);
    expect(formatPreviousSetReference(pullups)).toBe('0 kg × 12');
  });
});

describe('Detección automática de PRs (Mayor Peso, Mayor 1RM, Mayor Volumen)', () => {
  it('establece línea base en la primera sesión sin spam de medallas y detecta PRs reales en sesiones siguientes', () => {
    const firstSessionSets: PerformedSet[] = [
      { id: 'w1', type: 'warmup', weightKg: 120, reps: 5, completed: true }, // Calentamiento pesado (debe ignorarse)
      { id: 'n1', type: 'normal', weightKg: 80, reps: 10, completed: true }, // 1RM 106.67, vol 800
      { id: 'n2', type: 'normal', weightKg: 85, reps: 8, completed: true }   // 1RM 107.67, vol 680
    ];

    const emptyBaseline = buildPRBaselineFromLogs([]);
    const firstEval = evaluateSessionSetsPRs(firstSessionSets, emptyBaseline);

    expect(firstEval.totalPRsCount).toBe(0);
    expect(firstEval.updatedBaseline.hasPriorHistory).toBe(true);
    expect(firstEval.updatedBaseline.maxWeightKg).toBe(85);
    expect(firstEval.updatedBaseline.maxSetVolumeKg).toBe(800);

    // Simulamos guardar el log de la sesión 1 y hacer una sesión 2
    const logSession1: ExerciseLogEntry = {
      id: 'wk1_b1',
      workoutId: 'wk1',
      exerciseId: 'ex_press_banca_barra',
      performedAt: 1_700_000_000_000,
      notesSnapshot: '',
      sets: firstEval.annotatedSets,
      bestWeightKg: firstEval.sessionStats.bestWeightKg,
      bestEstimated1RMKg: firstEval.sessionStats.bestEstimated1RMKg,
      bestSetVolumeKg: firstEval.sessionStats.bestSetVolumeKg,
      totalEffectiveVolumeKg: firstEval.sessionStats.totalEffectiveVolumeKg
    };

    const baselineForSession2 = buildPRBaselineFromLogs([logSession1]);
    const secondSessionSets: PerformedSet[] = [
      { id: 's2_w', type: 'warmup', weightKg: 150, reps: 10, completed: true }, // Calentamiento ignorado
      { id: 's2_1', type: 'normal', weightKg: 85, reps: 8, completed: true },   // Iguala, no supera -> 0 PRs
      { id: 's2_2', type: 'failure', weightKg: 90, reps: 10, completed: true }, // Bate Peso (90>85), 1RM (120>107.67) y Volumen (900>800)
      { id: 's2_3', type: 'normal', weightKg: 92.5, reps: 5, completed: true }  // Bate solo Mayor Peso (92.5>90)
    ];

    const secondEval = evaluateSessionSetsPRs(secondSessionSets, baselineForSession2);
    expect(secondEval.annotatedSets[0]?.achievedPRs).toEqual([]);
    expect(secondEval.annotatedSets[1]?.achievedPRs).toEqual([]);
    expect(secondEval.annotatedSets[2]?.achievedPRs).toEqual([
      'max_weight',
      'max_1rm',
      'max_volume'
    ]);
    expect(secondEval.annotatedSets[3]?.achievedPRs).toEqual(['max_weight']);
    expect(secondEval.totalPRsCount).toBe(4);
  });
});

describe('Analítica: Evolución de 1RM y Volumen Mensual', () => {
  it('genera puntos de evolución de 1RM ordenados y agrupa volumen mensual sin calentamiento', () => {
    const dec1 = new Date(2026, 11, 5, 18, 0, 0).getTime();
    const dec2 = new Date(2026, 11, 12, 18, 0, 0).getTime();
    const nov1 = new Date(2026, 10, 20, 18, 0, 0).getTime();

    const logs: ExerciseLogEntry[] = [
      {
        id: 'l2',
        workoutId: 'w2',
        exerciseId: 'ex1',
        performedAt: dec2,
        notesSnapshot: '',
        sets: [{ id: 'a', type: 'normal', weightKg: 100, reps: 5, completed: true }],
        bestWeightKg: 100,
        bestEstimated1RMKg: 116.67,
        bestSetVolumeKg: 500,
        totalEffectiveVolumeKg: 500
      },
      {
        id: 'l1',
        workoutId: 'w1',
        exerciseId: 'ex1',
        performedAt: dec1,
        notesSnapshot: '',
        sets: [
          { id: 'w', type: 'warmup', weightKg: 120, reps: 5, completed: true },
          { id: 'b', type: 'normal', weightKg: 90, reps: 5, completed: true }
        ],
        bestWeightKg: 90,
        bestEstimated1RMKg: 105,
        bestSetVolumeKg: 450,
        totalEffectiveVolumeKg: 450
      }
    ];

    const timeline = buildExercise1RMTimeline(logs);
    expect(timeline).toHaveLength(2);
    expect(timeline[0]?.estimated1RMKg).toBe(105);
    expect(timeline[1]?.estimated1RMKg).toBe(116.7);

    const makeWorkout = (id: string, finishedAt: number, normalWeight: number): Workout => {
      const exercises = [
        {
          id: 'b1',
          exerciseId: 'ex1',
          restSeconds: 90,
          notes: '',
          sets: [
            { id: 'sw', type: 'warmup' as const, weightKg: 50, reps: 10, completed: true },
            { id: 'sn', type: 'normal' as const, weightKg: normalWeight, reps: 10, completed: true }
          ]
        }
      ];
      const totals = calculateWorkoutTotals(exercises);
      return {
        id,
        routineId: null,
        title: 'Sesión',
        startedAt: finishedAt - 3600_000,
        finishedAt,
        durationSeconds: 3600,
        notes: '',
        totalVolumeKg: totals.totalVolumeKg,
        effectiveSetsCount: totals.effectiveSetsCount,
        prsCount: 0,
        exercises
      };
    };

    const monthly = aggregateMonthlyVolume([
      makeWorkout('w_dec1', dec1, 80), // 800 kg (el calentamiento de 500 kg se ignora)
      makeWorkout('w_nov1', nov1, 70), // 700 kg
      makeWorkout('w_dec2', dec2, 90)  // 900 kg
    ]);

    expect(monthly).toEqual([
      {
        monthKey: '2026-11',
        monthLabel: 'Nov 2026',
        totalVolumeKg: 700,
        workoutsCount: 1,
        effectiveSetsCount: 1
      },
      {
        monthKey: '2026-12',
        monthLabel: 'Dic 2026',
        totalVolumeKg: 1700,
        workoutsCount: 2,
        effectiveSetsCount: 2
      }
    ]);
  });
});

describe('Validación de Copia de Seguridad JSON', () => {
  it('acepta un backup válido y rechaza JSON corrupto o con esquema ajeno', () => {
    const validPayload = createBackupPayload({
      exercises: [
        {
          id: 'ex_1',
          name: 'Press de Banca',
          muscleGroup: 'Pecho',
          equipment: 'Barra',
          isCustom: false,
          isArchived: false,
          defaultRestSeconds: 120,
          notes: '',
          createdAt: 1000,
          updatedAt: 1000
        }
      ],
      routines: [],
      workouts: [],
      exerciseLogs: [],
      appSettings: null
    });

    const okResult = parseAndValidateBackupJson(JSON.stringify(validPayload));
    expect(okResult.ok).toBe(true);

    const brokenJson = parseAndValidateBackupJson('{ corrupto ');
    expect(brokenJson.ok).toBe(false);

    const wrongApp = parseAndValidateBackupJson(
      JSON.stringify({ ...validPayload, app: 'otra-app' })
    );
    expect(wrongApp.ok).toBe(false);
  });
});
