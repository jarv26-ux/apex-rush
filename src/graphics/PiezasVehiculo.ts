/**
 * Piezas y materiales compartidos por todos los modelos de vehículo.
 * Convención local: +Z es hacia delante, +X a la derecha, +Y arriba; el origen está en el suelo.
 */
import { Color3, MeshBuilder, PBRMaterial, StandardMaterial, TransformNode } from "@babylonjs/core";
import type { Material, Mesh, Scene } from "@babylonjs/core";

export interface MaterialesVehiculo {
  carroceria: PBRMaterial;
  secundario: PBRMaterial;
  negro: PBRMaterial;
  cristal: PBRMaterial;
  luzBlanca: StandardMaterial;
  luzRoja: StandardMaterial;
  llama: StandardMaterial;
  llanta: PBRMaterial;
}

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
    m.albedoColor = Color3.FromHexString(hex);
    m.metallic = metallic;
    m.roughness = roughness;
    if (alpha < 1) {
      m.alpha = alpha;
      m.transparencyMode = PBRMaterial.MATERIAL_ALPHABLEND;
      m.backFaceCulling = false;
    }
    return m;
  };

  // Pintura del equipo: metalizada y con barniz brillante. El toque emisivo mantiene
  // vivo el color del vehículo en las zonas en sombra del atardecer.
  const carroceria = pbr("carroceria", color, 0.25, 0.35);
  carroceria.clearCoat.isEnabled = true;
  carroceria.clearCoat.intensity = 0.8;
  carroceria.clearCoat.roughness = 0.06;
  carroceria.environmentIntensity = 0.65;
  carroceria.emissiveColor = Color3.FromHexString(color).scale(0.05);

  // Detalles oscuros (faldones, alerón, difusor).
  const secundario = pbr("secundario", colorSecundario, 0.5, 0.34);
  secundario.clearCoat.isEnabled = true;
  secundario.clearCoat.intensity = 0.6;
  secundario.clearCoat.roughness = 0.12;
  secundario.environmentIntensity = 1.1;

  const negro = pbr("negro", "#111318", 0.15, 0.7);
  const cristal = pbr("cristal", "#0c1a2b", 0.35, 0.05, 0.72);
  cristal.environmentIntensity = 1.4;
  const llanta = pbr("llanta", "#b9c0cc", 0.9, 0.25);
  llanta.environmentIntensity = 1.1;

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

  return { carroceria, secundario, negro, cristal, luzBlanca, luzRoja, llama, llanta };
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

/** Rueda con pivote de dirección y nodo interno para el giro de rodadura. */
export function crearRueda(
  nombre: string,
  x: number,
  z: number,
  radio: number,
  ancho: number,
  scene: Scene,
  parent: TransformNode,
  mat: MaterialesVehiculo,
): Rueda {
  const pivote = new TransformNode(nombre + "Pivote", scene);
  pivote.parent = parent;
  pivote.position.set(x, radio, z);
  const giro = new TransformNode(nombre + "Giro", scene);
  giro.parent = pivote;
  const neumatico = MeshBuilder.CreateCylinder(nombre + "Neumatico", { height: ancho, diameter: radio * 2, tessellation: 14 }, scene);
  neumatico.rotation.z = Math.PI / 2;
  neumatico.material = mat.negro;
  neumatico.parent = giro;
  neumatico.isPickable = false;
  const rin = MeshBuilder.CreateCylinder(nombre + "Rin", { height: ancho + 0.03, diameter: radio * 1.15, tessellation: 10 }, scene);
  rin.rotation.z = Math.PI / 2;
  rin.material = mat.llanta;
  rin.parent = giro;
  rin.isPickable = false;
  return { pivote, giro, radio };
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
