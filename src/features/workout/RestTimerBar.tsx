import { BellRing, FastForward, Timer } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { ActiveRestTimer } from '../../domain/models';
import { triggerRestFinishedAlert } from '../../services/audioAlert';

interface RestTimerBarProps {
  timer: ActiveRestTimer | null;
  soundEnabled: boolean;
  onAdjustSeconds: (deltaSeconds: number) => void;
  onDismiss: () => void;
  onMarkAlertTriggered: () => void;
}

export function formatClockMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Barra flotante de descanso basada estrictamente en timestamp real (targetEndTimeMs - Date.now())
 * para no perder ni un segundo aunque el iPhone se bloquee o cambie de aplicación (Regla 5 GEMINI.md).
 */
export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  timer,
  soundEnabled,
  onAdjustSeconds,
  onDismiss,
  onMarkAlertTriggered
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!timer) return;

    const syncNow = () => setNowMs(Date.now());
    syncNow();

    const intervalId = window.setInterval(syncNow, 200);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', syncNow);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', syncNow);
    };
  }, [timer]);

  useEffect(() => {
    if (!timer) return;
    const remainingMs = timer.targetEndTimeMs - nowMs;
    if (remainingMs <= 0 && !timer.alertTriggered) {
      triggerRestFinishedAlert(soundEnabled);
      onMarkAlertTriggered();
    }
  }, [timer, nowMs, soundEnabled, onMarkAlertTriggered]);

  if (!timer) return null;

  const remainingMs = Math.max(0, timer.targetEndTimeMs - nowMs);
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const isFinished = remainingSeconds <= 0;
  const totalMs = Math.max(1000, timer.durationSeconds * 1000);
  const progressPct = Math.min(100, Math.max(0, (remainingMs / totalMs) * 100));

  return (
    <div
      data-testid="rest-timer-bar"
      role="status"
      aria-live="polite"
      className={`overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-md ${
        isFinished
          ? 'border-emerald-400 bg-emerald-950/95 shadow-emerald-900/40'
          : 'border-blue-500/40 bg-zinc-900/95 shadow-black/60'
      }`}
    >
      {/* Barra de progreso visual */}
      <div className="h-1 w-full bg-zinc-800">
        <div
          className={`h-full ${isFinished ? 'w-full bg-emerald-400' : 'bg-blue-500'}`}
          style={{ width: isFinished ? '100%' : `${progressPct}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isFinished
                ? 'bg-emerald-500/25 text-emerald-300'
                : 'bg-blue-500/20 text-blue-400'
            }`}
          >
            {isFinished ? (
              <BellRing className="h-5 w-5" />
            ) : (
              <Timer className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            {isFinished ? (
              <>
                <div className="truncate text-sm font-bold text-emerald-200">
                  ¡Descanso terminado!
                </div>
                <div className="truncate text-[11px] text-emerald-300/80">
                  Listo para tu siguiente serie
                </div>
              </>
            ) : (
              <>
                <div
                  data-testid="rest-timer-countdown"
                  className="text-xl leading-tight font-extrabold tabular-nums text-zinc-100"
                >
                  {formatClockMMSS(remainingSeconds)}
                </div>
                <div className="truncate text-[11px] text-zinc-400">
                  Descanso
                </div>
              </>
            )}
          </div>
        </div>

        {/* Controles rápidos a una mano >= 44x44px (Decisión 4A) */}
        <div className="flex shrink-0 items-center gap-1.5">
          {!isFinished && (
            <button
              type="button"
              data-testid="rest-minus-15"
              onClick={() => onAdjustSeconds(-15)}
              className="min-h-11 min-w-12 rounded-xl border border-zinc-700 bg-zinc-800 px-2.5 text-xs font-bold text-zinc-200 active:bg-zinc-700"
            >
              -15s
            </button>
          )}

          <button
            type="button"
            data-testid="rest-plus-15"
            onClick={() => onAdjustSeconds(15)}
            className="min-h-11 min-w-12 rounded-xl border border-zinc-700 bg-zinc-800 px-2.5 text-xs font-bold text-zinc-200 active:bg-zinc-700"
          >
            +15s
          </button>

          <button
            type="button"
            data-testid="rest-skip-btn"
            onClick={onDismiss}
            className={`flex min-h-11 min-w-14 items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold ${
              isFinished
                ? 'bg-emerald-500 text-zinc-950 active:bg-emerald-400'
                : 'bg-blue-600 text-white active:bg-blue-700'
            }`}
          >
            {isFinished ? (
              <span>Listo</span>
            ) : (
              <>
                <FastForward className="h-3.5 w-3.5" />
                <span>Saltar</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
