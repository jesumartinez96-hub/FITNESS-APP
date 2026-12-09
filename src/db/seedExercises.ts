import type { EquipmentType, Exercise, MuscleGroup } from '../domain/models';
import { db, type HevyLocalPWA_DB } from './database';

interface SeedExerciseDef {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles?: MuscleGroup[];
  equipment: EquipmentType;
  defaultRestSeconds: number;
}

export const INITIAL_EXERCISES_SEED: readonly SeedExerciseDef[] = [
  // PECHO (7)
  {
    id: 'ex_press_banca_barra',
    name: 'Press de Banca con Barra',
    muscleGroup: 'Pecho',
    secondaryMuscles: ['Tríceps', 'Hombros'],
    equipment: 'Barra',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_press_banca_mancuernas',
    name: 'Press de Banca con Mancuernas',
    muscleGroup: 'Pecho',
    secondaryMuscles: ['Tríceps', 'Hombros'],
    equipment: 'Mancuernas',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_press_inclinado_mancuernas',
    name: 'Press Inclinado con Mancuernas',
    muscleGroup: 'Pecho',
    secondaryMuscles: ['Hombros', 'Tríceps'],
    equipment: 'Mancuernas',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_press_inclinado_barra',
    name: 'Press Inclinado con Barra',
    muscleGroup: 'Pecho',
    secondaryMuscles: ['Hombros', 'Tríceps'],
    equipment: 'Barra',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_press_pecho_maquina',
    name: 'Press de Pecho en Máquina',
    muscleGroup: 'Pecho',
    secondaryMuscles: ['Tríceps'],
    equipment: 'Máquina',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_cruces_polea',
    name: 'Aperturas en Polea (Cruces)',
    muscleGroup: 'Pecho',
    equipment: 'Polea',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_fondos_paralelas_pecho',
    name: 'Fondos en Paralelas',
    muscleGroup: 'Pecho',
    secondaryMuscles: ['Tríceps', 'Hombros'],
    equipment: 'Peso Corporal',
    defaultRestSeconds: 120
  },

  // ESPALDA (8)
  {
    id: 'ex_dominadas',
    name: 'Dominadas',
    muscleGroup: 'Espalda',
    secondaryMuscles: ['Bíceps', 'Antebrazo'],
    equipment: 'Peso Corporal',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_jalon_al_pecho',
    name: 'Jalón al Pecho en Polea',
    muscleGroup: 'Espalda',
    secondaryMuscles: ['Bíceps'],
    equipment: 'Polea',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_remo_con_barra',
    name: 'Remo con Barra',
    muscleGroup: 'Espalda',
    secondaryMuscles: ['Bíceps', 'Isquios y Glúteo'],
    equipment: 'Barra',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_remo_mancuerna_una_mano',
    name: 'Remo con Mancuerna a Una Mano',
    muscleGroup: 'Espalda',
    secondaryMuscles: ['Bíceps'],
    equipment: 'Mancuernas',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_remo_polea_baja',
    name: 'Remo en Polea Baja (Gironda)',
    muscleGroup: 'Espalda',
    secondaryMuscles: ['Bíceps'],
    equipment: 'Polea',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_remo_maquina_pecho_apoyado',
    name: 'Remo en Máquina con Apoyo al Pecho',
    muscleGroup: 'Espalda',
    secondaryMuscles: ['Bíceps'],
    equipment: 'Máquina',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_pullover_polea_alta',
    name: 'Pull-Over en Polea Alta',
    muscleGroup: 'Espalda',
    equipment: 'Polea',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_peso_muerto_convencional',
    name: 'Peso Muerto Convencional',
    muscleGroup: 'Espalda',
    secondaryMuscles: ['Isquios y Glúteo', 'Antebrazo'],
    equipment: 'Barra',
    defaultRestSeconds: 150
  },

  // HOMBROS (7)
  {
    id: 'ex_press_militar_barra',
    name: 'Press Militar con Barra',
    muscleGroup: 'Hombros',
    secondaryMuscles: ['Tríceps'],
    equipment: 'Barra',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_press_hombros_mancuernas',
    name: 'Press de Hombros con Mancuernas',
    muscleGroup: 'Hombros',
    secondaryMuscles: ['Tríceps'],
    equipment: 'Mancuernas',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_elevaciones_laterales_mancuernas',
    name: 'Elevaciones Laterales con Mancuernas',
    muscleGroup: 'Hombros',
    equipment: 'Mancuernas',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_elevaciones_laterales_polea',
    name: 'Elevaciones Laterales en Polea',
    muscleGroup: 'Hombros',
    equipment: 'Polea',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_pajaros_mancuernas',
    name: 'Pájaros con Mancuernas (Deltoides Posterior)',
    muscleGroup: 'Hombros',
    equipment: 'Mancuernas',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_face_pull_polea',
    name: 'Face Pull en Polea',
    muscleGroup: 'Hombros',
    secondaryMuscles: ['Espalda'],
    equipment: 'Polea',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_press_hombros_maquina',
    name: 'Press de Hombros en Máquina',
    muscleGroup: 'Hombros',
    secondaryMuscles: ['Tríceps'],
    equipment: 'Máquina',
    defaultRestSeconds: 90
  },

  // CUÁDRICEPS (7)
  {
    id: 'ex_sentadilla_barra',
    name: 'Sentadilla Libre con Barra',
    muscleGroup: 'Cuádriceps',
    secondaryMuscles: ['Isquios y Glúteo', 'Abdomen'],
    equipment: 'Barra',
    defaultRestSeconds: 150
  },
  {
    id: 'ex_sentadilla_hack',
    name: 'Sentadilla Hack en Máquina',
    muscleGroup: 'Cuádriceps',
    secondaryMuscles: ['Isquios y Glúteo'],
    equipment: 'Máquina',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_prensa_piernas',
    name: 'Prensa de Piernas 45°',
    muscleGroup: 'Cuádriceps',
    secondaryMuscles: ['Isquios y Glúteo'],
    equipment: 'Máquina',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_sentadilla_bulgara',
    name: 'Sentadilla Búlgara con Mancuernas',
    muscleGroup: 'Cuádriceps',
    secondaryMuscles: ['Isquios y Glúteo'],
    equipment: 'Mancuernas',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_extension_cuadriceps',
    name: 'Extensión de Cuádriceps en Máquina',
    muscleGroup: 'Cuádriceps',
    equipment: 'Máquina',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_sentadilla_multipower',
    name: 'Sentadilla en Multipower (Smith)',
    muscleGroup: 'Cuádriceps',
    secondaryMuscles: ['Isquios y Glúteo'],
    equipment: 'Máquina',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_zancadas_mancuernas',
    name: 'Zancadas con Mancuernas',
    muscleGroup: 'Cuádriceps',
    secondaryMuscles: ['Isquios y Glúteo'],
    equipment: 'Mancuernas',
    defaultRestSeconds: 90
  },

  // ISQUIOS Y GLÚTEO (7)
  {
    id: 'ex_peso_muerto_rumano_barra',
    name: 'Peso Muerto Rumano con Barra',
    muscleGroup: 'Isquios y Glúteo',
    secondaryMuscles: ['Espalda', 'Antebrazo'],
    equipment: 'Barra',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_peso_muerto_rumano_mancuernas',
    name: 'Peso Muerto Rumano con Mancuernas',
    muscleGroup: 'Isquios y Glúteo',
    equipment: 'Mancuernas',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_hip_thrust_barra',
    name: 'Hip Thrust con Barra',
    muscleGroup: 'Isquios y Glúteo',
    equipment: 'Barra',
    defaultRestSeconds: 120
  },
  {
    id: 'ex_curl_femoral_tumbado',
    name: 'Curl Femoral Tumbado',
    muscleGroup: 'Isquios y Glúteo',
    equipment: 'Máquina',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_curl_femoral_sentado',
    name: 'Curl Femoral Sentado',
    muscleGroup: 'Isquios y Glúteo',
    equipment: 'Máquina',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_abduccion_cadera_maquina',
    name: 'Abducción de Cadera en Máquina',
    muscleGroup: 'Isquios y Glúteo',
    equipment: 'Máquina',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_patada_gluteo_polea',
    name: 'Patada de Glúteo en Polea',
    muscleGroup: 'Isquios y Glúteo',
    equipment: 'Polea',
    defaultRestSeconds: 75
  },

  // BÍCEPS (5)
  {
    id: 'ex_curl_biceps_barra_z',
    name: 'Curl de Bíceps con Barra Z',
    muscleGroup: 'Bíceps',
    secondaryMuscles: ['Antebrazo'],
    equipment: 'Barra',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_curl_alterno_mancuernas',
    name: 'Curl Alterno con Mancuernas',
    muscleGroup: 'Bíceps',
    equipment: 'Mancuernas',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_curl_martillo_mancuernas',
    name: 'Curl Martillo con Mancuernas',
    muscleGroup: 'Bíceps',
    secondaryMuscles: ['Antebrazo'],
    equipment: 'Mancuernas',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_curl_predicador_scott',
    name: 'Curl Predicador (Banco Scott)',
    muscleGroup: 'Bíceps',
    equipment: 'Máquina',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_curl_biceps_polea_baja',
    name: 'Curl de Bíceps en Polea Baja',
    muscleGroup: 'Bíceps',
    equipment: 'Polea',
    defaultRestSeconds: 75
  },

  // TRÍCEPS (5)
  {
    id: 'ex_extension_triceps_cuerda',
    name: 'Extensión de Tríceps en Polea con Cuerda',
    muscleGroup: 'Tríceps',
    equipment: 'Polea',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_extension_triceps_barra_polea',
    name: 'Extensión de Tríceps en Polea con Barra',
    muscleGroup: 'Tríceps',
    equipment: 'Polea',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_press_frances_barra_z',
    name: 'Press Francés con Barra Z',
    muscleGroup: 'Tríceps',
    equipment: 'Barra',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_extension_triceps_tras_nuca_polea',
    name: 'Extensión de Tríceps Tras Nuca en Polea',
    muscleGroup: 'Tríceps',
    equipment: 'Polea',
    defaultRestSeconds: 75
  },
  {
    id: 'ex_press_banca_agarre_cerrado',
    name: 'Press de Banca con Agarre Cerrado',
    muscleGroup: 'Tríceps',
    secondaryMuscles: ['Pecho', 'Hombros'],
    equipment: 'Barra',
    defaultRestSeconds: 120
  },

  // ABDOMEN (5)
  {
    id: 'ex_crunch_polea_alta',
    name: 'Crunch Abdominal en Polea Alta',
    muscleGroup: 'Abdomen',
    equipment: 'Polea',
    defaultRestSeconds: 60
  },
  {
    id: 'ex_elevacion_piernas_colgado',
    name: 'Elevación de Piernas Colgado',
    muscleGroup: 'Abdomen',
    equipment: 'Peso Corporal',
    defaultRestSeconds: 60
  },
  {
    id: 'ex_rueda_abdominal',
    name: 'Rueda Abdominal (Ab Wheel)',
    muscleGroup: 'Abdomen',
    equipment: 'Otro',
    defaultRestSeconds: 60
  },
  {
    id: 'ex_plancha_abdominal',
    name: 'Plancha Abdominal',
    muscleGroup: 'Abdomen',
    equipment: 'Peso Corporal',
    defaultRestSeconds: 60
  },
  {
    id: 'ex_crunch_maquina',
    name: 'Crunch Abdominal en Máquina',
    muscleGroup: 'Abdomen',
    equipment: 'Máquina',
    defaultRestSeconds: 60
  },

  // GEMELOS (4)
  {
    id: 'ex_gemelos_de_pie_maquina',
    name: 'Elevación de Gemelos de Pie en Máquina',
    muscleGroup: 'Gemelos',
    equipment: 'Máquina',
    defaultRestSeconds: 60
  },
  {
    id: 'ex_gemelos_sentado_maquina',
    name: 'Elevación de Gemelos Sentado',
    muscleGroup: 'Gemelos',
    equipment: 'Máquina',
    defaultRestSeconds: 60
  },
  {
    id: 'ex_gemelos_en_prensa',
    name: 'Elevación de Gemelos en Prensa',
    muscleGroup: 'Gemelos',
    equipment: 'Máquina',
    defaultRestSeconds: 60
  },
  {
    id: 'ex_gemelos_multipower',
    name: 'Elevación de Gemelos en Multipower',
    muscleGroup: 'Gemelos',
    equipment: 'Máquina',
    defaultRestSeconds: 60
  },

  // ANTEBRAZO (3)
  {
    id: 'ex_curl_muneca_barra',
    name: 'Curl de Muñeca con Barra',
    muscleGroup: 'Antebrazo',
    equipment: 'Barra',
    defaultRestSeconds: 60
  },
  {
    id: 'ex_paseo_granjero_mancuernas',
    name: 'Paseo del Granjero con Mancuernas',
    muscleGroup: 'Antebrazo',
    secondaryMuscles: ['Abdomen', 'Espalda'],
    equipment: 'Mancuernas',
    defaultRestSeconds: 90
  },
  {
    id: 'ex_curl_inverso_barra_z',
    name: 'Curl Inverso con Barra Z',
    muscleGroup: 'Antebrazo',
    secondaryMuscles: ['Bíceps'],
    equipment: 'Barra',
    defaultRestSeconds: 75
  }
];

/**
 * Siembra de forma idempotente y transaccional el catálogo base en español
 * y las preferencias iniciales sin sobrescribir cambios previos del usuario.
 */
export async function ensureDatabaseSeeded(targetDb: HevyLocalPWA_DB = db): Promise<void> {
  const now = Date.now();

  await targetDb.transaction('rw', targetDb.exercises, targetDb.appSettings, async () => {
    const existingKeys = new Set(await targetDb.exercises.toCollection().primaryKeys());
    const missingExercises: Exercise[] = [];

    for (const def of INITIAL_EXERCISES_SEED) {
      if (!existingKeys.has(def.id)) {
        missingExercises.push({
          id: def.id,
          name: def.name,
          muscleGroup: def.muscleGroup,
          secondaryMuscles: def.secondaryMuscles,
          equipment: def.equipment,
          isCustom: false,
          isArchived: false,
          defaultRestSeconds: def.defaultRestSeconds,
          notes: '',
          createdAt: now,
          updatedAt: now
        });
      }
    }

    if (missingExercises.length > 0) {
      await targetDb.exercises.bulkAdd(missingExercises);
    }

    const existingSettings = await targetDb.appSettings.get('default');
    if (!existingSettings) {
      await targetDb.appSettings.put({
        id: 'default',
        defaultRestSeconds: 90,
        soundEnabled: true,
        wakeLockDefault: true,
        lastBackupAt: null
      });
    }
  });
}
