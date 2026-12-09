export interface PersistentStorageStatus {
  supported: boolean;
  persisted: boolean;
}

/**
 * Solicita al navegador (Safari iOS / WebKit) almacenamiento local persistente
 * para minimizar cualquier riesgo de purga automática de IndexedDB.
 */
export async function requestPersistentLocalStorage(): Promise<PersistentStorageStatus> {
  if (typeof navigator === 'undefined' || !navigator.storage) {
    return { supported: false, persisted: false };
  }

  try {
    if (typeof navigator.storage.persisted === 'function') {
      const alreadyPersisted = await navigator.storage.persisted();
      if (alreadyPersisted) {
        return { supported: true, persisted: true };
      }
    }

    if (typeof navigator.storage.persist === 'function') {
      const granted = await navigator.storage.persist();
      return { supported: true, persisted: granted };
    }

    return { supported: false, persisted: false };
  } catch {
    return { supported: false, persisted: false };
  }
}
