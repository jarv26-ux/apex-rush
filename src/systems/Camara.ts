/**
 * CamaraPersecucion: cámara de tercera persona que sigue al vehículo del jugador.
 * Suaviza posición, adapta el FOV con la velocidad y el nitro, y aplica sacudidas breves.
 */
import { FreeCamera, Vector3 } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import { limitar } from "../core/Formato";

export interface FocoCamara {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export class CamaraPersecucion {
  readonly camara: FreeCamera;
  private readonly posicion = new Vector3();
  private readonly objetivo = new Vector3();
  private readonly fovBase: number;
  private fovActual: number;
  private inicializada = false;
  private sacudidaTiempo = 0;
  private sacudidaFuerza = 0;

  constructor(scene: Scene, nombre = "camaraCarrera") {
    this.camara = new FreeCamera(nombre, new Vector3(0, 5, -10), scene);
    this.camara.minZ = 0.3;
    this.camara.maxZ = 2600;
    const motor = scene.getEngine();
    const aspecto = motor.getRenderWidth() / Math.max(1, motor.getRenderHeight());
    // En pantallas estrechas (móvil en vertical) se abre el FOV para no perder campo lateral.
    this.fovBase = aspecto < 1.1 ? 1.02 : 0.86;
    this.fovActual = this.fovBase;
    this.camara.fov = this.fovBase;
    scene.activeCamera = this.camara;
  }

  /** Provoca una sacudida de cámara (impacto, salida de pista, nitro). */
  sacudir(fuerza: number): void {
    this.sacudidaFuerza = Math.max(this.sacudidaFuerza, fuerza);
    this.sacudidaTiempo = Math.max(this.sacudidaTiempo, 0.25);
  }

  /** Fuerza el reposicionamiento instantáneo en la siguiente actualización (reinicios). */
  reiniciar(): void {
    this.inicializada = false;
    this.sacudidaTiempo = 0;
    this.sacudidaFuerza = 0;
  }

  /** Sigue al foco con suavizado; velocidad01 en [0, 1.3] y nitro agranda el FOV. */
  actualizar(
    dt: number,
    foco: FocoCamara,
    velocidad01: number,
    nitro: boolean,
    distancia = 7.4,
    altura = 3.0,
  ): void {
    const dtSeguro = limitar(dt, 0, 0.05);
    const fx = Math.sin(foco.yaw);
    const fz = Math.cos(foco.yaw);
    const vel = limitar(velocidad01, 0, 1.3);
    const dist = distancia + vel * 1.2;
    const alt = altura + vel * 0.35;
    const deseadaX = foco.x - fx * dist;
    const deseadaY = foco.y + alt;
    const deseadaZ = foco.z - fz * dist;

    if (!this.inicializada) {
      this.posicion.set(deseadaX, deseadaY, deseadaZ);
      this.objetivo.set(foco.x + fx * 6.5, foco.y + 1.15, foco.z + fz * 6.5);
      this.inicializada = true;
    }
    const suavizado = 1 - Math.exp(-7.5 * dtSeguro);
    this.posicion.x += (deseadaX - this.posicion.x) * suavizado;
    this.posicion.y += (deseadaY - this.posicion.y) * suavizado;
    this.posicion.z += (deseadaZ - this.posicion.z) * suavizado;

    // Sacudida decreciente.
    let sx = 0;
    let sy = 0;
    if (this.sacudidaTiempo > 0) {
      this.sacudidaTiempo = Math.max(0, this.sacudidaTiempo - dtSeguro);
      const amortiguacion = this.sacudidaFuerza * (this.sacudidaTiempo / 0.25);
      sx = (Math.random() - 0.5) * amortiguacion;
      sy = (Math.random() - 0.5) * amortiguacion;
      if (this.sacudidaTiempo === 0) this.sacudidaFuerza = 0;
    }

    this.camara.position.set(this.posicion.x + sx, this.posicion.y + sy, this.posicion.z);
    // La mirada también se suaviza para que los giros no sean bruscos.
    const miraX = foco.x + fx * 6.5;
    const miraY = foco.y + 1.15;
    const miraZ = foco.z + fz * 6.5;
    const suavizadoMira = 1 - Math.exp(-11 * dtSeguro);
    this.objetivo.x += (miraX - this.objetivo.x) * suavizadoMira;
    this.objetivo.y += (miraY - this.objetivo.y) * suavizadoMira;
    this.objetivo.z += (miraZ - this.objetivo.z) * suavizadoMira;
    this.camara.setTarget(this.objetivo);

    const fovObjetivo = this.fovBase + vel * 0.15 + (nitro ? 0.1 : 0);
    this.fovActual += (fovObjetivo - this.fovActual) * (1 - Math.exp(-4 * dtSeguro));
    this.camara.fov = this.fovActual;
  }

  /** Libera la cámara de persecución. */
  dispose(): void {
    this.camara.dispose();
  }
}

/**
 * CamaraPrimeraPersona: vista de cabina.
 * Coloca la cámara tras el parabrisas (auto) o detrás de la cúpula (moto) y sigue el mismo foco
 * {x, y, z, yaw} que la cámara de persecución, sin tocar el bucle de render ni la lógica de carrera.
 * Para el volante del auto se recibe `giro` (-1..1) e inclina ligeramente la vista del piloto.
 */
export class CamaraPrimeraPersona {
  readonly camara: FreeCamera;
  private readonly foco = new Vector3();
  private readonly objetivo = new Vector3();
  private inicializada = false;
  private sacudidaTiempo = 0;
  private sacudidaFuerza = 0;
  private esMoto = false;
  private roll = 0;

  constructor(scene: Scene, nombre = "camaraCabina") {
    this.camara = new FreeCamera(nombre, new Vector3(0, 1.4, 0.6), scene);
    this.camara.minZ = 0.15;
    this.camara.maxZ = 2600;
    const motor = scene.getEngine();
    const aspecto = motor.getRenderWidth() / Math.max(1, motor.getRenderHeight());
    this.camara.fov = aspecto < 1.1 ? 0.95 : 0.78;
  }

  setMoto(esMoto: boolean): void {
    this.esMoto = esMoto;
  }

  /** Provoca una sacudida de cámara (impacto, salida de pista, nitro). */
  sacudir(fuerza: number): void {
    this.sacudidaFuerza = Math.max(this.sacudidaFuerza, fuerza);
    this.sacudidaTiempo = Math.max(this.sacudidaTiempo, 0.25);
  }

  /** Fuerza el reposicionamiento instantáneo en la siguiente actualización (reinicios). */
  reiniciar(): void {
    this.inicializada = false;
    this.sacudidaTiempo = 0;
    this.sacudidaFuerza = 0;
    this.roll = 0;
  }

  /**
   * Sigue al foco desde la cabina. `giro` es la entrada de dirección (-1..1) del volante.
   * `cayendo` (solo moto) tumba la vista tras una caída; el roll de la moto sigue el giro.
   */
  actualizar(
    dt: number,
    foco: FocoCamara,
    velocidad01: number,
    nitro: boolean,
    giro = 0,
    esMoto = false,
    cayendo = false,
  ): void {
    this.esMoto = esMoto;
    const dtSeguro = limitar(dt, 0, 0.05);
    const fx = Math.sin(foco.yaw);
    const fz = Math.cos(foco.yaw);
    const vel = limitar(velocidad01, 0, 1.3);

    // Posición de cabina: por delante del centro y un poco arriba (auto) o detrás del piloto (moto).
    const distancia = this.esMoto ? -0.15 : 0.55;
    const altura = this.esMoto ? 1.05 : 1.0;
    const deseadaX = foco.x + fx * distancia;
    const deseadaY = foco.y + altura;
    const deseadaZ = foco.z + fz * distancia;

    if (!this.inicializada) {
      this.foco.set(deseadaX, deseadaY, deseadaZ);
      this.objetivo.set(foco.x + fx * 6, foco.y + 0.4, foco.z + fz * 6);
      this.inicializada = true;
    }
    const suave = 1 - Math.exp(-9 * dtSeguro);
    this.foco.x += (deseadaX - this.foco.x) * suave;
    this.foco.y += (deseadaY - this.foco.y) * suave;
    this.foco.z += (deseadaZ - this.foco.z) * suave;

    // Sacudida decreciente (igual que la cámara de persecución).
    let sx = 0;
    let sy = 0;
    if (this.sacudidaTiempo > 0) {
      this.sacudidaTiempo = Math.max(0, this.sacudidaTiempo - dtSeguro);
      const amortiguacion = this.sacudidaFuerza * (this.sacudidaTiempo / 0.25);
      sx = (Math.random() - 0.5) * amortiguacion;
      sy = (Math.random() - 0.5) * amortiguacion;
      if (this.sacudidaTiempo === 0) this.sacudidaFuerza = 0;
    }
    this.camara.position.set(this.foco.x + sx, this.foco.y + sy, this.foco.z);

    // Mira al frente del vehículo; el volante desvía ligeramente la vista (más en auto que en moto).
    const yawVista = foco.yaw + giro * (this.esMoto ? 0.04 : 0.08);
    const mx = Math.sin(yawVista);
    const mz = Math.cos(yawVista);
    const miraX = foco.x + mx * 6;
    const miraY = foco.y + 0.4;
    const miraZ = foco.z + mz * 6;
    const suaveMira = 1 - Math.exp(-11 * dtSeguro);
    this.objetivo.x += (miraX - this.objetivo.x) * suaveMira;
    this.objetivo.y += (miraY - this.objetivo.y) * suaveMira;
    this.objetivo.z += (miraZ - this.objetivo.z) * suaveMira;
    this.camara.setTarget(this.objetivo);

    // Roll: la moto se tumba hacia dentro en curva (o vuelca al caer); el auto apenas cabecea
    // lateralmente. setTarget pone rotation.z = 0, así que se aplica justo después.
    const objetivoRoll = this.esMoto ? (cayendo ? 0.78 : -giro * 0.24) : -giro * 0.035;
    this.roll += (objetivoRoll - this.roll) * (1 - Math.exp(-7 * dtSeguro));
    this.camara.rotation.z = this.roll;

    const fovObjetivo = 0.8 + vel * 0.12 + (nitro ? 0.08 : 0);
    this.camara.fov += (fovObjetivo - this.camara.fov) * (1 - Math.exp(-4 * dtSeguro));
  }

  /** Libera la cámara de cabina. */
  dispose(): void {
    this.camara.dispose();
  }
}
