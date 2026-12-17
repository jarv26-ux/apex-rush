/**
 * Menú principal en 3D: expositor giratorio con el vehículo de la categoría elegida,
 * iluminación de atardecer, sombras, anillo de neón y la interfaz MenuUI.
 */
import {
  ArcRotateCamera,
  Color3,
  Color4,
  DirectionalLight,
  GlowLayer,
  HemisphericLight,
  MeshBuilder,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  Vector3,
} from "@babylonjs/core";
import type { DefaultRenderingPipeline } from "@babylonjs/core";
import { AdvancedDynamicTexture } from "@babylonjs/gui";
import type { ServiciosJuego } from "../core/Servicios";
import { aplicarCalidad, calidadPorDefecto } from "../graphics/Calidad";
import type { Calidad } from "../graphics/Calidad";
import { crearCielo } from "../graphics/Entorno";
import { cargarModeloVehiculoGLB } from "../graphics/ModelosGLB";
import { crearEntornoReflejos } from "../graphics/Reflejos";
import type { Categoria } from "../systems/Catalogo";
import { obtenerCategoria } from "../systems/Catalogo";
import { VehiculoVisual } from "../systems/Vehiculo";
import { MenuUI } from "../ui/MenuUI";

export class MenuScene {
  readonly scene: Scene;
  private readonly camara: ArcRotateCamera;
  private readonly sombras: ShadowGenerator;
  private readonly anillo: StandardMaterial;
  private readonly modelo: { actual: VehiculoVisual | null } = { actual: null };
  private tokenModelo = 0;
  private pipeline: DefaultRenderingPipeline | null = null;
  private readonly adt: AdvancedDynamicTexture;

  constructor(
    private readonly servicios: ServiciosJuego,
    categoriaInicialId: string,
    modoInicialId = "carrera",
  ) {
    const scene = new Scene(servicios.engine);
    this.scene = scene;
    scene.clearColor = new Color4(0.03, 0.04, 0.09, 1);
    scene.ambientColor = new Color3(0.18, 0.2, 0.28);
    // Reflejos PBR procedurales para la pintura de los vehículos.
    crearEntornoReflejos(scene);
    crearCielo(scene, 1600);

    // Suelo y plataforma del expositor (superficie superior en y = 0.02).
    const suelo = MeshBuilder.CreateGround("menuSuelo", { width: 400, height: 400 }, scene);
    suelo.position.y = -0.06;
    const matSuelo = new StandardMaterial("matMenuSuelo", scene);
    matSuelo.diffuseColor = Color3.FromHexString("#0a0e1c");
    matSuelo.specularColor = new Color3(0.04, 0.05, 0.09);
    suelo.material = matSuelo;
    suelo.receiveShadows = true;
    suelo.isPickable = false;

    const plataforma = MeshBuilder.CreateCylinder(
      "menuPlataforma",
      { height: 0.24, diameter: 13.5, tessellation: 56 },
      scene,
    );
    plataforma.position.y = -0.1;
    const matPlataforma = new StandardMaterial("matMenuPlataforma", scene);
    matPlataforma.diffuseColor = Color3.FromHexString("#141b30");
    matPlataforma.specularColor = new Color3(0.25, 0.28, 0.36);
    matPlataforma.specularPower = 48;
    plataforma.material = matPlataforma;
    plataforma.receiveShadows = true;
    plataforma.isPickable = false;

    // Anillo de neón: toma el color de la categoría seleccionada.
    this.anillo = new StandardMaterial("matMenuAnillo", scene);
    this.anillo.diffuseColor = new Color3(0, 0, 0);
    this.anillo.specularColor = new Color3(0, 0, 0);
    this.anillo.emissiveColor = Color3.FromHexString("#ff3b30");
    const anillo = MeshBuilder.CreateTorus(
      "menuAnillo",
      { diameter: 13.7, thickness: 0.14, tessellation: 56 },
      scene,
    );
    anillo.position.y = 0.03;
    anillo.material = this.anillo;
    anillo.isPickable = false;

    // Luces de estudio con sombras.
    const hemi = new HemisphericLight("menuHemi", new Vector3(0, 1, 0), scene);
    hemi.intensity = 0.65;
    hemi.diffuse = new Color3(1, 0.92, 0.86);
    hemi.groundColor = new Color3(0.25, 0.22, 0.4);
    const luz = new DirectionalLight("menuSol", new Vector3(-0.5, -0.85, -0.3), scene);
    luz.position.set(7, 13, 6);
    luz.intensity = 1.8;
    luz.diffuse = new Color3(1, 0.88, 0.76);
    luz.autoUpdateExtends = false;
    luz.shadowFrustumSize = 22;
    const sombras = new ShadowGenerator(1024, luz);
    sombras.useBlurExponentialShadowMap = true;
    sombras.blurKernel = 16;
    sombras.bias = 0.002;
    this.sombras = sombras;

    // Brillo emisivo para faros, anillo y llamas de nitro.
    const glow = new GlowLayer("menuGlow", scene);
    glow.intensity = 0.55;

    // Cámara orbital (sin controles: no debe capturar el gesto del usuario).
    const ancho = typeof window === "undefined" ? 1280 : window.innerWidth || 1280;
    const alto = typeof window === "undefined" ? 720 : window.innerHeight || 720;
    const vertical = alto > ancho * 1.15;
    this.camara = new ArcRotateCamera(
      "camaraMenu",
      Math.PI / 2 - 0.55,
      vertical ? 1.2 : 1.3,
      vertical ? 11.2 : 9.4,
      // En vertical el panel ocupa la mitad inferior: se apunta más bajo para que
      // el vehículo quede visible en la franja superior.
      new Vector3(0, vertical ? -0.9 : 0.85, 0),
      scene,
    );
    this.camara.minZ = 0.2;
    this.camara.maxZ = 3000;
    this.camara.lowerRadiusLimit = 5;
    this.camara.upperRadiusLimit = 16;
    scene.activeCamera = this.camara;

    const calidadInicial = servicios.guardado.calidad ?? calidadPorDefecto(servicios.esMovil);
    this.pipeline = aplicarCalidad(scene, this.camara, calidadInicial);

    const categoriaInicial = obtenerCategoria(categoriaInicialId);
    this.cargarVehiculo(categoriaInicial);

    this.adt = AdvancedDynamicTexture.CreateFullscreenUI("uiMenu", true, scene);
    // La UI guarda sus propias referencias; no hace falta conservar la instancia.
    new MenuUI(this.adt, categoriaInicial.id, modoInicialId, calidadInicial, servicios.guardado.silenciado, {
      obtenerMejorVuelta: (id) => servicios.guardado.obtenerMejorVuelta(id),
      obtenerMejorDerrape: (id) => servicios.guardado.obtenerMejorDerrape(id),
      alCambiarCategoria: (categoria) => this.cambiarCategoria(categoria),
      alCambiarCalidad: (calidad) => this.cambiarCalidad(calidad),
      alCambiarSonido: (silenciado) => {
        servicios.guardado.silenciado = silenciado;
        servicios.audio.silenciado = silenciado;
      },
      alJugar: (categoria, modo) => servicios.iniciarCarrera(categoria.id, modo.id),
      sfxClick: () => servicios.audio.sfx("click"),
    });
    servicios.audio.detenerMotor();

    scene.onBeforeRenderObservable.add(() => {
      const dt = Math.min(servicios.engine.getDeltaTime() / 1000, 0.05);
      this.camara.alpha += dt * 0.22;
    });
  }

  /** Sustituye el vehículo expuesto y actualiza el color del anillo. */
  private cargarVehiculo(categoria: Categoria): void {
    const token = ++this.tokenModelo;
    const anterior = this.modelo.actual;
    if (anterior) {
      for (const malla of anterior.mallas()) this.sombras.removeShadowCaster(malla, false);
      anterior.dispose();
    }
    const visual = new VehiculoVisual(
      this.scene,
      {
        tipo: categoria.id,
        color: categoria.color,
        colorSecundario: categoria.colorSecundario,
        numero: "07",
      },
      categoria.inclinacionMax,
    );
    visual.root.position.set(0, 0.02, 0);
    visual.root.rotation.y = Math.PI * 0.08;
    visual.fijarLlamas(true);
    for (const malla of visual.mallas()) this.sombras.addShadowCaster(malla, false);
    this.modelo.actual = visual;
    this.anillo.emissiveColor = Color3.FromHexString(categoria.color);

    // Carrocería GLB de Blender: sustituye a la procedural cuando llega.
    void cargarModeloVehiculoGLB(
      this.scene,
      categoria.id,
      categoria.color,
      categoria.colorSecundario,
      "07",
    ).then((nuevo) => {
      if (!nuevo || token !== this.tokenModelo || this.modelo.actual !== visual) {
        nuevo?.root.dispose(false, true);
        return;
      }
      for (const malla of visual.mallas()) this.sombras.removeShadowCaster(malla, false);
      visual.reemplazarModelo(nuevo);
      for (const malla of visual.mallas()) this.sombras.addShadowCaster(malla, false);
    });
  }

  private cambiarCategoria(categoria: Categoria): void {
    this.servicios.alCambiarCategoria(categoria.id);
    this.cargarVehiculo(categoria);
  }

  private cambiarCalidad(calidad: Calidad): void {
    this.servicios.guardado.calidad = calidad;
    this.pipeline?.dispose();
    this.pipeline = aplicarCalidad(this.scene, this.camara, calidad);
  }

  dispose(): void {
    this.tokenModelo++;
    if (this.modelo.actual) {
      for (const malla of this.modelo.actual.mallas()) this.sombras.removeShadowCaster(malla, false);
      this.modelo.actual.dispose();
      this.modelo.actual = null;
    }
    this.adt.dispose();
    this.pipeline?.dispose();
    this.pipeline = null;
    this.scene.dispose();
  }
}
