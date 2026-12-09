import { BarChart3 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { formatWeightKg } from '../../domain/formulas';
import type { MonthlyVolumePoint } from '../../domain/models';

type MonthlyMetricMode = 'volume' | 'workouts' | 'sets';

interface MonthlyVolumeChartCardProps {
  points: MonthlyVolumePoint[];
}

export const MonthlyVolumeChartCard: React.FC<MonthlyVolumeChartCardProps> = ({
  points
}) => {
  const [metric, setMetric] = useState<MonthlyMetricMode>('volume');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string | null>(null);

  // Mostrar los últimos 8 meses con datos en pantalla vertical de iPhone
  const visiblePoints = points.slice(-8);

  useEffect(() => {
    const latest = visiblePoints[visiblePoints.length - 1];
    if (!latest) {
      setSelectedMonthKey(null);
      return;
    }
    if (
      !selectedMonthKey ||
      !visiblePoints.some((p) => p.monthKey === selectedMonthKey)
    ) {
      setSelectedMonthKey(latest.monthKey);
    }
  }, [visiblePoints, selectedMonthKey]);

  const activePoint =
    visiblePoints.find((p) => p.monthKey === selectedMonthKey) ??
    visiblePoints[visiblePoints.length - 1] ??
    null;

  const getValue = (p: MonthlyVolumePoint): number => {
    if (metric === 'workouts') return p.workoutsCount;
    if (metric === 'sets') return p.effectiveSetsCount;
    return p.totalVolumeKg;
  };

  const formatMetricValue = (p: MonthlyVolumePoint): string => {
    if (metric === 'workouts') {
      return `${p.workoutsCount} ${p.workoutsCount === 1 ? 'sesión' : 'sesiones'}`;
    }
    if (metric === 'sets') {
      return `${p.effectiveSetsCount} series efec.`;
    }
    return `${formatWeightKg(p.totalVolumeKg)} kg`;
  };

  const maxVal = Math.max(1, ...visiblePoints.map(getValue));

  // Dimensiones internas del SVG adaptativo (340 x 165)
  const svgW = 340;
  const svgH = 165;
  const padLeft = 10;
  const padRight = 10;
  const padTop = 16;
  const padBottom = 28;
  const chartW = svgW - padLeft - padRight;
  const chartH = svgH - padTop - padBottom;

  return (
    <article
      data-testid="monthly-volume-card"
      className="rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-100">
              Volumen mensual
            </h2>
            <p className="text-[11px] text-zinc-400">
              Excluye siempre series de calentamiento
            </p>
          </div>
        </div>
      </div>

      {/* Selector táctil de métrica mensual (>= 44px alto) */}
      <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-zinc-950 p-1">
        <button
          type="button"
          data-testid="monthly-metric-volume"
          onClick={() => setMetric('volume')}
          className={`min-h-11 rounded-lg px-2 text-xs font-bold ${
            metric === 'volume'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 active:text-zinc-200'
          }`}
        >
          Tonelaje (kg)
        </button>
        <button
          type="button"
          data-testid="monthly-metric-workouts"
          onClick={() => setMetric('workouts')}
          className={`min-h-11 rounded-lg px-2 text-xs font-bold ${
            metric === 'workouts'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 active:text-zinc-200'
          }`}
        >
          Sesiones
        </button>
        <button
          type="button"
          data-testid="monthly-metric-sets"
          onClick={() => setMetric('sets')}
          className={`min-h-11 rounded-lg px-2 text-xs font-bold ${
            metric === 'sets'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 active:text-zinc-200'
          }`}
        >
          Series efec.
        </button>
      </div>

      {visiblePoints.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-zinc-800 bg-zinc-950/50 p-5 text-center text-xs text-zinc-400">
          Completa un entrenamiento con series efectivas para visualizar tu
          volumen mensual.
        </div>
      ) : (
        <>
          {/* HUD del mes seleccionado */}
          {activePoint && (
            <div
              data-testid="monthly-selected-hud"
              className="mt-3 flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5"
            >
              <div>
                <div className="text-xs font-medium text-zinc-400">
                  {activePoint.monthLabel}
                </div>
                <div className="text-lg font-extrabold tabular-nums text-zinc-100">
                  {formatMetricValue(activePoint)}
                </div>
              </div>
              <div className="text-right text-[11px] text-zinc-400">
                <div>{activePoint.workoutsCount} entrenos</div>
                <div>{activePoint.effectiveSetsCount} series efec.</div>
              </div>
            </div>
          )}

          {/* Gráfica SVG adaptativa de barras con columnas táctiles anchas */}
          <div className="mt-3 w-full">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="h-44 w-full select-none"
              role="img"
              aria-label="Gráfica de barras de volumen mensual"
            >
              {/* Líneas guía horizontales */}
              {[0, 0.5, 1].map((ratio) => {
                const y = padTop + chartH * (1 - ratio);
                return (
                  <line
                    key={ratio}
                    x1={padLeft}
                    x2={svgW - padRight}
                    y1={y}
                    y2={y}
                    stroke="#27272a"
                    strokeDasharray={ratio === 0 ? undefined : '4 4'}
                    strokeWidth={1}
                  />
                );
              })}

              {visiblePoints.map((pt, idx) => {
                const slotW = chartW / visiblePoints.length;
                const barW = Math.min(34, Math.max(16, slotW * 0.58));
                const centerX = padLeft + slotW * idx + slotW / 2;
                const val = getValue(pt);
                const barH = Math.max(6, (val / maxVal) * chartH);
                const barX = centerX - barW / 2;
                const barY = padTop + chartH - barH;
                const isSelected = activePoint?.monthKey === pt.monthKey;
                const shortLabel = pt.monthLabel.split(' ')[0] ?? pt.monthKey;

                return (
                  <g
                    key={pt.monthKey}
                    onClick={() => setSelectedMonthKey(pt.monthKey)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={barX}
                      y={barY}
                      width={barW}
                      height={barH}
                      rx={6}
                      fill={isSelected ? '#3b82f6' : '#1e3a8a'}
                      opacity={isSelected ? 1 : 0.65}
                    />
                    <text
                      x={centerX}
                      y={svgH - 8}
                      textAnchor="middle"
                      fill={isSelected ? '#93c5fd' : '#a1a1aa'}
                      fontSize="11"
                      fontWeight={isSelected ? '700' : '500'}
                    >
                      {shortLabel}
                    </text>
                    {/* Área táctil invisible ampliada para pulgar en iPhone */}
                    <rect
                      x={padLeft + slotW * idx}
                      y={0}
                      width={slotW}
                      height={svgH}
                      fill="transparent"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </>
      )}
    </article>
  );
};
