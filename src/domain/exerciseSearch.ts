import { normalizeSearchText } from '../services/numberParser';
import type { Exercise } from './models';

export const SEARCH_STOPWORDS = new Set([
  'de',
  'del',
  'con',
  'en',
  'al',
  'a',
  'la',
  'el',
  'los',
  'las',
  'un',
  'una',
  'por',
  'para',
  'y',
  'o',
  'tipo'
]);

const PROTECTED_STEM_WORDS = new Set([
  'press',
  'biceps',
  'triceps',
  'cuadriceps',
  'isquios',
  'gluteos',
  'traps',
  'abs',
  'dips',
  'dias',
  'rusos',
  'atras'
]);

const CONCEPT_SYNONYMS: Record<string, readonly string[]> = {
  multipower: ['smith', 'guiada', 'multipouer', 'multipover'],
  smith: ['multipower', 'guiada'],
  unilateral: ['1', 'una', 'mano', 'brazo', 'pierna', 'individual', 'aislado'],
  mano: ['1', 'una', 'unilateral'],
  polea: ['cable', 'cables', 'torre'],
  mancuernas: ['mancuerna', 'dumbbell', 'dumbbells', 'db', 'manc'],
  mancuerna: ['mancuernas', 'dumbbell', 'db', 'manc'],
  barra: ['barbell', 'bb'],
  maquina: ['machine', 'aparato', 'guiado'],
  corporal: ['calistenia', 'libre', 'bodyweight', 'autocarga'],
  banca: ['bench', 'plano', 'pecho'],
  inclinado: ['incline', 'superior'],
  declinado: ['decline', 'inferior'],
  aperturas: ['apertura', 'fly', 'flies', 'vuelos', 'mariposa', 'contractora', 'contractor'],
  pec: ['peck', 'mariposa', 'contractora', 'contractor'],
  peck: ['pec', 'mariposa', 'contractora', 'contractor'],
  pajaros: ['pajaro', 'posterior', 'posteriores', 'vuelos', 'deltoides', 'rear', 'delt'],
  posteriores: ['pajaros', 'pajaro', 'posterior', 'vuelos', 'deltoides', 'rear', 'delt'],
  elevaciones: ['elevacion', 'vuelos', 'raise', 'raises', 'levantamiento'],
  elevacion: ['elevaciones', 'vuelos', 'raise', 'raises'],
  laterales: ['lateral', 'side', 'medio'],
  militar: ['ohp', 'overhead', 'hombro', 'shoulder'],
  dominadas: ['dominada', 'pullup', 'pullups', 'pull', 'dorsal'],
  supinas: ['chinup', 'chinups', 'supina', 'biceps'],
  jalon: ['jalones', 'pulldown', 'lat', 'dorsalera', 'dorsal'],
  remo: ['row', 'rows', 'dorsal', 'traccion'],
  gironda: ['sentado', 'baja'],
  rumano: ['rdl', 'pmr', 'femoral', 'isquios'],
  muerto: ['deadlift', 'pm', 'despegue'],
  sentadilla: ['sentadillas', 'squat', 'squats', 'pierna', 'piernas'],
  prensa: ['legpress', 'pierna', 'piernas'],
  zancadas: ['zancada', 'estocada', 'estocadas', 'lunge', 'lunges', 'tijeras'],
  bulgara: ['split', 'unilateral', 'una', 'pierna'],
  hip: ['hipthrust', 'empuje', 'cadera', 'gluteo', 'puente'],
  thrust: ['hipthrust', 'empuje', 'cadera', 'gluteo'],
  femoral: ['isquios', 'isquiotibiales', 'legcurl', 'hamstring'],
  cuadriceps: ['pierna', 'piernas', 'silla', 'quads', 'legextension'],
  aduccion: ['aductores', 'aductor', 'cerrar', 'interna'],
  abduccion: ['abductores', 'abductor', 'abrir', 'externa', 'gluteo'],
  frances: ['rompecraneos', 'skullcrusher', 'skull', 'frente'],
  fondos: ['fondo', 'dip', 'dips', 'paralelas'],
  predicador: ['scott', 'banco'],
  martillo: ['hammer', 'neutro'],
  copa: ['trasnuca', 'overhead'],
  cuerda: ['soga', 'rope'],
  gemelos: ['gemelo', 'pantorrilla', 'pantorrillas', 'soleo', 'calf', 'calves', 'talones'],
  encogimientos: ['trapecio', 'trapecios', 'shrug', 'shrugs'],
  abdomen: ['abs', 'core', 'abdominales', 'abdominal'],
  abdominal: ['abs', 'core', 'abdominales', 'abdomen'],
  plancha: ['plank', 'isometrico', 'core'],
  rueda: ['abwheel', 'wheel', 'rodillo'],
  flexiones: ['flexion', 'pushup', 'pushups', 'lagartijas'],
  pecho: ['pectoral', 'pectorales', 'chest'],
  espalda: ['dorsal', 'dorsales', 'back'],
  hombros: ['hombro', 'deltoides', 'shoulder'],
  biceps: ['brazo', 'brazos'],
  triceps: ['brazo', 'brazos', 'pushdown'],
  antebrazo: ['agarre', 'muneca', 'antebrazos'],
  lenador: ['woodchopper', 'oblicuos', 'rotacion'],
  rusos: ['russian', 'twist', 'oblicuos']
};

/**
 * Extrae tokens alfanuméricos normalizados y también conserva compuestos sin guion
 * (ej. "Pull-Over" -> ["pull", "over", "pullover"]).
 */
export function tokenizeSearchWords(text: string): string[] {
  const normalized = normalizeSearchText(text);
  if (!normalized) return [];

  const tokens = normalized
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  // Añadir compuestos unidos cuando el texto original contenía guiones (ej. pull-over -> pullover)
  const hyphenMatches = normalized.match(/[a-z0-9]+-[a-z0-9]+/g);
  if (hyphenMatches) {
    for (const pair of hyphenMatches) {
      const joined = pair.replace(/-/g, '');
      if (joined.length >= 4 && !tokens.includes(joined)) {
        tokens.push(joined);
      }
    }
  }

  return tokens;
}

/**
 * Raíz ligera en español para emparejar singular/plural y terminaciones frecuentes.
 */
export function stemSpanishToken(token: string): string {
  if (token.length < 4 || PROTECTED_STEM_WORDS.has(token)) {
    return token;
  }
  if (token.endsWith('ciones') && token.length >= 7) {
    return `${token.slice(0, -6)}cion`;
  }
  if (token.endsWith('siones') && token.length >= 7) {
    return `${token.slice(0, -6)}sion`;
  }
  if (
    token.length >= 6 &&
    (token.endsWith('ales') ||
      token.endsWith('ares') ||
      token.endsWith('ores') ||
      token.endsWith('ones'))
  ) {
    return token.slice(0, -2);
  }
  if (token.endsWith('ces') && token.length >= 5) {
    return `${token.slice(0, -3)}z`;
  }
  if (token.endsWith('s') && !token.endsWith('ss')) {
    return token.slice(0, -1);
  }
  return token;
}

/**
 * Clave fonética tolerante a erratas ortográficas frecuentes en español/teclado móvil:
 * v/b, w->b/u, ll->y, c/k/qu, c/z/s, h muda y letras dobles.
 */
export function toSpanishPhoneticKey(token: string): string {
  if (token.length === 0) return '';
  let s = token
    .replace(/ph/g, 'f')
    .replace(/qu/g, 'k')
    .replace(/ck/g, 'k')
    .replace(/ll/g, 'y')
    .replace(/th/g, 't')
    .replace(/ce/g, 'se')
    .replace(/ci/g, 'si')
    .replace(/z/g, 's')
    .replace(/c/g, 'k')
    .replace(/v/g, 'b')
    .replace(/w/g, 'b')
    .replace(/h/g, '');

  // Colapsar letras repetidas consecutivas (ej. bayessian -> bayesian)
  s = s.replace(/(.)\1+/g, '$1');
  return s || token;
}

/**
 * Distancia Damerau-Levenshtein (inserción, borrado, sustitución y transposición adyacente)
 * con corte temprano si supera maxDist. Devuelve maxDist + 1 cuando excede el límite.
 */
export function damerauLevenshteinWithin(
  a: string,
  b: string,
  maxDist: number
): number {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (a === b) return 0;
  if (maxDist <= 0) return maxDist + 1;

  const dp: number[][] = Array.from({ length: lenA + 1 }, () =>
    new Array<number>(lenB + 1).fill(0)
  );

  for (let i = 0; i <= lenA; i++) dp[i]![0] = i;
  for (let j = 0; j <= lenB; j++) dp[0]![j] = j;

  for (let i = 1; i <= lenA; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost
      );

      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2]![j - 2]! + 1);
      }

      dp[i]![j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }

  return dp[lenA]![lenB]!;
}

interface IndexedExerciseDoc {
  exercise: Exercise;
  normalizedName: string;
  compactName: string;
  nameTokens: string[];
  nameStems: string[];
  namePhonetics: string[];
  metaTokens: string[];
  metaStems: string[];
  metaPhonetics: string[];
  aliasTokens: string[];
  aliasStems: string[];
}

function buildExerciseDoc(exercise: Exercise): IndexedExerciseDoc {
  const normalizedName = normalizeSearchText(exercise.name)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const compactName = normalizedName.replace(/\s+/g, '');
  const nameTokens = tokenizeSearchWords(exercise.name);
  const nameStems = nameTokens.map(stemSpanishToken);
  const namePhonetics = nameTokens.map(toSpanishPhoneticKey);

  const metaRaw = [
    exercise.muscleGroup,
    ...(exercise.secondaryMuscles ?? []),
    exercise.equipment,
    exercise.notes
  ].join(' ');
  const metaTokens = [...new Set(tokenizeSearchWords(metaRaw))];
  const metaStems = metaTokens.map(stemSpanishToken);
  const metaPhonetics = metaTokens.map(toSpanishPhoneticKey);

  const aliasSet = new Set<string>();

  // Incluir tokens útiles del ID fijo de ejercicios base (ej. pajaros, katana, oblicuos)
  if (!exercise.isCustom && exercise.id.startsWith('ex_')) {
    const slugTokens = exercise.id
      .slice(3)
      .split('_')
      .filter((t) => t.length >= 2 && !SEARCH_STOPWORDS.has(t));
    for (const st of slugTokens) {
      aliasSet.add(st);
    }
  }

  // Expandir sinónimos a partir de los tokens del nombre, metadatos y slug
  const seedForSynonyms = new Set([...nameTokens, ...nameStems, ...metaTokens, ...aliasSet]);
  for (const token of seedForSynonyms) {
    const synonyms = CONCEPT_SYNONYMS[token];
    if (synonyms) {
      for (const syn of synonyms) {
        aliasSet.add(syn);
      }
    }
  }

  const aliasTokens = [...aliasSet];
  const aliasStems = aliasTokens.map(stemSpanishToken);

  return {
    exercise,
    normalizedName,
    compactName,
    nameTokens,
    nameStems,
    namePhonetics,
    metaTokens,
    metaStems,
    metaPhonetics,
    aliasTokens,
    aliasStems
  };
}

function scoreSingleToken(
  qToken: string,
  doc: IndexedExerciseDoc
): { score: number; matchedNameIndex: number } {
  const qStem = stemSpanishToken(qToken);
  const qPhonetic = toSpanishPhoneticKey(qToken);
  let bestScore = 0;
  let matchedNameIndex = -1;

  // 1. Nombre del ejercicio (exacto, prefijo, raíz, fonético, subcadena o fuzzy)
  for (let i = 0; i < doc.nameTokens.length; i++) {
    const target = doc.nameTokens[i]!;
    const targetStem = doc.nameStems[i]!;
    const targetPhonetic = doc.namePhonetics[i]!;
    const firstWordBonus = i === 0 ? 40 : 0;

    if (target === qToken) {
      const s = 120 + firstWordBonus;
      if (s > bestScore) {
        bestScore = s;
        matchedNameIndex = i;
      }
      continue;
    }

    if (target.startsWith(qToken)) {
      const ratioBonus = Math.round((qToken.length / target.length) * 15);
      const s = 95 + ratioBonus + (i === 0 ? 25 : 0);
      if (s > bestScore) {
        bestScore = s;
        matchedNameIndex = i;
      }
      continue;
    }

    if (
      qStem.length >= 3 &&
      (targetStem === qStem || targetStem.startsWith(qStem))
    ) {
      const s = (targetStem === qStem ? 88 : 82) + (i === 0 ? 15 : 0);
      if (s > bestScore) {
        bestScore = s;
        matchedNameIndex = i;
      }
      continue;
    }

    if (
      qToken.length >= 3 &&
      qPhonetic.length >= 3 &&
      (targetPhonetic === qPhonetic || targetPhonetic.startsWith(qPhonetic))
    ) {
      const s = targetPhonetic === qPhonetic ? 56 : 48;
      if (s > bestScore) {
        bestScore = s;
        matchedNameIndex = i;
      }
    }
  }

  // 2. Metadatos (músculo principal, secundarios, equipo, notas)
  if (bestScore < 72) {
    for (let i = 0; i < doc.metaTokens.length; i++) {
      const target = doc.metaTokens[i]!;
      const targetStem = doc.metaStems[i]!;
      const targetPhonetic = doc.metaPhonetics[i]!;

      if (target === qToken || target.startsWith(qToken)) {
        bestScore = Math.max(bestScore, target === qToken ? 74 : 68);
        break;
      }
      if (
        qStem.length >= 3 &&
        (targetStem === qStem || targetStem.startsWith(qStem))
      ) {
        bestScore = Math.max(bestScore, 66);
      } else if (
        qToken.length >= 4 &&
        qPhonetic.length >= 3 &&
        targetPhonetic === qPhonetic
      ) {
        bestScore = Math.max(bestScore, 50);
      }
    }
  }

  // 3. Sinónimos y alias de gimnasio
  if (bestScore < 64) {
    for (let i = 0; i < doc.aliasTokens.length; i++) {
      const target = doc.aliasTokens[i]!;
      const targetStem = doc.aliasStems[i]!;

      if (target === qToken) {
        bestScore = Math.max(bestScore, 64);
        break;
      }
      if (qToken.length >= 2 && target.startsWith(qToken)) {
        bestScore = Math.max(bestScore, 58);
      } else if (
        qStem.length >= 3 &&
        (targetStem === qStem || targetStem.startsWith(qStem))
      ) {
        bestScore = Math.max(bestScore, 56);
      }
    }
  }

  // 4. Subcadena compacta (ej. "facepull" -> "facepullenpolea", "pullover" -> "pullover...")
  if (bestScore < 44 && qToken.length >= 4 && doc.compactName.includes(qToken)) {
    bestScore = Math.max(bestScore, 44);
  }

  // 5. Coincidencia difusa Damerau-Levenshtein acotada para erratas de teclado
  if (bestScore === 0 && qToken.length >= 4) {
    const maxDist = qToken.length >= 7 ? 2 : 1;
    const candidates = [...doc.nameTokens, ...doc.metaTokens, ...doc.aliasTokens];

    for (const target of candidates) {
      if (target.length < 3) continue;

      const fullDist = damerauLevenshteinWithin(qToken, target, maxDist);
      if (fullDist <= maxDist) {
        bestScore = Math.max(bestScore, fullDist === 1 ? 36 : 22);
        if (bestScore >= 36) break;
      }

      // Tolerar 1 errata en el prefijo cuando el usuario escribe palabras largas (>= 5 letras)
      if (qToken.length >= 5 && target.length > qToken.length) {
        const prefixSlice = target.slice(0, qToken.length);
        const prefixDist = damerauLevenshteinWithin(qToken, prefixSlice, 1);
        if (prefixDist <= 1) {
          bestScore = Math.max(bestScore, 30);
        }
      }
    }
  }

  return { score: bestScore, matchedNameIndex };
}

interface ParsedQuery {
  normalizedFull: string;
  compactFull: string;
  requiredTokens: string[];
  optionalBonusToken: string | null;
}

function parseSearchQuery(rawQuery: string): ParsedQuery {
  const hasTrailingSpace = /\s$/.test(rawQuery);
  const normalizedFull = normalizeSearchText(rawQuery)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const compactFull = normalizedFull.replace(/\s+/g, '');

  if (!normalizedFull) {
    return {
      normalizedFull: '',
      compactFull: '',
      requiredTokens: [],
      optionalBonusToken: null
    };
  }

  const rawTokens = normalizedFull.split(/\s+/).filter(Boolean);
  const nonStopwordTokens = rawTokens.filter((t) => !SEARCH_STOPWORDS.has(t));

  // Si todos los tokens son stopwords (ej. el usuario acaba de escribir "de" o "en"), mantenerlos como prefijo
  if (nonStopwordTokens.length === 0) {
    return {
      normalizedFull,
      compactFull,
      requiredTokens: rawTokens,
      optionalBonusToken: null
    };
  }

  const lastToken = rawTokens[rawTokens.length - 1] ?? '';
  const optionalBonusToken =
    !hasTrailingSpace && SEARCH_STOPWORDS.has(lastToken) ? lastToken : null;

  return {
    normalizedFull,
    compactFull,
    requiredTokens: nonStopwordTokens,
    optionalBonusToken
  };
}

/**
 * Busca y ordena ejercicios por relevancia soportando prefijos por palabra, orden libre,
 * singular/plural, sinónimos de gimnasio, equivalencia fonética y erratas de teclado.
 */
export function searchAndRankExercises(
  exercises: Exercise[],
  rawQuery?: string
): Exercise[] {
  const parsed = rawQuery ? parseSearchQuery(rawQuery) : null;
  if (!parsed || parsed.requiredTokens.length === 0) {
    return [...exercises].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }

  const scored: Array<{ exercise: Exercise; score: number }> = [];

  for (const exercise of exercises) {
    const doc = buildExerciseDoc(exercise);
    let totalScore = 0;
    let allMatched = true;
    const matchedIndices: number[] = [];

    for (const qToken of parsed.requiredTokens) {
      const res = scoreSingleToken(qToken, doc);
      if (res.score === 0) {
        allMatched = false;
        break;
      }
      totalScore += res.score;
      if (res.matchedNameIndex >= 0) {
        matchedIndices.push(res.matchedNameIndex);
      }
    }

    if (!allMatched) continue;

    // Bonus opcional si el último token parcial es una preposición/prefijo (ej. "press de")
    if (parsed.optionalBonusToken) {
      const optRes = scoreSingleToken(parsed.optionalBonusToken, doc);
      if (optRes.score > 0) {
        totalScore += Math.round(optRes.score * 0.4);
      }
    }

    // Bonificaciones por coincidencia de frase completa o conservación de orden
    if (doc.normalizedName === parsed.normalizedFull) {
      totalScore += 300;
    } else if (doc.normalizedName.startsWith(parsed.normalizedFull)) {
      totalScore += 180;
    } else if (doc.normalizedName.includes(parsed.normalizedFull)) {
      totalScore += 100;
    } else if (
      parsed.compactFull.length >= 4 &&
      doc.compactName.includes(parsed.compactFull)
    ) {
      totalScore += 90;
    }

    if (matchedIndices.length >= 2) {
      let inOrder = true;
      for (let i = 1; i < matchedIndices.length; i++) {
        if (matchedIndices[i]! <= matchedIndices[i - 1]!) {
          inOrder = false;
          break;
        }
      }
      if (inOrder) {
        totalScore += 30;
      }
    }

    // Preferir nombres más concisos cuando el puntaje base empata (ej. "Press de Banca con Barra" antes que "...con Agarre Cerrado")
    const unmatchedNameWords = Math.max(
      0,
      doc.nameTokens.length - matchedIndices.length
    );
    totalScore -= Math.min(20, unmatchedNameWords * 2);

    scored.push({ exercise, score: totalScore });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score || a.exercise.name.localeCompare(b.exercise.name, 'es')
  );

  return scored.map((item) => item.exercise);
}

/**
 * Genera palabras predictivas (autocompletado del prefijo actual o siguiente palabra más útil)
 * a partir de los ejercicios coincidentes para refinar la búsqueda en un toque.
 */
export function getPredictiveSuggestions(
  matchedExercises: Exercise[],
  rawQuery: string,
  limit = 5
): string[] {
  if (rawQuery.trim().length < 1 || matchedExercises.length <= 1) {
    return [];
  }

  const hasTrailingSpace = /\s$/.test(rawQuery);
  const rawNormalizedTokens = normalizeSearchText(rawQuery)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (rawNormalizedTokens.length === 0) return [];

  const activePartialToken = hasTrailingSpace
    ? ''
    : (rawNormalizedTokens[rawNormalizedTokens.length - 1] ?? '');
  const completedTokens = hasTrailingSpace
    ? rawNormalizedTokens
    : rawNormalizedTokens.slice(0, -1);

  const coveredNormalized = new Set(completedTokens);
  const coveredStems = new Set(completedTokens.map(stemSpanishToken));

  const counts = new Map<
    string,
    { display: string; weight: number; docCount: number }
  >();

  const topMatches = matchedExercises.slice(0, 15);
  for (const ex of topMatches) {
    const rawDisplayWords = ex.name
      .split(/[\s/()-]+/)
      .map((w) => w.replace(/^[^a-zA-Z0-9áéíóúüñÁÉÍÓÚÜÑ]+|[^a-zA-Z0-9áéíóúüñÁÉÍÓÚÜÑ]+$/g, ''))
      .filter((w) => w.length >= 3);

    const seenInExercise = new Set<string>();
    for (const rawWord of rawDisplayWords) {
      const norm = normalizeSearchText(rawWord);
      if (!norm || norm.length < 3 || /^\d+$/.test(norm) || SEARCH_STOPWORDS.has(norm)) {
        continue;
      }
      if (seenInExercise.has(norm)) continue;
      seenInExercise.add(norm);

      const stem = stemSpanishToken(norm);
      if (coveredNormalized.has(norm) || coveredStems.has(stem)) {
        continue;
      }

      // Si el usuario ya escribió exactamente esa palabra como último token, omitirla
      if (activePartialToken && (norm === activePartialToken || stem === stemSpanishToken(activePartialToken))) {
        continue;
      }

      const isCompletionOfActive =
        activePartialToken.length >= 2 &&
        norm.startsWith(activePartialToken) &&
        norm.length > activePartialToken.length;

      const existing = counts.get(norm);
      const addedWeight = isCompletionOfActive ? 120 : 10;
      if (existing) {
        existing.weight += addedWeight;
        existing.docCount += 1;
      } else {
        counts.set(norm, {
          display: rawWord.toLowerCase(),
          weight: addedWeight,
          docCount: 1
        });
      }
    }
  }

  return [...counts.entries()]
    .filter(([, entry]) => {
      // Evitar sugerir palabras que ya están en el 100% de resultados salvo que autocompleten el prefijo activo
      const isCompletion =
        activePartialToken.length >= 2 &&
        normalizeSearchText(entry.display).startsWith(activePartialToken);
      return isCompletion || entry.docCount < topMatches.length;
    })
    .sort((a, b) => b[1].weight - a[1].weight || a[1].display.localeCompare(b[1].display, 'es'))
    .slice(0, limit)
    .map(([, entry]) => entry.display);
}

/**
 * Aplica una sugerencia predictiva a la consulta actual:
 * - Si el último token parcial es prefijo de la sugerencia, lo reemplaza ("press inc" -> "press inclinado").
 * - En caso contrario, añade la sugerencia al final ("press" -> "press banca").
 */
export function applyPredictiveSuggestion(
  currentQuery: string,
  suggestion: string
): string {
  const trimmed = currentQuery.trim();
  if (!trimmed) return suggestion;

  const hasTrailingSpace = /\s$/.test(currentQuery);
  const normSuggestion = normalizeSearchText(suggestion);

  if (!hasTrailingSpace) {
    const parts = trimmed.split(/\s+/);
    const lastPart = parts[parts.length - 1] ?? '';
    const normLast = normalizeSearchText(lastPart);

    if (
      normLast.length >= 1 &&
      normSuggestion.startsWith(normLast) &&
      normSuggestion.length > normLast.length
    ) {
      parts[parts.length - 1] = suggestion;
      return parts.join(' ');
    }
  }

  return `${trimmed} ${suggestion}`;
}
