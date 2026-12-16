/**
 * AudioManager: sonido 100 % procedural con WebAudio (sin archivos externos).
 * - Motor: dos osciladores (sierra + subcuadrada) filtrados por paso bajo; el tono sigue las revoluciones.
 * - SFX: clics, cuenta atrás, salida, vuelta rápida, meta y nitro.
 * El navegador exige un gesto del usuario: desbloquear() se llama en el primer pointerdown/keydown.
 */
import { limitar } from "../core/Formato";

export type SfxId = "click" | "cuenta" | "salida" | "vuelta" | "meta" | "nitro" | "choque";

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private motorGain: GainNode | null = null;
  private motorFiltro: BiquadFilterNode | null = null;
  private motorOsc: OscillatorNode | null = null;
  private motorSub: OscillatorNode | null = null;
  private motorActivo = false;
  private silenciadoFlag: boolean;

  constructor(silenciado = false) {
    this.silenciadoFlag = silenciado;
  }

  /** Crea el contexto de audio tras el primer gesto del usuario. Idempotente. */
  desbloquear(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    if (typeof window === "undefined" || typeof window.AudioContext === "undefined") return;
    try {
      const ctx = new window.AudioContext();
      const master = ctx.createGain();
      master.gain.value = this.silenciadoFlag ? 0 : 0.55;
      master.connect(ctx.destination);

      const filtro = ctx.createBiquadFilter();
      filtro.type = "lowpass";
      filtro.frequency.value = 420;
      filtro.Q.value = 2.4;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = 60;
      const sub = ctx.createOscillator();
      sub.type = "square";
      sub.frequency.value = 30;
      const gainSub = ctx.createGain();
      gainSub.gain.value = 0.45;

      osc.connect(filtro);
      sub.connect(gainSub);
      gainSub.connect(filtro);
      filtro.connect(gain);
      gain.connect(master);
      osc.start();
      sub.start();

      this.ctx = ctx;
      this.master = master;
      this.motorGain = gain;
      this.motorFiltro = filtro;
      this.motorOsc = osc;
      this.motorSub = sub;
      if (this.motorActivo) gain.gain.setTargetAtTime(0.085, ctx.currentTime, 0.2);
    } catch {
      this.ctx = null;
    }
  }

  get listo(): boolean {
    return this.ctx !== null;
  }

  get silenciado(): boolean {
    return this.silenciadoFlag;
  }

  set silenciado(valor: boolean) {
    this.silenciadoFlag = valor;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(valor ? 0 : 0.55, this.ctx.currentTime, 0.04);
    }
  }

  /** Arranca el rugido del motor (llamar al entrar en carrera). */
  iniciarMotor(): void {
    this.motorActivo = true;
    if (this.ctx && this.motorGain) {
      this.motorGain.gain.setTargetAtTime(0.085, this.ctx.currentTime, 0.25);
    }
  }

  /** Silencia el motor (pausa, meta o menú). */
  detenerMotor(): void {
    this.motorActivo = false;
    if (this.ctx && this.motorGain) {
      this.motorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    }
  }

  /** Actualiza el tono del motor: revoluciones 0..1.2 y carga (acelerador) 0..1. */
  actualizarMotor(revoluciones: number, carga: number): void {
    if (!this.ctx || !this.motorOsc || !this.motorSub || !this.motorFiltro) return;
    const r = limitar(revoluciones, 0, 1.2);
    const t = this.ctx.currentTime;
    this.motorOsc.frequency.setTargetAtTime(52 + r * 165, t, 0.05);
    this.motorSub.frequency.setTargetAtTime(26 + r * 82, t, 0.05);
    this.motorFiltro.frequency.setTargetAtTime(320 + r * 1500 + carga * 520, t, 0.06);
    if (this.motorGain && this.motorActivo) {
      this.motorGain.gain.setTargetAtTime(0.055 + carga * 0.045 + r * 0.03, t, 0.08);
    }
  }

  /** Reproduce un efecto de sonido sintetizado. */
  sfx(id: SfxId): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.master);

    if (id === "click") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.exponentialRampToValueAtTime(440, t + 0.07);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.start(t);
      osc.stop(t + 0.1);
    } else if (id === "cuenta") {
      osc.type = "square";
      osc.frequency.setValueAtTime(440, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.start(t);
      osc.stop(t + 0.2);
    } else if (id === "salida") {
      osc.type = "square";
      osc.frequency.setValueAtTime(880, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.start(t);
      osc.stop(t + 0.6);
    } else if (id === "vuelta") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.setValueAtTime(780, t + 0.1);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.start(t);
      osc.stop(t + 0.34);
    } else if (id === "meta") {
      osc.type = "triangle";
      const notas = [523, 659, 784, 1046];
      notas.forEach((f, i) => {
        osc.frequency.setValueAtTime(f, t + i * 0.12);
      });
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.setValueAtTime(0.16, t + 0.36);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      osc.start(t);
      osc.stop(t + 0.64);
    } else if (id === "nitro") {
      // nitro: barrido ascendente
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(980, t + 0.4);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.start(t);
      osc.stop(t + 0.47);
    } else {
      // choque: golpe grave y seco
      osc.type = "square";
      osc.frequency.setValueAtTime(130, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.2);
      gain.gain.setValueAtTime(0.26, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.start(t);
      osc.stop(t + 0.26);
    }
  }

  /** Libera el contexto de audio. */
  dispose(): void {
    try {
      void this.ctx?.close();
    } catch {
      // ignorar errores al cerrar
    }
    this.ctx = null;
    this.master = null;
    this.motorGain = null;
    this.motorFiltro = null;
    this.motorOsc = null;
    this.motorSub = null;
  }
}
