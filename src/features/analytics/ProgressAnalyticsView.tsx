import { useLiveQuery } from 'dexie-react-hooks';
import { Trophy } from 'lucide-react';
import React, { useMemo } from 'react';
import { db } from '../../db/database';
import { aggregateMonthlyVolume } from '../../domain/analytics';
import { formatWeightKg } from '../../domain/formulas';
import { Exercise1RMProgressCard } from './Exercise1RMProgressCard';
import { MonthlyVolumeChartCard } from './MonthlyVolumeChartCard';

export const ProgressAnalyticsView: React.FC = () => {
  const workouts = useLiveQuery(async () => db.workouts.toArray(), [], []);
  const exercises = useLiveQuery(async () => db.exercises.toArray(), [], []);
  const allLogs = useLiveQuery(async () => db.exerciseLogs.toArray(), [], []);

  const monthlyVolume = useMemo(
    () => aggregateMonthlyVolume(workouts),
    [workouts]
  );

  const globalTotals = useMemo(() => {
    let volume = 0;
    let sets = 0;
    let prs = 0;
    for (const m of monthlyVolume) {
      volume += m.totalVolumeKg;
      sets += m.effectiveSetsCount;
    }
    for (const w of workouts) {
      prs += w.prsCount;
    }
    return {
      workoutsCount: workouts.length,
      totalVolumeKg: volume,
      effectiveSetsCount: sets,
      totalPRsCount: prs
    };
  }, [monthlyVolume, workouts]);

  return (
    <section aria-label="Progreso y analítica de fuerza" className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
          Progreso
        </h1>
        <p className="text-xs text-zinc-400">
          Analítica 100% real · Historial completo sin límites de meses
        </p>
      </div>

      {/* Resumen global rápido */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3">
          <div className="text-[11px] text-zinc-400">Entrenos</div>
          <div
            data-testid="analytics-total-workouts"
            className="mt-0.5 text-base font-extrabold tabular-nums text-zinc-100"
          >
            {globalTotals.workoutsCount}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3">
          <div className="text-[11px] text-zinc-400">Tonelaje efec.</div>
          <div
            data-testid="analytics-total-volume"
            className="mt-0.5 text-base font-extrabold tabular-nums text-blue-400"
          >
            {formatWeightKg(globalTotals.totalVolumeKg)} kg
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3">
          <div className="inline-flex items-center gap-1 text-[11px] text-amber-300">
            <Trophy className="h-3 w-3" />
            <span>PRs batidos</span>
          </div>
          <div
            data-testid="analytics-total-prs"
            className="mt-0.5 text-base font-extrabold tabular-nums text-amber-300"
          >
            {globalTotals.totalPRsCount}
          </div>
        </div>
      </div>

      {/* Gráfica de evolución de 1RM estimado y récords por ejercicio */}
      <Exercise1RMProgressCard exercises={exercises} allLogs={allLogs} />

      {/* Gráfica de volumen mensual */}
      <MonthlyVolumeChartCard points={monthlyVolume} />
    </section>
  );
};
