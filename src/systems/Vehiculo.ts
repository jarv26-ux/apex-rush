/**
 * VehiculoVisual: envuelve el modelo 3D y anima ruedas, inclinación, cabeceo y llamas de nitro.
 * No contiene física: solo lee el estado que le pasa la escena para dar feedback visual.
 */
import type { Mesh, Scene, TransformNode } from "@babylonjs/core";
import { limitar } from "../core/Formato";
import type { ModeloVehiculo, OpcionesModeloVehiculo } from "../graphics/ModelosVehiculo";
import { crearModeloVehiculo } from "../graphics/ModelosVehiculo";

export interface EstadoVisualVehiculo {
  velocidad: number; // m/s con signo
  giro: number; // -1..1 entrada de dirección
  nitro: boolean; // llamas encendidas
  derrape: number; // 0..1 (solo informativo)
}

export class VehiculoVisual {
  modelo: ModeloVehiculo;
  readonly esMoto: boolean;
  private readonly inclinacionMax: number;
  private giroRueda = 0;
  private inclinacion = 0;
  private cabeceo = 0;
  private velocidadPrevia = 0;
  private llamasActivas = false;

  constructor(scene: Scene, opciones: OpcionesModeloVehiculo, inclinacionMax: number) {
    this.modelo = crearModeloVehiculo(scene, opciones);
    this.esMoto = opciones.tipo === "motogp";
    this.inclinacionMax = inclinacionMax;
  }

  get root(): TransformNode {
    return this.modelo.root;
  }

  get alturaFoco(): number {
    return this.modelo.alturaFoco;
  }

  /** Coloca el vehículo en el mundo (y = altura de la calzada). */
  colocar(x: number, z: number, yaw: number): void {
    this.modelo.root.position.set(x, 0.02, z);
    this.modelo.root.rotation.y = yaw;
  }

  /** Actualiza la pose visual con el estado de conducción. */
  animar(dt: number, estado: EstadoVisualVehiculo): void {
    const dtSeguro = limitar(dt, 0, 0.05);
    const root = this.modelo.root;

    // Giro de ruedas proporcional a la velocidad.
    for (const rueda of this.modelo.ruedas) {
      this.giroRueda += (estado.velocidad / rueda.radio) * dtSeguro;
      rueda.giro.rotation.x = this.giroRueda;
    }

    // Dirección visual de las ruedas delanteras (solo autos).
    const anguloDireccion = estado.giro * 0.4;
    for (const rueda of this.modelo.delanteras) {
      rueda.pivote.rotation.y = anguloDireccion;
    }

    // Inclinación lateral: los autos vuelcan hacia fuera; la moto se tumba hacia dentro.
    const velFactor = Math.min(1, Math.abs(estado.velocidad) / 22);
    const signo = this.esMoto ? -1 : 1;
    const objetivoIncl = estado.giro * this.inclinacionMax * signo * velFactor;
    const suavizado = 1 - Math.exp(-8 * dtSeguro);
    this.inclinacion += (objetivoIncl - this.inclinacion) * suavizado;
    root.rotation.z = this.inclinacion;

    // Cabeceo por aceleración/frenada (el morro sube al acelerar y baja al frenar).
    const aceleracion = dtSeguro > 0 ? (estado.velocidad - this.velocidadPrevia) / dtSeguro : 0;
    this.velocidadPrevia = estado.velocidad;
    const objetivoCabeceo = limitar(-aceleracion * 0.0035, -0.055, 0.065);
    this.cabeceo += (objetivoCabeceo - this.cabeceo) * suavizado;
    root.rotation.x = this.cabeceo;

    // Llamas de nitro con parpadeo.
    if (estado.nitro !== this.llamasActivas) {
      this.llamasActivas = estado.nitro;
      for (const llama of this.modelo.llamas) llama.setEnabled(estado.nitro);
    }
    if (estado.nitro) {
      for (const llama of this.modelo.llamas) {
        const largo = 0.75 + Math.random() * 0.65;
        llama.scaling.set(0.85 + Math.random() * 0.25, largo, 0.85 + Math.random() * 0.25);
      }
    }
  }

  /** Enciende o apaga las llamas de forma directa (menú, parrilla). */
  fijarLlamas(activas: boolean): void {
    this.llamasActivas = activas;
    for (const llama of this.modelo.llamas) llama.setEnabled(activas);
  }

  /** Lista de mallas del vehículo (para registrar sombras o efectos). */
  mallas(): Mesh[] {
    return this.modelo.root.getChildMeshes(false) as Mesh[];
  }

  /**
   * Sustituye el modelo procedural por la carrocería GLB cuando termina de cargar.
   * Conserva posición, orientación y estado de las llamas de nitro.
   */
  reemplazarModelo(nuevo: ModeloVehiculo): void {
    const anterior = this.modelo.root;
    const posicion = anterior.position.clone();
    const rotacion = anterior.rotation.clone();
    anterior.dispose(false, true);
    this.modelo = nuevo;
    nuevo.root.position.copyFrom(posicion);
    nuevo.root.rotation.copyFrom(rotacion);
    for (const llama of nuevo.llamas) llama.setEnabled(this.llamasActivas);
  }

  dispose(): void {
    this.modelo.root.dispose(false, true);
  }
}
