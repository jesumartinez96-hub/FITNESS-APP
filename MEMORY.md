# MEMORY.md — Memoria Viva del Proyecto

## 1. Estado Actual del Proyecto
- **Fase activa:** **Fase 1 completada y aprobada al 100 % por el Auditor QA iOS**.
- **Estado de calidad verificado:**
  - `npm run build` (`tsc -b && vite build`): **0 errores**, rutas relativas `./` verificadas en `dist/index.html` y `dist/manifest.webmanifest`, precache Workbox activo (`14` recursos).
  - `npm run test` (Vitest): **14/14 tests en verde** (motor matemático Epley, series especiales, detector de PRs, volumen mensual, backup JSON y persistencia Dexie con `fake-indexeddb`).
  - `npm run test:e2e` (Playwright WebKit `390×844 @3x`): **100 % en verde**, 0 errores de consola, inputs `>= 16px`, botones `>= 44px`, persistencia IndexedDB tras recarga y funcionamiento 100 % offline verificado.
- **Próximo hito:** **Fase 2** — Gestión de Rutinas, Entrenamiento Activo a una mano (6 tipos de serie + columna «Anterior» + notas), Temporizador de descanso exacto por timestamp + Web Audio API + Screen Wake Lock e Historial de sesiones.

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
  - **Rest-Pause (`RP`) y Myo-Reps (`MYO`):** Se registran con un **único campo de peso (`kg`)** y un tramo principal de repeticiones seguido de chips rápidos de mini-series en la misma tarjeta (`ej. 80 kg → 12 + 4 + 3`), optimizando el uso a una sola mano en el gimnasio.
  - **Dropset (`D`):** Se registra desplegando **sub-escalones** debajo de la serie, donde cada bajada tiene su propio peso y repeticiones (`ej. 80 kg × 10 → 60 kg × 8 → 45 kg × 10`).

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
  - Al marcar el check `✓` de una serie completada, el temporizador **arranque automáticamente** con el descanso configurado para ese ejercicio.
  - Se muestra en una barra inferior flotante con controles grandes **`-15s`**, **`+15s`** y **`Saltar`**, calculado siempre contra `targetEndTimeMs` (`Date.now()`).
  - La opción de **mantener pantalla encendida (Screen Wake Lock)** se activa por defecto al iniciar un entrenamiento activo, con control visible para alternarla.

### ADR-005: Configuración de Despliegue para GitHub Pages
- **Decisión (Respuesta 5B):**
  - El proyecto se configura desde el inicio con rutas relativas (`base: './'`) compatibles con subdirectorios `https://<usuario>.github.io/<repositorio>/` en **GitHub Pages**, evitando enlaces rotos en `manifest.webmanifest`, `apple-touch-icon` y precache del Service Worker al instalar la PWA en iPhone.

### ADR-006: Tabla Indexada `exerciseLogs` en Dexie para Consulta Instantánea de "Anterior" y Analítica
- **Decisión Técnica:**
  - Además de guardar el entrenamiento completo en `workouts`, al finalizar un entreno se escribe en una misma transacción atómica un registro por ejercicio en `exerciseLogs` indexado por `[exerciseId+performedAt]`. Esto garantiza tiempos de respuesta `< 5 ms` al mostrar la columna **"Anterior"** y al renderizar gráficas de 1RM incluso tras años de historial local.

---

## 4. Peculiaridades de Safari iOS / WebKit Contempladas y Resueltas
1. **Congelación de temporizadores al bloquear el iPhone:** Resuelto por diseño usando `targetEndTimeMs` persistido en `activeWorkout` (IndexedDB) + recálculo inmediato al dispararse `document.addEventListener('visibilitychange', ...)`.
2. **Bloqueo de sonido Web Audio API sin interacción previa:** Se implementará un `unlockAudioContext()` silencioso ligado al primer evento `pointerdown`/`touchend` del entrenamiento para que el aviso acústico al llegar a `00:00` suene de forma fiable.
3. **Ausencia de `navigator.vibrate` en iOS Safari:** Encapsulado mediante detección de soporte (`typeof navigator.vibrate === 'function'`) complementado con sonido claro de doble pulso y banner visual destacado de alto contraste.
4. **Liberación automática de Screen Wake Lock al cambiar de app:** Safari iOS suelta el `WakeLockSentinel` al minimizar o bloquear; se re-solicitará automáticamente al volver a `document.visibilityState === 'visible'` mientras exista un entrenamiento activo.
5. **Zoom automático molesto al tocar campos de texto:** Verificado en WebKit (`390×844`) que todos los inputs, selects y textareas tienen `font-size >= 16px`.
6. **Teclado decimal español en iOS (coma `,` en lugar de punto `.`):** Implementado y testeado en `parseWeightInputKg` (`"82,5"` y `"1,25"` se normalizan con precisión).
7. **Contexto seguro de Service Worker y servidor `vite preview` en WebKit E2E:** Vite 6 cierra `vite preview` al detectar EOF en `stdin` si no recibe `CI=1`; además WebKit requiere origen `http://localhost` (y limpieza de variables `HTTP_PROXY`) para registrar y activar Service Workers en pruebas locales offline. Resuelto en `playwright.config.ts`.
8. **Feedback táctil instantáneo en píldoras de selección en WebKit:** Eliminada la transición CSS de color en selectores de descanso y filtros de catálogo para que el cambio de estado al toque en iOS sea inmediato sin estado visual intermedio.

---

## 5. Bitácora de Sesiones
- **2026-12-09 (Sesión 1 — Fase 0):**
  - Ejecutada auditoría real del entorno (Paso 0.1), micro-entrevista (Paso 0.2: `1A, 2A, 3A, 4A, 5B`), instalación de Node.js `v26.14.0` + `npm 11.21.3` y creación de los 5 documentos fundacionales.
- **2026-12-09 (Sesión 2 — Fase 1):**
  - Inicializado proyecto PWA (`Vite 6 + React 19 + TypeScript strict + Tailwind v4 + Dexie 4 + vite-plugin-pwa`) con rutas relativas `./` e iconos PNG reales para iOS.
  - Implementado motor matemático completo (`src/domain/`) y persistencia Dexie con 58 ejercicios iniciales en español (`src/db/`), con `14/14` tests unitarios en Vitest.
  - Construida interfaz oscura estilo Hevy (`AppShell`, `ExercisesCatalogView`, `ExerciseFormModal`) y superada auditoría integral **Auditor QA iOS** en motor Safari WebKit (`390×844`) incluyendo prueba de recarga 100 % offline.
