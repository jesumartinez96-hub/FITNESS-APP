import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  Clock,
  Database,
  Dumbbell,
  Play,
  WifiOff
} from 'lucide-react';
import React from 'react';
import { db } from '../../db/database';
import { ProgressAnalyticsView } from '../../features/analytics/ProgressAnalyticsView';
import { ExercisesCatalogView } from '../../features/exercises/ExercisesCatalogView';
import { HistoryView } from '../../features/history/HistoryView';
import { TrainingHubView } from '../../features/routines/TrainingHubView';
import { DataBackupView } from '../../features/settings/DataBackupView';
import type { PersistentStorageStatus } from '../../services/pwaStorage';

export type AppTabId =
  | 'entrenar'
  | 'ejercicios'
  | 'historial'
  | 'progreso'
  | 'datos';

interface AppShellProps {
  activeTab: AppTabId;
  onSelectTab: (tab: AppTabId) => void;
  storageStatus: PersistentStorageStatus;
}

const NAV_ITEMS: ReadonlyArray<{
  id: AppTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'entrenar', label: 'Entrenar', icon: Play },
  { id: 'ejercicios', label: 'Ejercicios', icon: Dumbbell },
  { id: 'historial', label: 'Historial', icon: Clock },
  { id: 'progreso', label: 'Progreso', icon: BarChart3 },
  { id: 'datos', label: 'Datos', icon: Database }
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  storageStatus
}) => {
  const activeWorkout = useLiveQuery(
    async () => db.activeWorkout.get('current'),
    []
  );

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-zinc-950 text-zinc-100">
      {/* Barra superior con área segura para iPhone Notch / Dynamic Island */}
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-12 max-w-lg items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
              <Dumbbell className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-zinc-100">
              Fuerza
            </span>
          </div>

          {activeWorkout && activeTab !== 'entrenar' ? (
            <button
              type="button"
              onClick={() => onSelectTab('entrenar')}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Volver al entreno</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-400">
              <WifiOff className="h-3 w-3 text-emerald-400" />
              <span>100% Local · kg</span>
            </span>
          )}
        </div>
      </header>

      {/* Contenedor principal con margen seguro inferior para navegación */}
      <main className="mx-auto w-full max-w-lg px-4 pt-4 pb-nav-safe">
        {activeTab === 'entrenar' && (
          <TrainingHubView onOpenHistory={() => onSelectTab('historial')} />
        )}

        {activeTab === 'ejercicios' && <ExercisesCatalogView />}

        {activeTab === 'historial' && <HistoryView />}

        {activeTab === 'progreso' && <ProgressAnalyticsView />}

        {activeTab === 'datos' && (
          <DataBackupView storageStatus={storageStatus} />
        )}
      </main>

      {/* Navegación inferior fija a una mano con safe-area-inset-bottom */}
      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800/90 bg-zinc-950/95 backdrop-blur-md pb-safe"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            const hasLiveDot = id === 'entrenar' && Boolean(activeWorkout);

            return (
              <button
                key={id}
                type="button"
                data-testid={`nav-${id}`}
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium ${
                  isActive
                    ? 'text-blue-400'
                    : 'text-zinc-400 active:text-zinc-200'
                }`}
              >
                <div className="relative">
                  <Icon
                    className={`h-5 w-5 ${
                      isActive ? 'stroke-[2.4] text-blue-400' : 'stroke-[1.9]'
                    }`}
                  />
                  {hasLiveDot && (
                    <span className="absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full bg-emerald-400" />
                  )}
                </div>
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
