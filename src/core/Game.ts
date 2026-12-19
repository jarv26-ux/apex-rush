/**
 * Game: dueño del Engine, del audio, del guardado y de la escena activa (menú o carrera).
 * Las escenas piden los cambios a través de ServiciosJuego; el cambio se aplica en un
 * microtask para no destruir la escena actual dentro de su propio manejador de eventos.
 */
import { Engine, Scene } from "@babylonjs/core";
import { AudioManager } from "../audio/AudioManager";
import configJson from "../data/config.json";
import { MenuScene } from "../scenes/MenuScene";
import { RaceScene } from "../scenes/RaceScene";
import { MenuSalas } from "../online/MenuSalas";
import type { SalaActiva } from "../online/Salas";
import { Entrada } from "./Entrada";
import { Guardado } from "./Guardado";
import type { ServiciosJuego } from "./Servicios";

type Controlador = MenuScene | RaceScene;

export class Game {
  readonly engine: Engine;
  readonly guardado: Guardado;
  readonly audio: AudioManager;
  private readonly canvas: HTMLCanvasElement;
  private readonly entrada: Entrada;
  private readonly servicios: ServiciosJuego;
  private readonly esMovil: boolean;
  private controlador: Controlador | null = null;
  private menuSalas: MenuSalas | null = null;
  private carreraOnline: SalaActiva | null = null;
  private categoriaActual = "lamborghini";
  private modoActual = "carrera";
  private destruido = false;

  private readonly alRedimensionar = (): void => {
    this.engine.resize();
    this.ajustarResolucion();
  };

  private readonly alDesbloquear = (): void => {
    this.audio.desbloquear();
  };

  constructor(private readonly contenedor: HTMLElement) {
    // Babylon necesita un canvas real: se crea y se cuelga del contenedor.
    this.canvas = document.createElement("canvas");
    this.contenedor.appendChild(this.canvas);

    this.engine = new Engine(this.canvas, true, {
      preserveDrawingBuffer: false,
      stencil: true,
      adaptToDeviceRatio: true,
    });
    this.esMovil = this.detectarMovil();
    this.ajustarResolucion();

    this.guardado = new Guardado(configJson.guardado.clave, configJson.guardado.version);
    this.audio = new AudioManager(this.guardado.silenciado);
    this.entrada = new Entrada(window);

    this.servicios = {
      engine: this.engine,
      guardado: this.guardado,
      audio: this.audio,
      entrada: this.entrada,
      esMovil: this.esMovil,
      alCambiarCategoria: (categoriaId) => {
        this.categoriaActual = categoriaId;
      },
      iniciarCarrera: (categoriaId, modoId = "carrera") => {
        this.categoriaActual = categoriaId;
        this.modoActual = modoId;
        this.programar(() => this.montarCarrera(categoriaId, modoId));
      },
      volverAlMenu: () => {
        this.programar(() => this.montarMenu());
      },
    };

    window.addEventListener("resize", this.alRedimensionar);
    // El audio solo puede crearse tras un gesto del usuario; se desbloquea en captura,
    // antes de que la interfaz procese el clic.
    window.addEventListener("pointerdown", this.alDesbloquear, true);
    window.addEventListener("keydown", this.alDesbloquear, true);

    this.montarMenu();
  }

  /** ¿Dispositivo móvil? (para límites de resolución y calidad por defecto). */
  private detectarMovil(): boolean {
    const ua = typeof navigator === "undefined" ? "" : navigator.userAgent || "";
    const movil = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
    const tableta = /Macintosh/i.test(ua) && (typeof navigator !== "undefined" ? navigator.maxTouchPoints ?? 0 : 0) > 1;
    return movil || tableta;
  }

  /** Límite de resolución (hardware scaling) según configuración y densidad de pantalla. */
  private ajustarResolucion(): void {
    const maxRatio = this.esMovil ? configJson.escalaRenderMovil : configJson.escalaRenderEscritorio;
    const ratio = Math.min((typeof window !== "undefined" ? window.devicePixelRatio : 1) || 1, maxRatio);
    this.engine.setHardwareScalingLevel(1 / ratio);
  }

  private programar(accion: () => void): void {
    queueMicrotask(() => {
      if (this.destruido) return;
      accion();
    });
  }

  private liberarEscena(): void {
    this.menuSalas?.dispose();
    this.menuSalas = null;
    this.carreraOnline?.salir();
    this.carreraOnline = null;
    const anterior = this.controlador;
    this.controlador = null;
    anterior?.dispose();
  }

  private montarMenu(): void {
    this.liberarEscena();
    this.controlador = new MenuScene(this.servicios, this.categoriaActual, this.modoActual);
    this.menuSalas = new MenuSalas(this.contenedor, () => this.categoriaActual, sala => {
      this.programar(() => this.montarCarrera(sala.propia?.vehiculo ?? this.categoriaActual, "carrera", sala));
    });
  }

  private montarCarrera(categoriaId: string, modoId: string, sala?: SalaActiva): void {
    this.liberarEscena();
    this.carreraOnline = sala ?? null;
    this.controlador = new RaceScene(this.servicios, categoriaId, modoId, sala);
  }

  /** Escena actualmente montada (útil para depuración). */
  get escena(): Scene | null {
    return this.controlador?.scene ?? null;
  }

  /** Arranca el bucle de render. */
  start(): void {
    this.engine.runRenderLoop(() => {
      this.controlador?.scene.render();
    });
  }

  /** Libera todos los recursos (escena, audio, entrada y motor). */
  dispose(): void {
    if (this.destruido) return;
    this.destruido = true;
    this.engine.stopRenderLoop();
    window.removeEventListener("resize", this.alRedimensionar);
    window.removeEventListener("pointerdown", this.alDesbloquear, true);
    window.removeEventListener("keydown", this.alDesbloquear, true);
    this.liberarEscena();
    this.entrada.dispose();
    this.audio.dispose();
    this.engine.dispose();
    this.canvas.remove();
  }
}
