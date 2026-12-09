/**
 * Normaliza y convierte una entrada de peso en kg desde teclado decimal iOS.
 * Soporta tanto coma (teclado español iOS: "82,5", "1,25") como punto ("82.5"),
 * y admite 0 kg para ejercicios de peso corporal sin lastre (ADR-003).
 */
export function parseWeightInputKg(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) {
    return null;
  }

  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) {
      return null;
    }
    return Math.round(raw * 1000) / 1000;
  }

  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  // Validar formato decimal estricto no negativo con punto o coma
  if (!/^\d+([.,]\d+)?$/.test(trimmed)) {
    return null;
  }

  const normalized = trimmed.replace(',', '.');
  const parsed = Number(normalized);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  return Math.round(parsed * 1000) / 1000;
}

/**
 * Convierte una entrada de repeticiones enteras (>= 0).
 * Para series completadas efectivas el dominio exige reps > 0.
 */
export function parseRepsInput(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) {
    return null;
  }

  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || !Number.isInteger(raw) || raw < 0) {
      return null;
    }
    return raw;
  }

  const trimmed = raw.trim();
  if (trimmed.length === 0 || !/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

/**
 * Normaliza texto en español eliminando tildes/diacríticos y espacios sobrantes
 * para búsquedas instantáneas en el catálogo ("jalon" -> "jalon", "Jalón" -> "jalon").
 */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}
