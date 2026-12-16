/**
 * Formato de números para la interfaz.
 * Funciones puras (sin Babylon) para poder probarlas con Vitest en Node.
 */

/** Convierte milisegundos a "mm:ss.cc" (ej. 01:07.35). Valores negativos o inválidos dan "--:--.--". */
export function formatearTiempo(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) {
    return "--:--.--";
  }
  const totalCent = Math.floor(ms / 10);
  const cent = totalCent % 100;
  const totalSeg = Math.floor(totalCent / 100);
  const seg = totalSeg % 60;
  const min = Math.floor(totalSeg / 60);
  const dos = (n: number): string => n.toString().padStart(2, "0");
  return `${dos(min)}:${dos(seg)}.${dos(cent)}`;
}

/** Convierte metros por segundo a km/h redondeados. */
export function formatearVelocidad(metrosPorSegundo: number): string {
  const kmh = Math.max(0, Math.round(Math.abs(metrosPorSegundo) * 3.6));
  return kmh.toString();
}

/** Formatea puntos con separador de miles: 43740 → "43.740". */
export function formatearPuntos(puntos: number): string {
  if (!Number.isFinite(puntos)) return "0";
  return Math.max(0, Math.round(puntos))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Devuelve el sufijo ordinal abreviado en español: 1º, 2º... */
export function formatearPuesto(puesto: number): string {
  return `${Math.max(1, Math.round(puesto))}º`;
}

/** Limita un valor al intervalo [min, max]. */
export function limitar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor));
}

/** Interpolación lineal entre a y b con factor t en [0, 1]. */
export function interpolar(a: number, b: number, t: number): number {
  return a + (b - a) * limitar(t, 0, 1);
}

/** Diferencia angular más corta entre dos ángulos (rad) en [-PI, PI]. */
export function diferenciaAngular(objetivo: number, actual: number): number {
  let d = (objetivo - actual) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Interpola ángulos por el camino más corto. */
export function interpolarAngulo(actual: number, objetivo: number, t: number): number {
  return actual + diferenciaAngular(objetivo, actual) * limitar(t, 0, 1);
}

/** Generador pseudoaleatorio determinista (mulberry32) para decorado reproducible. */
export function crearAleatorio(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
