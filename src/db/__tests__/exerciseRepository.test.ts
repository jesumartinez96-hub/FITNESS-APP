import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HevyLocalPWA_DB } from '../database';
import {
  archiveCustomExercise,
  createCustomExercise,
  listActiveExercises,
  updateExercise
} from '../repositories/exerciseRepository';
import { ensureDatabaseSeeded, INITIAL_EXERCISES_SEED } from '../seedExercises';

describe('Persistencia Dexie.js: Catálogo inicial y ejercicios personalizados', () => {
  let testDb: HevyLocalPWA_DB;

  beforeEach(async () => {
    testDb = new HevyLocalPWA_DB(`TestDB_${crypto.randomUUID()}`);
    await ensureDatabaseSeeded(testDb);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('siembra los 108 ejercicios base en español de forma idempotente sin duplicar ni perder los 10 músculos', async () => {
    expect(INITIAL_EXERCISES_SEED).toHaveLength(108);

    const ids = new Set(INITIAL_EXERCISES_SEED.map((e) => e.id));
    expect(ids.size).toBe(108);

    const names = new Set(INITIAL_EXERCISES_SEED.map((e) => e.name.toLowerCase().trim()));
    expect(names.size).toBe(108);

    const groups = new Set(INITIAL_EXERCISES_SEED.map((e) => e.muscleGroup));
    expect(groups.size).toBe(10);

    const firstLoad = await listActiveExercises({}, testDb);
    expect(firstLoad).toHaveLength(108);

    // Ejecutar de nuevo la semilla no duplica ni altera registros existentes
    await ensureDatabaseSeeded(testDb);
    const secondLoad = await listActiveExercises({}, testDb);
    expect(secondLoad).toHaveLength(108);
  });

  it('permite sembrar incrementalmente una base antigua hasta 108 ejercicios sin sobrescribir notas', async () => {
    // Simular una base antigua eliminando algunos ejercicios añadidos y guardando nota en un ejercicio base
    await updateExercise('ex_press_banca_barra', { notes: 'Nota preservada' }, testDb);
    await testDb.exercises.bulkDelete([
      'ex_press_arnold',
      'ex_aperturas_pec_deck',
      'ex_press_pallof_polea',
      'ex_peso_muerto_sumo'
    ]);
    expect(await listActiveExercises({}, testDb)).toHaveLength(104);

    await ensureDatabaseSeeded(testDb);
    expect(await listActiveExercises({}, testDb)).toHaveLength(108);

    const bench = await testDb.exercises.get('ex_press_banca_barra');
    expect(bench?.notes).toBe('Nota preservada');
  });

  it('filtra por grupo muscular y busca nuevos ejercicios ignorando tildes en español', async () => {
    const jalonResults = await listActiveExercises({ query: 'jalon' }, testDb);
    expect(jalonResults.some((e) => e.name === 'Jalón al Pecho con Agarre Estrecho (Triángulo)')).toBe(true);

    const arnoldResults = await listActiveExercises({ query: 'arnold' }, testDb);
    expect(arnoldResults.some((e) => e.id === 'ex_press_arnold')).toBe(true);

    const pecDeckResults = await listActiveExercises({ query: 'pec deck' }, testDb);
    expect(pecDeckResults.some((e) => e.id === 'ex_aperturas_pec_deck')).toBe(true);

    const pallofResults = await listActiveExercises({ query: 'pallof' }, testDb);
    expect(pallofResults.some((e) => e.id === 'ex_press_pallof_polea')).toBe(true);

    const pechoResults = await listActiveExercises({ muscleGroup: 'Pecho' }, testDb);
    expect(pechoResults.length).toBeGreaterThanOrEqual(13);
    expect(pechoResults.every((e) => e.muscleGroup === 'Pecho')).toBe(true);
  });

  it('crea, edita, archiva ejercicios personalizados y conserva notas en catálogo base', async () => {
    const custom = await createCustomExercise(
      {
        name: 'Press Vikingo en Multipower',
        muscleGroup: 'Hombros',
        equipment: 'Máquina',
        defaultRestSeconds: 105,
        notes: 'Banco a 75 grados'
      },
      testDb
    );

    expect(custom.isCustom).toBe(true);
    expect(custom.defaultRestSeconds).toBe(105);

    // Impide duplicados ignorando mayúsculas/acentos
    await expect(
      createCustomExercise(
        {
          name: 'press vikingo en multipower',
          muscleGroup: 'Hombros',
          equipment: 'Máquina'
        },
        testDb
      )
    ).rejects.toThrow();

    // Edita ejercicio personalizado
    const edited = await updateExercise(
      custom.id,
      {
        name: 'Press Vikingo Sentado',
        notes: 'Banco a 75°, tope seguridad pin 4',
        defaultRestSeconds: 120
      },
      testDb
    );
    expect(edited.name).toBe('Press Vikingo Sentado');
    expect(edited.defaultRestSeconds).toBe(120);

    // Permite añadir notas técnicas y cambiar descanso a un ejercicio base sin borrarlo en re-seed
    await updateExercise(
      'ex_press_banca_barra',
      { notes: 'Agarre anillos con dedo anular', defaultRestSeconds: 150 },
      testDb
    );
    await ensureDatabaseSeeded(testDb);
    const bench = await testDb.exercises.get('ex_press_banca_barra');
    expect(bench?.notes).toBe('Agarre anillos con dedo anular');
    expect(bench?.defaultRestSeconds).toBe(150);

    // Impide archivar un ejercicio base pero sí archiva uno propio
    await expect(archiveCustomExercise('ex_press_banca_barra', testDb)).rejects.toThrow();
    await archiveCustomExercise(custom.id, testDb);

    const customListAfterArchive = await listActiveExercises({ onlyCustom: true }, testDb);
    expect(customListAfterArchive).toHaveLength(0);
  });
});
