/**
 * Piezas y materiales compartidos por todos los modelos de vehículo.
 * Convención local: +Z es hacia delante, +X a la derecha, +Y arriba; el origen está en el suelo.
 */
import { Color3, Mesh, MeshBuilder, PBRMaterial, StandardMaterial, TransformNode } from "@babylonjs/core";
import type { Material, Scene } from "@babylonjs/core";

export interface MaterialesVehiculo {
  carroceria: PBRMaterial;
  secundario: PBRMaterial;
  negro: PBRMaterial;
  goma: PBRMaterial;
  cristal: PBRMaterial;
  luzBlanca: StandardMaterial;
  luzRoja: StandardMaterial;
  llama: StandardMaterial;
  llanta: PBRMaterial;
}

export { crearRueda } from "./Rueda";

export interface Rueda {
  pivote: TransformNode;
  giro: TransformNode;
  radio: number;
}

export interface ResultadoModelo {
  ruedas: Rueda[];
  delanteras: Rueda[];
  llamas: Mesh[];
}

/**
 * Crea el juego de materiales del vehículo a partir de sus dos colores.
 * La carrocería usa PBR con barniz (clearcoat) para reflejar el entorno,
 * imitando la pintura de los superautos reales.
 */
export function crearMateriales(scene: Scene, color: string, colorSecundario: string): MaterialesVehiculo {
  const pbr = (
    nombre: string,
    hex: string,
    metallic: number,
    roughness: number,
    alpha = 1,
  ): PBRMaterial => {
    const m = new PBRMaterial(nombre, scene);
    // Los colores del JSON son sRGB y el PBR de Babylon trabaja en lineal.
    m.albedoColor = Color3.FromHexString(hex).toLinearSpace();
    m.metallic = metallic;
    m.roughness = roughness;
    if (alpha < 1) {
      m.alpha = alpha;
      m.transparencyMode = PBRMaterial.MATERIAL_ALPHABLEND;
      m.backFaceCulling = false;
    }
    return m;
  };

  // Pintura del equipo: color saturado con barniz brillante encima. El metalizado es bajo
  // para que el pigmento no se lave con el entorno y las zonas en sombra conserven el tono.
  const carroceria = pbr("carroceria", color, 0.08, 0.3);
  carroceria.clearCoat.isEnabled = true;
  carroceria.clearCoat.intensity = 0.9;
  carroceria.clearCoat.roughness = 0.05;
  carroceria.environmentIntensity = 0.55;
  carroceria.emissiveColor = Color3.FromHexString(color).toLinearSpace().scale(0.05);

  // Segunda pintura (franja central, techo y detalles): también con barniz para que
  // ambos tonos brillen igual aunque el color secundario sea claro.
  const secundario = pbr("secundario", colorSecundario, 0.14, 0.32);
  secundario.clearCoat.isEnabled = true;
  secundario.clearCoat.intensity = 0.65;
  secundario.clearCoat.roughness = 0.1;
  secundario.environmentIntensity = 0.65;
  secundario.emissiveColor = Color3.FromHexString(colorSecundario).toLinearSpace().scale(0.035);

  const negro = pbr("negro", "#111318", 0.15, 0.7);
  const goma = pbr("goma", "#1b1c21", 0.0, 0.86);
  goma.environmentIntensity = 0.5;
  const cristal = pbr("cristal", "#0c1a2b", 0.35, 0.05, 0.72);
  cristal.environmentIntensity = 1.4;
  // Llanta de aleación clara: el metalizado no debe depender solo de reflejar el cielo
  // (en la cara en sombra los radios deben seguir leyéndose plateados).
  // Cintura ligeramente más apagada para que el blanco no reviente en pantalla.
  const llanta = pbr("llanta", "#cfd5df", 0.35, 0.3);
  llanta.environmentIntensity = 1.0;
  llanta.emissiveColor = Color3.FromHexString("#aab3c2").toLinearSpace().scale(0.12);

  const luzBlanca = new StandardMaterial("luzBlanca", scene);
  luzBlanca.emissiveColor = new Color3(1.7, 1.55, 1.2);
  luzBlanca.diffuseColor = new Color3(0, 0, 0);
  luzBlanca.specularColor = new Color3(0, 0, 0);
  luzBlanca.disableLighting = true;

  const luzRoja = new StandardMaterial("luzRoja", scene);
  luzRoja.emissiveColor = new Color3(1.9, 0.12, 0.1);
  luzRoja.diffuseColor = new Color3(0, 0, 0);
  luzRoja.specularColor = new Color3(0, 0, 0);
  luzRoja.disableLighting = true;

  const llama = new StandardMaterial("llamaNitro", scene);
  llama.emissiveColor = new Color3(0.45, 1.25, 2.1);
  llama.diffuseColor = new Color3(0, 0, 0);
  llama.specularColor = new Color3(0, 0, 0);
  llama.disableLighting = true;
  llama.backFaceCulling = false;

  return { carroceria, secundario, negro, goma, cristal, luzBlanca, luzRoja, llama, llanta };
}

/** Crea una caja con material, posición y rotación opcionales. */
export function caja(
  nombre: string,
  tam: [number, number, number],
  pos: [number, number, number],
  material: Material,
  parent: TransformNode,
  scene: Scene,
  rot?: [number, number, number],
): Mesh {
  const m = MeshBuilder.CreateBox(nombre, { width: tam[0], height: tam[1], depth: tam[2] }, scene);
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.material = material;
  m.parent = parent;
  m.isPickable = false;
  return m;
}

/** Crea un cilindro con material, posición y rotación opcionales. */
export function cilindro(
  nombre: string,
  diametroArriba: number,
  diametroAbajo: number,
  altura: number,
  pos: [number, number, number],
  material: Material,
  parent: TransformNode,
  scene: Scene,
  rot?: [number, number, number],
  teselado = 10,
): Mesh {
  const m = MeshBuilder.CreateCylinder(
    nombre,
    { diameterTop: diametroArriba, diameterBottom: diametroAbajo, height: altura, tessellation: teselado },
    scene,
  );
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.material = material;
  m.parent = parent;
  m.isPickable = false;
  return m;
}

/** Conos de llama de nitro (apagados por defecto) en las salidas de escape indicadas. */
export function crearLlamas(
  nombre: string,
  posiciones: Array<[number, number, number]>,
  scene: Scene,
  parent: TransformNode,
  material: StandardMaterial,
): Mesh[] {
  return posiciones.map((p, i) => {
    const llama = MeshBuilder.CreateCylinder(nombre + i, { height: 1.3, diameterTop: 0, diameterBottom: 0.24, tessellation: 8 }, scene);
    // El eje +Y del cono apunta hacia atrás (-Z) al rotar -90° en X.
    llama.rotation.x = -Math.PI / 2;
    llama.position.set(p[0], p[1], p[2] - 0.65);
    llama.material = material;
    llama.parent = parent;
    llama.isPickable = false;
    llama.setEnabled(false);
    return llama;
  });
}
