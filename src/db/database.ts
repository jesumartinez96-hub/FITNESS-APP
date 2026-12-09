import Dexie, { type Table } from 'dexie';
import type {
  ActiveWorkoutState,
  AppSettings,
  Exercise,
  ExerciseLogEntry,
  Routine,
  Workout
} from '../domain/models';

export class HevyLocalPWA_DB extends Dexie {
  exercises!: Table<Exercise, string>;
  routines!: Table<Routine, string>;
  activeWorkout!: Table<ActiveWorkoutState, string>;
  workouts!: Table<Workout, string>;
  exerciseLogs!: Table<ExerciseLogEntry, string>;
  appSettings!: Table<AppSettings, string>;

  constructor(databaseName = 'HevyLocalPWA_DB') {
    super(databaseName);

    this.version(1).stores({
      exercises: 'id, muscleGroup, equipment, isCustom, isArchived, name',
      routines: 'id, order, updatedAt',
      activeWorkout: 'id',
      workouts: 'id, startedAt, finishedAt, routineId',
      exerciseLogs: 'id, exerciseId, workoutId, performedAt, [exerciseId+performedAt]',
      appSettings: 'id'
    });
  }
}

export const db = new HevyLocalPWA_DB();
