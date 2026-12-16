/**
 * IA de los rivales (sin Babylon, testeable en Node).
 * Cada rival sigue la línea central con un carril propio, frena según la curvatura
 * que viene más adelante y acelera hasta su velocidad objetivo.
 */
import { limitar } from "../core/Formato";
import type { EstadisticasVehiculo } from "./FisicaAuto";
import type { Pista } from "./Pista";

export interface EstadoIA {
  progreso: number; // metros recorridos sobre la pista (puede ser negativo en la parrilla)
  lateral: number; // desplazamiento lateral actual (m)
  velocidad: number; // m/s
  carril: number; // desplazamiento lateral objetivo (m)
}

export interface ParametrosIA {
  ritmo: number; // 0..1+ multiplicador de velocidad punta
  aceleracionLateral: number; // m/s² que tolera en curva
}

export interface PosicionIA {
  x: number;
  z: number;
  yaw: number;
  velocidad: number;
}

/** Crea un rival en la parrilla, dentro de su carril. */
export function crearEstadoIA(progreso: number, carril: number): EstadoIA {
  return { progreso, lateral: carril, velocidad: 0, carril };
}

/** Velocidad objetivo del rival: mínima entre la punta y la que permite la curva próxima. */
export function velocidadObjetivoIA(
  e: EstadoIA,
  pista: Pista,
  stats: EstadisticasVehiculo,
  params: ParametrosIA,
  banda = 1,
): number {
  let objetivo = stats.velocidadMax * params.ritmo * banda;
  // 8 puntos de anticipación: de 6 a 83 m por delante.
  for (let i = 0; i < 8; i++) {
    const k = Math.abs(pista.curvaturaEn(e.progreso + 6 + i * 11));
    if (k > 0.0005) {
      const vCurva = Math.sqrt(params.aceleracionLateral / k);
      if (vCurva < objetivo) objetivo = vCurva;
    }
  }
  return Math.max(12, objetivo);
}

/** Avanza la IA un paso dt (segundos). */
export function pasoIA(
  e: EstadoIA,
  dtBruto: number,
  pista: Pista,
  stats: EstadisticasVehiculo,
  params: ParametrosIA,
  banda = 1,
): void {
  const dt = limitar(dtBruto, 0, 0.05);
  if (dt <= 0) return;
  const objetivo = velocidadObjetivoIA(e, pista, stats, params, banda);
  if (e.velocidad < objetivo) {
    e.velocidad = Math.min(objetivo, e.velocidad + stats.aceleracion * params.ritmo * 1.15 * dt);
  } else {
    e.velocidad = Math.max(objetivo, e.velocidad - stats.frenada * 0.9 * dt);
  }
  // Cambio suave de carril.
  const dif = e.carril - e.lateral;
  e.lateral += limitar(dif, -2.4 * dt, 2.4 * dt);
  e.progreso += e.velocidad * dt;
}

/** Posición mundial del rival sobre la pista. */
export function posicionIA(e: EstadoIA, pista: Pista): PosicionIA {
  const m = pista.posicionEn(e.progreso);
  return {
    x: m.x + m.rx * e.lateral,
    z: m.z + m.rz * e.lateral,
    yaw: m.yaw,
    velocidad: e.velocidad,
  };
}

/** Banda elástica suave: los rivales aprietan si van por detrás y aflojan si van muy delante. */
export function calcularBandaElastica(distanciaJugador: number, distanciaRival: number): number {
  const dif = distanciaJugador - distanciaRival;
  if (dif > 0) return 1 + limitar(dif / 140, 0, 1) * 0.07;
  return 1 - limitar(-dif / 140, 0, 1) * 0.06;
}
