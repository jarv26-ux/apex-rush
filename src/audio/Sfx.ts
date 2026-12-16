/**
 * SFX procedurales por capas: cada receta de audio.json se construye con tonos
 * (osciladores con glide, arpegio, parciales FM y vibrato) y ráfagas de ruido filtrado,
 * todos con envolventes percusivas suaves. Los nodos se crean por disparo y se
 * desconectan solos al terminar (sin nodos persistentes ni polling).
 */
import type { CapaRuido, CapaTono, RecetaSfx, SfxId } from "./ConfigAudio";
import { envolvente } from "./Utilidades";

type BusSfx = "sfx" | "ui";

export class Sfx {
  constructor(
    private readonly ctx: AudioContext,
    private readonly ruido: AudioBuffer,
    private readonly salidas: Record<BusSfx, AudioNode>,
    private readonly recetas: Record<SfxId, RecetaSfx>,
  ) {}

  /** Dispara una receta completa: cada capa programa sus nodos y los limpia al acabar. */
  reproducir(id: SfxId): void {
    const receta = this.recetas[id];
    if (!receta) return;
    const t = this.ctx.currentTime + 0.004;
    const destino = this.salidas[receta.bus];
    for (const capa of receta.capas) {
      const t0 = t + (capa.retraso ?? 0);
      if (capa.tipo === "tono") this.tocarTono(capa, t0, destino, receta.ganancia);
      else this.tocarRuido(capa, t0, destino, receta.ganancia);
    }
  }

  /** Capa de tono: una voz por nota (arpegio) o una sola voz con `frecuencia`. */
  private tocarTono(capa: CapaTono, t0: number, destino: AudioNode, volumen: number): void {
    if (capa.notas && capa.notas.length > 0) {
      const paso = capa.paso ?? 0;
      capa.notas.forEach((frecuencia, i) => this.voz(capa, frecuencia, t0 + i * paso, destino, volumen));
      return;
    }
    this.voz(capa, capa.frecuencia, t0, destino, volumen);
  }

  /** Voz de tono: oscilador + envolvente, con filtro, FM y vibrato opcionales. */
  private voz(capa: CapaTono, frecuencia: number, t0: number, destino: AudioNode, volumen: number): void {
    const ctx = this.ctx;
    const nodos: AudioNode[] = [];
    const gain = ctx.createGain();
    nodos.push(gain);
    const fin = envolvente(gain.gain, t0, capa.ataque, capa.caida, capa.ganancia * volumen) + 0.02;
    let salida: AudioNode = gain;
    if (capa.filtro) {
      const filtro = ctx.createBiquadFilter();
      filtro.type = capa.filtro.tipo;
      filtro.frequency.value = capa.filtro.frecuencia;
      filtro.Q.value = capa.filtro.q;
      gain.connect(filtro);
      salida = filtro;
      nodos.push(filtro);
    }
    salida.connect(destino);

    const base = Math.max(frecuencia, 1);
    const osc = ctx.createOscillator();
    osc.type = capa.onda;
    osc.frequency.setValueAtTime(base, t0);
    if (capa.frecuenciaFinal !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(capa.frecuenciaFinal, 1), fin - 0.02);
    }
    osc.connect(gain);
    nodos.push(osc);

    // FM de campana: modulador seno que decae (índice alto al ataque = metal/chime).
    if (capa.fm) {
      const mod = ctx.createOscillator();
      mod.type = "sine";
      mod.frequency.setValueAtTime(base * capa.fm.ratio, t0);
      const modGain = ctx.createGain();
      modGain.gain.setValueAtTime(base * capa.fm.indice, t0);
      modGain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(capa.fm.caida, 0.001));
      mod.connect(modGain);
      modGain.connect(osc.frequency);
      mod.start(t0);
      mod.stop(fin);
      nodos.push(mod, modGain);
    }

    // Vibrato: LFO seno cuya profundidad entra tras `retraso` y `rampa` segundos.
    if (capa.vibrato) {
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(capa.vibrato.frecuencia, t0);
      const prof = ctx.createGain();
      const tVib = t0 + capa.vibrato.retraso;
      prof.gain.setValueAtTime(0, t0);
      prof.gain.setValueAtTime(0, tVib);
      prof.gain.linearRampToValueAtTime(capa.vibrato.profundidad, tVib + Math.max(capa.vibrato.rampa, 0.001));
      lfo.connect(prof);
      prof.connect(osc.frequency);
      lfo.start(t0);
      lfo.stop(fin);
      nodos.push(lfo, prof);
    }

    osc.start(t0);
    osc.stop(fin);
    osc.onended = () => {
      for (const nodo of nodos) nodo.disconnect();
    };
  }

  /** Capa de ruido: búfer compartido en bucle → filtro (con barrido opcional) → envolvente. */
  private tocarRuido(capa: CapaRuido, t0: number, destino: AudioNode, volumen: number): void {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.ruido;
    src.loop = true;
    const filtro = ctx.createBiquadFilter();
    filtro.type = capa.filtro;
    filtro.Q.value = capa.q;
    filtro.frequency.setValueAtTime(Math.max(capa.frecuencia, 1), t0);
    const gain = ctx.createGain();
    const finEnv = envolvente(gain.gain, t0, capa.ataque, capa.caida, capa.ganancia * volumen);
    if (capa.frecuenciaFinal !== undefined) {
      filtro.frequency.exponentialRampToValueAtTime(Math.max(capa.frecuenciaFinal, 1), finEnv);
    }
    src.connect(filtro);
    filtro.connect(gain);
    gain.connect(destino);
    // Arranque en un punto aleatorio del búfer para que dos disparos no sean idénticos.
    src.start(t0, Math.random() * this.ruido.duration);
    src.stop(finEnv + 0.02);
    src.onended = () => {
      src.disconnect();
      filtro.disconnect();
      gain.disconnect();
    };
  }
}
