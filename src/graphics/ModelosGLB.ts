/**
 * Carga las carrocerías creadas en Blender (GLB) y las convierte en ModeloVehiculo.
 * Si el archivo no existe o falla la carga, devuelve null y la escena conserva el
 * modelo procedural de respaldo. Las ruedas y las llamas se siguen creando en Babylon
 * para poder animarlas con la misma lógica que los modelos procedurales.
 */
import "@babylonjs/loaders/glTF";
import { Color3, LoadAssetContainerAsync, PBRMaterial, TransformNode } from "@babylonjs/core";
import type { AssetContainer, Mesh, Scene } from "@babylonjs/core";
import { crearLlamas, crearMateriales, crearRueda } from "./PiezasVehiculo";
import type { MaterialesVehiculo, Rueda } from "./PiezasVehiculo";
import type { ModeloVehiculo } from "./ModelosVehiculo";
import { crearPanelNumero } from "./ModelosAutos";
import { aplicarLibrea, aplicarLibreaGLB } from "./Calcomanias";

interface RuedaGLB {
  nombre: string;
  x: number;
  z: number;
  radio: number;
  ancho: number;
  delantera: boolean;
}

interface EspecificacionGLB {
  archivo: string;
  ruedas: RuedaGLB[];
  llamas: Array<[number, number, number]>;
  alturaFoco: number;
  /** Giro del nodo importado para que el morro mire a +Z (convención del juego). */
  giro: number;
}

/** Crea las 4 ruedas de un auto a partir de la batalla y los radios (x = 0,90 como en Blender). */
function ruedasAuto(batalla: number, radioDel: number, radioTras: number, x = 0.9): RuedaGLB[] {
  const zDel = Number((batalla * 0.5).toFixed(3));
  return [
    { nombre: "ruedaDI", x: -x, z: zDel, radio: radioDel, ancho: 0.34, delantera: true },
    { nombre: "ruedaDD", x, z: zDel, radio: radioDel, ancho: 0.34, delantera: true },
    { nombre: "ruedaTI", x: -x, z: -zDel, radio: radioTras, ancho: 0.36, delantera: false },
    { nombre: "ruedaTD", x, z: -zDel, radio: radioTras, ancho: 0.36, delantera: false },
  ];
}

/** Medidas tomadas de los modelos de Blender (metros, origen en el suelo). */
const ESPECIFICACIONES: Record<string, EspecificacionGLB> = {
  lamborghini: {
    archivo: "lamborghini.glb",
    ruedas: ruedasAuto(2.84, 0.38, 0.4),
    llamas: [[-0.34, 0.38, -2.42], [0.34, 0.38, -2.42]],
    alturaFoco: 1.0,
    giro: Math.PI,
  },
  mustang: {
    archivo: "mustang.glb",
    ruedas: ruedasAuto(2.9, 0.4, 0.4),
    llamas: [[-0.36, 0.4, -2.55], [0.36, 0.4, -2.55]],
    alturaFoco: 1.2,
    giro: Math.PI,
  },
  mercedes: {
    archivo: "mercedes.glb",
    ruedas: ruedasAuto(2.9, 0.39, 0.4),
    llamas: [[-0.36, 0.38, -2.5], [0.36, 0.38, -2.5]],
    alturaFoco: 1.15,
    giro: Math.PI,
  },
  skyline: {
    archivo: "skyline.glb",
    ruedas: ruedasAuto(2.7, 0.39, 0.39),
    llamas: [[-0.34, 0.38, -2.42], [0.34, 0.38, -2.42]],
    alturaFoco: 1.2,
    giro: Math.PI,
  },
  supra: {
    archivo: "supra.glb",
    ruedas: ruedasAuto(2.55, 0.39, 0.39),
    llamas: [[-0.34, 0.38, -2.38], [0.34, 0.38, -2.38]],
    alturaFoco: 1.15,
    giro: Math.PI,
  },
  porsche: {
    archivo: "porsche.glb",
    ruedas: ruedasAuto(2.45, 0.38, 0.41),
    llamas: [[0, 0.38, -2.39]],
    alturaFoco: 1.15,
    giro: Math.PI,
  },
  bmw: {
    archivo: "bmw.glb",
    ruedas: ruedasAuto(2.73, 0.39, 0.39),
    llamas: [[-0.34, 0.38, -2.43], [0.34, 0.38, -2.43]],
    alturaFoco: 1.2,
    giro: Math.PI,
  },
  rx7: {
    archivo: "rx7.glb",
    ruedas: ruedasAuto(2.43, 0.38, 0.39),
    llamas: [[-0.34, 0.38, -2.33], [0.34, 0.38, -2.33]],
    alturaFoco: 1.1,
    giro: Math.PI,
  },
  viper: {
    archivo: "viper.glb",
    ruedas: ruedasAuto(2.45, 0.39, 0.41),
    llamas: [[-0.34, 0.38, -2.43], [0.34, 0.38, -2.43]],
    alturaFoco: 1.1,
    giro: Math.PI,
  },
  f1: {
    archivo: "f1.glb",
    ruedas: [
      { nombre: "ruedaDI", x: -0.92, z: 1.58, radio: 0.36, ancho: 0.34, delantera: true },
      { nombre: "ruedaDD", x: 0.92, z: 1.58, radio: 0.36, ancho: 0.34, delantera: true },
      { nombre: "ruedaTI", x: -0.9, z: -1.5, radio: 0.4, ancho: 0.44, delantera: false },
      { nombre: "ruedaTD", x: 0.9, z: -1.5, radio: 0.4, ancho: 0.44, delantera: false },
    ],
    llamas: [[0, 0.38, -1.9]],
    alturaFoco: 0.95,
    giro: Math.PI,
  },
  nascar: {
    archivo: "nascar.glb",
    ruedas: ruedasAuto(3.0, 0.42, 0.42, 0.88),
    llamas: [[-0.45, 0.33, -2.52], [0.45, 0.33, -2.52]],
    alturaFoco: 1.25,
    giro: Math.PI,
  },
  motogp: {
    archivo: "motogp.glb",
    ruedas: [
      { nombre: "ruedaDel", x: 0, z: 0.8, radio: 0.34, ancho: 0.16, delantera: true },
      { nombre: "ruedaTras", x: 0, z: -0.72, radio: 0.35, ancho: 0.22, delantera: false },
    ],
    // El escape sale por el lado derecho de Blender, que en el juego queda en -X.
    llamas: [[-0.265, 0.55, -0.93]],
    alturaFoco: 1.4,
    giro: Math.PI,
  },
};

/** Un contenedor por escena y modelo; se comparte entre jugador y rivales. */
const cachePorEscena = new WeakMap<Scene, Map<string, Promise<AssetContainer>>>();
let contadorInstancias = 0;

/**
 * Ruta relativa a la raíz del sitio (base de Vite). Así los GLB cargan igual en
 * local que en un subdirectorio público (por ejemplo, GitHub Pages /apex-rush/).
 */
const RUTA_MODELOS = `${import.meta.env.BASE_URL}assets/modelos/`;

function obtenerContenedor(scene: Scene, tipo: string, spec: EspecificacionGLB): Promise<AssetContainer> {
  let cache = cachePorEscena.get(scene);
  if (!cache) {
    cache = new Map();
    cachePorEscena.set(scene, cache);
  }
  let promesa = cache.get(tipo);
  if (!promesa) {
    promesa = LoadAssetContainerAsync(`${RUTA_MODELOS}${spec.archivo}`, scene);
    cache.set(tipo, promesa);
  }
  return promesa;
}

/**
 * Aplica el color del equipo a los materiales PBR del GLB. Cada vehículo recibe su
 * propia copia de Carroceria/Secundario para que dos rivales del mismo modelo no se
 * pisen el color (el contenedor y sus materiales originales son compartidos).
 */
function pintarMateriales(
  root: TransformNode,
  color: string,
  colorSecundario: string,
  materiales: MaterialesVehiculo,
): void {
  const copias = new Map<PBRMaterial, PBRMaterial>();
  for (const malla of root.getChildMeshes(false)) {
    const original = malla.material;
    if (!(original instanceof PBRMaterial)) continue;
    // Faros y pilotos del GLB pasan a los materiales emisivos dinámicos del juego
    // (luz blanca al anochecer, luz roja que sube al frenar).
    if (original.name.includes("Faro")) {
      malla.material = materiales.luzBlanca;
      continue;
    }
    if (original.name.includes("Piloto")) {
      malla.material = materiales.luzRoja;
      continue;
    }
    const esCarroceria = original.name.includes("Carroceria");
    const esSecundario = original.name.includes("Secundario");
    if (!esCarroceria && !esSecundario) continue;
    let material = copias.get(original);
    if (!material) {
      material = original.clone(`${original.name}_${contadorInstancias}`) as PBRMaterial;
      copias.set(original, material);
      if (esCarroceria) {
        // Pintura base: el color del JSON es sRGB; PBR trabaja en lineal (si no, se lava a pastel).
        material.albedoColor = Color3.FromHexString(color).toLinearSpace();
        material.metallic = 0.08;
        material.roughness = 0.27;
        material.clearCoat.isEnabled = true;
        material.clearCoat.intensity = 0.8;
        material.clearCoat.roughness = 0.11;
        material.environmentIntensity = 0.55;
        // Toque emisivo: el color no se apaga en la cara en sombra.
        material.emissiveColor = Color3.FromHexString(color).toLinearSpace().scale(0.05);
      } else {
        // Segundo color (franja central, techo y acentos), con el mismo barniz.
        material.albedoColor = Color3.FromHexString(colorSecundario).toLinearSpace();
        material.metallic = 0.14;
        material.roughness = 0.32;
        material.clearCoat.isEnabled = true;
        material.clearCoat.intensity = 0.65;
        material.clearCoat.roughness = 0.1;
        material.environmentIntensity = 0.65;
        material.emissiveColor = Color3.FromHexString(colorSecundario).toLinearSpace().scale(0.035);
      }
    }
    malla.material = material;
  }
}

/**
 * Intenta construir un vehículo con la carrocería GLB de Blender.
 * Devuelve null si no hay modelo para ese tipo o si la carga falla.
 * `numero` se usa para el arte de la librea (números de carrera y patrocinadores).
 */
export async function cargarModeloVehiculoGLB(
  scene: Scene,
  tipo: string,
  color: string,
  colorSecundario: string,
  numero?: string,
): Promise<ModeloVehiculo | null> {
  const spec = ESPECIFICACIONES[tipo];
  if (!spec) return null;
  try {
    const contenedor = await obtenerContenedor(scene, tipo, spec);
    if (scene.isDisposed) return null;

    const instancia = ++contadorInstancias;
    const entradas = contenedor.instantiateModelsToScene(
      (nombre) => `${nombre}_${tipo}_${instancia}`,
      true,
    );
    const root = new TransformNode(`vehiculo_${tipo}_${instancia}`, scene);
    // Los nodos glTF pueden traer rotationQuaternion, que anula `rotation`: por eso el
    // giro se aplica a un nodo contenedor limpio y no a la raíz importada.
    const cuerpo = new TransformNode(`cuerpo_${tipo}_${instancia}`, scene);
    cuerpo.parent = root;
    cuerpo.rotation.y = spec.giro;
    for (const nodo of entradas.rootNodes) {
      nodo.parent = cuerpo;
    }
    const materiales: MaterialesVehiculo = crearMateriales(scene, color, colorSecundario);
    pintarMateriales(root, color, colorSecundario, materiales);
    // Librea: colores combinados y calcomanías alusivas (sin logotipos reales).
    // Si el GLB no trae mallas `Calcos`, se usa la librea de cajas de respaldo.
    const tieneCalcos = aplicarLibreaGLB(tipo, { color, colorSecundario }, root, scene, numero);
    if (!tieneCalcos) {
      if (tipo === "nascar" && numero) crearPanelNumero(scene, root, numero);
      aplicarLibrea(tipo, { color, colorSecundario }, root, scene, materiales, numero);
    }

    const ruedas: Rueda[] = spec.ruedas.map((r) =>
      crearRueda(r.nombre, r.x, r.z, r.radio, r.ancho, scene, root, materiales),
    );
    // La moto no gira la rueda delantera: se inclina completa en las curvas.
    const delanteras = tipo === "motogp" ? [] : ruedas.filter((_, i) => spec.ruedas[i].delantera);
    const llamas: Mesh[] = crearLlamas("llamaGLB", spec.llamas, scene, root, materiales.llama);
    return { root, materiales, ruedas, delanteras, llamas, alturaFoco: spec.alturaFoco };
  } catch (error) {
    // Sin modelo GLB se mantiene el procedural; solo se avisa en desarrollo.
    if (import.meta.env.DEV) {
      console.warn(`[modelos] No se pudo cargar ${tipo}.glb`, error);
    }
    return null;
  }
}

/** ¿Existe una carrocería GLB para este tipo? */
export function tieneModeloGLB(tipo: string): boolean {
  return tipo in ESPECIFICACIONES;
}
