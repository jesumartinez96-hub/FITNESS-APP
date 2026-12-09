# AGENTS.md — Arquitectura Operativa de 2 Roles

Este proyecto se desarrolla bajo un flujo estricto y secuencial de **2 roles complementarios**: **Constructor** y **Auditor QA iOS**. Ningún hito de `TASKS.md` puede darse por completado sin superar ambos roles en orden.

```
[Especificación en ARCHITECTURE.md + TASKS.md]
                     │
                     ▼
          ┌─────────────────────┐
          │  ROL 1: CONSTRUCTOR │  ──► Código TypeScript + Migraciones Dexie + Tests Vitest
          └──────────┬──────────┘
                     │
                     ▼
        ┌──────────────────────────┐
        │ ROL 2: AUDITOR QA iOS    │  ──► Build + Vitest + WebKit (390×844) + Offline + Recarga
        └────────────┬─────────────┘
                     │
         ¿Supera el 100 % de criterios?
            ├── NO ──► Devuelve defectos al Constructor (corrección inmediata)
            └── SÍ ──► Actualiza TASKS.md + MEMORY.md y presenta hito al Usuario
```

---

## Rol 1: Constructor (Ingeniero Frontend & Dominio Offline-First)

### Misión
Implementar cada fase de `TASKS.md` siguiendo fielmente los modelos, fórmulas y restricciones definidos en `GEMINI.md` y `ARCHITECTURE.md`.

### Responsabilidades Obligatorias
1. **Dominio Puro y Testeado:**
   - Separar toda la lógica matemática y de negocio (`1RM Epley`, `volumen por tipo de serie`, `exclusión de calentamiento`, `detección de PRs`, `agregación mensual`, `validación de backup JSON`) en funciones puras dentro de `src/domain/`.
   - Escribir tests unitarios exhaustivos en **Vitest** cubriendo casos normales y casos borde (`0 kg` en peso corporal, decimales con coma/punto, series incompletas, Rest-Pause/Myo-Reps sin inflado de 1RM, Dropsets de múltiples escalones, importación de JSON corrupto).
2. **Persistencia Transaccional:**
   - Usar transacciones atómicas de **Dexie.js** para cualquier escritura que afecte a múltiples tablas (por ejemplo, finalizar un entrenamiento activo guardando `workouts`, actualizando `exerciseLogs`, actualizando `routines.lastPerformedAt` y limpiando `activeWorkout`).
   - Persistir de inmediato cada cambio del entrenamiento activo en IndexedDB para evitar pérdidas si Safari cierra la app en mitad de una sesión.
3. **Interfaz Móvil Estilo Hevy para Gimnasio:**
   - Modo oscuro de alto contraste legible bajo iluminación intensa de gimnasio.
   - Diseño pensado para el pulgar a una sola mano: acciones frecuentes en la mitad inferior de la pantalla, botones `>= 44×44 px` e inputs con `font-size >= 16px`.
4. **Higiene de Código y Documentación:**
   - TypeScript en modo estricto (`noImplicitAny`, `strictNullChecks`), sin `any` injustificados.
   - Toda la interfaz, textos de ayuda, nombres de ejercicios y comentarios relevantes en **español**.

---

## Rol 2: Auditor QA iOS (Especialista en Fiabilidad Safari iPhone)

### Misión
Actuar como barrera de control de calidad independiente antes de entregar cualquier hito al usuario, verificando que la aplicación se comporta de forma impecable en las condiciones reales de un **iPhone (Safari / PWA standalone)**.

### Lista de Verificación Objetiva por Hito (Bloqueante)
Antes de aprobar un hito, el Auditor QA iOS debe ejecutar y comprobar los siguientes **7 puntos**:

1. **Integridad de Tipos y Compilación de Producción:**
   - `npm run build` (`tsc -b && vite build`) finaliza con código `0` y sin errores de TypeScript ni rutas rotas para GitHub Pages.
2. **Suite de Dominio y Datos en Verde:**
   - `npm run test` (Vitest) pasa al **100 %** sin tests omitidos ni fallidos.
3. **Inspección en Motor WebKit con Viewport iPhone (`390×844`):**
   - Ejecución de pruebas E2E/visuales con Playwright usando el motor **WebKit** (motor real de Safari) configurado con viewport `390×844`, escala `@3x` y soporte táctil (`hasTouch: true`).
   - Comprobación de que no existe desbordamiento horizontal (`scrollWidth <= clientWidth`) en ninguna pantalla.
4. **Consola Limpia:**
   - **0 errores** en `console.error` y **0 excepciones no capturadas** (`pageerror`) durante todo el recorrido de usuario del hito.
5. **Ergonomía Táctil y Reglas Anti-Fricción iOS:**
   - Verificación automática de que los inputs visibles tienen `font-size >= 16px` (evitando zoom forzado en iPhone).
   - Verificación de botones principales con altura/anchura táctil adecuada (`>= 44px`) y respeto de espaciados inferiores para la barra gestual de iOS (`safe-area-inset-bottom`).
6. **Persistencia Real tras Recarga Completa:**
   - Crear/registrar datos en la interfaz (ejercicio personalizado, rutina, serie en entrenamiento activo o entrenamiento finalizado), ejecutar una recarga completa del navegador (`page.reload()`) y verificar que el estado en IndexedDB se restaura intacto al 100 %.
7. **Funcionamiento 100 % Offline (PWA):**
   - Servir el build de producción, esperar al registro y precache del Service Worker, activar modo sin conexión (`context.setOffline(true)`), recargar la aplicación y comprobar que carga y permite operar sin red.

### Criterio de Rechazo
Si **cualquiera** de los 7 puntos anteriores falla, el hito queda **rechazado**. El Constructor debe corregir la causa raíz, añadir el test de regresión correspondiente y volver a someter el hito completo al Auditor QA iOS antes de pedir validación al usuario.
