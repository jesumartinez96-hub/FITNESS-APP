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

  it('asigna ilustraciones distintas y correctas a los ejercicios corregidos (T-bar, pecho apoyado, Multipower, aducción/abducción)', () => {
    const tBar = EXERCISE_VISUAL_MAP['ex_remo_en_t']!.imageFile;
    const chestSupported = EXERCISE_VISUAL_MAP['ex_remo_maquina_pecho_apoyado']!.imageFile;
    const smithIncline = EXERCISE_VISUAL_MAP['ex_press_inclinado_multipower']!.imageFile;
    expect(new Set([tBar, chestSupported, smithIncline]).size).toBe(3);

    expect(EXERCISE_VISUAL_MAP['ex_aduccion_cadera_maquina']!.imageFile).not.toBe(
      EXERCISE_VISUAL_MAP['ex_abduccion_cadera_maquina']!.imageFile
    );
    expect(EXERCISE_VISUAL_MAP['ex_pull_through_polea']!.imageFile).not.toBe(
      EXERCISE_VISUAL_MAP['ex_peso_muerto_rumano_barra']!.imageFile
    );
    expect(EXERCISE_VISUAL_MAP['ex_remo_unilateral_polea']!.imageFile).not.toBe(
      EXERCISE_VISUAL_MAP['ex_remo_polea_baja']!.imageFile
    );
  });
});
