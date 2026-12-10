import { describe, expect, it } from 'vitest';
import { INITIAL_EXERCISES_SEED } from '../../db/seedExercises';
import {
  applyPredictiveSuggestion,
  getPredictiveSuggestions,
  searchAndRankExercises
} from '../exerciseSearch';
import type { Exercise } from '../models';

const ALL_SEED_EXERCISES: Exercise[] = INITIAL_EXERCISES_SEED.map((def) => ({
  ...def,
  isCustom: false,
  isArchived: false,
  notes: '',
  createdAt: 1,
  updatedAt: 1
}));

describe('Motor predictivo y difuso de búsqueda de ejercicios (src/domain/exerciseSearch.ts)', () => {
  it('encuentra ejercicios sin preposiciones exactas y en cualquier orden de palabras', () => {
    const pressBanca = searchAndRankExercises(ALL_SEED_EXERCISES, 'press banca');
    expect(pressBanca[0]?.id).toBe('ex_press_banca_barra');
    expect(pressBanca.some((e) => e.id === 'ex_press_banca_mancuernas')).toBe(true);

    const reversed = searchAndRankExercises(ALL_SEED_EXERCISES, 'mancuerna banca');
    expect(reversed[0]?.id).toBe('ex_press_banca_mancuernas');

    const remoPolea = searchAndRankExercises(ALL_SEED_EXERCISES, 'remo polea');
    expect(remoPolea.some((e) => e.id === 'ex_remo_polea_baja')).toBe(true);
    expect(remoPolea.some((e) => e.id === 'ex_remo_unilateral_polea')).toBe(true);
  });

  it('soporta prefijos predictivos palabra a palabra y singular/plural en español', () => {
    const elLat = searchAndRankExercises(ALL_SEED_EXERCISES, 'el lat');
    expect(elLat.slice(0, 3).map((e) => e.id)).toContain(
      'ex_elevaciones_laterales_mancuernas'
    );

    const singular = searchAndRankExercises(ALL_SEED_EXERCISES, 'elevacion lateral');
    expect(singular.some((e) => e.id === 'ex_elevaciones_laterales_mancuernas')).toBe(
      true
    );

    const prefixMulti = searchAndRankExercises(ALL_SEED_EXERCISES, 'pres inc mult');
    expect(prefixMulti[0]?.id).toBe('ex_press_inclinado_multipower');
  });

  it('tolera erratas de teclado, fonética española y compuestos sin espacios', () => {
    const multipover = searchAndRankExercises(ALL_SEED_EXERCISES, 'multipover inclinado');
    expect(multipover[0]?.id).toBe('ex_press_inclinado_multipower');

    const sentadiya = searchAndRankExercises(ALL_SEED_EXERCISES, 'sentadiya');
    expect(sentadiya.some((e) => e.id === 'ex_sentadilla_barra')).toBe(true);

    const biseps = searchAndRankExercises(ALL_SEED_EXERCISES, 'biseps');
    expect(biseps.some((e) => e.muscleGroup === 'Bíceps')).toBe(true);

    const arnlod = searchAndRankExercises(ALL_SEED_EXERCISES, 'arnlod');
    expect(arnlod[0]?.id).toBe('ex_press_arnold');

    const facepull = searchAndRankExercises(ALL_SEED_EXERCISES, 'facepull');
    expect(facepull[0]?.id).toBe('ex_face_pull_polea');

    const vanca = searchAndRankExercises(ALL_SEED_EXERCISES, 'mancuerna vanca');
    expect(vanca[0]?.id).toBe('ex_press_banca_mancuernas');
  });

  it('reconoce sinónimos comunes de gimnasio en español e inglés', () => {
    const rdl = searchAndRankExercises(ALL_SEED_EXERCISES, 'rdl');
    expect(rdl.some((e) => e.id === 'ex_peso_muerto_rumano_barra')).toBe(true);

    const smith = searchAndRankExercises(ALL_SEED_EXERCISES, 'smith gemelo');
    expect(smith[0]?.id).toBe('ex_gemelos_multipower');

    const rompecraneos = searchAndRankExercises(ALL_SEED_EXERCISES, 'rompecraneos');
    expect(rompecraneos.some((e) => e.id === 'ex_press_frances_barra_z')).toBe(true);

    const pajarosMaq = searchAndRankExercises(ALL_SEED_EXERCISES, 'pajaros maquina');
    expect(pajarosMaq[0]?.id).toBe('ex_pajaros_maquina_pec_deck');

    const remoUnaMano = searchAndRankExercises(ALL_SEED_EXERCISES, 'remo 1 mano');
    expect(remoUnaMano.some((e) => e.id === 'ex_remo_unilateral_polea')).toBe(true);
    expect(remoUnaMano.some((e) => e.id === 'ex_remo_mancuerna_una_mano')).toBe(true);

    const pantorrilla = searchAndRankExercises(ALL_SEED_EXERCISES, 'pantorrilla');
    expect(pantorrilla.some((e) => e.muscleGroup === 'Gemelos')).toBe(true);
  });

  it('genera sugerencias predictivas útiles y aplica autocompletado o refinamiento correctamente', () => {
    const matchedInc = searchAndRankExercises(ALL_SEED_EXERCISES, 'press inc');
    const suggestionsInc = getPredictiveSuggestions(matchedInc, 'press inc');
    expect(suggestionsInc[0]).toBe('inclinado');
    expect(applyPredictiveSuggestion('press inc', 'inclinado')).toBe(
      'press inclinado'
    );

    const matchedPress = searchAndRankExercises(ALL_SEED_EXERCISES, 'press');
    const suggestionsPress = getPredictiveSuggestions(matchedPress, 'press');
    expect(suggestionsPress.length).toBeGreaterThan(0);
    expect(applyPredictiveSuggestion('press', 'banca')).toBe('press banca');

    // Con consulta vacía o 1 solo resultado no genera ruido de sugerencias
    expect(getPredictiveSuggestions(ALL_SEED_EXERCISES, '')).toEqual([]);
    expect(
      getPredictiveSuggestions([ALL_SEED_EXERCISES[0]!], 'press de banca')
    ).toEqual([]);
  });
});
