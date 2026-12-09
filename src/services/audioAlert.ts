let sharedAudioContext: AudioContext | null = null;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & { webkitAudioContext?: typeof AudioContext };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Desbloquea el AudioContext en Safari iOS durante una interacción táctil directa del usuario
 * (p. ej. al pulsar ✓ en una serie o iniciar el entrenamiento), garantizando que la alerta
 * sonora pueda reproducirse al terminar el temporizador sin toques adicionales.
 */
export function unlockAudioForIOS(): void {
  try {
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioCtx();
    }

    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume();
    }

    // Reproducir un pulso inaudible de 1 frame desbloquea el canal de audio en WebKit iOS
    const silentBuffer = sharedAudioContext.createBuffer(1, 1, 22050);
    const source = sharedAudioContext.createBufferSource();
    source.buffer = silentBuffer;
    source.connect(sharedAudioContext.destination);
    source.start(0);
  } catch {
    // Degradación elegante si el entorno bloquea o no dispone de audio
  }
}

/**
 * Reproduce un aviso acústico limpio de doble pulso deportivo vía Web Audio API
 * (0 archivos externos) y activa vibración progresiva donde el navegador lo soporte.
 */
export function triggerRestFinishedAlert(soundEnabled = true): void {
  // 1. Vibración progresiva (activa en dispositivos compatibles, ignorada sin error en Safari iOS)
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([180, 80, 220]);
    } catch {
      // Ignorar silenciosamente restricciones de plataforma
    }
  }

  if (!soundEnabled) return;

  // 2. Doble tono limpio tipo cronómetro deportivo (A5 880 Hz -> D6 1174.66 Hz)
  try {
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioCtx();
    }
    const ctx = sharedAudioContext;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const pulses: ReadonlyArray<{ freq: number; startOffset: number; duration: number }> = [
      { freq: 880, startOffset: 0, duration: 0.14 },
      { freq: 1174.66, startOffset: 0.2, duration: 0.24 }
    ];

    for (const pulse of pulses) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pulse.freq, now + pulse.startOffset);

      gain.gain.setValueAtTime(0.001, now + pulse.startOffset);
      gain.gain.exponentialRampToValueAtTime(0.24, now + pulse.startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + pulse.startOffset + pulse.duration
      );

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + pulse.startOffset);
      osc.stop(now + pulse.startOffset + pulse.duration + 0.02);
    }
  } catch {
    // Si AudioContext está restringido, la alerta visual destacada garantiza el aviso
  }
}
