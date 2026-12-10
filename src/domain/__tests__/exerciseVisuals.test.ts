import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { INITIAL_EXERCISES_SEED } from '../../db/seedExercises';
import {
  EXERCISE_VISUAL_MAP,
  getExerciseVisualInfo,
  resolveExerciseImageUrl
} from '../exerciseVisuals';
import { EQUIPMENT_TYPES, MUSCLE_GROUPS } from '../models';

const EXERCISES_PUBLIC_DIR = path.resolve(process.cwd(), 'public', 'exercises');

describe('Sistema visual offline de ejercicios antropomórficos con músculos en rojo', () => {
  it('cubre los 108 ejercicios base con archivo PNG existente en disco y consejo técnico en español', () => {
    expect(INITIAL_EXERCISES_SEED).toHaveLength(108);

    for (const ex of INITIAL_EXERCISES_SEED) {
      const visual = EXERCISE_VISUAL_MAP[ex.id];
      expect(visual, `Falta visual para ${ex.id}`).toBeDefined();
      expect(visual!.imageFile).toMatch(/^[a-z0-9_]+\.png$/);
      expect(visual!.movementLabel.trim().length).toBeGreaterThan(4);
      expect(visual!.cue.trim().length).toBeGreaterThan(10);

      const filePath = path.join(EXERCISES_PUBLIC_DIR, visual!.imageFile);
      expect(fs.existsSync(filePath), `No existe ${filePath}`).toBe(true);
      expect(fs.statSync(filePath).size).toBeGreaterThan(1000);

      const url = resolveExerciseImageUrl(visual!.imageFile);
      expect(url.startsWith('./exercises/')).toBe(true);
    }
  });

  it('asigna una ilustración antropomórfica existente en disco para cualquier ejercicio personalizado', () => {
    for (const muscleGroup of MUSCLE_GROUPS) {
      for (const equipment of EQUIPMENT_TYPES) {
        const info = getExerciseVisualInfo({
          id: `ex_custom_${muscleGroup}_${equipment}`,
          muscleGroup,
          equipment
        });
        expect(info.imageFile).toMatch(/^[a-z0-9_]+\.png$/);
        const filePath = path.join(EXERCISES_PUBLIC_DIR, info.imageFile);
        expect(fs.existsSync(filePath), `No existe fallback ${filePath}`).toBe(true);
        expect(info.movementLabel.trim().length).toBeGreaterThan(4);
        expect(info.cue.trim().length).toBeGreaterThan(10);
      }
    }
  });
});
