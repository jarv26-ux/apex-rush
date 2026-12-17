/**
 * CabinaPrimeraPersona: elementos 3D pegados a la vista de cabina (sin tocar la física ni el bucle).
 * - Auto: salpicadero, volante que gira con la dirección, panel digital y gotas en el parabrisas.
 * - Moto: cúpula transparente, carenado, manillar, panel digital de velocidad/RPM y gotas en la visera.
 * La raíz copia posición y rotación (incluido el roll) de la cámara de cabina en cada paso.
 */
import { Color3, MeshBuilder, StandardMaterial, TransformNode } from "@babylonjs/core";
import type { FreeCamera, Scene } from "@babylonjs/core";
import { limitar } from "../core/Formato";
import { crearTexturaCristal, crearTexturaGotas } from "../graphics/Texturas";
import { PanelDigital } from "./PanelDigital";

export interface DatosCabina {
  giro: number; // -1..1 entrada de dirección
  velocidad: number; // m/s con signo
  velocidadMax: number; // m/s
  nitro: boolean;
  lluvia: number; // 0..1 intensidad de lluvia actual
  cayendo: boolean; // moto derrapando tras una caída
}

export class CabinaPrimeraPersona {
  private readonly root: TransformNode;
  private readonly esMoto: boolean;
  private readonly materiales: StandardMaterial[] = [];
  private readonly materialGotas: StandardMaterial;
  private readonly panel: PanelDigital;
  private volante: TransformNode | null = null;
  private readonly cristalTextura: ReturnType<typeof crearTexturaCristal>;
  private readonly gotasTextura: ReturnType<typeof crearTexturaGotas>;
  private anguloVolante = 0;
  private relojPanel = 0;
  private ultimaVelocidad = -1;
  private ultimoNitro = false;

  constructor(scene: Scene, esMoto: boolean) {
    this.esMoto = esMoto;
    this.root = new TransformNode("cabinaPrimeraPersona", scene);
    this.root.setEnabled(false);

    const matInterior = this.crearMaterial(scene, "matCabinaInterior", 0.052, 0.062, 0.09);
    const matVolante = this.crearMaterial(scene, "matCabinaVolante", 0.095, 0.108, 0.15);
    const matNeon = this.crearMaterial(scene, "matCabinaNeon", 0.06, 0.48, 0.68);
    const matPantalla = this.crearMaterial(scene, "matCabinaPantalla", 0.035, 0.19, 0.27);

    // Cristal/cúpula transparente: trapecio con brillos diagonales y bordes suaves.
    const matCristal = new StandardMaterial("matCabinaCristal", scene);
    this.cristalTextura = crearTexturaCristal(scene);
    matCristal.diffuseColor = new Color3(0, 0, 0);
    matCristal.emissiveTexture = this.cristalTextura;
    matCristal.opacityTexture = this.cristalTextura;
    matCristal.emissiveColor = new Color3(0.72, 0.84, 1);
    matCristal.specularColor = new Color3(0, 0, 0);
    matCristal.backFaceCulling = false;
    matCristal.disableLighting = true;
    matCristal.fogEnabled = false;
    this.materiales.push(matCristal);

    // Gotas del parabrisas/visera (opacidad controlada por la lluvia).
    this.gotasTextura = crearTexturaGotas(scene);
    this.materialGotas = new StandardMaterial("matCabinaGotas", scene);
    this.materialGotas.diffuseColor = new Color3(0, 0, 0);
    this.materialGotas.emissiveTexture = this.gotasTextura;
    this.materialGotas.emissiveColor = new Color3(0.62, 0.76, 0.95);
    this.materialGotas.opacityTexture = this.gotasTextura;
    this.materialGotas.backFaceCulling = false;
    this.materialGotas.disableLighting = true;
    this.materialGotas.fogEnabled = false;
    this.materialGotas.alpha = 0;
    this.materiales.push(this.materialGotas);

    // Panel digital (velocidad/RPM) compartido por auto y moto.
    this.panel = new PanelDigital(scene, esMoto ? "texPanelMoto" : "texPanelAuto");
    const matPanel = new StandardMaterial("matCabinaPanel", scene);
    matPanel.emissiveTexture = this.panel.textura;
    matPanel.diffuseColor = new Color3(0, 0, 0);
    matPanel.specularColor = new Color3(0, 0, 0);
    matPanel.disableLighting = true;
    matPanel.fogEnabled = false;
    this.materiales.push(matPanel);

    if (esMoto) {
      this.construirMoto(scene, matInterior, matVolante, matNeon, matCristal, matPanel);
    } else {
      this.construirAuto(scene, matInterior, matVolante, matNeon, matPantalla, matPanel);
    }

    // Gotas: franja del parabrisas en auto, zona de la cúpula en moto.
    const gotas = MeshBuilder.CreatePlane(
      "gotasCabina",
      esMoto ? { width: 0.3, height: 0.13 } : { width: 0.92, height: 0.31 },
      scene,
    );
    gotas.parent = this.root;
    gotas.position.set(0, esMoto ? -0.015 : 0.08, esMoto ? 0.562 : 0.95);
    gotas.material = this.materialGotas;
    gotas.isPickable = false;
  }

  /** Material interior sin iluminación (color emisivo controlado, legible de noche). */
  private crearMaterial(scene: Scene, nombre: string, r: number, g: number, b: number): StandardMaterial {
    const mat = new StandardMaterial(nombre, scene);
    mat.diffuseColor = new Color3(0, 0, 0);
    mat.emissiveColor = new Color3(r, g, b);
    mat.specularColor = new Color3(0, 0, 0);
    mat.disableLighting = true;
    mat.fogEnabled = false;
    this.materiales.push(mat);
    return mat;
  }

  private caja(
    scene: Scene,
    nombre: string,
    medidas: { width: number; height: number; depth: number },
    posicion: [number, number, number],
    material: StandardMaterial,
  ): ReturnType<typeof MeshBuilder.CreateBox> {
    const malla = MeshBuilder.CreateBox(nombre, medidas, scene);
    malla.parent = this.root;
    malla.position.set(posicion[0], posicion[1], posicion[2]);
    malla.material = material;
    malla.isPickable = false;
    return malla;
  }

  /** Auto: salpicadero, volante orientable con columna, panel digital y pantalla central. */
  private construirAuto(
    scene: Scene,
    matInterior: StandardMaterial,
    matVolante: StandardMaterial,
    matNeon: StandardMaterial,
    matPantalla: StandardMaterial,
    matPanel: StandardMaterial,
  ): void {
    this.caja(scene, "salpicadero", { width: 1.45, height: 0.22, depth: 0.24 }, [0, -0.37, 0.74], matInterior);
    this.caja(scene, "molduraSalpicadero", { width: 1.45, height: 0.018, depth: 0.03 }, [0, -0.253, 0.625], matVolante);
    // Capucha del cuadro de instrumentos (bínculo) y pantalla central.
    this.caja(scene, "capuchaCuadro", { width: 0.28, height: 0.16, depth: 0.1 }, [0, -0.19, 0.7], matInterior);
    this.caja(scene, "pantallaCentral", { width: 0.16, height: 0.075, depth: 0.01 }, [0.22, -0.243, 0.625], matPantalla).rotation.x = -0.4;
    for (const lado of [-1, 1]) {
      this.caja(scene, "rejillaClima", { width: 0.09, height: 0.026, depth: 0.012 }, [lado * 0.42, -0.252, 0.615], matVolante);
    }

    // Panel digital del cuadro, visible a través del volante y por encima de la barra de nitro.
    const panel = MeshBuilder.CreatePlane("panelDigitalAuto", { width: 0.16, height: 0.08 }, scene);
    panel.parent = this.root;
    panel.position.set(0, -0.136, 0.628);
    panel.rotation.x = -0.35;
    panel.material = matPanel;
    panel.isPickable = false;

    // Volante: pivote que gira con la dirección + inclinación fija hacia el piloto.
    // Queda bajo el cuadro para que el panel digital se lea por encima del aro.
    const pivote = new TransformNode("pivoteVolante", scene);
    pivote.parent = this.root;
    pivote.position.set(0, -0.232, 0.48);
    this.volante = pivote;
    const inclinado = new TransformNode("volanteInclinado", scene);
    inclinado.parent = pivote;
    inclinado.rotation.x = -0.12;

    const aro = MeshBuilder.CreateTorus("aroVolante", { diameter: 0.215, thickness: 0.024, tessellation: 26 }, scene);
    aro.parent = inclinado;
    aro.rotation.x = Math.PI / 2;
    aro.material = matVolante;
    aro.isPickable = false;
    const radio = MeshBuilder.CreateBox("radioVolanteH", { width: 0.2, height: 0.016, depth: 0.016 }, scene);
    radio.parent = inclinado;
    radio.material = matVolante;
    radio.isPickable = false;
    const radioV = MeshBuilder.CreateBox("radioVolanteV", { width: 0.018, height: 0.09, depth: 0.016 }, scene);
    radioV.parent = inclinado;
    radioV.position.y = -0.05;
    radioV.material = matVolante;
    radioV.isPickable = false;
    // Marca central cian para apreciar el giro del volante.
    const marca = MeshBuilder.CreateBox("marcaVolante", { width: 0.024, height: 0.03, depth: 0.02 }, scene);
    marca.parent = inclinado;
    marca.position.y = 0.092;
    marca.material = matNeon;
    marca.isPickable = false;

    // Columna de dirección.
    const columna = MeshBuilder.CreateCylinder("columnaDireccion", { height: 0.3, diameter: 0.036, tessellation: 10 }, scene);
    columna.parent = this.root;
    columna.position.set(0, -0.295, 0.61);
    columna.rotation.x = Math.PI / 2 - 0.12;
    columna.material = matInterior;
    columna.isPickable = false;
  }

  /** Moto: cúpula de cristal suave, carenado frontal, franjas cian, manillar y panel digital. */
  private construirMoto(
    scene: Scene,
    matInterior: StandardMaterial,
    matVolante: StandardMaterial,
    matNeon: StandardMaterial,
    matCristal: StandardMaterial,
    matPanel: StandardMaterial,
  ): void {
    const cupula = MeshBuilder.CreatePlane("cupulaMoto", { width: 0.36, height: 0.15 }, scene);
    cupula.parent = this.root;
    cupula.position.set(0, -0.015, 0.58);
    cupula.rotation.x = 0.22;
    cupula.material = matCristal;
    cupula.isPickable = false;

    // Base de la cúpula, marcador y carenado frontal (tapa de depósito).
    this.caja(scene, "baseCupula", { width: 0.3, height: 0.02, depth: 0.04 }, [0, -0.105, 0.545], matInterior);
    this.caja(scene, "carenadoFrontal", { width: 0.42, height: 0.1, depth: 0.26 }, [0, -0.245, 0.44], matInterior);
    this.caja(scene, "marcadorMoto", { width: 0.24, height: 0.115, depth: 0.05 }, [0, -0.148, 0.545], matInterior);
    for (const lado of [-1, 1]) {
      this.caja(scene, "franjaCarenado", { width: 0.1, height: 0.012, depth: 0.02 }, [lado * 0.13, -0.192, 0.572], matNeon);
    }

    // Panel digital entre la cúpula y el carenado.
    const panel = MeshBuilder.CreatePlane("panelDigitalMoto", { width: 0.16, height: 0.08 }, scene);
    panel.parent = this.root;
    panel.position.set(0, -0.14, 0.5);
    panel.rotation.x = -0.3;
    panel.material = matPanel;
    panel.isPickable = false;

    // Manillar y puños a los lados, por detrás del carenado.
    const manillar = MeshBuilder.CreateCylinder("manillarMoto", { height: 0.52, diameter: 0.026, tessellation: 8 }, scene);
    manillar.parent = this.root;
    manillar.position.set(0, -0.19, 0.46);
    manillar.rotation.z = Math.PI / 2;
    manillar.material = matVolante;
    manillar.isPickable = false;
    for (const lado of [-1, 1]) {
      const puño = MeshBuilder.CreateCylinder("puñoMoto", { height: 0.09, diameter: 0.042, tessellation: 8 }, scene);
      puño.parent = this.root;
      puño.position.set(lado * 0.245, -0.19, 0.46);
      puño.rotation.z = Math.PI / 2;
      puño.material = matVolante;
      puño.isPickable = false;
    }
  }

  /** Muestra u oculta la cabina (al alternar entre persecución y primera persona). */
  establecerVisible(visible: boolean): void {
    this.root.setEnabled(visible);
  }

  /** Copia la pose de la cámara y anima volante, gotas y panel digital. */
  actualizar(dt: number, camara: FreeCamera, datos: DatosCabina): void {
    if (!this.root.isEnabled()) return;
    const dtSeguro = limitar(dt, 0, 0.05);
    this.root.position.copyFrom(camara.position);
    this.root.rotation.copyFrom(camara.rotation);

    // Volante del auto: gira hacia el lado de la dirección (giro > 0 = derecha).
    if (this.volante) {
      const objetivo = -limitar(datos.giro, -1, 1) * 1.15;
      this.anguloVolante += (objetivo - this.anguloVolante) * (1 - Math.exp(-12 * dtSeguro));
      this.volante.rotation.z = this.anguloVolante;
    }

    // Gotas: opacidad según lluvia y escurrimiento sutil según velocidad.
    const lluvia = limitar(datos.lluvia, 0, 1);
    this.materialGotas.alpha = lluvia > 0.02 ? lluvia * (this.esMoto ? 0.62 : 0.8) : 0;
    if (lluvia > 0.02) {
      const arrastre = 0.02 + Math.min(0.22, Math.abs(datos.velocidad) * 0.011);
      this.gotasTextura.vOffset = (this.gotasTextura.vOffset + dtSeguro * arrastre) % 1;
    }

    // Panel digital: refresco ~12 Hz solo si cambia lo mostrado.
    this.relojPanel += dtSeguro;
    const kmh = Math.round(Math.abs(datos.velocidad) * 3.6);
    if (this.relojPanel >= 0.08 && (kmh !== this.ultimaVelocidad || datos.nitro !== this.ultimoNitro)) {
      this.relojPanel = 0;
      this.ultimaVelocidad = kmh;
      this.ultimoNitro = datos.nitro;
      this.panel.dibujar(datos.velocidad, datos.nitro);
    }
  }

  dispose(): void {
    this.root.dispose(false, false);
    for (const mat of this.materiales) mat.dispose(false, false);
    this.panel.dispose();
    this.gotasTextura.dispose();
    this.cristalTextura.dispose();
  }
}
