# ARCHITECTURE.md — Diseño Técnico, Esquema de Datos y Reglas de Dominio

## 1. Visión General de la Arquitectura
La aplicación sigue una arquitectura **Offline-First en capas desacopladas**, ejecutada 100 % en el navegador del dispositivo (Safari iOS en modo PWA `standalone`), sin backend ni llamadas de red en tiempo de uso.

```
┌───────────────────────────────────────────────────────────────────┐
│                  CAPA DE PRESENTACIÓN (React + Tailwind)          │
│  Entrenar (Rutinas/Activo) │ Historial │ Progreso (1RM/Mes) │ Datos│
└───────────────────────────────┬───────────────────────────────────┘
                                │ Hooks reactivos (useLiveQuery)
┌───────────────────────────────▼───────────────────────────────────┐
│              CAPA DE DOMINIO PURO (src/domain/ - TypeScript)      │
│  1RM Epley │ Volumen Series │ Detector PRs │ Agregador Mes │ JSON │
└───────────────────────────────┬───────────────────────────────────┘
                                │ Transacciones atómicas
┌───────────────────────────────▼───────────────────────────────────┐
│         CAPA DE PERSISTENCIA LOCAL (src/db/ - Dexie / IndexedDB)  │
│  exercises │ routines │ activeWorkout │ workouts │ exerciseLogs   │
└───────────────────────────────────────────────────────────────────┘
```

### Estructura de Directorios Propuesta
```text
src/
├── components/
│   ├── layout/          # Navegación inferior iOS (safe-area), cabeceras, contenedor 100dvh
│   └── ui/              # Botones táctiles >=44px, inputs >=16px, modales/bottom-sheets, badges
├── db/
│   ├── database.ts      # Definición de Dexie (esquema v1 y migraciones)
│   ├── seedExercises.ts # Catálogo inicial en español por grupo muscular
│   └── repositories/    # Operaciones transaccionales (entrenos, rutinas, backups)
├── domain/
│   ├── models.ts        # Interfaces estrictas de ejercicios, series, rutinas, entrenos y PRs
│   ├── formulas.ts      # Cálculo 1RM Epley, tonelaje por tipo de serie y filtrado warmup
│   ├── prDetector.ts    # Detección de PRs (mayor peso, mayor 1RM, mayor volumen)
│   ├── analytics.ts     # Serie temporal de 1RM y agregación de volumen mensual
│   └── backupSchema.ts  # Serialización y validación estricta de copias JSON
├── features/
│   ├── exercises/       # Catálogo, filtro por músculo, buscador y ejercicios personalizados
│   ├── routines/        # Creación/edición de rutinas y lanzamiento de sesión
│   ├── workout/         # Entreno activo a una mano, columna "Anterior" y barra de descanso
│   ├── history/         # Listado cronológico de entrenamientos completados y detalle
│   ├── analytics/       # Gráficas de evolución 1RM, récords y volumen mensual
│   └── settings/        # Exportar/Importar JSON, estado de almacenamiento y preferencias
└── services/
    ├── audioAlert.ts    # Síntesis de sonido limpio vía Web Audio API (sin archivos externos)
    ├── wakeLock.ts      # Gestión de Screen Wake Lock con reconexión en visibilitychange
    └── numberParser.ts  # Normalización de decimales con coma o punto en teclado iOS
```

---

## 2. Esquema de Tablas en IndexedDB (`Dexie.js` — Versión 1)

Nombre de la base de datos: `HevyLocalPWA_DB` (`version(1)`).

### 2.1 Tabla `exercises` (Catálogo base + personalizados)
- **Índices Dexie:** `'id, muscleGroup, equipment, isCustom, isArchived, name'`
- **Estructura (`Exercise`):**
  ```ts
  export type MuscleGroup =
    | 'Pecho'
    | 'Espalda'
    | 'Hombros'
    | 'Cuádriceps'
    | 'Isquios y Glúteo'
    | 'Bíceps'
    | 'Tríceps'
    | 'Abdomen'
    | 'Gemelos'
    | 'Antebrazo';

  export type EquipmentType =
    | 'Barra'
    | 'Mancuernas'
    | 'Máquina'
    | 'Polea'
    | 'Peso Corporal'
    | 'Otro';

  export interface Exercise {
    id: string;                 // Slug fijo para catálogo base (ej. 'ex_press_banca_barra') o UUID en propios
    name: string;               // Nombre en español (ej. 'Press de Banca con Barra')
    muscleGroup: MuscleGroup;
    secondaryMuscles?: MuscleGroup[];
    equipment: EquipmentType;
    isCustom: boolean;          // false = precargado, true = creado por el usuario
    isArchived: boolean;        // Borrado lógico para no romper entrenamientos históricos
    defaultRestSeconds: number; // Por defecto 90 o 120 s
    notes: string;              // Notas persistentes del ejercicio (ej. altura del asiento, agarre)
    createdAt: number;
    updatedAt: number;
  }
  ```

### 2.2 Tabla `routines` (Plantillas de entrenamiento reutilizables)
- **Índices Dexie:** `'id, order, updatedAt'`
- **Estructura (`Routine`):**
  ```ts
  export interface RoutineSetTemplate {
    id: string;
    type: SetType;
    targetWeightKg: number | null;
    targetReps: number | null;
    targetMiniSetsCount?: number; // Para Rest-Pause / Myo-Reps (ej. 2 mini-series extra)
    targetDropsCount?: number;    // Para Dropset (ej. 2 o 3 escalones)
  }

  export interface RoutineExerciseItem {
    id: string;
    exerciseId: string;
    restSeconds: number;          // Tiempo de descanso configurado en esta rutina
    notes: string;                // Nota rápida sugerida en la rutina
    sets: RoutineSetTemplate[];
  }

  export interface Routine {
    id: string;
    name: string;                 // Ej. 'Empuje A (Pecho, Hombro, Tríceps)'
    order: number;
    exercises: RoutineExerciseItem[];
    lastPerformedAt: number | null;
    createdAt: number;
    updatedAt: number;
  }
  ```

### 2.3 Tabla `activeWorkout` (Entrenamiento en curso — Singleton `id = 'current'`)
- **Índices Dexie:** `'id'`
- Guarda instantáneamente cada cambio durante el entrenamiento para sobrevivir a bloqueos del iPhone, cambios de app o cierres de pestaña en Safari.
- **Estructura (`ActiveWorkoutState`):**
  ```ts
  export interface ActiveRestTimer {
    isRunning: boolean;
    durationSeconds: number;
    targetEndTimeMs: number;      // Timestamp real (Date.now() + ms) inmune al bloqueo de pantalla
    exerciseId: string;
    alertTriggered: boolean;
  }

  export interface ActiveWorkoutState {
    id: 'current';
    routineId: string | null;     // null si es entrenamiento libre
    title: string;
    startedAt: number;
    notes: string;
    wakeLockEnabled: boolean;     // true por defecto (Decisión 4A)
    restTimer: ActiveRestTimer | null;
    exercises: WorkoutExerciseBlock[];
    updatedAt: number;
  }
  ```

### 2.4 Tabla `workouts` (Historial de entrenamientos finalizados)
- **Índices Dexie:** `'id, startedAt, finishedAt, routineId'`
- **Estructura (`Workout`):**
  ```ts
  export interface Workout {
    id: string;
    routineId: string | null;
    title: string;
    startedAt: number;
    finishedAt: number;
    durationSeconds: number;
    notes: string;
    totalVolumeKg: number;        // Suma exclusiva de series efectivas completadas (sin calentamiento)
    effectiveSetsCount: number;   // Conteo de series completadas excluyendo calentamiento
    prsCount: number;             // Total de insignias PR logradas en la sesión
    exercises: WorkoutExerciseBlock[];
  }
  ```

### 2.5 Tabla `exerciseLogs` (Índice rápido por ejercicio para "Anterior", PRs y Gráficas 1RM)
- **Índices Dexie:** `'id, exerciseId, workoutId, performedAt, [exerciseId+performedAt]'`
- Se escribe y borra de forma **transaccional** junto con `workouts`. Permite obtener en `< 5 ms` la columna **"Anterior"** de cualquier ejercicio y su curva completa de `1RM` sin recorrer toda la base de datos.
- **Estructura (`ExerciseLogEntry`):**
  ```ts
  export interface ExerciseLogEntry {
    id: string;                   // `${workoutId}_${blockId}`
    workoutId: string;
    exerciseId: string;
    performedAt: number;          // Igual a workout.finishedAt
    notesSnapshot: string;
    sets: PerformedSet[];         // Series completadas en esa sesión (incluye warmup para referencia "Anterior")
    bestWeightKg: number;         // Calculado solo sobre series efectivas
    bestEstimated1RMKg: number;   // Calculado solo sobre series efectivas (Epley)
    bestSetVolumeKg: number;      // Mayor volumen de una serie efectiva individual
    totalEffectiveVolumeKg: number;
  }
  ```

### 2.6 Tabla `appSettings` (Preferencias locales — Singleton `id = 'default'`)
- **Índices Dexie:** `'id'`
- Contiene: `defaultRestSeconds` (`90`), `soundEnabled` (`true`), `wakeLockDefault` (`true`), `lastBackupAt` (`number | null`).

---

## 3. Estructura de Series Normales y Especiales (Decisión 1A)

Se soportan exactamente **6 tipos de serie** con distintivo visual rápido:

| Código (`SetType`) | Etiqueta UI | Color UI (Modo Oscuro) | Estructura de captura a una mano | ¿Cuenta en PRs / 1RM / Volumen? |
| :--- | :---: | :--- | :--- | :---: |
| `'normal'` | `1, 2, 3...` | Neutro (`slate`) | `Peso (kg)` + `Reps` | **Sí** |
| `'warmup'` | **`C`** | Ámbar (`amber`) | `Peso (kg)` + `Reps` | **NO** (Excluida — Decisión 2A) |
| `'failure'` | **`F`** | Coral/Rojo (`rose`) | `Peso (kg)` + `Reps` | **Sí** |
| `'rest_pause'` | **`RP`** | Violeta (`violet`) | **Peso único (`kg`)** + `Reps iniciales` + chips `+ Mini-serie` (`12 + 4 + 3`) | **Sí** (1RM solo tramo 1; Volumen suma todos) |
| `'myo_reps'` | **`MYO`** | Esmeralda (`emerald`) | **Peso único (`kg`)** + `Reps activación` + chips `+ Mini-serie` (`15 + 5 + 5 + 4`) | **Sí** (1RM solo activación; Volumen suma todos) |
| `'dropset'` | **`D`** | Azul (`sky`) | **Sub-escalones apilados**, cada uno con su `Peso (kg)` y `Reps` (`80×10 → 60×8`) | **Sí** (1RM = máx escalón; Volumen suma todos) |

### Modelo de Datos Unificado (`PerformedSet`)
```ts
export type SetType =
  | 'normal'
  | 'warmup'
  | 'failure'
  | 'dropset'
  | 'rest_pause'
  | 'myo_reps';

export interface DropsetStep {
  id: string;
  weightKg: number | null;
  reps: number | null;
}

export type PRBadgeType = 'max_weight' | 'max_1rm' | 'max_volume';

export interface PerformedSet {
  id: string;
  type: SetType;
  weightKg: number | null;     // Usado en normal, warmup, failure, rest_pause y myo_reps
  reps: number | null;         // Reps principales (o tramo 1 / activación en RP y MYO)
  miniSetsReps?: number[];     // Exclusivo de rest_pause y myo_reps: ej. [4, 3, 2]
  drops?: DropsetStep[];       // Exclusivo de dropset: ej. [{80, 10}, {60, 8}, {45, 10}]
  completed: boolean;
  completedAt?: number;
  achievedPRs?: PRBadgeType[]; // Insignias detectadas automáticamente al completar
}
```

### Visualización de la Referencia "Anterior"
Para cada fila de serie `i` de un ejercicio en curso, se busca el último `ExerciseLogEntry` de ese `exerciseId` y se muestra en la columna **"Anterior"**:
- Serie simple (`normal`, `warmup`, `failure`): `80 kg × 10` (o `0 kg × 12` en peso corporal).
- `rest_pause` / `myo_reps`: `80 kg × 12+4+3`.
- `dropset`: `80×10 → 60×8 → 45×10`.
- Además, al crear una serie vacía o iniciar desde rutina, los placeholders grises muestran esos valores previos para poder confirmarlos rápidamente.

---

## 4. Fórmulas Matemáticas de Dominio (Decisiones 2A y 3A)

### 4.1 Condición de Serie Efectiva
Una serie se considera **efectiva** únicamente si:
1. `set.completed === true`
2. `set.type !== 'warmup'`
3. Tiene datos numéricos válidos (`weightKg >= 0` y repeticiones `> 0`; en `dropset`, al menos un escalón con `weightKg >= 0` y `reps > 0`).

### 4.2 Cálculo de 1RM Estimado (Fórmula de Epley)
Para un peso $W \ge 0$ (en `kg`) y repeticiones $R > 0$:

$$\text{Epley}(W, R) = \begin{cases} 0 & \text{si } W \le 0 \text{ o } R \le 0 \\ W & \text{si } R = 1 \\ W \times \left(1 + \frac{R}{30}\right) & \text{si } R > 1 \end{cases}$$

- **`normal` y `failure`:** $\text{1RM} = \text{Epley}(\text{weightKg}, \text{reps})$.
- **`rest_pause` y `myo_reps`:** $\text{1RM} = \text{Epley}(\text{weightKg}, \text{reps})$ *(toma exclusivamente el primer tramo `reps`, ignorando `miniSetsReps` para impedir falsos récords inflados)*.
- **`dropset`:** $\text{1RM} = \max_{d \in \text{drops}} \text{Epley}(d.\text{weightKg}, d.\text{reps})$.
- **`warmup`:** $\text{1RM} = 0$ (excluida).

*(Nota: Internamente se opera en coma flotante de precisión completa y en la interfaz se redondea a `1` decimal, ej. `106.7 kg`).*

### 4.3 Cálculo de Volumen (Tonelaje Efectivo en `kg`)
- **`normal` y `failure`:** $V = \text{weightKg} \times \text{reps}$.
- **`rest_pause` y `myo_reps`:** $V = \text{weightKg} \times \left(\text{reps} + \sum_{m \in \text{miniSetsReps}} m\right)$.
- **`dropset`:** $V = \sum_{d \in \text{drops}} \left(d.\text{weightKg} \times d.\text{reps}\right)$.
- **`warmup`:** $V = 0$ (excluida del volumen de sesión y mensual).

### 4.4 Detección Automática de Récords Personales (PRs)
Para cada ejercicio, se mantiene su línea base histórica calculada sobre todos los `exerciseLogs` previos confirmados:
1. **`max_weight` (Mayor Peso):** Mayor `kg` movido con al menos 1 repetición efectiva ($W > 0$). En `dropset` es el máximo peso entre sus escalones válidos.
2. **`max_1rm` (Mayor 1RM Estimado):** Mayor valor de $\text{1RM}(\text{set}) > 0$.
3. **`max_volume` (Mayor Volumen de Serie):** Mayor tonelaje $V(\text{set}) > 0$ logrado en una serie efectiva (incluyendo el trabajo acumulado de un Dropset, Rest-Pause o Myo-Reps).

**Regla de disparo de insignia PR (`🏆`):**
- Si el ejercicio **ya tiene historial previo** (`exerciseLogs.count > 0` para ese `exerciseId`), toda serie efectiva en la sesión actual que supere estrictamente (`>`) el máximo histórico previo (y cualquier marca ya batida antes dentro de la misma sesión) recibe la insignia correspondiente (`max_weight`, `max_1rm`, `max_volume`).
- Si es la **primera sesión histórica** de ese ejercicio, la mejor serie efectiva de esa sesión inaugura el registro de récords del ejercicio sin inundar de medallas cada serie intermedia de aproximación.

### 4.5 Agregación de Volumen Mensual
Agrupación de todos los registros de `workouts` por mes natural en hora local (`YYYY-MM`):
- `monthKey`: `'2026-12'`, etiqueta en español `'Dic 2026'`.
- `totalVolumeKg`: $\sum \text{workout.totalVolumeKg}$ (tonelaje total efectivo del mes).
- `workoutsCount`: número de entrenamientos completados en el mes.
- `effectiveSetsCount`: $\sum \text{workout.effectiveSetsCount}$ (series efectivas del mes).

---

## 5. Temporizador iOS, Alertas y Screen Wake Lock (Decisión 4A)

1. **Precisión por Timestamp:**
   - Al marcar `✓` en una serie (`completed: false → true`), se guarda `targetEndTimeMs = Date.now() + restSeconds * 1000` dentro de `activeWorkout.restTimer`.
   - Un bucle visual ligero (`250 ms`) y un listener de `visibilitychange` calculan `remainingSeconds = Math.ceil(Math.max(0, targetEndTimeMs - Date.now()) / 1000)`.
   - Los botones **`-15s`** y **`+15s`** simplemente restan o suman `15_000 ms` a `targetEndTimeMs` (sin bajar nunca de `Date.now()`). **`Saltar`** limpia `restTimer = null`.
2. **Cadena de Alerta Multi-Canal en iOS:**
   - **Visual:** Banner destacado animado en color acento al llegar a `00:00` indicando *"¡Descanso terminado! Listo para la siguiente serie"*.
   - **Sonora (Web Audio API):** Doble tono limpio tipo cronómetro deportivo (`880 Hz` + `1174 Hz` con envolvente suave), usando un `AudioContext` desbloqueado en el primer toque del entrenamiento.
   - **Vibración Progresiva:** `if ('vibrate' in navigator) navigator.vibrate([180, 80, 220])` (activa en navegadores compatibles y segura sin error en Safari iOS).
3. **Screen Wake Lock:**
   - Activado automáticamente al iniciar un entrenamiento (`wakeLockEnabled = true`), con botón de candado/pantalla en la barra superior para desactivarlo si el usuario desea ahorrar batería, y reconexión automática al regresar a la app en primer plano.

---

## 6. Formato de Copia de Seguridad JSON y Restauración Segura

### Estructura del Archivo (`entrenamientos-backup-YYYY-MM-DD.json`)
```json
{
  "app": "pwa-fuerza-ios",
  "schemaVersion": 1,
  "exportedAt": "2026-12-09T18:30:00.000Z",
  "summary": {
    "exercisesCount": 64,
    "customExercisesCount": 4,
    "routinesCount": 4,
    "workoutsCount": 48
  },
  "data": {
    "exercises": [],
    "routines": [],
    "workouts": [],
    "exerciseLogs": [],
    "appSettings": {}
  }
}
```

### Protocolo de Importación Atómica
1. **Lectura y Validación Previa (en memoria):** Verifica JSON válido, `app === "pwa-fuerza-ios"`, `schemaVersion <= versiónActual`, integridad de arrays, tipos numéricos no negativos y coherencia de IDs. Si falla, muestra un mensaje claro en español explicando el motivo sin tocar la base de datos.
2. **Confirmación Informada:** Muestra un cuadro de confirmación detallando exactamente cuántos entrenamientos, rutinas y ejercicios contiene el archivo y advirtiendo que reemplazará los datos actuales del dispositivo.
3. **Transacción Atómica Dexie:** Ejecuta `db.transaction('rw', [db.exercises, db.routines, db.workouts, db.exerciseLogs, db.activeWorkout, db.appSettings], ...)` limpiando e insertando en bloque (`bulkPut`). Si ocurre cualquier error inesperado, IndexedDB revierte automáticamente al estado anterior intacto.

---

## 7. Configuración PWA para iPhone y GitHub Pages (Decisión 5B)
- **Vite (`vite.config.ts`):** `base: './'` para que todos los bundles JS/CSS e iconos funcionen tanto en local como bajo `https://<usuario>.github.io/<repo>/`.
- **Metadatos iOS (`index.html`):**
  - `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />`
  - `<meta name="apple-mobile-web-app-capable" content="yes" />`
  - `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`
  - `<meta name="apple-mobile-web-app-title" content="Fuerza" />`
  - `<link rel="apple-touch-icon" href="./apple-touch-icon.png" />`
- **Service Worker (`vite-plugin-pwa`):** Estrategia `generateSW` con `registerType: 'autoUpdate'` y precache de todos los recursos estáticos para arranque instantáneo en modo avión en el gimnasio.
