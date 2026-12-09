let currentSentinel: WakeLockSentinel | null = null;
let desiredWakeLockState = false;
let visibilityListenerRegistered = false;

export function isWakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

async function acquireSentinel(): Promise<boolean> {
  if (!isWakeLockSupported()) return false;
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    return false;
  }
  if (currentSentinel && !currentSentinel.released) {
    return true;
  }

  try {
    currentSentinel = await navigator.wakeLock.request('screen');
    currentSentinel.addEventListener('release', () => {
      currentSentinel = null;
    });
    return true;
  } catch {
    currentSentinel = null;
    return false;
  }
}

async function releaseSentinel(): Promise<void> {
  if (!currentSentinel) return;
  try {
    await currentSentinel.release();
  } catch {
    // Ignorar si ya fue liberado por el sistema operativo iOS
  } finally {
    currentSentinel = null;
  }
}

function ensureVisibilityReconnectListener(): void {
  if (visibilityListenerRegistered || typeof document === 'undefined') {
    return;
  }
  visibilityListenerRegistered = true;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && desiredWakeLockState) {
      void acquireSentinel();
    }
  });
}

/**
 * Activa o desactiva la retención de pantalla encendida (Screen Wake Lock)
 * y la re-adquiere automáticamente al volver a primer plano en Safari iOS.
 */
export async function syncScreenWakeLock(enabled: boolean): Promise<boolean> {
  desiredWakeLockState = enabled;
  ensureVisibilityReconnectListener();

  if (enabled) {
    return acquireSentinel();
  }

  await releaseSentinel();
  return false;
}
