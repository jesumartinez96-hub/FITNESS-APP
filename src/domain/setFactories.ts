import type {
  DropsetStep,
  PerformedSet,
  RoutineSetTemplate,
  SetType
} from './models';

export function createDropsetStep(
  weightKg: number | null = null,
  reps: number | null = null
): DropsetStep {
  return {
    id: `drop_${crypto.randomUUID()}`,
    weightKg,
    reps
  };
}

export function createEmptyPerformedSet(type: SetType = 'normal'): PerformedSet {
  if (type === 'dropset') {
    return {
      id: `set_${crypto.randomUUID()}`,
      type: 'dropset',
      weightKg: null,
      reps: null,
      drops: [createDropsetStep(), createDropsetStep()],
      completed: false
    };
  }

  if (type === 'rest_pause' || type === 'myo_reps') {
    return {
      id: `set_${crypto.randomUUID()}`,
      type,
      weightKg: null,
      reps: null,
      miniSetsReps: [null],
      completed: false
    };
  }

  return {
    id: `set_${crypto.randomUUID()}`,
    type,
    weightKg: null,
    reps: null,
    completed: false
  };
}

/**
 * Convierte una serie en curso a otro de los 6 tipos conservando los kilos y repeticiones
 * que el usuario ya hubiera escrito, evitando fricción en mitad del entrenamiento.
 */
export function convertPerformedSetType(
  current: PerformedSet,
  nextType: SetType
): PerformedSet {
  if (current.type === nextType) {
    return current;
  }

  const baseWeight =
    current.type === 'dropset'
      ? (current.drops?.[0]?.weightKg ?? null)
      : current.weightKg;
  const baseReps =
    current.type === 'dropset'
      ? (current.drops?.[0]?.reps ?? null)
      : current.reps;

  if (nextType === 'dropset') {
    const existingDrops =
      current.drops && current.drops.length >= 2
        ? current.drops
        : [
            createDropsetStep(baseWeight, baseReps),
            createDropsetStep(null, null)
          ];
    return {
      id: current.id,
      type: 'dropset',
      weightKg: null,
      reps: null,
      drops: existingDrops,
      completed: false
    };
  }

  if (nextType === 'rest_pause' || nextType === 'myo_reps') {
    const existingMini =
      current.miniSetsReps && current.miniSetsReps.length > 0
        ? current.miniSetsReps
        : [null];
    return {
      id: current.id,
      type: nextType,
      weightKg: baseWeight,
      reps: baseReps,
      miniSetsReps: existingMini,
      completed: false
    };
  }

  return {
    id: current.id,
    type: nextType,
    weightKg: baseWeight,
    reps: baseReps,
    completed: current.completed
  };
}

export function createRoutineSetTemplate(type: SetType = 'normal'): RoutineSetTemplate {
  return {
    id: `rset_${crypto.randomUUID()}`,
    type,
    targetWeightKg: null,
    targetReps: null,
    targetMiniSetsCount: type === 'rest_pause' || type === 'myo_reps' ? 2 : undefined,
    targetDropsCount: type === 'dropset' ? 2 : undefined
  };
}

/**
 * Instancia una serie de entrenamiento activo a partir de una plantilla de rutina
 * y/o de la serie histórica equivalente ("Anterior").
 */
export function instantiateSetFromTemplate(
  template: RoutineSetTemplate,
  previousSet?: PerformedSet
): PerformedSet {
  const id = `set_${crypto.randomUUID()}`;

  if (template.type === 'dropset') {
    const desiredCount = Math.max(
      2,
      template.targetDropsCount ?? previousSet?.drops?.length ?? 2
    );
    const drops: DropsetStep[] = [];
    for (let i = 0; i < desiredCount; i++) {
      const prevStep = previousSet?.type === 'dropset' ? previousSet.drops?.[i] : undefined;
      drops.push(
        createDropsetStep(
          i === 0 && template.targetWeightKg !== null
            ? template.targetWeightKg
            : (prevStep?.weightKg ?? null),
          i === 0 && template.targetReps !== null
            ? template.targetReps
            : (prevStep?.reps ?? null)
        )
      );
    }

    return {
      id,
      type: 'dropset',
      weightKg: null,
      reps: null,
      drops,
      completed: false
    };
  }

  if (template.type === 'rest_pause' || template.type === 'myo_reps') {
    const prevMini =
      previousSet &&
      (previousSet.type === 'rest_pause' || previousSet.type === 'myo_reps')
        ? previousSet.miniSetsReps
        : undefined;
    const count = Math.max(1, template.targetMiniSetsCount ?? prevMini?.length ?? 1);
    const miniSetsReps: Array<number | null> = [];
    for (let i = 0; i < count; i++) {
      miniSetsReps.push(prevMini?.[i] ?? null);
    }

    return {
      id,
      type: template.type,
      weightKg: template.targetWeightKg,
      reps: template.targetReps,
      miniSetsReps,
      completed: false
    };
  }

  return {
    id,
    type: template.type,
    weightKg: template.targetWeightKg,
    reps: template.targetReps,
    completed: false
  };
}

/**
 * Verifica si una serie tiene valores numéricos completos para poder marcarse como completada (✓).
 */
export function canCompleteSet(set: PerformedSet): boolean {
  if (set.type === 'dropset') {
    return (
      Array.isArray(set.drops) &&
      set.drops.some(
        (d) =>
          d.weightKg !== null &&
          d.weightKg >= 0 &&
          d.reps !== null &&
          d.reps > 0
      )
    );
  }

  return (
    set.weightKg !== null &&
    set.weightKg >= 0 &&
    set.reps !== null &&
    set.reps > 0
  );
}

/**
 * Si el usuario pulsa ✓ en una serie con casillas vacías pero existe referencia "Anterior",
 * hidrata automáticamente la serie con los valores de "Anterior" (flujo rápido a una mano estilo Hevy).
 */
export function hydrateEmptySetFromPrevious(
  current: PerformedSet,
  previous?: PerformedSet
): PerformedSet {
  if (!previous) return current;

  if (current.type === 'dropset') {
    if (previous.type !== 'dropset' || !previous.drops || previous.drops.length === 0) {
      return current;
    }
    const hydratedDrops = (current.drops ?? []).map((step, idx) => {
      const prevStep = previous.drops?.[idx];
      return {
        ...step,
        weightKg: step.weightKg ?? prevStep?.weightKg ?? null,
        reps: step.reps ?? prevStep?.reps ?? null
      };
    });
    return {
      ...current,
      drops: hydratedDrops
    };
  }

  const nextWeight = current.weightKg ?? previous.weightKg;
  const nextReps = current.reps ?? previous.reps;

  if (current.type === 'rest_pause' || current.type === 'myo_reps') {
    const prevMini =
      previous.type === 'rest_pause' || previous.type === 'myo_reps'
        ? previous.miniSetsReps
        : undefined;
    const nextMini = (current.miniSetsReps ?? []).map(
      (val, idx) => val ?? prevMini?.[idx] ?? null
    );
    return {
      ...current,
      weightKg: nextWeight,
      reps: nextReps,
      miniSetsReps: nextMini
    };
  }

  return {
    ...current,
    weightKg: nextWeight,
    reps: nextReps
  };
}
