/**
 * Chirrido de neumáticos continuo (derrape): ruido filtrado por paso banda resonante
 * + silbido oscilante con vibrato, sumados en un mismo bus. La ganancia y el tono
 * siguen la intensidad del derrape y la velocidad normalizada. Los nodos se crean
 * una sola vez (al primer uso) y se reutilizan; actualizar solo programa AudioParams.
 */
import { limitar } from "../core/Formato";
import type { ConfigDerrape } from "./ConfigAudio";

interface NodosDerrape {
  salida: GainNode;
  filtroRuido: BiquadFilterNode;
  osc: OscillatorNode;
  filtroSilbido: BiquadFilterNode;
  lfo: OscillatorNode;
  profGain: GainNode;
}

export class Derrape {
  private nodos: NodosDerrape | null = null;

  constructor(
    private readonly ctx: AudioContext,
    private readonly ruido: AudioBuffer,
    private readonly destino: AudioNode,
    private readonly cfg: ConfigDerrape,
  ) {}

  /** Intensidad 0..1 del derrape y velocidad 0..1 (relativa a la velocidad máxima). */
  actualizar(intensidad: number, velocidad: number): void {
    const i = limitar(intensidad, 0, 1);
    const v = limitar(velocidad, 0, 1);
    const activo = i > this.cfg.umbral;
    if (!this.nodos) {
      if (!activo) return; // no se crean nodos hasta que el coche derrapa de verdad
      this.nodos = this.crear();
    }
    const n = this.nodos;
    const c = this.cfg;
    const t = this.ctx.currentTime;
    const pico = activo ? c.ganancia * i * (c.velocidadMinima + (1 - c.velocidadMinima) * v) : 0;
    n.salida.gain.setTargetAtTime(pico, t, activo ? c.rampa : c.rampaApagado);
    const fSilbido = c.frecuenciaSilbido + v * c.recorridoSilbido;
    n.filtroRuido.frequency.setTargetAtTime(c.frecuenciaRuido + v * c.recorridoRuido, t, c.rampa);
    n.osc.frequency.setTargetAtTime(fSilbido, t, c.rampa);
    n.filtroSilbido.frequency.setTargetAtTime(fSilbido, t, c.rampa);
    n.lfo.frequency.setTargetAtTime(c.vibratoBase + v * c.vibratoRecorrido, t, c.rampa);
  }

  /** Apaga el chirrido con una caída corta (pausa, meta o menú). */
  detener(): void {
    if (this.nodos) this.nodos.salida.gain.setTargetAtTime(0, this.ctx.currentTime, this.cfg.rampaApagado);
  }

  private crear(): NodosDerrape {
    const ctx = this.ctx;
    const c = this.cfg;
    const salida = ctx.createGain();
    salida.gain.value = 0;
    salida.connect(this.destino);

    // Ruido: búfer compartido en bucle → paso banda resonante (rugido de goma).
    const ruido = ctx.createBufferSource();
    ruido.buffer = this.ruido;
    ruido.loop = true;
    const filtroRuido = ctx.createBiquadFilter();
    filtroRuido.type = "bandpass";
    filtroRuido.Q.value = c.qRuido;
    filtroRuido.frequency.value = c.frecuenciaRuido;
    const gananciaRuido = ctx.createGain();
    gananciaRuido.gain.value = c.gananciaRuido;
    ruido.connect(filtroRuido);
    filtroRuido.connect(gananciaRuido);
    gananciaRuido.connect(salida);
    ruido.start(0, Math.random() * this.ruido.duration);

    // Silbido: sierra → paso banda estrecho centrado en su fundamental.
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = c.frecuenciaSilbido;
    const filtroSilbido = ctx.createBiquadFilter();
    filtroSilbido.type = "bandpass";
    filtroSilbido.Q.value = c.qSilbido;
    filtroSilbido.frequency.value = c.frecuenciaSilbido;
    const gananciaSilbido = ctx.createGain();
    gananciaSilbido.gain.value = c.gananciaSilbido;
    osc.connect(filtroSilbido);
    filtroSilbido.connect(gananciaSilbido);
    gananciaSilbido.connect(salida);
    osc.start();

    // Vibrato: hace "llorar" el chirrido como una goma que vibra.
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = c.vibratoBase;
    const profGain = ctx.createGain();
    profGain.gain.value = c.vibratoProfundidad;
    lfo.connect(profGain);
    profGain.connect(osc.frequency);
    lfo.start();

    return { salida, filtroRuido, osc, filtroSilbido, lfo, profGain };
  }

  dispose(): void {
    const n = this.nodos;
    if (!n) return;
    for (const fuente of [n.osc, n.lfo]) {
      try {
        fuente.stop();
      } catch {
        // la fuente ya estaba detenida
      }
      fuente.disconnect();
    }
    n.salida.disconnect();
    n.filtroRuido.disconnect();
    n.filtroSilbido.disconnect();
    n.profGain.disconnect();
    this.nodos = null;
  }
}
