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

/** Medidas tomadas de los modelos de Blender (metros, origen en el suelo). */
const ESPECIFICACIONES: Record<string, EspecificacionGLB> = {
  lamborghini: {
    archivo: "lamborghini.glb",
    ruedas: [
      { nombre: "ruedaDI", x: -0.9, z: 1.42, radio: 0.38, ancho: 0.34, delantera: true },
      { nombre: "ruedaDD", x: 0.9, z: 1.42, radio: 0.38, ancho: 0.34, delantera: true },
      { nombre: "ruedaTI", x: -0.9, z: -1.42, radio: 0.38, ancho: 0.34, delantera: false },
      { nombre: "ruedaTD", x: 0.9, z: -1.42, radio: 0.38, ancho: 0.34, delantera: false },
    ],
    llamas: [
      [-0.42, 0.44, -2.42],
      [0.42, 0.44, -2.42],
    ],
    alturaFoco: 1.0,
    giro: Math.PI,
  },
  mustang: {
    archivo: "mustang.glb",
    ruedas: [
      { nombre: "ruedaDI", x: -0.9, z: 1.52, radio: 0.4, ancho: 0.36, delantera: true },
      { nombre: "ruedaDD", x: 0.9, z: 1.52, radio: 0.4, ancho: 0.36, delantera: true },
      { nombre: "ruedaTI", x: -0.9, z: -1.5, radio: 0.4, ancho: 0.36, delantera: false },
      { nombre: "ruedaTD", x: 0.9, z: -1.5, radio: 0.4, ancho: 0.36, delantera: false },
    ],
    llamas: [
      [-0.4, 0.4, -2.5],
      [0.4, 0.4, -2.5],
    ],
    alturaFoco: 1.15,
    giro: Math.PI,
  },
  mercedes: {
    archivo: "mercedes.glb",
    ruedas: [
      { nombre: "ruedaDI", x: -0.9, z: 1.45, radio: 0.39, ancho: 0.35, delantera: true },
      { nombre: "ruedaDD", x: 0.9, z: 1.45, radio: 0.39, ancho: 0.35, delantera: true },
      { nombre: "ruedaTI", x: -0.9, z: -1.45, radio: 0.39, ancho: 0.35, delantera: false },
      { nombre: "ruedaTD", x: 0.9, z: -1.45, radio: 0.39, ancho: 0.35, delantera: false },
    ],
    llamas: [
      [-0.45, 0.4, -2.42],
      [0.45, 0.4, -2.42],
    ],
    alturaFoco: 1.1,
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

/** Aplica el color del equipo a las materiales PBR del GLB. */
function pintarMateriales(root: TransformNode, color: string, colorSecundario: string): void {
  for (const malla of root.getChildMeshes(false)) {
    const material = malla.material;
    if (!(material instanceof PBRMaterial)) continue;
    if (material.name.includes("Carroceria")) {
      material.albedoColor = Color3.FromHexString(color);
      material.metallic = 0.25;
      material.roughness = 0.35;
      material.clearCoat.isEnabled = true;
      material.clearCoat.intensity = 0.8;
      material.clearCoat.roughness = 0.06;
      material.environmentIntensity = 0.65;
      // Toque emisivo: el color no se apaga en la cara en sombra.
      material.emissiveColor = Color3.FromHexString(color).scale(0.05);
    } else if (material.name.includes("Secundario")) {
      material.albedoColor = Color3.FromHexString(colorSecundario);
      material.metallic = 0.5;
      material.roughness = 0.34;
      material.environmentIntensity = 1.1;
    }
  }
}

/**
 * Intenta construir un vehículo con la carrocería GLB de Blender.
 * Devuelve null si no hay modelo para ese tipo o si la carga falla.
 */
export async function cargarModeloVehiculoGLB(
  scene: Scene,
  tipo: string,
  color: string,
  colorSecundario: string,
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
    pintarMateriales(root, color, colorSecundario);

    const materiales: MaterialesVehiculo = crearMateriales(scene, color, colorSecundario);
    const ruedas: Rueda[] = spec.ruedas.map((r) =>
      crearRueda(r.nombre, r.x, r.z, r.radio, r.ancho, scene, root, materiales),
    );
    const delanteras = ruedas.filter((_, i) => spec.ruedas[i].delantera);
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
