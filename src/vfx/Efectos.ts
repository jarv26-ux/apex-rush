/**
 * Efectos: humo de derrape, chispas de impacto/caída, spray de lluvia tras las ruedas
 * y estelas de nitro. Pooling/partículas gestionadas por Babylon; texturas procedurales.
 */
import { Color4, ParticleSystem, Vector3 } from "@babylonjs/core";
import type { DynamicTexture, Scene } from "@babylonjs/core";
import { limitar } from "../core/Formato";
import { crearTexturaChispa, crearTexturaHumo, crearTexturaRocio } from "../graphics/Texturas";

export class Efectos {
  private readonly humo: ParticleSystem;
  private readonly humo2: ParticleSystem;
  private readonly rocio: ParticleSystem;
  private readonly rocio2: ParticleSystem;
  private readonly chispasImpacto: ParticleSystem;
  private readonly chispasCaida: ParticleSystem;
  private readonly texturaHumo: DynamicTexture;
  private readonly texturaRocio: DynamicTexture;
  private readonly texturaChispa: DynamicTexture;
  private readonly emisorHumo = new Vector3(0, 0.3, 0);
  private readonly emisorHumo2 = new Vector3(0, 0.3, 0);
  private readonly emisorRocio = new Vector3(0, 0.15, 0);
  private readonly emisorRocio2 = new Vector3(0, 0.15, 0);
  private readonly emisorImpacto = new Vector3(0, 0.35, 0);
  private readonly emisorCaida = new Vector3(0, 0.2, 0);

  constructor(scene: Scene) {
    this.texturaHumo = crearTexturaHumo(scene);
    this.texturaRocio = crearTexturaRocio(scene);
    this.texturaChispa = crearTexturaChispa(scene);

    this.humo = this.crearHumo(scene, "humoIzq", this.emisorHumo);
    this.humo2 = this.crearHumo(scene, "humoDer", this.emisorHumo2);
    this.rocio = this.crearRocio(scene, "rocioIzq", this.emisorRocio);
    this.rocio2 = this.crearRocio(scene, "rocioDer", this.emisorRocio2);
    this.chispasImpacto = this.crearChispas(scene, "chispasImpacto", this.emisorImpacto, false);
    this.chispasCaida = this.crearChispas(scene, "chispasCaida", this.emisorCaida, true);
    for (const sistema of [this.humo, this.humo2, this.rocio, this.rocio2, this.chispasImpacto, this.chispasCaida]) {
      sistema.start();
    }
  }

  private crearHumo(scene: Scene, nombre: string, emisor: Vector3): ParticleSystem {
    const sistema = new ParticleSystem(nombre, 160, scene);
    sistema.particleTexture = this.texturaHumo;
    sistema.emitter = emisor;
    sistema.minEmitBox = new Vector3(-0.35, -0.05, -0.35);
    sistema.maxEmitBox = new Vector3(0.35, 0.15, 0.35);
    sistema.color1 = new Color4(0.93, 0.93, 0.97, 0.36);
    sistema.color2 = new Color4(0.8, 0.82, 0.88, 0.26);
    sistema.colorDead = new Color4(0.72, 0.72, 0.78, 0);
    sistema.minSize = 0.7;
    sistema.maxSize = 2.1;
    sistema.minLifeTime = 0.35;
    sistema.maxLifeTime = 0.9;
    sistema.emitRate = 0;
    sistema.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    sistema.gravity = new Vector3(0, 0.7, 0);
    sistema.direction1 = new Vector3(-0.7, 0.5, -0.7);
    sistema.direction2 = new Vector3(0.7, 1.6, 0.7);
    sistema.minEmitPower = 0.6;
    sistema.maxEmitPower = 1.9;
    sistema.updateSpeed = 0.016;
    sistema.minAngularSpeed = -1.2;
    sistema.maxAngularSpeed = 1.2;
    return sistema;
  }

  /** Spray/rocío de agua que levantan las ruedas traseras sobre asfalto mojado. */
  private crearRocio(scene: Scene, nombre: string, emisor: Vector3): ParticleSystem {
    const sistema = new ParticleSystem(nombre, 90, scene);
    sistema.particleTexture = this.texturaRocio;
    sistema.emitter = emisor;
    sistema.minEmitBox = new Vector3(-0.22, 0.02, -0.28);
    sistema.maxEmitBox = new Vector3(0.22, 0.16, 0.2);
    sistema.color1 = new Color4(0.82, 0.9, 1, 0.42);
    sistema.color2 = new Color4(0.68, 0.8, 0.96, 0.3);
    sistema.colorDead = new Color4(0.62, 0.74, 0.9, 0);
    sistema.minSize = 0.35;
    sistema.maxSize = 1.05;
    sistema.minLifeTime = 0.42;
    sistema.maxLifeTime = 0.95;
    sistema.emitRate = 0;
    sistema.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    sistema.gravity = new Vector3(0, -2.6, 0);
    sistema.direction1 = new Vector3(-0.7, 0.7, -0.7);
    sistema.direction2 = new Vector3(0.7, 1.7, 0.7);
    sistema.minEmitPower = 1.2;
    sistema.maxEmitPower = 3.4;
    sistema.updateSpeed = 0.016;
    return sistema;
  }

  /** Chispas: con `continuo` salen mientras la moto derrapa caída; si no, en ráfaga por impacto. */
  private crearChispas(scene: Scene, nombre: string, emisor: Vector3, continuo: boolean): ParticleSystem {
    const sistema = new ParticleSystem(nombre, continuo ? 110 : 220, scene);
    sistema.particleTexture = this.texturaChispa;
    sistema.emitter = emisor;
    sistema.minEmitBox = new Vector3(-0.12, 0, -0.12);
    sistema.maxEmitBox = new Vector3(0.12, 0.12, 0.12);
    sistema.color1 = new Color4(1, 0.96, 0.72, 1);
    sistema.color2 = new Color4(1, 0.62, 0.2, 1);
    sistema.colorDead = new Color4(1, 0.25, 0.05, 0);
    sistema.minSize = 0.12;
    sistema.maxSize = 0.34;
    sistema.minLifeTime = 0.22;
    sistema.maxLifeTime = 0.55;
    sistema.emitRate = 0;
    sistema.blendMode = ParticleSystem.BLENDMODE_ADD;
    sistema.gravity = new Vector3(0, -15, 0);
    sistema.direction1 = new Vector3(-1, 0.3, -1);
    sistema.direction2 = new Vector3(1, 1.25, 1);
    sistema.minEmitPower = 4.5;
    sistema.maxEmitPower = 12;
    sistema.updateSpeed = 0.016;
    return sistema;
  }

  /**
   * Coloca los emisores de humo en las ruedas traseras y regula la emisión según el derrape.
   * @param intensidad 0..1 (derrape o freno de mano)
   */
  actualizarDerrape(
    x: number,
    z: number,
    yaw: number,
    intensidad: number,
    medioAncho = 0.8,
    atras = 1.4,
  ): void {
    const { bx, bz, rx, rz } = puntoTrasero(x, z, yaw, atras);
    this.emisorHumo.set(bx - rx * medioAncho, 0.28, bz - rz * medioAncho);
    this.emisorHumo2.set(bx + rx * medioAncho, 0.28, bz + rz * medioAncho);
    const tasa = intensidad > 0.5 ? 25 + (intensidad - 0.5) * 140 : 0;
    this.humo.emitRate = tasa;
    this.humo2.emitRate = tasa;
  }

  /**
   * Rocío/estela de agua en las ruedas traseras cuando llueve y hay velocidad.
   * @param lluvia 0..1 intensidad de lluvia actual
   */
  actualizarRocio(
    x: number,
    z: number,
    yaw: number,
    velocidad: number,
    lluvia: number,
    medioAncho = 0.78,
    atras = 1.45,
  ): void {
    const { bx, bz, rx, rz } = puntoTrasero(x, z, yaw, atras);
    this.emisorRocio.set(bx - rx * medioAncho, 0.16, bz - rz * medioAncho);
    this.emisorRocio2.set(bx + rx * medioAncho, 0.16, bz + rz * medioAncho);
    const rapidez = limitar(Math.abs(velocidad) / 34, 0, 1);
    const tasa = lluvia > 0.05 && rapidez > 0.12 ? 58 * limitar(lluvia, 0, 1) * rapidez : 0;
    this.rocio.emitRate = tasa;
    this.rocio2.emitRate = tasa;
  }

  /** Ráfaga de chispas en el punto de impacto (x, z) con intensidad 0..1. */
  chispasEn(x: number, z: number, fuerza: number, altura = 0.35): void {
    this.emisorImpacto.set(x, altura, z);
    this.chispasImpacto.manualEmitCount = Math.round(14 + 30 * limitar(fuerza, 0, 1));
  }

  /** Chispas continuas mientras la moto derrapa tras una caída. */
  actualizarCaida(x: number, z: number, activa: boolean): void {
    this.emisorCaida.set(x, 0.2, z);
    this.chispasCaida.emitRate = activa ? 95 : 0;
  }

  /** Apaga los emisores que dependen del movimiento (pausa, meta) para no dejar estelas. */
  detenerEmisores(): void {
    this.humo.emitRate = 0;
    this.humo2.emitRate = 0;
    this.rocio.emitRate = 0;
    this.rocio2.emitRate = 0;
    this.chispasCaida.emitRate = 0;
  }

  dispose(): void {
    for (const sistema of [
      this.humo,
      this.humo2,
      this.rocio,
      this.rocio2,
      this.chispasImpacto,
      this.chispasCaida,
    ]) {
      sistema.dispose(false, false);
    }
    this.texturaHumo.dispose();
    this.texturaRocio.dispose();
    this.texturaChispa.dispose();
  }
}

/** Punto entre las ruedas traseras y vectores derecha del vehículo. */
function puntoTrasero(x: number, z: number, yaw: number, atras: number): {
  bx: number;
  bz: number;
  rx: number;
  rz: number;
} {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  return {
    bx: x - fx * atras,
    bz: z - fz * atras,
    rx: Math.cos(yaw),
    rz: -Math.sin(yaw),
  };
}
