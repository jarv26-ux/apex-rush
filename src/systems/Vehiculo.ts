/**
 * VehiculoVisual: envuelve el modelo 3D y anima ruedas, inclinación, cabeceo y llamas de nitro.
 * No contiene física: solo lee el estado que le pasa la escena para dar feedback visual.
 */
import { Color3 } from "@babylonjs/core";
import type { Mesh, Scene, TransformNode } from "@babylonjs/core";
import { limitar } from "../core/Formato";
import type { ModeloVehiculo, OpcionesModeloVehiculo } from "../graphics/ModelosVehiculo";
import { crearModeloVehiculo } from "../graphics/ModelosVehiculo";
import { obtenerCategoria } from "./Catalogo";

export interface EstadoVisualVehiculo {
  velocidad: number; // m/s con signo
  giro: number; // -1..1 entrada de dirección
  nitro: boolean; // llamas encendidas
  derrape: number; // 0..1 (solo informativo)
  frenando?: boolean; // freno pisado o freno de mano
  caida?: number; // segundos restantes de caída (moto): tumba la moto y quita inclinación normal
  invulnerable?: boolean; // parpadeo tras recuperarse de una caída
}

export class VehiculoVisual {
  modelo: ModeloVehiculo;
  readonly esMoto: boolean;
  private readonly inclinacionMax: number;
  private giroRueda = 0;
  private inclinacion = 0;
  private cabeceo = 0;
  private caido = 0;
  private reloj = 0;
  private visible = true;
  private oculto = false;
  private velocidadPrevia = 0;
  private llamasActivas = false;
  private noche = false;
  private luzFreno = 0;
  private readonly frenoBase = new Color3(1.9, 0.12, 0.1);
  private readonly faroDia = new Color3(1.7, 1.55, 1.2);
  private readonly faroNoche = new Color3(2.8, 2.5, 2.0);

  constructor(scene: Scene, opciones: OpcionesModeloVehiculo, inclinacionMax: number) {
    this.modelo = crearModeloVehiculo(scene, opciones);
    this.esMoto = obtenerCategoria(opciones.tipo).tipo === "moto";
    this.inclinacionMax = inclinacionMax;
    this.aplicarLuces();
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

    // Caída de moto: se tumba de lado y baja el centro mientras dura el derrape sin control.
    this.reloj += dtSeguro;
    const cayendo = (estado.caida ?? 0) > 0;
    this.caido += ((cayendo ? 1 : 0) - this.caido) * (1 - Math.exp(-11 * dtSeguro));
    root.rotation.z = this.inclinacion + this.caido * 1.12;
    root.position.y = 0.02 + this.caido * 0.12;

    // Cabeceo por aceleración/frenada (el morro sube al acelerar y baja al frenar).
    const aceleracion = dtSeguro > 0 ? (estado.velocidad - this.velocidadPrevia) / dtSeguro : 0;
    this.velocidadPrevia = estado.velocidad;
    const objetivoCabeceo = limitar(-aceleracion * 0.0035, -0.055, 0.065);
    this.cabeceo += (objetivoCabeceo - this.cabeceo) * suavizado;
    root.rotation.x = this.cabeceo * (1 - this.caido);

    // Invulnerabilidad tras la caída: parpadeo rápido una vez de pie.
    const parpadear = estado.invulnerable === true && !cayendo;
    const visible = !parpadear || Math.floor(this.reloj * 14) % 2 === 0;
    if (visible !== this.visible) {
      this.visible = visible;
      this.aplicarVisibilidad();
    }

    // Luz de freno trasera dinámica: brilla al frenar o desacelerar con fuerza.
    const frenando = estado.frenando === true || aceleracion < -1.5;
    const objetivoFreno = frenando ? 1 : 0;
    this.luzFreno += (objetivoFreno - this.luzFreno) * suavizado;
    const luzRoja = this.modelo.materiales.luzRoja;
    luzRoja.emissiveColor.set(
      this.frenoBase.r * (1 + 0.7 * this.luzFreno),
      this.frenoBase.g * (1 + 1.2 * this.luzFreno),
      this.frenoBase.b * (1 + 1.2 * this.luzFreno),
    );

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

  /** Oculta el modelo propio (vista de cabina) sin afectar a la física ni a las luces. */
  establecerOculto(oculto: boolean): void {
    if (this.oculto === oculto) return;
    this.oculto = oculto;
    this.aplicarVisibilidad();
  }

  /** Aplica al nodo raíz la visibilidad combinada de parpadeo y ocultación. */
  private aplicarVisibilidad(): void {
    this.modelo.root.setEnabled(this.visible && !this.oculto);
  }

  /** Enciende o apaga las llamas de forma directa (menú, parrilla). */
  fijarLlamas(activas: boolean): void {
    this.llamasActivas = activas;
    for (const llama of this.modelo.llamas) llama.setEnabled(activas);
  }

  /** Ajusta faros y pilotos al ciclo día/noche (noche = faros a plena potencia). */
  setNoche(noche: boolean): void {
    this.noche = noche;
    this.aplicarLuces();
  }

  /** Aplica la emisividad de faros según sea día o noche. */
  private aplicarLuces(): void {
    const faro = this.noche ? this.faroNoche : this.faroDia;
    this.modelo.materiales.luzBlanca.emissiveColor.copyFrom(faro);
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
    nuevo.root.setEnabled(this.visible && !this.oculto);
    for (const llama of nuevo.llamas) llama.setEnabled(this.llamasActivas);
    this.aplicarLuces();
  }

  dispose(): void {
    this.modelo.root.dispose(false, true);
  }
}
