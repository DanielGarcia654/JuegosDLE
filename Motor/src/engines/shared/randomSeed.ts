/**
 * Semillas al azar por dispositivo y por visita.
 * Cada vez que alguien entra sin partida en curso se sortea una semilla nueva;
 * cuando hace su primer intento la semilla se guarda con el progreso del día
 * para que recargar la página no cambie la respuesta a media partida.
 */

const RECENT_CAP = 40;

/** Semilla impredecible: usa el generador criptográfico del navegador cuando existe. */
export function freshSeed(): string {
  try {
    const bytes = new Uint32Array(3);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (n) => n.toString(36)).join('-');
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  }
}

/** Respuestas que este dispositivo vio hace poco (para no repetirlas enseguida). */
export function loadRecent(storageKey: string): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function pushRecent(storageKey: string, ids: string[]): void {
  try {
    const current = loadRecent(storageKey).filter((id) => !ids.includes(id));
    localStorage.setItem(storageKey, JSON.stringify([...current, ...ids].slice(-RECENT_CAP)));
  } catch {
    // sin almacenamiento: simplemente no se recuerda
  }
}

/** Quita las recientes del conjunto, salvo que quede muy pequeño. */
export function withoutRecent<T extends { id: string }>(
  pool: T[],
  recent: string[],
  minimum = 20
): T[] {
  if (recent.length === 0) return pool;
  const set = new Set(recent);
  const filtered = pool.filter((item) => !set.has(item.id));
  return filtered.length >= minimum ? filtered : pool;
}
