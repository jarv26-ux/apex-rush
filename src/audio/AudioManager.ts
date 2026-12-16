/**
 * AudioManager: fachada de audio 100 % procedural con WebAudio (sin archivos externos).
 * Crea el grafo tras el gesto del usuario: buses (motor, SFX, UI, derrape) → compresor
 * limitador → máster → salida. La síntesis vive en Motor, Sfx y Derrape, que leen sus
 * parámetros de src/data/audio.json a través de Catalogo.
 * El navegador exige un gesto: Game llama a desbloquear() en el primer pointerdown/keydown.
 */
import { limitar } from "../core/Formato";
import { AUDIO } from "../systems/Catalogo";
import type { BusAudio, SfxId } from "./ConfigAudio";
import { Derrape } from "./Derrape";
import { Motor } from "./Motor";
import { Sfx } from "./Sfx";
import { crearRuido } from "./Utilidades";

export type { SfxId } from "./ConfigAudio";

export class AudioManager {
  private ctx: AudioContext | null = null;
  private buses: Partial<Record<BusAudio, GainNode>> = {};
  private multiplicadores: Record<BusAudio, number> = { master: 1, motor: 1, sfx: 1, ui: 1, derrape: 1 };
  private motor: Motor | null = null;
  private sfxSynth: Sfx | null = null;
  private derrape: Derrape | null = null;
  private motorActivo = false;
  private silenciadoFlag: boolean;
  private perfil = "";

  constructor(silenciado = false) {
    this.silenciadoFlag = silenciado;
  }

  /** Crea el grafo de audio tras el primer gesto del usuario. Idempotente. */
  desbloquear(): void {
    if (this.ctx) {
      this.reanudar();
      return;
    }
    if (typeof window === "undefined" || typeof window.AudioContext === "undefined") return;
    try {
      const ctx = new window.AudioContext();
      const cfg = AUDIO;

      // Cadena máster: buses → compresor/limitador → ganancia máster → salida.
      const compresor = ctx.createDynamicsCompressor();
      compresor.threshold.value = cfg.compresor.umbral;
      compresor.knee.value = cfg.compresor.rodilla;
      compresor.ratio.value = cfg.compresor.ratio;
      compresor.attack.value = cfg.compresor.ataque;
      compresor.release.value = cfg.compresor.liberacion;
      const master = ctx.createGain();
      master.gain.value = this.silenciadoFlag ? 0 : cfg.buses.master * this.multiplicadores.master;
      compresor.connect(master);
      master.connect(ctx.destination);

      const crearBus = (nombre: Exclude<BusAudio, "master">): GainNode => {
        const nodo = ctx.createGain();
        nodo.gain.value = cfg.buses[nombre] * this.multiplicadores[nombre];
        nodo.connect(compresor);
        return nodo;
      };
      const buses = {
        master,
        motor: crearBus("motor"),
        sfx: crearBus("sfx"),
        ui: crearBus("ui"),
        derrape: crearBus("derrape"),
      };

      const ruido = crearRuido(ctx, cfg.ruidoDuracion);
      this.ctx = ctx;
      this.buses = buses;
      this.motor = new Motor(ctx, buses.motor, cfg.motor, ruido, this.perfil);
      this.sfxSynth = new Sfx(ctx, ruido, { sfx: buses.sfx, ui: buses.ui }, cfg.sfx);
      this.derrape = new Derrape(ctx, ruido, buses.derrape, cfg.derrape);
      if (this.motorActivo) this.motor.iniciar();
      this.reanudar();
    } catch {
      // Si el navegador bloquea WebAudio o falla al crear nodos, el juego sigue sin sonido.
      this.ctx = null;
      this.buses = {};
      this.motor = null;
      this.sfxSynth = null;
      this.derrape = null;
    }
  }

  /** Reanuda el contexto si el navegador lo suspendió (política de autoplay, iOS/Safari). */
  private reanudar(): void {
    const ctx = this.ctx;
    if (ctx && ctx.state === "suspended") void ctx.resume().catch(() => undefined);
  }

  get listo(): boolean {
    return this.ctx !== null;
  }

  get silenciado(): boolean {
    return this.silenciadoFlag;
  }

  set silenciado(valor: boolean) {
    this.silenciadoFlag = valor;
    this.aplicarVolumen("master");
  }

  /** Ajusta un bus (0..1) como multiplicador del volumen base de audio.json. */
  setVolumen(bus: BusAudio, valor: number): void {
    this.multiplicadores[bus] = limitar(valor, 0, 1);
    this.aplicarVolumen(bus);
  }

  private aplicarVolumen(bus: BusAudio): void {
    const nodo = this.buses[bus];
    if (!this.ctx || !nodo) return;
    const base = AUDIO.buses[bus] * this.multiplicadores[bus];
    const objetivo = bus === "master" && this.silenciadoFlag ? 0 : base;
    nodo.gain.setTargetAtTime(objetivo, this.ctx.currentTime, 0.04);
  }

  /** Elige el perfil de motor del vehículo (id de categoría). Opcional. */
  seleccionarPerfil(perfilId: string): void {
    if (perfilId === this.perfil) return;
    this.perfil = perfilId;
    this.motor?.aplicarPerfil(perfilId);
  }

  /** Arranca el rugido del motor (llamar al entrar en carrera). */
  iniciarMotor(): void {
    this.motorActivo = true;
    this.reanudar();
    this.motor?.iniciar();
  }

  /** Silencia el motor y el derrape (pausa, meta o menú). */
  detenerMotor(): void {
    this.motorActivo = false;
    this.motor?.detener();
    this.derrape?.detener();
  }

  /** Actualiza el motor: revoluciones 0..1.2 y carga (acelerador) 0..1. */
  actualizarMotor(revoluciones: number, carga: number): void {
    this.reanudar();
    this.motor?.actualizar(revoluciones, carga);
  }

  /** Actualiza el chirrido de neumáticos: intensidad 0..1 y velocidad 0..1. */
  actualizarDerrape(intensidad: number, velocidad: number): void {
    this.reanudar();
    this.derrape?.actualizar(intensidad, velocidad);
  }

  /** Reproduce un efecto de sonido sintetizado por capas. */
  sfx(id: SfxId): void {
    if (!this.ctx || !this.sfxSynth) return;
    this.reanudar();
    this.sfxSynth.reproducir(id);
  }

  /** Libera el contexto de audio y todos los nodos persistentes. */
  dispose(): void {
    this.motor?.dispose();
    this.derrape?.dispose();
    try {
      void this.ctx?.close();
    } catch {
      // ignorar errores al cerrar
    }
    this.ctx = null;
    this.buses = {};
    this.motor = null;
    this.sfxSynth = null;
    this.derrape = null;
    this.motorActivo = false;
  }
}
