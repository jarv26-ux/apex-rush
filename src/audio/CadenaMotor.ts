/**
 * Grafo fijo del motor: lo que se crea una sola vez (banco de osciladores desafinados,
 * ruido de escape, saturación, filtro, AM de combustión y turbo). Motor.ts solo programa
 * sus AudioParams; aquí no hay estado ni actualizaciones por frame.
 */
import type { ConfigMotor } from "./ConfigAudio";
import { gananciaCapa } from "./PerfilMotor";
import type { ValoresPerfil } from "./PerfilMotor";
import { crearCurvaDistorsion } from "./Utilidades";

export interface CapaOsc {
  osc: OscillatorNode;
  ganancia: GainNode;
  multiplicador: number;
}

/** Nodos persistentes del motor que Motor.ts programa en cada actualización. */
export interface CadenaMotor {
  capas: CapaOsc[];
  fuentes: AudioScheduledSourceNode[];
  lfo: OscillatorNode;
  lfoProfundidad: GainNode;
  filtro: BiquadFilterNode;
  escapeFiltro: BiquadFilterNode;
  escapeGanancia: GainNode;
  turboOsc: OscillatorNode;
  turboGanancia: GainNode;
  salida: GainNode;
}

/** Construye y conecta toda la cadena del motor; `destino` es el bus de motor. */
export function crearCadenaMotor(
  ctx: AudioContext,
  destino: AudioNode,
  cfg: ConfigMotor,
  p: ValoresPerfil,
  ruido: AudioBuffer,
): CadenaMotor {
  const fuentes: AudioScheduledSourceNode[] = [];
  const capas: CapaOsc[] = [];

  // 1) Salida del motor: ganancia global que sigue revoluciones y carga.
  const salida = ctx.createGain();
  salida.gain.value = 0;
  salida.connect(destino);

  // 2) Suma de fuentes → preGanancia → mezcla de señal seca + saturada.
  const suma = ctx.createGain();
  const pre = ctx.createGain();
  pre.gain.value = cfg.preGanancia;
  const shaper = ctx.createWaveShaper();
  shaper.curve = crearCurvaDistorsion(cfg.distorsion.curva, cfg.distorsion.sesgo);
  shaper.oversample = cfg.distorsion.sobremuestreo;
  const seco = ctx.createGain();
  seco.gain.value = 1 - cfg.distorsion.mezcla;
  const mojado = ctx.createGain();
  mojado.gain.value = cfg.distorsion.mezcla;
  const mezcla = ctx.createGain();
  suma.connect(pre);
  pre.connect(seco);
  pre.connect(shaper);
  shaper.connect(mojado);
  seco.connect(mezcla);
  mojado.connect(mezcla);

  // 3) Filtro principal → parpadeo de combustión (AM) → salida.
  const filtro = ctx.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.Q.value = cfg.filtro.q;
  filtro.frequency.value = p.filtroBase;
  const parpadeo = ctx.createGain();
  parpadeo.gain.value = 1 - cfg.combustion.profundidad;
  mezcla.connect(filtro);
  filtro.connect(parpadeo);
  parpadeo.connect(salida);

  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = p.frecuenciaBase * cfg.combustion.multiplicador;
  const lfoProfundidad = ctx.createGain();
  lfoProfundidad.gain.value = cfg.combustion.profundidad;
  lfo.connect(lfoProfundidad);
  lfoProfundidad.connect(parpadeo.gain);
  lfo.start();
  fuentes.push(lfo);

  // 4) Banco de osciladores desafinados a múltiplos de la frecuencia de encendido.
  for (const capa of cfg.capas) {
    const osc = ctx.createOscillator();
    osc.type = capa.onda;
    osc.frequency.value = p.frecuenciaBase * capa.multiplicador;
    osc.detune.value = capa.desafinado;
    const ganancia = ctx.createGain();
    ganancia.gain.value = gananciaCapa(capa, p);
    osc.connect(ganancia);
    ganancia.connect(suma);
    osc.start();
    fuentes.push(osc);
    capas.push({ osc, ganancia, multiplicador: capa.multiplicador });
  }

  // 5) Ruido de escape filtrado (búfer de ruido compartido, en bucle).
  const escape = ctx.createBufferSource();
  escape.buffer = ruido;
  escape.loop = true;
  const escapeFiltro = ctx.createBiquadFilter();
  escapeFiltro.type = "bandpass";
  escapeFiltro.Q.value = cfg.escape.q;
  escapeFiltro.frequency.value = cfg.escape.base;
  const escapeGanancia = ctx.createGain();
  escapeGanancia.gain.value = cfg.escape.ganancia * p.rumor;
  escape.connect(escapeFiltro);
  escapeFiltro.connect(escapeGanancia);
  escapeGanancia.connect(suma);
  escape.start(0, Math.random() * ruido.duration);
  fuentes.push(escape);

  // 6) Silbido de turbo (sigue revoluciones y carga; su peso depende del perfil).
  const turboOsc = ctx.createOscillator();
  turboOsc.type = "sine";
  turboOsc.frequency.value = cfg.turbo.base;
  const turboGanancia = ctx.createGain();
  turboGanancia.gain.value = 0;
  turboOsc.connect(turboGanancia);
  turboGanancia.connect(salida);
  turboOsc.start();
  fuentes.push(turboOsc);

  return {
    capas,
    fuentes,
    lfo,
    lfoProfundidad,
    filtro,
    escapeFiltro,
    escapeGanancia,
    turboOsc,
    turboGanancia,
    salida,
  };
}
