# TASKS.md — Hoja de Ruta por Hitos Verificables

Cada fase se ejecuta bajo el flujo obligatorio **Constructor → Auditor QA iOS** (`AGENTS.md`). No se avanza a la siguiente fase hasta que la fase actual supere todos los criterios objetivos de calidad.

---

## Fase 0 — Auditoría, Arquitectura y Archivos Fundacionales
- [x] **0.1** Auditoría real del directorio de trabajo, herramientas (`git`, `node`, `npm`) y capacidades de sesión.
- [x] **0.2** Reporte de estado real y micro-entrevista operativa (decisiones cerradas: `1A, 2A, 3A, 4A, 5B` + instalación de Node.js `v26.14.0` y `npm 11.21.3`).
- [x] **0.3** Creación de los 5 archivos fundacionales (`GEMINI.md`, `MEMORY.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TASKS.md`).
- [x] **0.4** Presentación del plan de Fase 1 y aprobación explícita del usuario antes de inicializar código y paquetes.

---

## Fase 1 — Base PWA iOS, Motor de Dominio, Persistencia Dexie y Catálogo
**Objetivo:** Dejar funcionando el esqueleto completo de la PWA en modo oscuro estilo Hevy, la base de datos IndexedDB con el catálogo de ejercicios en español, todo el motor matemático verificado con tests unitarios y la infraestructura de auditoría WebKit para iPhone.

- [x] **1.1 Inicialización del Proyecto y Control de Versiones:**
  - Inicializar repositorio `git` local con `.gitignore` estricto.
  - Configurar `Vite + React + TypeScript (strict) + Tailwind CSS` con `base: './'` (preparado para GitHub Pages).
  - Configurar `vite-plugin-pwa`, metadatos Safari iOS (`viewport-fit=cover`, `apple-mobile-web-app-capable`, iconos base) y estilos `safe-area-inset` + `100dvh`.
  - Configurar `Vitest` (con `fake-indexeddb` para tests de persistencia) y `@playwright/test` con motor **WebKit (`390×844`)**.
- [x] **1.2 Motor Matemático de Dominio (`src/domain/`) + Suite Unitaria Exhaustiva:**
  - Implementar modelos tipados de los 6 tipos de serie (`normal`, `warmup`, `failure`, `dropset`, `rest_pause`, `myo_reps`).
  - Implementar calculadora de **1RM (Epley)** con regla anti-inflado en Rest-Pause/Myo-Reps y evaluación por escalón en Dropset.
  - Implementar calculadora de **volumen en `kg`**, exclusión estricta de `Calentamiento`, detector de **PRs** y agregador de **volumen mensual**.
  - Implementar parser numérico tolerante a coma/punto decimal (`1,25` → `1.25`) y `0 kg` para peso corporal.
  - Tests unitarios en Vitest cubriendo el 100 % de las fórmulas y casos borde.
- [x] **1.3 Persistencia Dexie.js y Semilla del Catálogo en Español (`src/db/`):**
  - Configurar `HevyLocalPWA_DB` (versión 1) con tablas `exercises`, `routines`, `activeWorkout`, `workouts`, `exerciseLogs` y `appSettings`.
  - Precargar catálogo inicial en español (58 ejercicios fundamentales de gimnasio clasificados por grupo muscular y equipamiento).
- [x] **1.4 Shell Visual Móvil y Pantalla de Catálogo de Ejercicios:**
  - Barra de navegación inferior fija estilo Hevy adaptada a iPhone (*Entrenar*, *Ejercicios*, *Historial*, *Progreso*, *Datos*).
  - Vista de Catálogo de Ejercicios: búsqueda instantánea, filtro por grupo muscular, creación y edición de ejercicios personalizados (nombre, músculo, equipo, descanso por defecto y notas fijas).
- [x] **1.5 Compuerta Auditor QA iOS — Fase 1:**
  - `npm run build` + `npm run test` (14/14 tests) al 100 %.
  - Test Playwright WebKit (`390×844`): sin errores de consola, inputs `>= 16px`, botones `>= 44px`, creación de ejercicio personalizado persistente tras recarga completa y comprobación superada de carga 100 % offline.

---

## Fase 2 — Rutinas, Entrenamiento Activo a Una Mano, Temporizador iOS e Historial
**Objetivo:** Permitir planificar rutinas y entrenar en el gimnasio con fluidez total a una mano, incluyendo series especiales, referencia "Anterior", notas, temporizador exacto inmune al bloqueo del iPhone y registro en el historial.

- [x] **2.1 Gestión Completa de Rutinas (`src/features/routines/`):**
  - Crear, editar, duplicar y eliminar rutinas con confirmación (sin ningún límite de cantidad de rutinas ni de ejercicios).
  - Añadir ejercicios del catálogo a una rutina, configurar tiempo de descanso por ejercicio, notas y series objetivo (incluyendo tipo de serie).
- [x] **2.2 Entrenamiento Activo con Auto-Guardado Instantáneo (`src/features/workout/`):**
  - Iniciar entrenamiento desde cualquier rutina o iniciar **Entrenamiento Libre** vacío.
  - Añadir/quitar ejercicios sobre la marcha y editar **notas por ejercicio** visibles en tarjeta.
  - Mostrar columna **"Anterior"** consultando en tiempo real el último registro de cada ejercicio en `exerciseLogs`.
  - Controles táctiles grandes para peso (`kg`), repeticiones y check `✓` de serie completada.
- [x] **2.3 Captura Rápida de los 6 Tipos de Serie (Decisión 1A):**
  - Selector táctil rápido de tipo de serie (`Normal`, `C`, `F`, `D`, `RP`, `MYO`).
  - Flujo **Rest-Pause (`RP`) y Myo-Reps (`MYO`)**: peso único + serie inicial + botón rápido `+ Mini-serie` para chips de repeticiones adicionales (`10 + 4 + 3`).
  - Flujo **Dropset (`D`)**: despliegue limpio de sub-escalones peso + reps con botón `+ Bajada`.
- [x] **2.4 Temporizador de Descanso iOS y Screen Wake Lock (Decisión 4A):**
  - Auto-inicio al marcar `✓` con `targetEndTimeMs` basado en `Date.now()` y sincronización exacta tras `visibilitychange` (bloqueo/desbloqueo de iPhone).
  - Barra flotante inferior con progreso visual y botones **`-15s`**, **`+15s`** y **`Saltar`**.
  - Alerta visual destacada al terminar + doble pulso sonoro vía **Web Audio API** (con desbloqueo táctil en Safari) + vibración progresiva segura.
  - Integración de **Screen Wake Lock** activo por defecto durante el entreno con interruptor en cabecera y reconexión al volver a primer plano.
- [x] **2.5 Finalización Transaccional y Pantalla de Historial (`src/features/history/`):**
  - Guardado atómico al finalizar entrenamiento (`workouts` + `exerciseLogs` + `routines.lastPerformedAt` + limpieza de `activeWorkout`) con resumen de sesión.
  - Pestaña de **Historial** con tarjetas de entrenamientos realizados (fecha, duración, volumen efectivo, series y ejercicios), vista de detalle con insignias PR y eliminación segura con confirmación.
- [x] **2.6 Compuerta Auditor QA iOS — Fase 2:**
  - Suite Vitest (`16/16`) + pruebas E2E WebKit (`390×844`) verificando: creación de rutina sin límites, registro de los 6 tipos de serie, persistencia del entreno activo tras recargar a mitad de sesión, precisión del temporizador por timestamp, visualización de `"Anterior"` en el segundo entreno, funcionamiento offline y cero errores de consola.

---

## Fase 3 — Detección Automática de PRs, Gráficas de 1RM y Volumen Mensual
**Objetivo:** Convertir los entrenamientos registrados en métricas claras de progreso de fuerza, destacando récords reales sin contaminarlos con series de calentamiento.

- [x] **3.1 Insignias de PRs en Vivo y en Historial:**
  - Evaluación instantánea al completar series efectivas y al cerrar entrenamiento: insignias de **Mayor Peso**, **Mayor 1RM Estimado** y **Mayor Volumen**, excluyendo `Calentamiento`.
  - Resumen de récords batidos al terminar el entrenamiento y visualización de insignias `🏆` en vivo en cada serie y en las tarjetas del Historial.
- [x] **3.2 Gráfica de Evolución de 1RM Estimado por Ejercicio (`src/features/analytics/`):**
  - Buscador/selector de ejercicio con tarjetas resumen de sus 3 mejores marcas históricas.
  - Gráfica táctil responsive de línea/área con la evolución temporal del **1RM estimado (Epley)** sesión a sesión e indicador táctil legible en móvil.
- [x] **3.3 Gráfica de Volumen Mensual:**
  - Gráfica de barras mensual optimizada para pantalla vertical de iPhone con selector rápido de métrica: **Tonelaje Total (`kg`)**, **Sesiones realizadas** y **Series efectivas**.
- [x] **3.4 Compuerta Auditor QA iOS — Fase 3:**
  - Tests unitarios y E2E WebKit (`390×844`) comprobando que las series de Calentamiento jamás alteran PRs ni gráficas, que Rest-Pause/Myo-Reps calculan 1RM sobre el primer tramo y suman todo el tonelaje, y que las gráficas se adaptan sin cortes en `390px` de ancho.

---

## Fase 4 — Copia de Seguridad JSON, Pulido iPhone Standalone y GitHub Pages
**Objetivo:** Garantizar que el usuario jamás pueda perder su historial, pulir cada detalle visual/offline para iOS standalone y dejar lista la publicación gratuita en GitHub Pages.

- [x] **4.1 Exportación e Importación Completa en JSON (`src/features/settings/`):**
  - Botón directo de **Exportar Copia (`.json`)** con nombre fechado automático, soporte nativo de **Compartir en iOS (Archivos / AirDrop)** y registro de última copia realizada.
  - Flujo de **Importar Copia (`.json`)** con validación estricta de esquema, vista previa de conteos (entrenos, rutinas, ejercicios propios), diálogo de confirmación explícita y restauración transaccional con rollback ante errores.
- [x] **4.2 Blindaje de Almacenamiento Local y Pulido Visual iOS:**
  - Activación de `navigator.storage.persist()`, preferencias de sonido/pantalla activa e indicador visual del estado del almacenamiento local en la pestaña de Datos y Ajustes.
  - Iconos definitivos de alta resolución (`apple-touch-icon.png` `180×180`, `192×192`, `512×512`) con estética oscura de fuerza.
  - Revisión integral de micro-interacciones, blindaje contra condiciones de carrera en toques rápidos, estados vacíos en español claro y áreas seguras superiores/inferiores de iPhone.
- [x] **4.3 Preparación de Publicación Gratuita en GitHub Pages (Decisión 5B):**
  - Verificación automatizada en WebKit de build estático con rutas relativas (`./`) bajo subdirectorio simulado (`/fuerza-app/`) con `0` errores `404`.
  - Creación de workflow automatizado `.github/workflows/deploy.yml` para GitHub Pages y guía paso a paso sin tecnicismos en `GUIA_INSTALACION_IPHONE.md`.
- [x] **4.4 Compuerta Auditor QA iOS Final — Regresión Completa y Offline Real:**
  - Ciclo completo E2E en WebKit (`390×844`): `17/17` tests Vitest + `4/4` suites E2E WebKit (exportación JSON → borrado → rechazo de JSON corrupto → importación JSON → verificación exacta de historial, rutinas y gráficas → prueba integral en **modo 100 % Offline** sobre las 5 pestañas del build de producción).

---

## Fase 5 — Imágenes de Ejercicios estilo Hevy, Catálogo Ampliado (+50) y Eliminación de Series/Rutinas
**Objetivo:** Añadir ilustraciones y mapa muscular estilo Hevy 100 % offline al abrir ejercicios, ampliar el catálogo base con 50 ejercicios comunes de gimnasio (`58 → 108`), y ofrecer eliminación rápida y segura de series, ejercicios y rutinas tanto en sesión activa como en edición de rutinas e historial.

- [x] **5.1 Ampliación del Catálogo Base (`58 → 108` Ejercicios):**
  - Añadidos 50 ejercicios comunes de gimnasio en `src/db/seedExercises.ts` distribuidos por los 10 grupos musculares con siembra idempotente incremental.
- [x] **5.2 Ilustraciones Antropomórficas y Mapa Muscular con Músculos en Rojo estilo Hevy (100 % Offline):**
  - Incorporado banco local de 100 ilustraciones anatómicas antropomórficas (`public/exercises/ek_*.png`, derivadas de Everkinetic / open-exercise-muscles CC BY-SA 4.0) con cuerpo gris plata y musculatura entrenada resaltada en rojo carmesí sobre tarjeta limpia, más mapa anatómico frontal/posterior de polígonos musculares reales en rojo (`MuscleMapSvg.tsx`, basado en react-body-highlighter MIT) y atribución en `ATTRIBUTION.md` y `DataBackupView.tsx`.
- [x] **5.3 Eliminación de Series, Ejercicios y Rutinas en Entreno, Rutinas e Historial:**
  - En entrenamiento activo: modo rápido `Quitar serie` por bloque (incluyendo última serie), eliminación de bloque con confirmación en 2 pasos, botón `Quitar rutina` para desvincular la rutina a sesión libre y cabecera táctil para abrir la ficha visual del ejercicio.
  - En editor de rutinas: botón `Eliminar rutina` con confirmación en 2 pasos.
  - En historial: modo `Editar / Eliminar series` con recálculo transaccional de volumen efectivo, PRs y `exerciseLogs` (`deleteSetFromFinishedWorkout`, `deleteExerciseBlockFromFinishedWorkout`).
- [x] **5.4 Compuerta Auditor QA iOS — Fase 5:**
  - `npm run build` (`tsc -b && vite build`) + `npm run test` (`21/21` Vitest) + `npm run test:e2e` (`5/5` suites WebKit `390×844 @3x` incluyendo inspección visual, `/fuerza-app/` sin 404 y modo 100 % offline).

---

## Fase 6 — Rutina Activa Avanzada: Reemplazar, Reordenar, Notas de Sesión y Actualizar Rutina en Vivo
**Objetivo:** Permitir modificar sobre la marcha una rutina activa reemplazando y reordenando ejercicios, registrar y consultar notas generales de sesión, y actualizar permanentemente la rutina original con los cambios realizados en vivo.

- [x] **6.1 Dominio Puro y Repositorios Transaccionales (`src/domain/routineSync.ts`, `routineRepository.ts`, `workoutRepository.ts`):**
  - Funciones puras `reorderWorkoutExercises`, `replaceExerciseInWorkoutBlock`, `buildRoutineExercisesFromWorkoutBlocks` y `hasRoutineDivergence`.
  - Transacciones atómicas Dexie `updateRoutineFromWorkout` y `updateFinishedWorkoutNotes`.
- [x] **6.2 Reemplazo y Reordenación en Entrenamiento Activo (`ActiveWorkoutView`, `ExercisePickerModal`):**
  - Modo de selección única (`selectionMode="single"`) con exclusión del ejercicio actual (`Actual`) en `ExercisePickerModal`.
  - Barra táctil por bloque (`>= 44×44 px`) con botones **`Reemplazar`**, **`Subir`** y **`Bajar`** persistidos en tiempo real en IndexedDB.
- [x] **6.3 Notas de Sesión y Sincronización Permanente con la Rutina Original (`ActiveWorkoutView`, `TrainingHubView`, `HistoryView`):**
  - Campo `<textarea>` de **Notas de la sesión** (`font-size >= 16px`) en entrenamiento activo, visible en el resumen post-entreno y en el Historial (con vista previa y edición posterior).
  - Detección en vivo de cambios respecto a la rutina original (`Rutina al día` / `Cambios en vivo`) con botón **`Actualizar rutina`** en vivo y red de seguridad **`Actualizar rutina original con estos cambios`** en la tarjeta de cierre.
- [x] **6.4 Compuerta Auditor QA iOS — Fase 6:**
  - `npm run build` (`tsc -b && vite build`) + `npm run test` (`27/27` Vitest en 6 archivos) + `npm run test:e2e` (`6/6` suites WebKit `390×844 @3x` con consola limpia, ergonomía táctil, persistencia tras recarga y modo 100 % offline).

---

## Fase 7 — Buscador Predictivo, Difuso, Sinónimos y Autocompletado de Ejercicios
**Objetivo:** Permitir encontrar cualquier ejercicio sin escribir su nombre exacto mediante búsqueda predictiva por prefijos, orden libre de palabras, tolerancia a erratas/fonética española, diccionario offline de sinónimos de gimnasio y chips de autocompletado en un toque.

- [x] **7.1 Motor Puro de Búsqueda Predictiva y Difusa (`src/domain/exerciseSearch.ts`):**
  - Tokenización sin preposiciones obligatorias, raíces en español (`stemSpanishToken`), clave fonética española (`toSpanishPhoneticKey`), distancia Damerau-Levenshtein acotada (`damerauLevenshteinWithin`), diccionario offline de sinónimos (`CONCEPT_SYNONYMS`), ranking por relevancia (`searchAndRankExercises`) y autocompletado predictivo (`getPredictiveSuggestions`, `applyPredictiveSuggestion`).
- [x] **7.2 Integración en Catálogo, Selector y Progreso (`exerciseRepository.ts`, `PredictiveSearchChips.tsx`, `ExercisesCatalogView.tsx`, `ExercisePickerModal.tsx`, `Exercise1RMProgressCard.tsx`):**
  - Chips predictivos táctiles (`>= 44px`) en Catálogo y Selector de ejercicios (rutinas, añadir y reemplazar en entreno activo), más buscador predictivo directo sobre el selector de 1RM en Progreso.
- [x] **7.3 Compuerta Auditor QA iOS — Fase 7:**
  - `npm run build` (`tsc -b && vite build`) + `npm run test` (`32/32` Vitest en 7 archivos) + `npm run test:e2e` (`7/7` suites WebKit `390×844 @3x` con consola limpia, inputs `>= 16px`, chips `>= 44px`, `/fuerza-app/` sin 404 y modo 100 % offline).

---

## Fase 8 — Notas de Sesión por Ejercicio (Solo Siguiente Ejecución de la Rutina)
**Objetivo:** Permitir añadir una nota de sesión individual a cada ejercicio que aparezca como recordatorio únicamente en el siguiente día en que se realice esa rutina (y no en días posteriores), conservando además su registro histórico en cada entrenamiento finalizado.

- [x] **8.1 Modelos, Dominio Puro y Persistencia (`models.ts`, `routineSync.ts`, `workoutRepository.ts`):**
  - Añadidos `WorkoutExerciseBlock.sessionNotes`, `Workout.exerciseSessionNotes` y `ExerciseLogEntry.sessionNotesSnapshot` sin romper compatibilidad con backups `schemaVersion: 1`.
  - Implementados `extractNextDayRoutineSessionNotes` y `getLatestRoutineWorkoutSessionNotes` consultando únicamente el último entrenamiento finalizado de la rutina.
- [x] **8.2 Interfaz de Entreno Activo e Historial (`ActiveWorkoutView.tsx`, `HistoryView.tsx`):**
  - Aviso ámbar `Nota de la sesión anterior (solo hoy)` + campo `Nota de sesión para el próximo día...` (`font-size >= 16px`, auto-guardado instantáneo, sin alterar `hasRoutineDivergence`) y visualización en Historial.
- [x] **8.3 Compuerta Auditor QA iOS — Fase 8:**
  - `npm run build` (`tsc -b && vite build`) + `npm run test` (`34/34` Vitest en 7 archivos) + `npm run test:e2e` (`8/8` suites WebKit `390×844 @3x` verificando el ciclo Día 1 → Día 2 visible → Día 3 oculto, Historial, consola limpia y modo 100 % offline).
