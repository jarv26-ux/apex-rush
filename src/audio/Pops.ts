/**
 * Pop de escape: el "petardeo" corto que suena al soltar el acelerador con el motor
 * revolucionado. Es una ráfaga de ruido por paso banda con envolvente rápida; los
 * nodos se crean solo al disparar y se desconectan solos al terminar.
 */
import type { ConfigMotor } from "./ConfigAudio";
import { envolvente } from "./Utilidades";

/** Dispara un pop en el instante `t`; `r` (revoluciones) decide el tono del filtro. */
export function dispararPop(
  ctx: AudioContext,
  ruido: AudioBuffer,
  destino: AudioNode,
  pop: ConfigMotor["pop"],
  r: number,
  t: number,
): void {
  const fuente = ctx.createBufferSource();
  fuente.buffer = ruido;
  fuente.loop = true;
  const filtro = ctx.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.Q.value = pop.q;
  filtro.frequency.setValueAtTime(pop.frecuencia + r * pop.recorrido, t);
  const ganancia = ctx.createGain();
  // Variación aleatoria del pico para que dos pops seguidos no suenen idénticos.
  const variacion = 1 - pop.variacion + Math.random() * pop.variacion * 2;
  const fin = envolvente(ganancia.gain, t, pop.ataque, pop.caida, pop.ganancia * variacion) + 0.02;
  fuente.connect(filtro);
  filtro.connect(ganancia);
  ganancia.connect(destino);
  fuente.start(t, Math.random() * ruido.duration);
  fuente.stop(fin);
  fuente.onended = () => {
    fuente.disconnect();
    filtro.disconnect();
    ganancia.disconnect();
  };
}
