/**
 * Efectos: humo de derrape con partículas y estelas de nitro.
 * Pooling/partículas gestionadas por Babylon; sin assets externos (textura procedural).
 */
import { Color4, ParticleSystem, Vector3 } from "@babylonjs/core";
import type { DynamicTexture, Scene } from "@babylonjs/core";
import { crearTexturaHumo } from "../graphics/Texturas";

export class Efectos {
  private readonly humo: ParticleSystem;
  private readonly texturaHumo: DynamicTexture;
  private readonly emisorHumo = new Vector3(0, 0.3, 0);
  private readonly emisorHumo2 = new Vector3(0, 0.3, 0);
  private readonly humo2: ParticleSystem;

  constructor(scene: Scene) {
    this.texturaHumo = crearTexturaHumo(scene);
    this.humo = this.crearSistema(scene, "humoIzq", this.emisorHumo);
    this.humo2 = this.crearSistema(scene, "humoDer", this.emisorHumo2);
    this.humo.start();
    this.humo2.start();
  }

  private crearSistema(scene: Scene, nombre: string, emisor: Vector3): ParticleSystem {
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

  /**
   * Coloca los emisores en las ruedas traseras y regula la emisión según el derrape.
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
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const bx = x - fx * atras;
    const bz = z - fz * atras;
    this.emisorHumo.set(bx - rx * medioAncho, 0.28, bz - rz * medioAncho);
    this.emisorHumo2.set(bx + rx * medioAncho, 0.28, bz + rz * medioAncho);
    const tasa = intensidad > 0.5 ? 25 + (intensidad - 0.5) * 140 : 0;
    this.humo.emitRate = tasa;
    this.humo2.emitRate = tasa;
  }

  dispose(): void {
    this.humo.dispose(false, false);
    this.humo2.dispose(false, false);
    this.texturaHumo.dispose();
  }
}
