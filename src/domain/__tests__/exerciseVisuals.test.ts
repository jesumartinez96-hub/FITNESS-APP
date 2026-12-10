import { describe, expect, it } from 'vitest';
import { INITIAL_EXERCISES_SEED } from '../../db/seedExercises';
import {
  EXERCISE_VISUAL_MAP,
  getExerciseVisualInfo
} from '../exerciseVisuals';
import { EQUIPMENT_TYPES, MUSCLE_GROUPS } from '../models';

describe('Sistema visual offline de ejercicios (estilo Hevy)', () => {
  it('cubre los 108 ejercicios del catálogo base con arquetipo y consejo técnico en español', () => {
    expect(INITIAL_EXERCISES_SEED).toHaveLength(108);

    for (const ex of INITIAL_EXERCISES_SEED) {
      const visual = EXERCISE_VISUAL_MAP[ex.id];
      expect(visual, `Falta visual para ${ex.id}`).toBeDefined();
      expect(visual!.kind.trim().length).toBeGreaterThan(0);
      expect(visual!.movementLabel.trim().length).toBeGreaterThan(4);
      expect(visual!.cue.trim().length).toBeGreaterThan(10);
    }
  });

  it('asigna una ilustración coherente para cualquier ejercicio personalizado según músculo y equipo', () => {
    for (const muscleGroup of MUSCLE_GROUPS) {
      for (const equipment of EQUIPMENT_TYPES) {
        const info = getExerciseVisualInfo({
          id: `ex_custom_${muscleGroup}_${equipment}`,
          muscleGroup,
          equipment
        });
        expect(info.kind.trim().length).toBeGreaterThan(0);
        expect(info.movementLabel.trim().length).toBeGreaterThan(4);
        expect(info.cue.trim().length).toBeGreaterThan(10);
      }
    }
  });
});
