/**
 * FisicaAuto: modelo arcade de conducción (sin Babylon, testeable en Node).
 * Recibe el estado del vehículo y la entrada del jugador; no devuelve nada, muta el estado.
 * Sensación buscada: coche ágil y predecible; el freno de mano suelta el agarre lateral para derrapar.
 */
import { limitar } from "../core/Formato";

export interface EstadisticasVehiculo {
  velocidadMax: number; // m/s
  aceleracion: number; // m/s²
  frenada: number; // m/s²
  agarre: number; // factor de amortiguación lateral (~0.8-1.1)
  giro: number; // rad/s a baja velocidad
  nitroMultiplicador: number; // multiplicador de velocidad máxima con nitro
}

export interface EntradaConduccion {
  acelerar: number; // 0..1
  frenar: number; // 0..1
  girar: number; // -1 (izquierda) .. 1 (derecha)
  nitro: boolean;
  frenoMano: boolean;
}

export interface EstadoVehiculo {
  x: number;
  z: number;
  yaw: number; // rad; forward = (sin yaw, cos yaw)
  vx: number;
  vz: number;
  velocidad: number; // m/s sobre el eje del vehículo (con signo)
  nitro: number; // 0..1
  derrape: number; // 0..1, velocidad lateral normalizada (para VFX y carga de nitro)
  usandoNitro: boolean;
  caida: number; // segundos restantes de caída/derrape sin control (moto)
  invulnerable: number; // segundos restantes de invulnerabilidad (parpadeo)
}

export interface Superficie {
  agarre: number; // 1 asfalto
  limiteVelocidad: number; // 1 asfalto
  frenada?: number; // multiplicador de eficacia de frenos (1 = seco)
  traccion?: number; // multiplicador de aceleración (1 = seco)
}

export const SUPERFICIE_ASFALTO: Superficie = { agarre: 1, limiteVelocidad: 1 };
export const SUPERFICIE_HIERBA: Superficie = { agarre: 0.55, limiteVelocidad: 0.62 };
/** Asfalto mojado: menos agarre lateral, más inercia en curva y frenada más larga. */
export const SUPERFICIE_MOJADA: Superficie = { agarre: 0.74, limiteVelocidad: 0.98, frenada: 0.66, traccion: 0.86 };
export const DURACION_NITRO = 3.2; // segundos para vaciar el depósito completo

/** Interpola dos superficies (p. ej. asfalto seco → mojado según la lluvia 0..1). */
export function mezclarSuperficie(a: Superficie, b: Superficie, t: number): Superficie {
  const s = limitar(t, 0, 1);
  const frenadaA = a.frenada ?? 1;
  const frenadaB = b.frenada ?? 1;
  const traccionA = a.traccion ?? 1;
  const traccionB = b.traccion ?? 1;
  return {
    agarre: a.agarre + (b.agarre - a.agarre) * s,
    limiteVelocidad: a.limiteVelocidad + (b.limiteVelocidad - a.limiteVelocidad) * s,
    frenada: frenadaA + (frenadaB - frenadaA) * s,
    traccion: traccionA + (traccionB - traccionA) * s,
  };
}

/** Crea el estado inicial de un vehículo detenido. */
export function crearEstadoVehiculo(x: number, z: number, yaw: number): EstadoVehiculo {
  return {
    x,
    z,
    yaw,
    vx: 0,
    vz: 0,
    velocidad: 0,
    nitro: 0.5,
    derrape: 0,
    usandoNitro: false,
    caida: 0,
    invulnerable: 0,
  };
}

/** Entrada vacía (vehículo rodando sin control). */
export function entradaNeutra(): EntradaConduccion {
  return { acelerar: 0, frenar: 0, girar: 0, nitro: false, frenoMano: false };
}

/**
 * Avanza la física un paso dt (segundos). dt se limita a 50 ms para evitar saltos.
 */
export function pasoFisica(
  e: EstadoVehiculo,
  entrada: EntradaConduccion,
  stats: EstadisticasVehiculo,
  dtBruto: number,
  superficie: Superficie = SUPERFICIE_ASFALTO,
): void {
  const dt = limitar(dtBruto, 0, 0.05);
  if (dt <= 0) return;

  const acelerar = limitar(entrada.acelerar, 0, 1);
  const frenar = limitar(entrada.frenar, 0, 1);
  const girar = limitar(entrada.girar, -1, 1);

  // Base ortonormal actual (forward y derecha).
  let fx = Math.sin(e.yaw);
  let fz = Math.cos(e.yaw);
  let rx = Math.cos(e.yaw);
  let rz = -Math.sin(e.yaw);
  let vF = e.vx * fx + e.vz * fz;
  let vL = e.vx * rx + e.vz * rz;

  const maxBase = stats.velocidadMax * superficie.limiteVelocidad;

  // Nitro: gasta mientras se acelera; se recarga conduciendo y derrapando.
  const quiereNitro = entrada.nitro && acelerar > 0.1 && e.nitro > 0.02 && vF > 2;
  if (quiereNitro) {
    e.nitro = Math.max(0, e.nitro - dt / DURACION_NITRO);
  } else if (e.nitro < 1) {
    // Recompensa por derrapar: se recarga antes cuanto más se desliza el eje trasero.
    e.nitro = Math.min(1, e.nitro + (0.04 + 0.14 * e.derrape * superficie.agarre) * dt);
  }
  e.usandoNitro = quiereNitro;
  const maxV = maxBase * (quiereNitro ? stats.nitroMultiplicador : 1);
  const eficaciaFreno = superficie.frenada ?? 1;
  const eficaciaTraccion = superficie.traccion ?? 1;

  // Motor: la fuerza cae a medida que se acerca a la velocidad máxima.
  if (acelerar > 0) {
    if (vF < -0.5) {
      vF = Math.min(0, vF + stats.frenada * eficaciaFreno * acelerar * dt);
    } else {
      const margen = Math.max(0, 1 - vF / maxV);
      vF += stats.aceleracion * (quiereNitro ? 1.65 : 1) * eficaciaTraccion * acelerar * margen * dt;
    }
  }

  // Frenos y marcha atrás.
  if (frenar > 0) {
    if (vF > 0.6) {
      vF = Math.max(0, vF - stats.frenada * eficaciaFreno * frenar * dt);
    } else {
      vF = Math.max(-maxBase * 0.25, vF - stats.aceleracion * 0.55 * eficaciaTraccion * frenar * dt);
    }
  }

  // Freno de mano: reduce algo la velocidad y suelta el eje trasero.
  if (entrada.frenoMano) {
    vF *= Math.exp(-0.35 * dt);
  }

  // Resistencia al rodar cuando no se pisa ningún pedal.
  if (acelerar <= 0 && frenar <= 0) {
    vF *= Math.exp(-0.3 * dt);
  }

  // Al soltar el nitro (o salir del asfalto) la velocidad vuelve al máximo base.
  if (!quiereNitro && Math.abs(vF) > maxBase) {
    vF -= Math.sign(vF) * (Math.abs(vF) - maxBase) * Math.min(1, 2.2 * dt);
  }

  // Recomponer el vector velocidad con la orientación actual.
  e.vx = fx * vF + rx * vL;
  e.vz = fz * vF + rz * vL;

  // Girar el chasis: la tasa baja con la velocidad y se anula si está parado sin pedal.
  // Con el acelerador pisado se mantiene algo de giro a baja velocidad para poder salir
  // si el coche quedó apoyado de morro contra el muro blando.
  const velGiro = Math.abs(vF) > 1 ? Math.abs(vF) : acelerar > 0.1 && frenar < 0.1 ? 2.4 : Math.abs(vF);
  const velRef = Math.min(1, velGiro / 7);
  const altaVel = Math.min(1, Math.abs(vF) / stats.velocidadMax);
  const signo = vF >= 0 ? 1 : -1;
  const tasa = girar * stats.giro * velRef * (1 - 0.42 * altaVel) * (entrada.frenoMano ? 1.22 : 1) * signo;
  e.yaw += tasa * dt;

  // Nueva base: el agarre lateral amortigua el deslizamiento.
  fx = Math.sin(e.yaw);
  fz = Math.cos(e.yaw);
  rx = Math.cos(e.yaw);
  rz = -Math.sin(e.yaw);
  const vF2 = e.vx * fx + e.vz * fz;
  let vL2 = e.vx * rx + e.vz * rz;
  // Con agarre normal el coche sigue el rumbo con un deslizamiento pequeño; con el freno
  // de mano el amortiguamiento cae ~8 veces y el eje trasero se suelta para derrapar.
  const amortiguacion = (entrada.frenoMano ? 1.5 : 12) * stats.agarre * superficie.agarre;
  vL2 *= Math.exp(-amortiguacion * dt);
  e.vx = fx * vF2 + rx * vL2;
  e.vz = fz * vF2 + rz * vL2;

  e.velocidad = vF2;
  e.derrape = limitar(Math.abs(vL2) / 5.5, 0, 1);
  e.x += e.vx * dt;
  e.z += e.vz * dt;
}

/**
 * Mantiene el vehículo dentro de un límite lateral blando (muro invisible).
 * Devuelve true si hubo que corregir la posición.
 */
export function contenerEnPista(
  e: EstadoVehiculo,
  lateral: number,
  derechaX: number,
  derechaZ: number,
  limite: number,
): boolean {
  if (Math.abs(lateral) <= limite) return false;
  const signo = Math.sign(lateral);
  const exceso = Math.abs(lateral) - limite;
  // Empujar hacia el centro de la pista.
  e.x -= derechaX * signo * exceso;
  e.z -= derechaZ * signo * exceso;
  // Anular la velocidad que se dirigía hacia el muro (con un rebote mínimo).
  const velLat = e.vx * derechaX + e.vz * derechaZ;
  if (velLat * signo > 0) {
    e.vx -= derechaX * velLat * 1.15;
    e.vz -= derechaZ * velLat * 1.15;
  }
  return true;
}
