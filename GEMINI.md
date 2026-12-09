# GEMINI.md — Constitución del Proyecto (PWA Fuerza iOS)

## 1. Propósito y Principios Innegociables
Aplicación web progresiva (**PWA**) de seguimiento de entrenamientos de fuerza inspirada en **Hevy**, diseñada específicamente para instalarse desde **Safari en iPhone** en modo pantalla completa (`standalone`).

- **Coste 0 € permanente:** Sin cuentas de pago de Apple Developer, sin suscripciones y sin servidores de pago.
- **100 % Local, Privada y Offline:** Todos los datos viven exclusivamente en el dispositivo mediante **IndexedDB**. Sin cuentas, sin login y sin nube.
- **Idioma único:** **Español** obligatorio en toda la interfaz de usuario, catálogo inicial, código documentado, mensajes de commit y documentación técnica.
- **Calidad sobre rapidez:** Prioridad absoluta a la fiabilidad matemática, persistencia sin pérdidas y ergonomía táctil a una mano en el gimnasio.
- **Seguridad operativa:** Prohibido leer, modificar o eliminar archivos fuera del directorio de trabajo de este proyecto.

## 2. Alcance Cerrado de v1 y Exclusiones
### Incluido en v1
- Interfaz en **modo oscuro** por defecto con estética limpia tipo Hevy y controles grandes para una sola mano.
- Catálogo inicial de ejercicios de fuerza en español por grupo muscular + creación/edición de ejercicios personalizados y notas por ejercicio.
- Gestión de rutinas reutilizables y registro de entrenamiento activo (desde rutina o libre) con referencia **"Anterior"** en tiempo real.
- Unidades fijas en **`kg`** (soporte de decimales y `0 kg` para peso corporal).
- **6 tipos de serie:** Normal, Calentamiento (`C`), Fallo (`F`), Dropset (`D` con sub-escalones peso+reps), Rest-Pause (`RP` con peso único + chips de mini-series) y Myo-Reps (`MYO` con peso único + chips de mini-series).
- **Temporizador de descanso exacto por timestamp (`Date.now()`)** con auto-inicio al completar serie, controles `-15s / +15s / Saltar`, alerta visual, aviso sonoro con Web Audio API, vibración progresiva (`navigator.vibrate` si existe) y **Screen Wake Lock** activo por defecto en entreno.
- **Analítica y progreso** (excluyendo siempre series de Calentamiento): detección automática de PRs (mayor peso, mayor 1RM estimado Epley y mayor volumen), gráfica de evolución de 1RM por ejercicio, historial de sesiones y gráfica de volumen mensual.
- **Copia de seguridad local:** Exportación e importación completa en `.json` con validación estricta y confirmación previa.
- **Despliegue HTTPS gratuito:** Configuración preparada para **GitHub Pages** con soporte de subruta relativa.

### Prohibido en v1 (Exclusiones Explícitas)
- Fotos de progreso.
- Medidas corporales o registro de peso corporal del usuario.
- Generación de rutinas, recomendaciones o coaching mediante IA.
- Funciones sociales, amigos, feeds, compartir en red o rankings.
- Autenticación, cuentas de usuario o sincronización en la nube.

## 3. Stack Técnico Auditado
- **Entorno verificado:** macOS (Apple Silicon `arm64`), Node.js `v26.14.0`, npm `11.21.3`, Git `2.50.1`.
- **Frontend:** React + TypeScript (`strict: true`) + Vite + Tailwind CSS.
- **Persistencia local:** IndexedDB con **Dexie.js** (esquema versionado y transacciones atómicas).
- **PWA Offline:** `vite-plugin-pwa` (Workbox con precache completo de assets y rutas relativas `./` compatibles con GitHub Pages).
- **Gráficas:** Componentes ligeros y responsive optimizados para pantallas táctiles móviles (`Recharts` / SVG adaptativo).
- **Testing y QA:** `Vitest` (lógica de dominio y persistencia) + `@playwright/test` con motor **WebKit** (auditoría visual, táctil y offline en viewport iPhone `390×844`).

## 4. Reglas Específicas de Ingeniería PWA para Safari iOS
1. **Viewport y Áreas Seguras:** Configurar `viewport-fit=cover` y aplicar `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` en cabeceras, barras inferiores y modales. Usar `100dvh` en lugar de `100vh`.
2. **Prevención de Auto-Zoom en Inputs:** Todo `<input>`, `<select>` y `<textarea>` debe tener **`font-size >= 16px`** (`text-base` o superior) para impedir que Safari iOS haga zoom brusco al introducir kilos o repeticiones.
3. **Teclado Numérico Cómodo:** Usar `inputMode="decimal"` para pesos (`kg`, admitiendo coma `,` y punto `.`) e `inputMode="numeric"` para repeticiones.
4. **Ergonomía Táctil:** Área interactiva mínima de **`44×44 px`** en botones de acción, checks de serie y controles del temporizador.
5. **Temporizador Inmune al Bloqueo:** Prohibido descontar segundos acumulando `setInterval`. Calcular siempre `restante = max(0, targetEndTimeMs - Date.now())` y recalcular inmediatamente en el evento `visibilitychange`.
6. **Audio y Wake Lock en WebKit:** Desbloquear `AudioContext` en la primera interacción táctil del usuario. Solicitar `navigator.wakeLock.request('screen')` con degradación elegante y re-adquirirlo automáticamente en `visibilitychange` cuando la app vuelve a primer plano.
7. **Rutas Relativas para GitHub Pages:** Prohibido usar rutas absolutas `/...` para iconos, manifest o Service Worker; usar siempre rutas relativas respetando `import.meta.env.BASE_URL`.
8. **Protección de Datos Locales:** Solicitar `navigator.storage?.persist()` al iniciar y guardar cada cambio del entrenamiento activo de inmediato en IndexedDB (`activeWorkout`).

## 5. Protocolo de Memoria
- **`GEMINI.md` es inmutable salvo cambio constitucional aprobado por el usuario.** Nunca añadir tareas pendientes, notas de sesión ni logs temporales aquí.
- **`MEMORY.md`** concentra el estado actual, las decisiones técnicas (ADR), los hallazgos de Safari iOS y la bitácora de sesiones.
- **`TASKS.md`** gobierna el progreso de fases, subtareas y compuertas de verificación.

## 6. Protocolo de Verificación (Flujo de 2 Roles)
Ningún hito se considera terminado hasta superar secuencialmente los dos roles definidos en `AGENTS.md`:
1. **Constructor:** Implementa código tipado, migraciones seguras y tests unitarios en Vitest para toda regla de cálculo o persistencia.
2. **Auditor QA iOS:** Ejecuta `tsc`, `vitest`, `vite build` y validación E2E en motor **WebKit (`390×844`)**, comprobando cero errores de consola, persistencia tras recarga completa y funcionamiento 100 % offline.
