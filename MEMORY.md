# MEMORY.md — Memoria Viva del Proyecto

## 1. Estado Actual del Proyecto
- **Fase activa:** **Fase 8 completada al 100 % (Notas de sesión por ejercicio visibles solo en el siguiente día que se haga la rutina y no en los posteriores, aprobada por el Auditor QA iOS)**.
- **Estado de calidad final verificado:**
  - `npm run build` (`tsc -b && vite build`): **0 errores**, rutas relativas `./` verificadas bajo subruta `/fuerza-app/`, precache Workbox activo (`117` recursos, `3099.73 KiB`).
  - `npm run test` (Vitest): **34/34 tests en verde** (7 archivos: motor matemático Epley, series especiales, PRs, volumen mensual, cobertura visual de 108 ejercicios, sincronización/reemplazo/reordenación y notas efímeras de rutina activa, motor predictivo/difuso de búsqueda, siembra idempotente incremental, rutinas ilimitadas, eliminación transaccional en historial y backup JSON).
  - `npm run test:e2e` (Playwright WebKit `390×844 @3x`): **8/8 suites E2E en verde** (`Fase 1` a `Fase 8` + `/fuerza-app/`), `0` errores de consola, inputs `>= 16px`, botones/chips `>= 44px`, `0` scroll horizontal y funcionamiento 100 % offline.
- **Entrega lista para el usuario:** Workflow automático `.github/workflows/deploy.yml` para GitHub Pages y guía sin tecnicismos en `GUIA_INSTALACION_IPHONE.md`.

---

## 2. Hallazgos de la Auditoría Inicial del Entorno
- **Equipo y SO:** MacBook con arquitectura **Apple Silicon (`arm64`)** en macOS.
- **Directorio de trabajo:** `/Users/jesusmartinez96/Desktop/FITNESS APP` verificado inicialmente vacío (sin archivos previos ni repositorio `.git`).
- **Herramientas locales verificadas:**
  - `Git`: **Operativo** (`git version 2.50.1 - Apple Git-155`).
  - `Node.js`: Instalado por el usuario durante Fase 0 y verificado **Operativo** (`v26.14.0`).
  - `npm`: Verificado **Operativo** (`11.21.3`).
- **Capacidades de automatización y MCPs en sesión:**
  - *MCP de Playwright / Chrome DevTools externo:* No conectados como MCP global en la sesión. **Solución operativa:** Instalado `@playwright/test` con motor **WebKit 27.2** localmente en el proyecto; el **Auditor QA iOS** ejecuta pruebas reales automatizadas y capturas visuales `@3x` sobre el motor de Safari en resolución `390×844`.
  - *MCP de Context7:* No conectado en la sesión; cubierto mediante acceso directo a documentación oficial cuando sea necesario.

---

## 3. Registro de Decisiones Técnicas (ADR)

### ADR-001: UX y Modelo de Series Especiales (Rest-Pause, Myo-Reps y Dropset)
- **Decisión (Respuesta 1A):**
  - **Rest-Pause (`RP`) y Myo-Reps (`MYO`):** Se registran con un **único campo de peso (`kg`)** y un tramo principal de repeticiones seguido de chips rápidos de mini-series en la misma tarjeta (`ej. 80 kg → 10 + 4 + 3`), optimizando el uso a una sola mano en el gimnasio.
  - **Dropset (`D`):** Se registra desplegando **sub-escalones** debajo de la serie, donde cada bajada tiene su propio peso y repeticiones (`ej. 70 kg × 10 → 55 kg × 10`).

### ADR-002: Fórmula de 1RM Estimado y Exclusión de Series de Calentamiento
- **Decisión (Respuesta 2A):**
  - Se utiliza la **fórmula de Epley**: $\text{1RM} = \text{Peso} \times (1 + \frac{\text{Reps}}{30})$ para $\text{Reps} > 1$ (y $\text{1RM} = \text{Peso}$ si $\text{Reps} = 1$).
  - **Protección anti-inflado:** En Rest-Pause y Myo-Reps el 1RM estimado se calcula **solo con el primer tramo (serie de activación)**, nunca sumando las mini-series posteriores. En Dropset se toma el mayor 1RM individual de entre sus sub-escalones. El volumen (tonelaje) sí suma todas las repeticiones efectivas realizadas.
  - **Exclusión total de Calentamiento:** Las series marcadas como `Calentamiento` se conservan en el historial y referencia `"Anterior"`, pero **no cuentan** para PRs, gráficas de 1RM ni volumen mensual.

### ADR-003: Sistema Único de Unidades en Kilogramos (`kg`)
- **Decisión (Respuesta 3A):**
  - Toda la aplicación trabaja exclusivamente en **`kg`**, permitiendo decimales (`1.25`, `2.5`, tanto con coma `,` como con punto `.` en teclado iOS) y aceptando `0 kg` para ejercicios con el propio peso corporal (dominadas, fondos, abdominales).

### ADR-004: Temporizador de Descanso Auto-iniciado y Screen Wake Lock
- **Decisión (Respuesta 4A):**
  - Al marcar el check `✓` de una serie completada, el temporizador **arranca automáticamente** con el descanso configurado para ese ejercicio.
  - Se muestra en una barra inferior flotante con controles grandes **`-15s`**, **`+15s`** y **`Saltar`**, calculado siempre contra `targetEndTimeMs` (`Date.now()`).
  - La opción de **mantener pantalla encendida (Screen Wake Lock)** se activa por defecto al iniciar un entrenamiento activo, con control visible para alternarla.

### ADR-005: Configuración de Despliegue para GitHub Pages
- **Decisión (Respuesta 5B):**
  - El proyecto se configura desde el inicio con rutas relativas (`base: './'`) compatibles con subdirectorios `https://<usuario>.github.io/<repositorio>/` en **GitHub Pages**, evitando enlaces rotos en `manifest.webmanifest`, `apple-touch-icon` y precache del Service Worker al instalar la PWA en iPhone.

### ADR-006: Tabla Indexada `exerciseLogs` en Dexie para Consulta Instantánea de "Anterior" y Analítica
- **Decisión Técnica:**
  - Además de guardar el entrenamiento completo en `workouts`, al finalizar un entreno se escribe en una misma transacción atómica un registro por ejercicio en `exerciseLogs` indexado por `[exerciseId+performedAt]`. Esto garantiza tiempos de respuesta `< 5 ms` al mostrar la columna **"Anterior"** y al renderizar gráficas de 1RM incluso tras años de historial local.

### ADR-007: Cero Límites de Uso / Ausencia Total de Restricciones Freemium
- **Decisión (Requisito explícito del usuario):**
  - A diferencia de versiones gratuitas de apps comerciales (que limitan a 4 rutinas, pocos ejercicios propios o 3 meses de gráficas), esta PWA **no impone ningún límite artificial**: número ilimitado de rutinas, ejercicios personalizados ilimitados, ejercicios por rutina ilimitados, series/mini-series/escalones ilimitados e historial/analítica sin caducidad temporal.

---

## 4. Peculiaridades de Safari iOS / WebKit Contempladas y Resueltas
1. **Congelación de temporizadores al bloquear el iPhone:** Implementado en `RestTimerBar` y `ActiveWorkoutView` usando `targetEndTimeMs` persistido en `activeWorkout` (IndexedDB) + recálculo inmediato en `visibilitychange` y `focus`.
2. **Bloqueo de sonido Web Audio API sin interacción previa:** Implementado `unlockAudioForIOS()` reproduciendo un frame silencioso en el primer toque de serie/inicio, y doble pulso sintetizado (`880 Hz` + `1174.66 Hz`) en `audioAlert.ts`.
3. **Ausencia de `navigator.vibrate` en iOS Safari:** Encapsulado en `triggerRestFinishedAlert` con `typeof navigator.vibrate === 'function'` + banner visual esmeralda de alto contraste.
4. **Liberación automática de Screen Wake Lock al cambiar de app:** Implementado `syncScreenWakeLock` en `wakeLock.ts` con reconexión automática al volver a `document.visibilityState === 'visible'`.
5. **Zoom automático molesto al tocar campos de texto:** Verificado en WebKit (`390×844`) que todos los inputs, selects y textareas de rutinas y entreno activo mantienen `font-size >= 16px`.
6. **Conservación de coma decimal intermedia mientras se teclea en iOS (`"82,"` → `"82,5"`):** Implementado estado local de edición en `DecimalKgInput` que conserva el separador decimal pendiente sin saltos de cursor mientras guarda cada número válido en IndexedDB.
7. **Contexto seguro de Service Worker y servidor `vite preview` en WebKit E2E:** Resuelto en `playwright.config.ts` mediante `CI=1` y origen `http://localhost`.
8. **Feedback táctil instantáneo en píldoras de selección en WebKit:** Sin retardos de transición CSS al cambiar filtros o descansos.
9. **Prevención de pérdida de pulsaciones rápidas frente a latencia asíncrona de `useLiveQuery` (IndexedDB):** Detectado por la suite E2E WebKit al escribir repeticiones en un Dropset y marcar `✓` en `< 5 ms`. Resuelto en `ActiveWorkoutView` y `SetRowEditor` mediante actualizadores funcionales sobre `latestWorkoutRef` + estado optimista síncrono + cola FIFO serializada hacia IndexedDB.

---

## 5. Bitácora de Sesiones
- **2026-12-09 (Sesión 1 — Fase 0):**
  - Ejecutada auditoría real del entorno (Paso 0.1), micro-entrevista (Paso 0.2: `1A, 2A, 3A, 4A, 5B`), instalación de Node.js `v26.14.0` + `npm 11.21.3` y creación de los 5 documentos fundacionales.
- **2026-12-09 (Sesión 2 — Fase 1):**
  - Inicializado proyecto PWA (`Vite 6 + React 19 + TypeScript strict + Tailwind v4 + Dexie 4 + vite-plugin-pwa`) con rutas relativas `./` e iconos PNG reales para iOS.
  - Implementado motor matemático completo (`src/domain/`) y persistencia Dexie con 58 ejercicios iniciales en español (`src/db/`), con `14/14` tests unitarios en Vitest y auditoría WebKit `390×844` offline superada.
- **2026-12-09 (Sesión 3 — Fase 2):**
  - Implementado gestor completo de **Rutinas ilimitadas** (`ADR-007`), **Entrenamiento Activo** con los **6 tipos de serie**, columna **«Anterior»**, **Temporizador por timestamp** + sonido Web Audio API + **Screen Wake Lock** e **Historial**, superando auditoría WebKit.
- **2026-12-09 (Sesión 4 — Fases 3 y 4, Cierre v1.0):**
  - Implementada detección de **PRs en vivo** en cada fila del entrenamiento activo y pestaña completa de **Progreso** con gráficas SVG táctiles adaptativas de **Evolución de 1RM (Epley)** y **Volumen Mensual** (sin calentamiento y sin límite de meses).
  - Implementado módulo de **Copia de Seguridad JSON** (descarga directa + hoja nativa Compartir de iOS para Archivos/AirDrop + importación validada con confirmación previa y transacción atómica de 6 tablas), preferencias de gimnasio, workflow `.github/workflows/deploy.yml` para **GitHub Pages** y `GUIA_INSTALACION_IPHONE.md`.
  - Superada la auditoría final del **Auditor QA iOS** (`17/17` tests Vitest + `4/4` suites E2E en motor Safari WebKit `390×844` incluyendo verificación de subruta `/fuerza-app/` sin 404 y modo 100 % offline).
- **2026-12-10 (Sesión 5 — Fase 5, Imágenes estilo Hevy, 108 Ejercicios y Eliminación en Entreno/Rutinas/Historial):**
  - Ampliado `INITIAL_EXERCISES_SEED` con 50 ejercicios comunes de gimnasio en español (`58 → 108`) conservando intactos los IDs previos y asegurando siembra incremental idempotente.
  - Implementado sistema visual 100 % offline (`exerciseVisuals.ts`, `ExerciseIllustration.tsx`, `MuscleMapSvg.tsx`, `ExerciseVisualCard.tsx`) con ilustración de movimiento + mapa muscular frontal/posterior y consejo técnico al abrir ejercicios en catálogo, selector, rutinas y entrenamiento activo.
  - Añadidas acciones táctiles seguras de eliminación: modo rápido `Quitar serie` por bloque, confirmación en 2 pasos al quitar bloque de ejercicio, botón `Quitar rutina` en sesión activa, botón `Eliminar rutina` en `RoutineEditorModal` y edición/borrado transaccional de series y bloques en `HistoryView`.
  - Superada la auditoría completa del **Auditor QA iOS** (`tsc -b && vite build`, `21/21` Vitest y `5/5` suites E2E WebKit `390×844 @3x` con capturas inspeccionadas y modo 100 % offline).
- **2026-12-10 (Sesión 6 — Mejora Visual Antropomórfica con Músculos en Rojo estilo Hevy):**
  - Reemplazados los pictogramas esquemáticos por un banco local 100 % offline de 100 ilustraciones anatómicas antropomórficas en `public/exercises/` (gris plata + músculos entrenados en rojo carmesí, derivadas de Everkinetic / `open-exercise-muscles` CC BY-SA 4.0) y mapa anatómico frontal/posterior con polígonos musculares reales resaltados en rojo (`MuscleMapSvg.tsx`, basado en `react-body-highlighter` MIT).
  - Verificados `npm run build` (`114` recursos precacheados en Workbox, `2891.27 KiB`), `21/21` tests Vitest (incluyendo validación en disco de los 108 ejercicios) y `5/5` suites E2E WebKit `390×844` (incluyendo `/fuerza-app/` sin 404 y carga real de imágenes `naturalWidth > 100` en modo offline).
- **2026-12-10 (Sesión 7 — Corrección de 12 Ilustraciones Reportadas con Fondo Blanco + Rojo):**
  - Corregidas las 12 ilustraciones específicas reportadas por el usuario (*Remo unilateral en polea baja a 1 mano*, *Remo en barra T*, *Remo en máquina con apoyo al pecho*, *Press inclinado en Multipower*, *Pull-through en polea baja*, *Pájaros en máquina Peck Deck inverso*, *Leñador en polea*, *Face pull en polea*, *Elevación de gemelos en Multipower*, *Donkey calf raise*, *Curl Bayesian en polea* y *Aducción de cadera con cojines entre las piernas*) en formato `.png` (`320×320`) con fondo blanco `#FFFFFF` y resaltado rojo enmascarado al cuerpo, garantizando precache offline 100 % en Workbox.
- **2026-12-10 (Sesión 8 — Fase 6: Reemplazar y Reordenar en Rutina Activa, Notas de Sesión y Actualizar Rutina en Vivo):**
  - Implementadas funciones puras en `src/domain/routineSync.ts` (`reorderWorkoutExercises`, `replaceExerciseInWorkoutBlock`, `buildRoutineExercisesFromWorkoutBlocks`, `hasRoutineDivergence`) y transacciones Dexie (`updateRoutineFromWorkout`, `updateFinishedWorkoutNotes`).
  - Añadido modo de selección única en `ExercisePickerModal`, barra de acciones táctiles (`Reemplazar`, `Subir`, `Bajar`) por ejercicio en `ActiveWorkoutView`, campo de **Notas de la sesión** (en entreno activo, resumen post-entreno e historial con edición posterior) y botón **Actualizar rutina** en vivo (más opción post-entreno si quedaron cambios sin sincronizar).
  - Superada la auditoría completa del **Auditor QA iOS**: `npm run build` (0 errores, `117` recursos precacheados), `27/27` tests Vitest y `6/6` suites E2E WebKit `390×844 @3x` (incluyendo modo 100 % offline y `/fuerza-app/`).
- **2026-12-10 (Sesión 9 — Fase 7: Buscador Predictivo, Difuso, Sinónimos y Autocompletado):**
  - Creado motor puro offline `src/domain/exerciseSearch.ts` con prefijos por palabra, orden libre, omisión de preposiciones, raíces en español, clave fonética, distancia Damerau-Levenshtein acotada, diccionario de sinónimos de gimnasio (`smith`, `rdl`, `rompecraneos`, `pajaros maquina`, `remo 1 mano`, `pantorrilla`, etc.), ranking por relevancia y chips de autocompletado (`PredictiveSearchChips.tsx`).
  - Integrado en Catálogo de Ejercicios, Selector de Ejercicios (rutinas, añadir y reemplazar en entreno activo) y selector de 1RM en Progreso (`analytics-exercise-search`).
  - Superada la auditoría completa del **Auditor QA iOS**: `npm run build` (`0` errores, `117` recursos precacheados), `32/32` tests Vitest y `7/7` suites E2E WebKit `390×844 @3x` (incluyendo modo 100 % offline y `/fuerza-app/`).
- **2026-12-10 (Sesión 10 — Fase 8: Notas de Sesión por Ejercicio para el Siguiente Día de Rutina):**
  - Añadidos `WorkoutExerciseBlock.sessionNotes`, `Workout.exerciseSessionNotes` y `ExerciseLogEntry.sessionNotesSnapshot`, junto con `extractNextDayRoutineSessionNotes` (`routineSync.ts`) y `getLatestRoutineWorkoutSessionNotes` (`workoutRepository.ts`).
  - Integrado aviso destacado `Nota de la sesión anterior (solo hoy)` e input `Nota de sesión para el próximo día...` (`>= 16px`, sin alterar `hasRoutineDivergence`) en `ActiveWorkoutView.tsx`, más registro histórico en `HistoryView.tsx`.
  - Superada la auditoría completa del **Auditor QA iOS**: `npm run build` (`0` errores, `117` recursos precacheados), `34/34` tests Vitest y `8/8` suites E2E WebKit `390×844 @3x` (verificando Día 1 → Día 2 visible → Día 3 oculto y modo 100 % offline).
  - **Fix de despliegue GitHub Pages:** Resuelta condición de carrera `No artifacts named "github-pages" were found` en `.github/workflows/deploy.yml` separando los jobs `build` y `deploy` (`needs: build`), actualizando las acciones oficiales a Node 24 (`checkout@v5`, `setup-node@v5`, `configure-pages@v6`, `upload-pages-artifact@v5`, `deploy-pages@v5`), evitando cancelaciones en curso (`cancel-in-progress: false`), eliminando doble registro del SW (`injectRegister: null` + `registration.update()` en `visibilitychange`) y blindando lecturas de notas heredadas (`?? ''`).
