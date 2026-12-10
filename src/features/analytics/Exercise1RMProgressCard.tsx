import { Search, TrendingUp, Trophy, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { buildExercise1RMTimeline } from '../../domain/analytics';
import { searchAndRankExercises } from '../../domain/exerciseSearch';
import {
  formatEstimated1RMKg,
  formatWeightKg
} from '../../domain/formulas';
import type { Exercise, ExerciseLogEntry } from '../../domain/models';
import { buildPRBaselineFromLogs } from '../../domain/prDetector';

interface Exercise1RMProgressCardProps {
  exercises: Exercise[];
  allLogs: ExerciseLogEntry[];
}

export const Exercise1RMProgressCard: React.FC<Exercise1RMProgressCardProps> = ({
  exercises,
  allLogs
}) => {
  const logsByExercise = useMemo(() => {
    const map = new Map<string, ExerciseLogEntry[]>();
    for (const log of allLogs) {
      const list = map.get(log.exerciseId);
      if (list) {
        list.push(log);
      } else {
        map.set(log.exerciseId, [log]);
      }
    }
    return map;
  }, [allLogs]);

  // Ordenar ejercicios priorizando los que ya tienen sesiones registradas
  const sortedExercises = useMemo(() => {
    const active = exercises.filter((e) => !e.isArchived);
    return [...active].sort((a, b) => {
      const countA = logsByExercise.get(a.id)?.length ?? 0;
      const countB = logsByExercise.get(b.id)?.length ?? 0;
      if (countA !== countB) return countB - countA;
      return a.name.localeCompare(b.name, 'es');
    });
  }, [exercises, logsByExercise]);

  const trainedExercises = useMemo(
    () =>
      sortedExercises.filter(
        (ex) => (logsByExercise.get(ex.id)?.length ?? 0) > 0
      ),
    [sortedExercises, logsByExercise]
  );

  const [analyticsSearchQuery, setAnalyticsSearchQuery] = useState('');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(
    null
  );

  const filteredExercisesForSelect = useMemo(() => {
    if (analyticsSearchQuery.trim().length === 0) {
      return sortedExercises;
    }
    return searchAndRankExercises(sortedExercises, analyticsSearchQuery);
  }, [sortedExercises, analyticsSearchQuery]);

  useEffect(() => {
    if (analyticsSearchQuery.trim().length > 0) {
      if (
        filteredExercisesForSelect.length > 0 &&
        !filteredExercisesForSelect.some((e) => e.id === selectedExerciseId)
      ) {
        setSelectedExerciseId(filteredExercisesForSelect[0]!.id);
      }
      return;
    }

    if (sortedExercises.length === 0) return;
    if (
      !selectedExerciseId ||
      !sortedExercises.some((e) => e.id === selectedExerciseId)
    ) {
      const preferred =
        trainedExercises[0]?.id ??
        sortedExercises.find((e) => e.id === 'ex_press_banca_barra')?.id ??
        sortedExercises[0]!.id;
      setSelectedExerciseId(preferred);
    }
  }, [
    sortedExercises,
    trainedExercises,
    filteredExercisesForSelect,
    analyticsSearchQuery,
    selectedExerciseId
  ]);

  const selectedLogs = useMemo(
    () => logsByExercise.get(selectedExerciseId) ?? [],
    [logsByExercise, selectedExerciseId]
  );

  const prBaseline = useMemo(
    () => buildPRBaselineFromLogs(selectedLogs),
    [selectedLogs]
  );

  const timeline = useMemo(
    () => buildExercise1RMTimeline(selectedLogs),
    [selectedLogs]
  );

  useEffect(() => {
    if (timeline.length === 0) {
      setSelectedPointIndex(null);
    } else {
      setSelectedPointIndex(timeline.length - 1);
    }
  }, [selectedExerciseId, timeline.length]);

  const activePoint =
    selectedPointIndex !== null && timeline[selectedPointIndex]
      ? timeline[selectedPointIndex]
      : timeline[timeline.length - 1] ?? null;

  const delta1RM =
    timeline.length >= 2
      ? timeline[timeline.length - 1]!.estimated1RMKg -
        timeline[0]!.estimated1RMKg
      : null;

  // Geometría SVG de curva de evolución de 1RM (340 x 175)
  const svgW = 340;
  const svgH = 175;
  const padLeft = 14;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 28;
  const chartW = svgW - padLeft - padRight;
  const chartH = svgH - padTop - padBottom;

  const values = timeline.map((p) => p.estimated1RMKg);
  const rawMin = values.length > 0 ? Math.min(...values) : 0;
  const rawMax = values.length > 0 ? Math.max(...values) : 100;
  const spread = Math.max(5, rawMax - rawMin);
  const minYVal = Math.max(0, rawMin - spread * 0.2);
  const maxYVal = rawMax + spread * 0.2;

  const coords = timeline.map((pt, idx) => {
    const x =
      timeline.length === 1
        ? padLeft + chartW / 2
        : padLeft + (idx / (timeline.length - 1)) * chartW;
    const normY = (pt.estimated1RMKg - minYVal) / Math.max(1, maxYVal - minYVal);
    const y = padTop + chartH * (1 - normY);
    return { x, y, pt, idx };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPath =
    coords.length >= 2
      ? `M ${coords[0]!.x} ${padTop + chartH} ` +
        coords.map((c) => `L ${c.x} ${c.y}`).join(' ') +
        ` L ${coords[coords.length - 1]!.x} ${padTop + chartH} Z`
      : '';

  return (
    <article
      data-testid="exercise-1rm-card"
      className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-100">
              Evolución 1RM y Récords
            </h2>
            <p className="text-[11px] text-zinc-400">
              Fórmula Epley · Sin series de calentamiento
            </p>
          </div>
        </div>

        {delta1RM !== null && (
          <span
            className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${
              delta1RM >= 0
                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                : 'border-zinc-700 bg-zinc-800 text-zinc-300'
            }`}
          >
            {delta1RM >= 0 ? '+' : ''}
            {formatEstimated1RMKg(delta1RM)} kg
          </span>
        )}
      </div>

      {/* Chips rápidos de tus ejercicios entrenados */}
      {trainedExercises.length > 0 && (
        <div className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1">
          {trainedExercises.slice(0, 6).map((ex) => {
            const active = ex.id === selectedExerciseId;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedExerciseId(ex.id)}
                className={`min-h-11 shrink-0 rounded-xl border px-3 text-xs font-semibold ${
                  active
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                }`}
              >
                {ex.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Buscador predictivo + selector de ejercicio (font-size >= 16px) */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            inputMode="search"
            data-testid="analytics-exercise-search"
            aria-label="Buscar ejercicio en progreso"
            value={analyticsSearchQuery}
            onChange={(e) => setAnalyticsSearchQuery(e.target.value)}
            placeholder="Buscar ejercicio (ej. banca, rdl, remo polea...)"
            className={`h-11 w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-10 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none ${
              analyticsSearchQuery.length > 0 ? 'pr-11' : 'pr-3'
            }`}
          />
          {analyticsSearchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => setAnalyticsSearchQuery('')}
              aria-label="Limpiar búsqueda de progreso"
              className="absolute top-1/2 right-0.5 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-zinc-400 active:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <label htmlFor="analytics-exercise-select" className="sr-only">
          Seleccionar ejercicio para ver progreso
        </label>
        <select
          id="analytics-exercise-select"
          data-testid="analytics-exercise-select"
          value={selectedExerciseId}
          onChange={(e) => setSelectedExerciseId(e.target.value)}
          className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base font-medium text-zinc-100 focus:border-blue-500 focus:outline-none"
        >
          {filteredExercisesForSelect.length === 0 ? (
            <option value="">Sin coincidencias para esa búsqueda</option>
          ) : (
            filteredExercisesForSelect.map((ex) => {
              const count = logsByExercise.get(ex.id)?.length ?? 0;
              return (
                <option key={ex.id} value={ex.id}>
                  {count > 0 ? `★ ${ex.name} (${count})` : ex.name}
                </option>
              );
            })
          )}
        </select>
      </div>

      {/* 3 Tarjetas de Récords Personales Históricos (PRs) */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-2.5">
          <div className="flex items-center justify-center gap-1 text-[11px] text-amber-300">
            <Trophy className="h-3 w-3" />
            <span>Mayor Peso</span>
          </div>
          <div
            data-testid="pr-stat-max-weight"
            className="mt-1 text-sm font-extrabold tabular-nums text-zinc-100"
          >
            {prBaseline.maxWeightKg > 0
              ? `${formatWeightKg(prBaseline.maxWeightKg)} kg`
              : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-2.5">
          <div className="flex items-center justify-center gap-1 text-[11px] text-emerald-300">
            <Trophy className="h-3 w-3" />
            <span>Mejor 1RM</span>
          </div>
          <div
            data-testid="pr-stat-max-1rm"
            className="mt-1 text-sm font-extrabold tabular-nums text-zinc-100"
          >
            {prBaseline.max1RMKg > 0
              ? `${formatEstimated1RMKg(prBaseline.max1RMKg)} kg`
              : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-2.5">
          <div className="flex items-center justify-center gap-1 text-[11px] text-blue-300">
            <Trophy className="h-3 w-3" />
            <span>Mejor Serie</span>
          </div>
          <div
            data-testid="pr-stat-max-volume"
            className="mt-1 text-sm font-extrabold tabular-nums text-zinc-100"
          >
            {prBaseline.maxSetVolumeKg > 0
              ? `${formatWeightKg(prBaseline.maxSetVolumeKg)} kg`
              : '—'}
          </div>
        </div>
      </div>

      {/* Gráfica de línea / área de evolución de 1RM estimado */}
      {timeline.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/50 p-5 text-center text-xs text-zinc-400">
          Aún no hay series efectivas con carga en kg para este ejercicio.
        </div>
      ) : (
        <div>
          {activePoint && (
            <div
              data-testid="1rm-selected-hud"
              className="mb-2.5 flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5"
            >
              <div>
                <div className="text-xs text-zinc-400">
                  Sesión del {activePoint.dateLabel}
                </div>
                <div className="text-lg font-extrabold tabular-nums text-emerald-300">
                  {formatEstimated1RMKg(activePoint.estimated1RMKg)} kg{' '}
                  <span className="text-xs font-medium text-zinc-400">
                    1RM est.
                  </span>
                </div>
              </div>
              <div className="text-right text-xs text-zinc-400">
                <div>Mejor peso real</div>
                <div className="font-bold tabular-nums text-zinc-200">
                  {formatWeightKg(activePoint.bestWeightKg)} kg
                </div>
              </div>
            </div>
          )}

          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-44 w-full select-none"
            role="img"
            aria-label="Gráfica de evolución de 1RM estimado"
          >
            <defs>
              <linearGradient id="oneRmAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
              </linearGradient>
            </defs>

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

            {areaPath && <path d={areaPath} fill="url(#oneRmAreaGrad)" />}

            {coords.length >= 2 && (
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
            )}

            {coords.map((c) => {
              const isSelected = activePoint?.workoutId === c.pt.workoutId;
              const hitW = chartW / Math.max(1, coords.length);
              const hitX = c.x - hitW / 2;

              return (
                <g
                  key={c.pt.workoutId}
                  onClick={() => setSelectedPointIndex(c.idx)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <line
                      x1={c.x}
                      x2={c.x}
                      y1={padTop}
                      y2={padTop + chartH}
                      stroke="#34d399"
                      strokeDasharray="3 3"
                      strokeWidth="1.2"
                      opacity="0.7"
                    />
                  )}
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isSelected ? 6 : 4}
                    fill={isSelected ? '#34d399' : '#09090b'}
                    stroke="#10b981"
                    strokeWidth="2.5"
                  />
                  {(coords.length <= 6 ||
                    c.idx === 0 ||
                    c.idx === coords.length - 1 ||
                    isSelected) && (
                    <text
                      x={c.x}
                      y={svgH - 8}
                      textAnchor="middle"
                      fill={isSelected ? '#6ee7b7' : '#a1a1aa'}
                      fontSize="10.5"
                      fontWeight={isSelected ? '700' : '500'}
                    >
                      {c.pt.dateLabel}
                    </text>
                  )}
                  <rect
                    x={hitX}
                    y={0}
                    width={hitW}
                    height={svgH}
                    fill="transparent"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </article>
  );
};
