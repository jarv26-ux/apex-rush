/**
 * Utilidades de síntesis WebAudio compartidas por el motor y los SFX:
 * ruido blanco reutilizable, curva de saturación suave y envolventes percusivas.
 * Sin estado de juego ni nodos propios: solo funciones puras de apoyo.
 */

/** Crea un búfer de ruido blanco mono que se reutiliza en todas las capas de ruido. */
export function crearRuido(ctx: AudioContext, duracion: number): AudioBuffer {
  const muestras = Math.max(1, Math.floor(ctx.sampleRate * duracion));
  const buffer = ctx.createBuffer(1, muestras, ctx.sampleRate);
  const datos = buffer.getChannelData(0);
  for (let i = 0; i < muestras; i++) datos[i] = Math.random() * 2 - 1;
  return buffer;
}

/**
 * Curva de saturación asimétrica (tanh con sesgo) para el WaveShaper del motor.
 * El sesgo añade armónicos pares (rugido con cuerpo) y se compensa la continua;
 * el resultado se normaliza a ±1 para no perder nivel.
 */
export function crearCurvaDistorsion(curva: number, sesgo: number, puntos = 2048): Float32Array<ArrayBuffer> {
  const tabla = new Float32Array(puntos);
  const continua = Math.tanh(curva * sesgo);
  const extremos = [Math.tanh(curva * (-1 + sesgo)) - continua, Math.tanh(curva * (1 + sesgo)) - continua];
  const escala = 1 / Math.max(Math.abs(extremos[0]), Math.abs(extremos[1]), 1e-6);
  for (let i = 0; i < puntos; i++) {
    const x = (i / (puntos - 1)) * 2 - 1;
    tabla[i] = (Math.tanh(curva * (x + sesgo)) - continua) * escala;
  }
  return tabla;
}

/**
 * Programa una envolvente percusiva: subida exponencial hasta el pico y caída
 * exponencial hasta el silencio. Se usa `exponentialRampToValueAtTime` para evitar
 * clics de arranque/parada (los valores deben ser positivos).
 */
export function envolvente(
  parametro: AudioParam,
  t0: number,
  ataque: number,
  caida: number,
  pico: number,
): number {
  const subida = Math.max(ataque, 0.0005);
  const fin = t0 + subida + Math.max(caida, 0.001);
  parametro.setValueAtTime(0.0001, t0);
  parametro.exponentialRampToValueAtTime(Math.max(pico, 0.0002), t0 + subida);
  parametro.exponentialRampToValueAtTime(0.0001, fin);
  return fin;
}
