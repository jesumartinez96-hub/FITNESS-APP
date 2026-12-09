import React, { useEffect, useState } from 'react';
import { AppShell, type AppTabId } from './components/layout/AppShell';
import { ensureDatabaseSeeded } from './db/seedExercises';
import {
  requestPersistentLocalStorage,
  type PersistentStorageStatus
} from './services/pwaStorage';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTabId>('ejercicios');
  const [isDbReady, setIsDbReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [storageStatus, setStorageStatus] = useState<PersistentStorageStatus>({
    supported: false,
    persisted: false
  });

  useEffect(() => {
    let mounted = true;

    async function bootstrapLocalApp() {
      try {
        await ensureDatabaseSeeded();
        const persistedInfo = await requestPersistentLocalStorage();
        if (mounted) {
          setStorageStatus(persistedInfo);
          setIsDbReady(true);
        }
      } catch (err) {
        if (mounted) {
          setInitError(
            err instanceof Error
              ? err.message
              : 'Error al abrir la base de datos local en este dispositivo.'
          );
        }
      }
    }

    void bootstrapLocalApp();

    return () => {
      mounted = false;
    };
  }, []);

  if (initError) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-zinc-950 p-6 text-center text-zinc-100">
        <div className="max-w-sm rounded-2xl border border-rose-500/40 bg-zinc-900 p-5">
          <h1 className="text-lg font-bold text-rose-300">
            No se pudo iniciar el almacenamiento local
          </h1>
          <p className="mt-2 text-sm text-zinc-300">{initError}</p>
          <p className="mt-3 text-xs text-zinc-400">
            Comprueba que Safari no esté bloqueando el almacenamiento local en modo
            navegación privada restringida.
          </p>
        </div>
      </div>
    );
  }

  if (!isDbReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-zinc-950 text-zinc-400">
        <span className="text-sm font-medium">Preparando catálogo local...</span>
      </div>
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      storageStatus={storageStatus}
    />
  );
};

export default App;
