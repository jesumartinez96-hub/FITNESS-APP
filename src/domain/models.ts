export const MUSCLE_GROUPS = [
  'Pecho',
  'Espalda',
  'Hombros',
  'Cuádriceps',
  'Isquios y Glúteo',
  'Bíceps',
  'Tríceps',
  'Abdomen',
  'Gemelos',
  'Antebrazo'
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const EQUIPMENT_TYPES = [
  'Barra',
  'Mancuernas',
  'Máquina',
  'Polea',
  'Peso Corporal',
  'Otro'
] as const;

export type EquipmentType = (typeof EQUIPMENT_TYPES)[number];

export const SET_TYPES = [
  'normal',
  'warmup',
  'failure',
  'dropset',
  'rest_pause',
  'myo_reps'
] as const;

export type SetType = (typeof SET_TYPES)[number];

export interface SetTypeMeta {
  type: SetType;
  shortLabel: string;
  fullName: string;
  description: string;
}

export const SET_TYPE_METADATA: Record<SetType, SetTypeMeta> = {
  normal: {
    type: 'normal',
    shortLabel: 'N',
    fullName: 'Normal',
    description: 'Serie efectiva estándar de trabajo'
  },
  warmup: {
    type: 'warmup',
    shortLabel: 'C',
    fullName: 'Calentamiento',
    description: 'Serie de aproximación (excluida de PRs, 1RM y volumen mensual)'
  },
  failure: {
    type: 'failure',
    shortLabel: 'F',
    fullName: 'Fallo muscular',
    description: 'Serie llevada al fallo técnico o muscular'
  },
  dropset: {
    type: 'dropset',
    shortLabel: 'D',
    fullName: 'Dropset',
    description: 'Bajadas sucesivas de peso sin descanso entre escalones'
  },
  rest_pause: {
    type: 'rest_pause',
    shortLabel: 'RP',
    fullName: 'Rest-Pause',
    description: 'Mismo peso con pausas breves (10-20 s) y mini-series adicionales'
  },
  myo_reps: {
    type: 'myo_reps',
    shortLabel: 'MYO',
    fullName: 'Myo-Reps',
    description: 'Serie de activación seguida de mini-series cortas con el mismo peso'
  }
};

export interface DropsetStep {
  id: string;
  weightKg: number | null;
  reps: number | null;
}

export type PRBadgeType = 'max_weight' | 'max_1rm' | 'max_volume';

export interface PerformedSet {
  id: string;
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  miniSetsReps?: Array<number | null>;
  drops?: DropsetStep[];
  completed: boolean;
  completedAt?: number;
  achievedPRs?: PRBadgeType[];
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles?: MuscleGroup[];
  equipment: EquipmentType;
  isCustom: boolean;
  isArchived: boolean;
  defaultRestSeconds: number;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export interface RoutineSetTemplate {
  id: string;
  type: SetType;
  targetWeightKg: number | null;
  targetReps: number | null;
  targetMiniSetsCount?: number;
  targetDropsCount?: number;
}

export interface RoutineExerciseItem {
  id: string;
  exerciseId: string;
  restSeconds: number;
  notes: string;
  sets: RoutineSetTemplate[];
}

export interface Routine {
  id: string;
  name: string;
  order: number;
  exercises: RoutineExerciseItem[];
  lastPerformedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface WorkoutExerciseBlock {
  id: string;
  exerciseId: string;
  restSeconds: number;
  notes: string;
  sessionNotes?: string;
  sets: PerformedSet[];
}

export interface ActiveRestTimer {
  isRunning: boolean;
  durationSeconds: number;
  targetEndTimeMs: number;
  exerciseId: string;
  alertTriggered: boolean;
}

export interface ActiveWorkoutState {
  id: 'current';
  routineId: string | null;
  title: string;
  startedAt: number;
  notes: string;
  wakeLockEnabled: boolean;
  restTimer: ActiveRestTimer | null;
  exercises: WorkoutExerciseBlock[];
  updatedAt: number;
}

export interface Workout {
  id: string;
  routineId: string | null;
  title: string;
  startedAt: number;
  finishedAt: number;
  durationSeconds: number;
  notes: string;
  exerciseSessionNotes?: Record<string, string>;
  totalVolumeKg: number;
  effectiveSetsCount: number;
  prsCount: number;
  exercises: WorkoutExerciseBlock[];
}

export interface ExerciseLogEntry {
  id: string;
  workoutId: string;
  exerciseId: string;
  performedAt: number;
  notesSnapshot: string;
  sessionNotesSnapshot?: string;
  sets: PerformedSet[];
  bestWeightKg: number;
  bestEstimated1RMKg: number;
  bestSetVolumeKg: number;
  totalEffectiveVolumeKg: number;
}

export interface AppSettings {
  id: 'default';
  defaultRestSeconds: number;
  soundEnabled: boolean;
  wakeLockDefault: boolean;
  lastBackupAt: number | null;
}

export interface ExercisePRBaseline {
  hasPriorHistory: boolean;
  maxWeightKg: number;
  max1RMKg: number;
  maxSetVolumeKg: number;
}

export interface OneRMHistoryPoint {
  workoutId: string;
  performedAt: number;
  dateLabel: string;
  estimated1RMKg: number;
  bestWeightKg: number;
}

export interface MonthlyVolumePoint {
  monthKey: string;
  monthLabel: string;
  totalVolumeKg: number;
  workoutsCount: number;
  effectiveSetsCount: number;
}

export interface BackupPayloadV1 {
  app: 'pwa-fuerza-ios';
  schemaVersion: 1;
  exportedAt: string;
  summary: {
    exercisesCount: number;
    customExercisesCount: number;
    routinesCount: number;
    workoutsCount: number;
  };
  data: {
    exercises: Exercise[];
    routines: Routine[];
    workouts: Workout[];
    exerciseLogs: ExerciseLogEntry[];
    appSettings: AppSettings | null;
  };
}
