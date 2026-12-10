import type { EquipmentType, Exercise, MuscleGroup } from './models';

export interface ExerciseVisualInfo {
  imageFile: string;
  movementLabel: string;
  cue: string;
}

/**
 * Construye una URL relativa segura (`./exercises/...`) compatible con
 * subdirectorios de GitHub Pages (`/fuerza-app/`) y modo 100 % offline.
 */
export function resolveExerciseImageUrl(imageFile: string): string {
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const normalizedBase =
    rawBase === '/' ? './' : rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${normalizedBase}exercises/${imageFile}`;
}

/**
 * Mapa explícito de los 108 ejercicios del catálogo base a su ilustración anatómica
 * antropomórfica (cuerpo gris plata + musculatura entrenada en rojo carmesí)
 * y consejo técnico breve en español.
 */
export const EXERCISE_VISUAL_MAP: Record<string, ExerciseVisualInfo> = {
  // PECHO (13)
  ex_press_banca_barra: {
    imageFile: 'ek_0042.png',
    movementLabel: 'Empuje horizontal con barra',
    cue: 'Retrae escápulas, apoya los pies firmes y baja la barra al esternón controlado.'
  },
  ex_press_banca_mancuernas: {
    imageFile: 'ek_0055.png',
    movementLabel: 'Empuje horizontal con mancuernas',
    cue: 'Baja con codos a ~45° del torso buscando máximo estiramiento pectoral.'
  },
  ex_press_inclinado_mancuernas: {
    imageFile: 'ek_0061.png',
    movementLabel: 'Empuje inclinado con mancuernas',
    cue: 'Banco a 30°–45°; enfoca el recorrido hacia la parte superior del pecho.'
  },
  ex_press_inclinado_barra: {
    imageFile: 'ek_0043.png',
    movementLabel: 'Empuje inclinado con barra',
    cue: 'Desciende la barra hacia la clavícula manteniendo antebrazos verticales.'
  },
  ex_press_pecho_maquina: {
    imageFile: 'ek_0066.png',
    movementLabel: 'Empuje guiado en máquina',
    cue: 'Ajusta el asiento para alinear los agarres con la línea media del pecho.'
  },
  ex_cruces_polea: {
    imageFile: 'ek_0048.png',
    movementLabel: 'Aducción en poleas altas',
    cue: 'Mantén una ligera flexión de codos y junta las manos frente al pecho.'
  },
  ex_fondos_paralelas_pecho: {
    imageFile: 'ek_0054.png',
    movementLabel: 'Fondos en paralelas',
    cue: 'Inclina ligeramente el torso adelante para enfatizar el pectoral inferior.'
  },
  ex_aperturas_pec_deck: {
    imageFile: 'ek_0047.png',
    movementLabel: 'Aperturas guiadas (Pec Deck)',
    cue: 'Aprieta el pecho al cerrar los brazos evitando encoger los hombros.'
  },
  ex_aperturas_mancuernas_plano: {
    imageFile: 'ek_0056.png',
    movementLabel: 'Aperturas en banco plano',
    cue: 'Abre en arco amplio con codos semiflexionados y sube sin chocar las mancuernas.'
  },
  ex_press_declinado_barra: {
    imageFile: 'ek_0051.png',
    movementLabel: 'Empuje declinado con barra',
    cue: 'Asegura las piernas en los rodillos y dirige la barra al pectoral inferior.'
  },
  ex_press_inclinado_multipower: {
    imageFile: 'gen_smith_incline_press.png',
    movementLabel: 'Empuje inclinado guiado',
    cue: 'Controla la fase excéntrica de 2 segundos y empuja sin bloquear codos.'
  },
  ex_flexiones_pecho: {
    imageFile: 'ek_0077.png',
    movementLabel: 'Empuje con peso corporal',
    cue: 'Mantén abdomen y glúteos firmes formando una línea recta de cabeza a talones.'
  },
  ex_cruces_polea_baja: {
    imageFile: 'ek_0060.png',
    movementLabel: 'Cruces ascendentes en polea',
    cue: 'Lleva las manos de abajo hacia arriba convergiendo a la altura del mentón.'
  },

  // ESPALDA (15)
  ex_dominadas: {
    imageFile: 'ek_0087.png',
    movementLabel: 'Tracción vertical corporal',
    cue: 'Inicia bajando los hombros y lleva el pecho hacia la barra sin balanceos.'
  },
  ex_jalon_al_pecho: {
    imageFile: 'ek_0097.png',
    movementLabel: 'Tracción vertical en polea',
    cue: 'Tira de los codos hacia las caderas llevando la barra a la parte alta del pecho.'
  },
  ex_remo_con_barra: {
    imageFile: 'ek_0298.png',
    movementLabel: 'Remo horizontal con barra',
    cue: 'Torso estable ~45°, lleva la barra hacia la zona del ombligo apretando escápulas.'
  },
  ex_remo_mancuerna_una_mano: {
    imageFile: 'ek_0024.png',
    movementLabel: 'Remo unilateral con mancuerna',
    cue: 'Lleva la mancuerna en arco hacia la cadera manteniendo la espalda neutra.'
  },
  ex_remo_polea_baja: {
    imageFile: 'ek_0025.png',
    movementLabel: 'Remo sentado en polea',
    cue: 'Mantén el pecho erguido, estira dorsales al frente y retrae al tirar.'
  },
  ex_remo_maquina_pecho_apoyado: {
    imageFile: 'gen_chest_supported_row.png',
    movementLabel: 'Remo guiado con apoyo',
    cue: 'Apoya el esternón en el cojín para aislar la espalda media sin impulso lumbar.'
  },
  ex_pullover_polea_alta: {
    imageFile: 'ek_0092.png',
    movementLabel: 'Extensión de hombro en polea',
    cue: 'Brazos casi rectos, baja la barra hacia los muslos sintiendo el dorsal.'
  },
  ex_peso_muerto_convencional: {
    imageFile: 'ek_0099.png',
    movementLabel: 'Bisagra pesada desde el suelo',
    cue: 'Barra pegada a las tibias, espalda bloqueada y empuja el suelo con los pies.'
  },
  ex_dominadas_supinas: {
    imageFile: 'ek_0089.png',
    movementLabel: 'Tracción vertical agarre supino',
    cue: 'Palmas mirando hacia ti al ancho de hombros; sube hasta pasar la barbilla.'
  },
  ex_jalon_agarre_estrecho: {
    imageFile: 'ek_0096.png',
    movementLabel: 'Jalón neutro estrecho',
    cue: 'Mantén codos pegados al cuerpo buscando máxima amplitud en el dorsal bajo.'
  },
  ex_remo_en_t: {
    imageFile: 'gen_t_bar_row.png',
    movementLabel: 'Remo en barra T',
    cue: 'Bloquea el core y tira llevando los codos atrás por encima de la línea dorsal.'
  },
  ex_remo_pendlay: {
    imageFile: 'ek_0026.png',
    movementLabel: 'Remo estricto desde el suelo',
    cue: 'Torso paralelo al suelo; cada repetición parte muerta desde el suelo.'
  },
  ex_remo_unilateral_polea: {
    imageFile: 'gen_single_arm_cable_row.png',
    movementLabel: 'Remo a una mano en polea',
    cue: 'Permite una ligera rotación controlada del torso al estirar y al contraer.'
  },
  ex_encogimientos_trapecio_mancuernas: {
    imageFile: 'ek_0005.png',
    movementLabel: 'Elevación escapular (Trapecio)',
    cue: 'Sube los hombros hacia las orejas sin doblar los codos y sostén 1 segundo arriba.'
  },
  ex_hiperextensiones_lumbares: {
    imageFile: 'ek_0103.png',
    movementLabel: 'Extensión de espalda 45°',
    cue: 'Bisagra desde la cadera sin hiperextender en exceso la zona lumbar.'
  },

  // HOMBROS (13)
  ex_press_militar_barra: {
    imageFile: 'ek_0004.png',
    movementLabel: 'Empuje vertical con barra',
    cue: 'Glúteos y abdomen tensos; empuja la barra en línea recta sobre la cabeza.'
  },
  ex_press_hombros_mancuernas: {
    imageFile: 'ek_0012.png',
    movementLabel: 'Empuje vertical con mancuernas',
    cue: 'Codos ligeramente adelantados respecto al torso para cuidar el hombro.'
  },
  ex_elevaciones_laterales_mancuernas: {
    imageFile: 'ek_0018.png',
    movementLabel: 'Abducción lateral con mancuernas',
    cue: 'Eleva hacia los lados liderando con los codos hasta la altura de los hombros.'
  },
  ex_elevaciones_laterales_polea: {
    imageFile: 'ek_0017.png',
    movementLabel: 'Elevación lateral en polea',
    cue: 'Polea a la altura de la muñeca para mantener tensión constante desde el inicio.'
  },
  ex_pajaros_mancuernas: {
    imageFile: 'ek_0032.png',
    movementLabel: 'Abducción horizontal (Posterior)',
    cue: 'Torso inclinado adelante; abre los brazos enfocando la parte trasera del hombro.'
  },
  ex_face_pull_polea: {
    imageFile: 'gen_face_pull.png',
    movementLabel: 'Tracción facial con cuerda',
    cue: 'Tira de la cuerda hacia la frente rotando externamente las muñecas al final.'
  },
  ex_press_hombros_maquina: {
    imageFile: 'ek_0003.png',
    movementLabel: 'Empuje vertical guiado',
    cue: 'Mantén la espalda pegada al respaldo y controla la bajada hasta la altura del mentón.'
  },
  ex_press_arnold: {
    imageFile: 'ek_0006.png',
    movementLabel: 'Press vertical con rotación',
    cue: 'Comienza con palmas hacia ti y rota suavemente al empujar hacia arriba.'
  },
  ex_elevaciones_frontales_mancuernas: {
    imageFile: 'ek_0033.png',
    movementLabel: 'Flexión frontal de hombro',
    cue: 'Sube las mancuernas al frente sin balancear la espalda.'
  },
  ex_pajaros_maquina_pec_deck: {
    imageFile: 'gen_reverse_pec_deck.png',
    movementLabel: 'Apertura posterior en máquina',
    cue: 'Empuja los brazos hacia atrás manteniendo hombros bajos y cuello relajado.'
  },
  ex_remo_al_menton_polea: {
    imageFile: 'ek_0015.png',
    movementLabel: 'Remo vertical en polea',
    cue: 'Sube los codos por encima de las muñecas hasta la altura del pecho alto.'
  },
  ex_elevaciones_laterales_maquina: {
    imageFile: 'ek_0040.png',
    movementLabel: 'Abducción lateral en máquina',
    cue: 'Empuja contra las almohadillas con los codos y pausa breve arriba.'
  },
  ex_press_hombros_multipower: {
    imageFile: 'ek_0011.png',
    movementLabel: 'Press de hombro en Multipower',
    cue: 'Baja la barra frente a la cara hasta la barbilla y empuja con control.'
  },

  // CUÁDRICEPS (13)
  ex_sentadilla_barra: {
    imageFile: 'ek_0122.png',
    movementLabel: 'Sentadilla libre con barra',
    cue: 'Alinea rodillas con punteras, mantén el pecho firme y baja rompiendo el paralelo.'
  },
  ex_sentadilla_hack: {
    imageFile: 'ek_0123.png',
    movementLabel: 'Sentadilla guiada Hack',
    cue: 'Espalda pegada al carro; pies más bajos aumentan la flexión de rodilla y cuádriceps.'
  },
  ex_prensa_piernas: {
    imageFile: 'ek_0127.png',
    movementLabel: 'Empuje de piernas 45°',
    cue: 'Baja controlado sin despegar el sacro del asiento y empuja sin bloquear rodillas.'
  },
  ex_sentadilla_bulgara: {
    imageFile: 'ek_0129.png',
    movementLabel: 'Sentadilla unilateral trasera elevada',
    cue: 'Desciende verticalmente cargando el peso sobre la pierna delantera.'
  },
  ex_extension_cuadriceps: {
    imageFile: 'ek_0142.png',
    movementLabel: 'Extensión de rodilla en máquina',
    cue: 'Alinea la rodilla con el eje de la máquina y contrae 1 segundo arriba.'
  },
  ex_sentadilla_multipower: {
    imageFile: 'ek_0124.png',
    movementLabel: 'Sentadilla guiada en Smith',
    cue: 'Adelanta ligeramente los pies para bajar vertical manteniendo el torso erguido.'
  },
  ex_zancadas_mancuernas: {
    imageFile: 'ek_0115.png',
    movementLabel: 'Zancada estática o alterna',
    cue: 'Da un paso estable y baja la rodilla trasera cerca del suelo con control.'
  },
  ex_sentadilla_frontal_barra: {
    imageFile: 'ek_0138.png',
    movementLabel: 'Sentadilla frontal con barra',
    cue: 'Codos altos sosteniendo la barra sobre los deltoides y torso bien vertical.'
  },
  ex_sentadilla_goblet: {
    imageFile: 'ek_0152.png',
    movementLabel: 'Sentadilla copa con mancuerna',
    cue: 'Sujeta la mancuerna pegada al pecho y desciende entre las caderas.'
  },
  ex_sentadilla_pendulo: {
    imageFile: 'ek_0145.png',
    movementLabel: 'Sentadilla péndulo guiada',
    cue: 'Aprovecha la trayectoria curva para lograr máxima profundidad con estabilidad.'
  },
  ex_zancadas_caminando: {
    imageFile: 'ek_0121.png',
    movementLabel: 'Zancadas caminando',
    cue: 'Pasos continuos y fluidos manteniendo el tronco erguido en cada zancada.'
  },
  ex_subida_cajon_mancuernas: {
    imageFile: 'ek_0137.png',
    movementLabel: 'Subida unilateral al cajón',
    cue: 'Impúlsate solo con la pierna de arriba evitando rebotar con el pie de apoyo.'
  },
  ex_prensa_piernas_horizontal: {
    imageFile: 'ek_0143.png',
    movementLabel: 'Prensa horizontal sentada',
    cue: 'Empuja de forma simétrica manteniendo toda la planta apoyada en la plataforma.'
  },

  // ISQUIOS Y GLÚTEO (13)
  ex_peso_muerto_rumano_barra: {
    imageFile: 'ek_0118.png',
    movementLabel: 'Bisagra de cadera con barra',
    cue: 'Rodillas semirrígidas; lleva la cadera atrás bajando la barra pegada a los muslos.'
  },
  ex_peso_muerto_rumano_mancuernas: {
    imageFile: 'ek_0107.png',
    movementLabel: 'Bisagra de cadera con mancuernas',
    cue: 'Detén la bajada cuando la cadera deje de retroceder y vuelve extendiendo glúteo.'
  },
  ex_hip_thrust_barra: {
    imageFile: 'ek_0109.png',
    movementLabel: 'Empuje de cadera en banco',
    cue: 'Escápulas apoyadas, barbilla al pecho y bloquea fuerte arriba con tibias verticales.'
  },
  ex_curl_femoral_tumbado: {
    imageFile: 'ek_0117.png',
    movementLabel: 'Flexión de rodilla tumbado',
    cue: 'Pega la pelvis al banco para evitar que la zona lumbar compense al subir.'
  },
  ex_curl_femoral_sentado: {
    imageFile: 'ek_0119.png',
    movementLabel: 'Flexión de rodilla sentado',
    cue: 'Ajusta el rodillo superior firme sobre los muslos para mayor estiramiento femoral.'
  },
  ex_abduccion_cadera_maquina: {
    imageFile: 'ek_0156.png',
    movementLabel: 'Abducción de cadera sentada',
    cue: 'Abre las rodillas de forma explosiva y controla el retorno sin chocar placas.'
  },
  ex_patada_gluteo_polea: {
    imageFile: 'ek_0112.png',
    movementLabel: 'Extensión de cadera en polea',
    cue: 'Extiende la pierna hacia atrás apretando el glúteo sin arquear la espalda.'
  },
  ex_peso_muerto_sumo: {
    imageFile: 'ek_0160.png',
    movementLabel: 'Peso muerto apertura amplia',
    cue: 'Pies anchos y punteras abiertas; empuja las rodillas hacia fuera al despegar.'
  },
  ex_hip_thrust_maquina: {
    imageFile: 'ek_0109.png',
    movementLabel: 'Empuje de cadera guiado',
    cue: 'Asegura el cinturón sobre la cadera y sostén 1 segundo en la contracción máxima.'
  },
  ex_aduccion_cadera_maquina: {
    imageFile: 'gen_hip_adduction.png',
    movementLabel: 'Aducción de cadera sentada',
    cue: 'Junta los muslos de forma controlada buscando rango completo en aductores.'
  },
  ex_puente_gluteo_barra: {
    imageFile: 'ek_0109.png',
    movementLabel: 'Puente de glúteo desde el suelo',
    cue: 'Espalda en el suelo y talones cerca del glúteo para una extensión pura de cadera.'
  },
  ex_buenos_dias_barra: {
    imageFile: 'ek_0101.png',
    movementLabel: 'Bisagra de cadera con barra alta',
    cue: 'Barra sobre trapecios; inclina el torso empujando la cadera atrás con espalda recta.'
  },
  ex_pull_through_polea: {
    imageFile: 'gen_cable_pull_through.png',
    movementLabel: 'Extensión de cadera en polea',
    cue: 'De espaldas a la polea baja, flexiona la cadera y finaliza apretando glúteos.'
  },

  // BÍCEPS (10)
  ex_curl_biceps_barra_z: {
    imageFile: 'ek_0226.png',
    movementLabel: 'Flexión de codo con barra Z',
    cue: 'Codos fijos a los costados; evita impulsarte con la espalda al subir.'
  },
  ex_curl_alterno_mancuernas: {
    imageFile: 'ek_0223.png',
    movementLabel: 'Curl alterno con supinación',
    cue: 'Rota la palma hacia arriba mientras subes la mancuerna con control.'
  },
  ex_curl_martillo_mancuernas: {
    imageFile: 'ek_0227.png',
    movementLabel: 'Flexión con agarre neutro',
    cue: 'Pulgares apuntando arriba durante todo el recorrido para braquial y antebrazo.'
  },
  ex_curl_predicador_scott: {
    imageFile: 'ek_0236.png',
    movementLabel: 'Curl aislado en banco Scott',
    cue: 'Apoya por completo la parte trasera del brazo y controla la extensión inferior.'
  },
  ex_curl_biceps_polea_baja: {
    imageFile: 'ek_0212.png',
    movementLabel: 'Curl con tensión continua',
    cue: 'Mantén los codos ligeramente delante del torso y aprieta arriba.'
  },
  ex_curl_biceps_barra_recta: {
    imageFile: 'ek_0211.png',
    movementLabel: 'Flexión de codo con barra recta',
    cue: 'Agarre al ancho de hombros con supinación completa en todo el movimiento.'
  },
  ex_curl_inclinado_mancuernas: {
    imageFile: 'ek_0230.png',
    movementLabel: 'Curl en banco inclinado',
    cue: 'Banco a 45°; deja colgar los brazos detrás del torso para estirar la cabeza larga.'
  },
  ex_curl_concentrado_mancuerna: {
    imageFile: 'ek_0220.png',
    movementLabel: 'Curl unilateral concentrado',
    cue: 'Apoya el codo en la cara interna del muslo y aísla por completo el bíceps.'
  },
  ex_curl_martillo_cuerda_polea: {
    imageFile: 'ek_0216.png',
    movementLabel: 'Curl neutro con cuerda',
    cue: 'Tira separando ligeramente las puntas de la cuerda en la parte alta.'
  },
  ex_curl_bayesian_polea: {
    imageFile: 'gen_bayesian_curl.png',
    movementLabel: 'Curl unilateral tras el torso',
    cue: 'Da un paso adelante respecto a la polea baja para máxima tensión en estiramiento.'
  },

  // TRÍCEPS (10)
  ex_extension_triceps_cuerda: {
    imageFile: 'ek_0206.png',
    movementLabel: 'Extensión en polea con cuerda',
    cue: 'Codos pegados a las costillas y abre la cuerda al extender por completo.'
  },
  ex_extension_triceps_barra_polea: {
    imageFile: 'ek_0205.png',
    movementLabel: 'Extensión en polea con barra',
    cue: 'Inclina levemente el torso y baja la barra manteniendo muñecas neutras.'
  },
  ex_press_frances_barra_z: {
    imageFile: 'ek_0183.png',
    movementLabel: 'Extensión tumbada con barra Z',
    cue: 'Lleva la barra detrás de la frente para mantener tensión continua en la cabeza larga.'
  },
  ex_extension_triceps_tras_nuca_polea: {
    imageFile: 'ek_0178.png',
    movementLabel: 'Extensión sobre cabeza en polea',
    cue: 'Brazos elevados por encima de la cabeza; estira al máximo el tríceps atrás.'
  },
  ex_press_banca_agarre_cerrado: {
    imageFile: 'ek_0049.png',
    movementLabel: 'Empuje pesado agarre estrecho',
    cue: 'Manos al ancho de los hombros manteniendo los codos cerca del torso al bajar.'
  },
  ex_extension_triceps_mancuerna_copa: {
    imageFile: 'ek_0192.png',
    movementLabel: 'Extensión sobre cabeza (Copa)',
    cue: 'Sujeta la mancuerna con ambas manos tras la nuca y apunta con los codos al techo.'
  },
  ex_fondos_triceps_maquina: {
    imageFile: 'ek_0171.png',
    movementLabel: 'Fondos guiados para tríceps',
    cue: 'Torso vertical y codos hacia atrás para cargar al máximo el tríceps.'
  },
  ex_patada_triceps_polea: {
    imageFile: 'ek_0199.png',
    movementLabel: 'Extensión posterior en polea',
    cue: 'Mantén el brazo paralelo al suelo y extiende solo desde el codo.'
  },
  ex_press_frances_mancuernas: {
    imageFile: 'ek_0184.png',
    movementLabel: 'Extensión tumbada con mancuernas',
    cue: 'Agarre neutro bajando las mancuernas a los lados de las sienes con control.'
  },
  ex_extension_triceps_katana_polea: {
    imageFile: 'ek_0166.png',
    movementLabel: 'Extensión unilateral cruzada',
    cue: 'Codo fijo en posición alta y extiende el antebrazo en diagonal hacia fuera.'
  },

  // ABDOMEN (9)
  ex_crunch_polea_alta: {
    imageFile: 'ek_0288.png',
    movementLabel: 'Flexión espinal con carga',
    cue: 'De rodillas, flexiona la columna acercando costillas hacia la pelvis sin mover cadera.'
  },
  ex_elevacion_piernas_colgado: {
    imageFile: 'ek_0021.png',
    movementLabel: 'Elevación de piernas abdominal',
    cue: 'Eleva las rodillas o piernas enrollando la pelvis hacia arriba sin balanceo.'
  },
  ex_rueda_abdominal: {
    imageFile: 'ek_0286.png',
    movementLabel: 'Extensión dinámica con rueda',
    cue: 'Mantén pelvis en retroversión y avanza solo hasta donde no arquees la lumbar.'
  },
  ex_plancha_abdominal: {
    imageFile: 'ek_0113.png',
    movementLabel: 'Estabilidad isométrica de core',
    cue: 'Empuja el suelo con los antebrazos y contrae abdomen y glúteos sin hundir cadera.'
  },
  ex_crunch_maquina: {
    imageFile: 'ek_0291.png',
    movementLabel: 'Flexión abdominal guiada',
    cue: 'Exhala al contraer el abdomen acercando el pecho hacia la cintura.'
  },
  ex_press_pallof_polea: {
    imageFile: 'ek_0027.png',
    movementLabel: 'Empuje anti-rotación',
    cue: 'Extiende las manos al frente resistiendo que la polea gire tu torso.'
  },
  ex_lenador_polea: {
    imageFile: 'gen_cable_woodchopper.png',
    movementLabel: 'Rotación diagonal de core',
    cue: 'Gira el tronco de forma controlada desde las costillas manteniendo brazos largos.'
  },
  ex_elevacion_rodillas_fondos: {
    imageFile: 'ek_0287.png',
    movementLabel: 'Elevación en silla romana',
    cue: 'Apoya antebrazos firmes y sube las rodillas al pecho enrollando el abdomen.'
  },
  ex_crunch_oblicuos_suelo: {
    imageFile: 'ek_0293.png',
    movementLabel: 'Rotación de torso con carga',
    cue: 'Inclina ligeramente el tronco atrás y gira lado a lado controlando el peso.'
  },

  // GEMELOS (6)
  ex_gemelos_de_pie_maquina: {
    imageFile: 'ek_0282.png',
    movementLabel: 'Flexión plantar de pie',
    cue: 'Pausa 1 segundo en estiramiento abajo y sube completo sobre los dedos.'
  },
  ex_gemelos_sentado_maquina: {
    imageFile: 'ek_0279.png',
    movementLabel: 'Flexión plantar sentado (Sóleo)',
    cue: 'Recorrido completo lento evitando rebotar con el tendón de Aquiles.'
  },
  ex_gemelos_en_prensa: {
    imageFile: 'ek_0273.png',
    movementLabel: 'Empuje de gemelos en prensa',
    cue: 'Apoya solo la parte delantera del pie en el borde inferior con rodillas firmes.'
  },
  ex_gemelos_multipower: {
    imageFile: 'gen_smith_calf_raise.png',
    movementLabel: 'Gemelos de pie sobre escalón',
    cue: 'Usa un disco o escalón estable para bajar el talón todo lo posible.'
  },
  ex_gemelos_unilateral_mancuerna: {
    imageFile: 'ek_0283.png',
    movementLabel: 'Gemelo unilateral con mancuerna',
    cue: 'Sujétate ligeramente para equilibrarte y completa el rango en cada pierna.'
  },
  ex_gemelos_burro_maquina: {
    imageFile: 'gen_donkey_calf_raise.png',
    movementLabel: 'Gemelos inclinado (Donkey)',
    cue: 'Cadera flexionada a ~90° para estirar al máximo el gastrocnemio.'
  },

  // ANTEBRAZO (6)
  ex_curl_muneca_barra: {
    imageFile: 'ek_0218.png',
    movementLabel: 'Flexión palmar de muñeca',
    cue: 'Apoya antebrazos en un banco y flexiona solo las muñecas de forma controlada.'
  },
  ex_paseo_granjero_mancuernas: {
    imageFile: 'ek_0294.png',
    movementLabel: 'Transporte pesado de agarre',
    cue: 'Hombros atrás y abajo, pasos cortos y agarre firme sin rozar los muslos.'
  },
  ex_curl_inverso_barra_z: {
    imageFile: 'ek_0257.png',
    movementLabel: 'Curl prono para braquiorradial',
    cue: 'Palmas mirando abajo; sube controlado manteniendo muñecas alineadas.'
  },
  ex_curl_muneca_mancuerna: {
    imageFile: 'ek_0257.png',
    movementLabel: 'Flexión de muñeca unilateral',
    cue: 'Deja rodar ligeramente la mancuerna hacia los dedos y cierra con fuerza.'
  },
  ex_extension_muneca_barra: {
    imageFile: 'ek_0218.png',
    movementLabel: 'Extensión dorsal de muñeca',
    cue: 'Palmas hacia abajo; eleva el dorso de la mano para trabajar extensores.'
  },
  ex_colgado_pasivo_barra: {
    imageFile: 'ek_0087.png',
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
          imageFile: 'ek_0048.png',
          movementLabel: 'Aducción pectoral en polea',
          cue: 'Controla el estiramiento y junta las manos al frente.'
        };
      }
      if (equipment === 'Máquina') {
        return {
          imageFile: 'ek_0066.png',
          movementLabel: 'Empuje pectoral en máquina',
          cue: 'Mantén los hombros atrás durante todo el empuje.'
        };
      }
      if (equipment === 'Peso Corporal') {
        return {
          imageFile: 'ek_0077.png',
          movementLabel: 'Empuje corporal de pecho',
          cue: 'Cuerpo alineado y bajada profunda controlada.'
        };
      }
      return {
        imageFile: equipment === 'Mancuernas' ? 'ek_0055.png' : 'ek_0042.png',
        movementLabel: 'Empuje pectoral libre',
        cue: 'Escápulas retraídas y recorrido estable hasta el pecho.'
      };

    case 'Espalda':
      if (equipment === 'Peso Corporal') {
        return {
          imageFile: 'ek_0087.png',
          movementLabel: 'Tracción vertical corporal',
          cue: 'Inicia desde las escápulas tirando con los codos.'
        };
      }
      if (equipment === 'Polea') {
        return {
          imageFile: 'ek_0097.png',
          movementLabel: 'Tracción dorsal en polea',
          cue: 'Controla la fase excéntrica sin encoger hombros.'
        };
      }
      if (equipment === 'Máquina') {
        return {
          imageFile: 'gen_chest_supported_row.png',
          movementLabel: 'Remo guiado en máquina',
          cue: 'Aprieta la espalda media al final de cada repetición.'
        };
      }
      return {
        imageFile: equipment === 'Mancuernas' ? 'ek_0024.png' : 'ek_0298.png',
        movementLabel: 'Remo de espalda libre',
        cue: 'Espalda neutra y tirón dirigido hacia la cadera.'
      };

    case 'Hombros':
      if (equipment === 'Polea') {
        return {
          imageFile: 'ek_0017.png',
          movementLabel: 'Trabajo de deltoides en polea',
          cue: 'Mantén tensión continua evitando impulsos del torso.'
        };
      }
      if (equipment === 'Máquina') {
        return {
          imageFile: 'ek_0003.png',
          movementLabel: 'Empuje de hombros en máquina',
          cue: 'Controla el recorrido protegiendo la articulación del hombro.'
        };
      }
      return {
        imageFile: equipment === 'Mancuernas' ? 'ek_0018.png' : 'ek_0004.png',
        movementLabel: 'Trabajo de deltoides',
        cue: 'Controla el recorrido protegiendo la articulación del hombro.'
      };

    case 'Cuádriceps':
      if (equipment === 'Máquina') {
        return {
          imageFile: 'ek_0127.png',
          movementLabel: 'Empuje de cuádriceps en máquina',
          cue: 'Rango completo sin despegar la cadera ni bloquear rodillas.'
        };
      }
      if (equipment === 'Mancuernas') {
        return {
          imageFile: 'ek_0115.png',
          movementLabel: 'Trabajo unilateral de pierna',
          cue: 'Rodilla estable alineada con la puntera al bajar.'
        };
      }
      return {
        imageFile: 'ek_0122.png',
        movementLabel: 'Patrón de sentadilla',
        cue: 'Core firme y descenso profundo manteniendo el equilibrio.'
      };

    case 'Isquios y Glúteo':
      if (equipment === 'Máquina') {
        return {
          imageFile: 'ek_0117.png',
          movementLabel: 'Aislamiento femoral en máquina',
          cue: 'Movimiento fluido y controlado en toda la extensión.'
        };
      }
      if (equipment === 'Polea') {
        return {
          imageFile: 'ek_0112.png',
          movementLabel: 'Extensión de cadera en polea',
          cue: 'Contrae el glúteo al finalizar sin hiperextender la lumbar.'
        };
      }
      return {
        imageFile: 'ek_0118.png',
        movementLabel: 'Bisagra de cadera',
        cue: 'Empuja la cadera atrás manteniendo la columna neutra.'
      };

    case 'Bíceps':
      return {
        imageFile:
          equipment === 'Polea'
            ? 'ek_0212.png'
            : equipment === 'Mancuernas'
              ? 'ek_0223.png'
              : 'ek_0226.png',
        movementLabel: 'Flexión de codo (Bíceps)',
        cue: 'Codos estables a los lados sin balancear el tronco.'
      };

    case 'Tríceps':
      return {
        imageFile:
          equipment === 'Polea'
            ? 'ek_0206.png'
            : equipment === 'Mancuernas'
              ? 'ek_0192.png'
              : 'ek_0183.png',
        movementLabel: 'Extensión de codo (Tríceps)',
        cue: 'Bloquea los codos en su sitio y extiende por completo.'
      };

    case 'Abdomen':
      return {
        imageFile: equipment === 'Polea' ? 'ek_0288.png' : 'ek_0291.png',
        movementLabel: 'Estabilidad y flexión de core',
        cue: 'Controla la respiración y mantén la tensión abdominal.'
      };

    case 'Gemelos':
      return {
        imageFile: equipment === 'Mancuernas' ? 'ek_0283.png' : 'ek_0282.png',
        movementLabel: 'Flexión plantar de gemelos',
        cue: 'Pausa abajo en estiramiento y sube completo sin rebotes.'
      };

    case 'Antebrazo':
      return {
        imageFile: equipment === 'Mancuernas' ? 'ek_0294.png' : 'ek_0257.png',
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
