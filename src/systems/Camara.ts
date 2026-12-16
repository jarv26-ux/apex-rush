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
}
