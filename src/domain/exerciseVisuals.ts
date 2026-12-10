import type { EquipmentType, Exercise, MuscleGroup } from './models';

export type ExerciseIllustrationKind =
  | 'bench_barbell'
  | 'bench_dumbbell'
  | 'incline_barbell'
  | 'chest_machine'
  | 'cable_fly'
  | 'dumbbell_fly'
  | 'dip_bars'
  | 'pushup'
  | 'pullup'
  | 'lat_pulldown'
  | 'barbell_row'
  | 'dumbbell_row'
  | 'seated_row'
  | 'deadlift'
  | 'overhead_press'
  | 'lateral_raise'
  | 'rear_delt'
  | 'squat'
  | 'leg_press'
  | 'lunge_split'
  | 'leg_extension'
  | 'leg_curl'
  | 'hip_thrust'
  | 'bicep_curl'
  | 'tricep_extension'
  | 'core_ab'
  | 'calf_raise'
  | 'forearm_grip';

export interface ExerciseVisualInfo {
  kind: ExerciseIllustrationKind;
  movementLabel: string;
  cue: string;
}

/**
 * Mapa explícito de los 108 ejercicios base del catálogo con su arquetipo visual estilo Hevy
 * y consejo técnico breve en español.
 */
export const EXERCISE_VISUAL_MAP: Record<string, ExerciseVisualInfo> = {
  // PECHO (13)
  ex_press_banca_barra: {
    kind: 'bench_barbell',
    movementLabel: 'Empuje horizontal con barra',
    cue: 'Retrae escápulas, apoya los pies firmes y baja la barra al esternón controlado.'
  },
  ex_press_banca_mancuernas: {
    kind: 'bench_dumbbell',
    movementLabel: 'Empuje horizontal con mancuernas',
    cue: 'Baja con codos a ~45° del torso buscando máximo estiramiento pectoral.'
  },
  ex_press_inclinado_mancuernas: {
    kind: 'incline_barbell',
    movementLabel: 'Empuje inclinado con mancuernas',
    cue: 'Banco a 30°–45°; enfoca el recorrido hacia la parte superior del pecho.'
  },
  ex_press_inclinado_barra: {
    kind: 'incline_barbell',
    movementLabel: 'Empuje inclinado con barra',
    cue: 'Desciende la barra hacia la clavícula manteniendo antebrazos verticales.'
  },
  ex_press_pecho_maquina: {
    kind: 'chest_machine',
    movementLabel: 'Empuje guiado en máquina',
    cue: 'Ajusta el asiento para alinear los agarres con la línea media del pecho.'
  },
  ex_cruces_polea: {
    kind: 'cable_fly',
    movementLabel: 'Aducción en poleas altas',
    cue: 'Mantén una ligera flexión de codos y junta las manos frente al pecho.'
  },
  ex_fondos_paralelas_pecho: {
    kind: 'dip_bars',
    movementLabel: 'Fondos en paralelas',
    cue: 'Inclina ligeramente el torso adelante para enfatizar el pectoral inferior.'
  },
  ex_aperturas_pec_deck: {
    kind: 'chest_machine',
    movementLabel: 'Aperturas guiadas (Pec Deck)',
    cue: 'Aprieta el pecho al cerrar los brazos evitando encoger los hombros.'
  },
  ex_aperturas_mancuernas_plano: {
    kind: 'dumbbell_fly',
    movementLabel: 'Aperturas en banco plano',
    cue: 'Abre en arco amplio con codos semiflexionados y sube sin chocar las mancuernas.'
  },
  ex_press_declinado_barra: {
    kind: 'bench_barbell',
    movementLabel: 'Empuje declinado con barra',
    cue: 'Asegura las piernas en los rodillos y dirige la barra al pectoral inferior.'
  },
  ex_press_inclinado_multipower: {
    kind: 'incline_barbell',
    movementLabel: 'Empuje inclinado guiado',
    cue: 'Controla la fase excéntrica de 2 segundos y empuja sin bloquear codos.'
  },
  ex_flexiones_pecho: {
    kind: 'pushup',
    movementLabel: 'Empuje con peso corporal',
    cue: 'Mantén abdomen y glúteos firmes formando una línea recta de cabeza a talones.'
  },
  ex_cruces_polea_baja: {
    kind: 'cable_fly',
    movementLabel: 'Cruces ascendentes en polea',
    cue: 'Lleva las manos de abajo hacia arriba convergiendo a la altura del mentón.'
  },

  // ESPALDA (15)
  ex_dominadas: {
    kind: 'pullup',
    movementLabel: 'Tracción vertical corporal',
    cue: 'Inicia bajando los hombros y lleva el pecho hacia la barra sin balanceos.'
  },
  ex_jalon_al_pecho: {
    kind: 'lat_pulldown',
    movementLabel: 'Tracción vertical en polea',
    cue: 'Tira de los codos hacia las caderas llevando la barra a la parte alta del pecho.'
  },
  ex_remo_con_barra: {
    kind: 'barbell_row',
    movementLabel: 'Remo horizontal con barra',
    cue: 'Torso estable ~45°, lleva la barra hacia la zona del ombligo apretando escápulas.'
  },
  ex_remo_mancuerna_una_mano: {
    kind: 'dumbbell_row',
    movementLabel: 'Remo unilateral en banco',
    cue: 'Lleva la mancuerna en arco hacia la cadera manteniendo la espalda neutra.'
  },
  ex_remo_polea_baja: {
    kind: 'seated_row',
    movementLabel: 'Remo sentado en polea',
    cue: 'Mantén el pecho erguido, estira dorsales al frente y retrae al tirar.'
  },
  ex_remo_maquina_pecho_apoyado: {
    kind: 'seated_row',
    movementLabel: 'Remo guiado con apoyo',
    cue: 'Apoya el esternón en el cojín para aislar la espalda media sin impulso lumbar.'
  },
  ex_pullover_polea_alta: {
    kind: 'lat_pulldown',
    movementLabel: 'Extensión de hombro en polea',
    cue: 'Brazos casi rectos, baja la barra hacia los muslos sintiendo el dorsal.'
  },
  ex_peso_muerto_convencional: {
    kind: 'deadlift',
    movementLabel: 'Bisagra pesada desde el suelo',
    cue: 'Barra pegada a las tibias, espalda bloqueada y empuja el suelo con los pies.'
  },
  ex_dominadas_supinas: {
    kind: 'pullup',
    movementLabel: 'Tracción vertical agarre supino',
    cue: 'Palmas mirando hacia ti al ancho de hombros; sube hasta pasar la barbilla.'
  },
  ex_jalon_agarre_estrecho: {
    kind: 'lat_pulldown',
    movementLabel: 'Jalón neutro estrecho',
    cue: 'Mantén codos pegados al cuerpo buscando máxima amplitud en el dorsal bajo.'
  },
  ex_remo_en_t: {
    kind: 'barbell_row',
    movementLabel: 'Remo en barra T',
    cue: 'Bloquea el core y tira llevando los codos atrás por encima de la línea dorsal.'
  },
  ex_remo_pendlay: {
    kind: 'barbell_row',
    movementLabel: 'Remo estricto desde el suelo',
    cue: 'Torso paralelo al suelo; cada repetición parte muerta desde el suelo.'
  },
  ex_remo_unilateral_polea: {
    kind: 'seated_row',
    movementLabel: 'Remo a una mano en polea',
    cue: 'Permite una ligera rotación controlada del torso al estirar y al contraer.'
  },
  ex_encogimientos_trapecio_mancuernas: {
    kind: 'dumbbell_row',
    movementLabel: 'Elevación escapular (Trapecio)',
    cue: 'Sube los hombros hacia las orejas sin doblar los codos y sostén 1 segundo arriba.'
  },
  ex_hiperextensiones_lumbares: {
    kind: 'deadlift',
    movementLabel: 'Extensión de espalda 45°',
    cue: 'Bisagra desde la cadera sin hiperextender en exceso la zona lumbar.'
  },

  // HOMBROS (13)
  ex_press_militar_barra: {
    kind: 'overhead_press',
    movementLabel: 'Empuje vertical con barra',
    cue: 'Glúteos y abdomen tensos; empuja la barra en línea recta sobre la cabeza.'
  },
  ex_press_hombros_mancuernas: {
    kind: 'overhead_press',
    movementLabel: 'Empuje vertical con mancuernas',
    cue: 'Codos ligeramente adelantados respecto al torso para cuidar el hombro.'
  },
  ex_elevaciones_laterales_mancuernas: {
    kind: 'lateral_raise',
    movementLabel: 'Abducción lateral con mancuernas',
    cue: 'Eleva hacia los lados liderando con los codos hasta la altura de los hombros.'
  },
  ex_elevaciones_laterales_polea: {
    kind: 'lateral_raise',
    movementLabel: 'Elevación lateral en polea',
    cue: 'Polea a la altura de la muñeca para mantener tensión constante desde el inicio.'
  },
  ex_pajaros_mancuernas: {
    kind: 'rear_delt',
    movementLabel: 'Abducción horizontal (Posterior)',
    cue: 'Torso inclinado adelante; abre los brazos enfocando la parte trasera del hombro.'
  },
  ex_face_pull_polea: {
    kind: 'rear_delt',
    movementLabel: 'Tracción facial con cuerda',
    cue: 'Tira de la cuerda hacia la frente rotando externamente las muñecas al final.'
  },
  ex_press_hombros_maquina: {
    kind: 'overhead_press',
    movementLabel: 'Empuje vertical guiado',
    cue: 'Mantén la espalda pegada al respaldo y controla la bajada hasta la altura del mentón.'
  },
  ex_press_arnold: {
    kind: 'overhead_press',
    movementLabel: 'Press vertical con rotación',
    cue: 'Comienza con palmas hacia ti y rota suavemente al empujar hacia arriba.'
  },
  ex_elevaciones_frontales_mancuernas: {
    kind: 'lateral_raise',
    movementLabel: 'Flexión frontal de hombro',
    cue: 'Sube las mancuernas al frente sin balancear la espalda.'
  },
  ex_pajaros_maquina_pec_deck: {
    kind: 'rear_delt',
    movementLabel: 'Apertura posterior en máquina',
    cue: 'Empuja los brazos hacia atrás manteniendo hombros bajos y cuello relajado.'
  },
  ex_remo_al_menton_polea: {
    kind: 'lateral_raise',
    movementLabel: 'Remo vertical en polea',
    cue: 'Sube los codos por encima de las muñecas hasta la altura del pecho alto.'
  },
  ex_elevaciones_laterales_maquina: {
    kind: 'lateral_raise',
    movementLabel: 'Abducción lateral en máquina',
    cue: 'Empuja contra las almohadillas con los codos y pausa breve arriba.'
  },
  ex_press_hombros_multipower: {
    kind: 'overhead_press',
    movementLabel: 'Press de hombro en Multipower',
    cue: 'Baja la barra frente a la cara hasta la barbilla y empuja con control.'
  },

  // CUÁDRICEPS (13)
  ex_sentadilla_barra: {
    kind: 'squat',
    movementLabel: 'Sentadilla libre con barra',
    cue: 'Alinea rodillas con punteras, mantén el pecho firme y baja rompiendo el paralelo.'
  },
  ex_sentadilla_hack: {
    kind: 'leg_press',
    movementLabel: 'Sentadilla guiada Hack',
    cue: 'Espalda pegada al carro; pies más bajos aumentan la flexión de rodilla y cuádriceps.'
  },
  ex_prensa_piernas: {
    kind: 'leg_press',
    movementLabel: 'Empuje de piernas 45°',
    cue: 'Baja controlado sin despegar el sacro del asiento y empuja sin bloquear rodillas.'
  },
  ex_sentadilla_bulgara: {
    kind: 'lunge_split',
    movementLabel: 'Sentadilla unilateral trasera elevada',
    cue: 'Desciende verticalmente cargando el peso sobre la pierna delantera.'
  },
  ex_extension_cuadriceps: {
    kind: 'leg_extension',
    movementLabel: 'Extensión de rodilla en máquina',
    cue: 'Alinea la rodilla con el eje de la máquina y contrae 1 segundo arriba.'
  },
  ex_sentadilla_multipower: {
    kind: 'squat',
    movementLabel: 'Sentadilla guiada en Smith',
    cue: 'Adelanta ligeramente los pies para bajar vertical manteniendo el torso erguido.'
  },
  ex_zancadas_mancuernas: {
    kind: 'lunge_split',
    movementLabel: 'Zancada estática o alterna',
    cue: 'Da un paso estable y baja la rodilla trasera cerca del suelo con control.'
  },
  ex_sentadilla_frontal_barra: {
    kind: 'squat',
    movementLabel: 'Sentadilla frontal con barra',
    cue: 'Codos altos sosteniendo la barra sobre los deltoides y torso bien vertical.'
  },
  ex_sentadilla_goblet: {
    kind: 'squat',
    movementLabel: 'Sentadilla copa con mancuerna',
    cue: 'Sujeta la mancuerna pegada al pecho y desciende entre las caderas.'
  },
  ex_sentadilla_pendulo: {
    kind: 'leg_press',
    movementLabel: 'Sentadilla péndulo guiada',
    cue: 'Aprovecha la trayectoria curva para lograr máxima profundidad con estabilidad.'
  },
  ex_zancadas_caminando: {
    kind: 'lunge_split',
    movementLabel: 'Zancadas caminando',
    cue: 'Pasos continuos y fluidos manteniendo el tronco erguido en cada zancada.'
  },
  ex_subida_cajon_mancuernas: {
    kind: 'lunge_split',
    movementLabel: 'Subida unilateral al cajón',
    cue: 'Impúlsate solo con la pierna de arriba evitando rebotar con el pie de apoyo.'
  },
  ex_prensa_piernas_horizontal: {
    kind: 'leg_press',
    movementLabel: 'Prensa horizontal sentada',
    cue: 'Empuja de forma simétrica manteniendo toda la planta apoyada en la plataforma.'
  },

  // ISQUIOS Y GLÚTEO (13)
  ex_peso_muerto_rumano_barra: {
    kind: 'deadlift',
    movementLabel: 'Bisagra de cadera con barra',
    cue: 'Rodillas semirrígidas; lleva la cadera atrás bajando la barra pegada a los muslos.'
  },
  ex_peso_muerto_rumano_mancuernas: {
    kind: 'deadlift',
    movementLabel: 'Bisagra de cadera con mancuernas',
    cue: 'Detén la bajada cuando la cadera deje de retroceder y vuelve extendiendo glúteo.'
  },
  ex_hip_thrust_barra: {
    kind: 'hip_thrust',
    movementLabel: 'Empuje de cadera en banco',
    cue: 'Escápulas apoyadas, barbilla al pecho y bloquea fuerte arriba con tibias verticales.'
  },
  ex_curl_femoral_tumbado: {
    kind: 'leg_curl',
    movementLabel: 'Flexión de rodilla tumbado',
    cue: 'Pega la pelvis al banco para evitar que la zona lumbar compense al subir.'
  },
  ex_curl_femoral_sentado: {
    kind: 'leg_curl',
    movementLabel: 'Flexión de rodilla sentado',
    cue: 'Ajusta el rodillo superior firme sobre los muslos para mayor estiramiento femoral.'
  },
  ex_abduccion_cadera_maquina: {
    kind: 'hip_thrust',
    movementLabel: 'Abducción de cadera sentada',
    cue: 'Abre las rodillas de forma explosiva y controla el retorno sin chocar placas.'
  },
  ex_patada_gluteo_polea: {
    kind: 'lunge_split',
    movementLabel: 'Extensión de cadera en polea',
    cue: 'Extiende la pierna hacia atrás apretando el glúteo sin arquear la espalda.'
  },
  ex_peso_muerto_sumo: {
    kind: 'deadlift',
    movementLabel: 'Peso muerto apertura amplia',
    cue: 'Pies anchos y punteras abiertas; empuja las rodillas hacia fuera al despegar.'
  },
  ex_hip_thrust_maquina: {
    kind: 'hip_thrust',
    movementLabel: 'Empuje de cadera guiado',
    cue: 'Asegura el cinturón sobre la cadera y sostén 1 segundo en la contracción máxima.'
  },
  ex_aduccion_cadera_maquina: {
    kind: 'hip_thrust',
    movementLabel: 'Aducción de cadera sentada',
    cue: 'Junta los muslos de forma controlada buscando rango completo en aductores.'
  },
  ex_puente_gluteo_barra: {
    kind: 'hip_thrust',
    movementLabel: 'Puente de glúteo desde el suelo',
    cue: 'Espalda en el suelo y talones cerca del glúteo para una extensión pura de cadera.'
  },
  ex_buenos_dias_barra: {
    kind: 'deadlift',
    movementLabel: 'Bisagra de cadera con barra alta',
    cue: 'Barra sobre trapecios; inclina el torso empujando la cadera atrás con espalda recta.'
  },
  ex_pull_through_polea: {
    kind: 'deadlift',
    movementLabel: 'Extensión de cadera en polea',
    cue: 'De espaldas a la polea baja, flexiona la cadera y finaliza apretando glúteos.'
  },

  // BÍCEPS (10)
  ex_curl_biceps_barra_z: {
    kind: 'bicep_curl',
    movementLabel: 'Flexión de codo con barra Z',
    cue: 'Codos fijos a los costados; evita impulsarte con la espalda al subir.'
  },
  ex_curl_alterno_mancuernas: {
    kind: 'bicep_curl',
    movementLabel: 'Curl alterno con supinación',
    cue: 'Rota la palma hacia arriba mientras subes la mancuerna con control.'
  },
  ex_curl_martillo_mancuernas: {
    kind: 'bicep_curl',
    movementLabel: 'Flexión con agarre neutro',
    cue: 'Pulgares apuntando arriba durante todo el recorrido para braquial y antebrazo.'
  },
  ex_curl_predicador_scott: {
    kind: 'bicep_curl',
    movementLabel: 'Curl aislado en banco Scott',
    cue: 'Apoya por completo la parte trasera del brazo y controla la extensión inferior.'
  },
  ex_curl_biceps_polea_baja: {
    kind: 'bicep_curl',
    movementLabel: 'Curl con tensión continua',
    cue: 'Mantén los codos ligeramente delante del torso y aprieta arriba.'
  },
  ex_curl_biceps_barra_recta: {
    kind: 'bicep_curl',
    movementLabel: 'Flexión de codo con barra recta',
    cue: 'Agarre al ancho de hombros con supinación completa en todo el movimiento.'
  },
  ex_curl_inclinado_mancuernas: {
    kind: 'bicep_curl',
    movementLabel: 'Curl en banco inclinado',
    cue: 'Banco a 45°; deja colgar los brazos detrás del torso para estirar la cabeza larga.'
  },
  ex_curl_concentrado_mancuerna: {
    kind: 'bicep_curl',
    movementLabel: 'Curl unilateral concentrado',
    cue: 'Apoya el codo en la cara interna del muslo y aísla por completo el bíceps.'
  },
  ex_curl_martillo_cuerda_polea: {
    kind: 'bicep_curl',
    movementLabel: 'Curl neutro con cuerda',
    cue: 'Tira separando ligeramente las puntas de la cuerda en la parte alta.'
  },
  ex_curl_bayesian_polea: {
    kind: 'bicep_curl',
    movementLabel: 'Curl unilateral tras el torso',
    cue: 'Da un paso adelante respecto a la polea baja para máxima tensión en estiramiento.'
  },

  // TRÍCEPS (10)
  ex_extension_triceps_cuerda: {
    kind: 'tricep_extension',
    movementLabel: 'Extensión en polea con cuerda',
    cue: 'Codos pegados a las costillas y abre la cuerda al extender por completo.'
  },
  ex_extension_triceps_barra_polea: {
    kind: 'tricep_extension',
    movementLabel: 'Extensión en polea con barra',
    cue: 'Inclina levemente el torso y baja la barra manteniendo muñecas neutras.'
  },
  ex_press_frances_barra_z: {
    kind: 'tricep_extension',
    movementLabel: 'Extensión tumbada con barra Z',
    cue: 'Lleva la barra detrás de la frente para mantener tensión continua en la cabeza larga.'
  },
  ex_extension_triceps_tras_nuca_polea: {
    kind: 'tricep_extension',
    movementLabel: 'Extensión sobre cabeza en polea',
    cue: 'Brazos elevados por encima de la cabeza; estira al máximo el tríceps atrás.'
  },
  ex_press_banca_agarre_cerrado: {
    kind: 'bench_barbell',
    movementLabel: 'Empuje pesado agarre estrecho',
    cue: 'Manos al ancho de los hombros manteniendo los codos cerca del torso al bajar.'
  },
  ex_extension_triceps_mancuerna_copa: {
    kind: 'tricep_extension',
    movementLabel: 'Extensión sobre cabeza (Copa)',
    cue: 'Sujeta la mancuerna con ambas manos tras la nuca y apunta con los codos al techo.'
  },
  ex_fondos_triceps_maquina: {
    kind: 'dip_bars',
    movementLabel: 'Fondos guiados para tríceps',
    cue: 'Torso vertical y codos hacia atrás para cargar al máximo el tríceps.'
  },
  ex_patada_triceps_polea: {
    kind: 'tricep_extension',
    movementLabel: 'Extensión posterior en polea',
    cue: 'Mantén el brazo paralelo al suelo y extiende solo desde el codo.'
  },
  ex_press_frances_mancuernas: {
    kind: 'tricep_extension',
    movementLabel: 'Extensión tumbada con mancuernas',
    cue: 'Agarre neutro bajando las mancuernas a los lados de las sienes con control.'
  },
  ex_extension_triceps_katana_polea: {
    kind: 'tricep_extension',
    movementLabel: 'Extensión unilateral cruzada',
    cue: 'Codo fijo en posición alta y extiende el antebrazo en diagonal hacia fuera.'
  },

  // ABDOMEN (9)
  ex_crunch_polea_alta: {
    kind: 'core_ab',
    movementLabel: 'Flexión espinal con carga',
    cue: 'De rodillas, flexiona la columna acercando costillas hacia la pelvis sin mover cadera.'
  },
  ex_elevacion_piernas_colgado: {
    kind: 'core_ab',
    movementLabel: 'Elevación de piernas en barra',
    cue: 'Eleva las rodillas o piernas enrollando la pelvis hacia arriba sin balanceo.'
  },
  ex_rueda_abdominal: {
    kind: 'core_ab',
    movementLabel: 'Extensión dinámica con rueda',
    cue: 'Mantén pelvis en retroversión y avanza solo hasta donde no arquees la lumbar.'
  },
  ex_plancha_abdominal: {
    kind: 'core_ab',
    movementLabel: 'Estabilidad isométrica de core',
    cue: 'Empuja el suelo con los antebrazos y contrae abdomen y glúteos sin hundir cadera.'
  },
  ex_crunch_maquina: {
    kind: 'core_ab',
    movementLabel: 'Flexión abdominal guiada',
    cue: 'Exhala al contraer el abdomen acercando el pecho hacia la cintura.'
  },
  ex_press_pallof_polea: {
    kind: 'core_ab',
    movementLabel: 'Empuje anti-rotación',
    cue: 'Extiende las manos al frente resistiendo que la polea gire tu torso.'
  },
  ex_lenador_polea: {
    kind: 'core_ab',
    movementLabel: 'Rotación diagonal de core',
    cue: 'Gira el tronco de forma controlada desde las costillas manteniendo brazos largos.'
  },
  ex_elevacion_rodillas_fondos: {
    kind: 'core_ab',
    movementLabel: 'Elevación en silla romana',
    cue: 'Apoya antebrazos firmes y sube las rodillas al pecho enrollando el abdomen.'
  },
  ex_crunch_oblicuos_suelo: {
    kind: 'core_ab',
    movementLabel: 'Rotación de torso con carga',
    cue: 'Inclina ligeramente el tronco atrás y gira lado a lado controlando el peso.'
  },

  // GEMELOS (6)
  ex_gemelos_de_pie_maquina: {
    kind: 'calf_raise',
    movementLabel: 'Flexión plantar de pie',
    cue: 'Pausa 1 segundo en estiramiento abajo y sube completo sobre los dedos.'
  },
  ex_gemelos_sentado_maquina: {
    kind: 'calf_raise',
    movementLabel: 'Flexión plantar sentado (Sóleo)',
    cue: 'Recorrido completo lento evitando rebotar con el tendón de Aquiles.'
  },
  ex_gemelos_en_prensa: {
    kind: 'calf_raise',
    movementLabel: 'Empuje de gemelos en prensa',
    cue: 'Apoya solo la parte delantera del pie en el borde inferior con rodillas firmes.'
  },
  ex_gemelos_multipower: {
    kind: 'calf_raise',
    movementLabel: 'Gemelos de pie sobre escalón',
    cue: 'Usa un disco o escalón estable para bajar el talón todo lo posible.'
  },
  ex_gemelos_unilateral_mancuerna: {
    kind: 'calf_raise',
    movementLabel: 'Gemelo unilateral con mancuerna',
    cue: 'Sujétate ligeramente para equilibrarte y completa el rango en cada pierna.'
  },
  ex_gemelos_burro_maquina: {
    kind: 'calf_raise',
    movementLabel: 'Gemelos inclinado (Donkey)',
    cue: 'Cadera flexionada a ~90° para estirar al máximo el gastrocnemio.'
  },

  // ANTEBRAZO (6)
  ex_curl_muneca_barra: {
    kind: 'forearm_grip',
    movementLabel: 'Flexión palmar de muñeca',
    cue: 'Apoya antebrazos en un banco y flexiona solo las muñecas de forma controlada.'
  },
  ex_paseo_granjero_mancuernas: {
    kind: 'forearm_grip',
    movementLabel: 'Transporte pesado de agarre',
    cue: 'Hombros atrás y abajo, pasos cortos y agarre firme sin rozar los muslos.'
  },
  ex_curl_inverso_barra_z: {
    kind: 'forearm_grip',
    movementLabel: 'Curl prono para braquiorradial',
    cue: 'Palmas mirando abajo; sube controlado manteniendo muñecas alineadas.'
  },
  ex_curl_muneca_mancuerna: {
    kind: 'forearm_grip',
    movementLabel: 'Flexión de muñeca unilateral',
    cue: 'Deja rodar ligeramente la mancuerna hacia los dedos y cierra con fuerza.'
  },
  ex_extension_muneca_barra: {
    kind: 'forearm_grip',
    movementLabel: 'Extensión dorsal de muñeca',
    cue: 'Palmas hacia abajo; eleva el dorso de la mano para trabajar extensores.'
  },
  ex_colgado_pasivo_barra: {
    kind: 'forearm_grip',
    movementLabel: 'Suspensión isométrica de agarre',
    cue: 'Cuélgate con agarre completo rodeando la barra con el pulgar.'
  }
};

function inferVisualFromGroupAndEquipment(
  muscleGroup: MuscleGroup,
  equipment: EquipmentType
): ExerciseVisualInfo {
  switch (muscleGroup) {
    case 'Pecho':
      if (equipment === 'Polea') {
        return {
          kind: 'cable_fly',
          movementLabel: 'Aducción pectoral en polea',
          cue: 'Controla el estiramiento y junta las manos al frente.'
        };
      }
      if (equipment === 'Máquina') {
        return {
          kind: 'chest_machine',
          movementLabel: 'Empuje pectoral en máquina',
          cue: 'Mantén los hombros atrás durante todo el empuje.'
        };
      }
      if (equipment === 'Peso Corporal') {
        return {
          kind: 'pushup',
          movementLabel: 'Empuje corporal de pecho',
          cue: 'Cuerpo alineado y bajada profunda controlada.'
        };
      }
      return {
        kind: equipment === 'Mancuernas' ? 'bench_dumbbell' : 'bench_barbell',
        movementLabel: 'Empuje pectoral libre',
        cue: 'Escápulas retraídas y recorrido estable hasta el pecho.'
      };

    case 'Espalda':
      if (equipment === 'Peso Corporal') {
        return {
          kind: 'pullup',
          movementLabel: 'Tracción vertical corporal',
          cue: 'Inicia desde las escápulas tirando con los codos.'
        };
      }
      if (equipment === 'Polea') {
        return {
          kind: 'lat_pulldown',
          movementLabel: 'Tracción dorsal en polea',
          cue: 'Controla la fase excéntrica sin encoger hombros.'
        };
      }
      if (equipment === 'Máquina') {
        return {
          kind: 'seated_row',
          movementLabel: 'Remo guiado en máquina',
          cue: 'Aprieta la espalda media al final de cada repetición.'
        };
      }
      return {
        kind: equipment === 'Mancuernas' ? 'dumbbell_row' : 'barbell_row',
        movementLabel: 'Remo de espalda libre',
        cue: 'Espalda neutra y tirón dirigido hacia la cadera.'
      };

    case 'Hombros':
      if (equipment === 'Polea') {
        return {
          kind: 'lateral_raise',
          movementLabel: 'Trabajo de deltoides en polea',
          cue: 'Mantén tensión continua evitando impulsos del torso.'
        };
      }
      return {
        kind: equipment === 'Mancuernas' ? 'lateral_raise' : 'overhead_press',
        movementLabel: 'Trabajo de deltoides',
        cue: 'Controla el recorrido protegiendo la articulación del hombro.'
      };

    case 'Cuádriceps':
      if (equipment === 'Máquina') {
        return {
          kind: 'leg_press',
          movementLabel: 'Empuje de cuádriceps en máquina',
          cue: 'Rango completo sin despegar la cadera ni bloquear rodillas.'
        };
      }
      if (equipment === 'Mancuernas') {
        return {
          kind: 'lunge_split',
          movementLabel: 'Trabajo unilateral de pierna',
          cue: 'Rodilla estable alineada con la puntera al bajar.'
        };
      }
      return {
        kind: 'squat',
        movementLabel: 'Patrón de sentadilla',
        cue: 'Core firme y descenso profundo manteniendo el equilibrio.'
      };

    case 'Isquios y Glúteo':
      if (equipment === 'Máquina') {
        return {
          kind: 'leg_curl',
          movementLabel: 'Aislamiento femoral en máquina',
          cue: 'Movimiento fluido y controlado en toda la extensión.'
        };
      }
      if (equipment === 'Polea') {
        return {
          kind: 'hip_thrust',
          movementLabel: 'Extensión de cadera en polea',
          cue: 'Contrae el glúteo al finalizar sin hiperextender la lumbar.'
        };
      }
      return {
        kind: 'deadlift',
        movementLabel: 'Bisagra de cadera',
        cue: 'Empuja la cadera atrás manteniendo la columna neutra.'
      };

    case 'Bíceps':
      return {
        kind: 'bicep_curl',
        movementLabel: 'Flexión de codo (Bíceps)',
        cue: 'Codos estables a los lados sin balancear el tronco.'
      };

    case 'Tríceps':
      return {
        kind: 'tricep_extension',
        movementLabel: 'Extensión de codo (Tríceps)',
        cue: 'Bloquea los codos en su sitio y extiende por completo.'
      };

    case 'Abdomen':
      return {
        kind: 'core_ab',
        movementLabel: 'Estabilidad y flexión de core',
        cue: 'Controla la respiración y mantén la tensión abdominal.'
      };

    case 'Gemelos':
      return {
        kind: 'calf_raise',
        movementLabel: 'Flexión plantar de gemelos',
        cue: 'Pausa abajo en estiramiento y sube completo sin rebotes.'
      };

    case 'Antebrazo':
      return {
        kind: 'forearm_grip',
        movementLabel: 'Fuerza de muñeca y agarre',
        cue: 'Recorrido estricto manteniendo los antebrazos firmes.'
      };
  }
}

export function getExerciseVisualInfo(
  exercise: Pick<Exercise, 'id' | 'muscleGroup' | 'equipment'>
): ExerciseVisualInfo {
  const mapped = EXERCISE_VISUAL_MAP[exercise.id];
  if (mapped) {
    return mapped;
  }
  return inferVisualFromGroupAndEquipment(
    exercise.muscleGroup,
    exercise.equipment
  );
}
