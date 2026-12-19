/**
 * Calcomanías y libreas de los vehículos.
 * Todo se dibuja en canvas (DynamicTexture): no hay assets externos ni logotipos
 * registrados. Los nombres de patrocinador son genéricos/alusivos (APEX, NITRO,
 * TURBO, GP, VELOCIDAD, RUSH) y los números son de carrera.
 *
 * Hay dos caminos:
 * - GLB: `aplicarLibreaGLB` pinta un atlas 1024×1024 y lo asigna a las mallas
 *   conformes `Calcos` que ya trae cada modelo de Blender (ver AtlasLibrea.ts).
 * - Procedimental (respaldo): `aplicarLibrea` coloca cajas delgadas con texto
 *   cerca de la carrocería; así el juego sigue funcionando sin los GLB.
 */
import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  PBRMaterial,
  StandardMaterial,
} from "@babylonjs/core";
import type { Mesh, Scene, TransformNode } from "@babylonjs/core";
import type { MaterialesVehiculo } from "./PiezasVehiculo";
import { crearAtlasLibrea } from "./AtlasLibrea";

/** Patrocinadores genéricos alusivos, sin marcas reales. */
const PATROCINADORES = ["APEX", "NITRO", "TURBO", "GP", "VELOCIDAD", "RUSH"];

/** Crea una DynamicTexture con texto centrado sobre fondo opaco. */
function textoCalcomania(
  scene: Scene,
  texto: string,
  opciones: {
    ancho?: number;
    alto?: number;
    fondo?: string;
    textoColor?: string;
    borde?: string;
    tamanoFuente?: number;
  } = {},
): DynamicTexture {
  const {
    ancho = 256,
    alto = 128,
    fondo = "#11141c",
    textoColor = "#f4f6fa",
    borde,
    tamanoFuente = 64,
  } = opciones;
  const tex = new DynamicTexture("texCalcomania", { width: ancho, height: alto }, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, ancho, alto);
  if (borde) {
    ctx.strokeStyle = borde;
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, ancho - 8, alto - 8);
  }
  ctx.fillStyle = textoColor;
  ctx.font = `bold ${tamanoFuente}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(texto, ancho / 2, alto / 2);
  tex.update();
  return tex;
}

/** Material de calcomanía a partir de una DynamicTexture (emisiva para leerla de noche). */
function materialCalcomania(scene: Scene, tex: DynamicTexture): StandardMaterial {
  const m = new StandardMaterial("matCalcomania", scene);
  m.diffuseColor = new Color3(1, 1, 1);
  m.emissiveColor = new Color3(0.5, 0.5, 0.5);
  m.specularColor = new Color3(0, 0, 0);
  m.diffuseTexture = tex;
  m.emissiveTexture = tex;
  m.disableLighting = true;
  m.backFaceCulling = false;
  return m;
}

/**
 * Coloca una calcomanía delgada sobre el vehículo.
 * `cara` define el eje normal: "izq"/"der" (±X), "delante"/"detras" (±Z), "techo" (+Y).
 */
export function pegarCalcomania(
  scene: Scene,
  root: TransformNode,
  tex: DynamicTexture,
  nombre: string,
  cara: "izq" | "der" | "delante" | "detras" | "techo",
  pos: [number, number, number],
  rot?: [number, number, number],
  escala = [1, 1, 1],
): Mesh {
  const m = MeshBuilder.CreateBox(
    nombre,
    { width: 1, height: 1, depth: 0.015 },
    scene,
  );
  m.material = materialCalcomania(scene, tex);
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.scaling.set(escala[0], escala[1], escala[2]);
  // Orientación según la cara de la carrocería.
  if (cara === "izq" || cara === "der") {
    m.rotation.y = cara === "izq" ? Math.PI / 2 : -Math.PI / 2;
  } else if (cara === "techo") {
    m.rotation.x = Math.PI / 2;
  }
  m.parent = root;
  m.isPickable = false;
  return m;
}

/**
 * Añade una franja decorativa (paralelépípedo fino) que recorre el vehículo.
 */
export function pegarFranja(
  scene: Scene,
  root: TransformNode,
  color: string,
  nombre: string,
  tam: [number, number, number],
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
): Mesh {
  const m = MeshBuilder.CreateBox(nombre, { width: tam[0], height: tam[1], depth: tam[2] }, scene);
  const mat = new StandardMaterial("matFranja", scene);
  mat.diffuseColor = Color3.FromHexString(color);
  mat.emissiveColor = Color3.FromHexString(color).scale(0.35);
  mat.specularColor = new Color3(0, 0, 0);
  mat.disableLighting = true;
  m.material = mat;
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.parent = root;
  m.isPickable = false;
  return m;
}

/** Número grande de carreras (estilo NASCAR), legible a distancia. */
export function pegarNumero(
  scene: Scene,
  root: TransformNode,
  numero: string,
  cara: "izq" | "der" | "techo",
  pos: [number, number, number],
  escala = [1, 1, 1],
): Mesh {
  const lado = Math.max(128, numero.length * 64);
  const tex = textoCalcomania(scene, numero, {
    ancho: lado,
    alto: Math.max(128, lado * 0.6),
    fondo: "#11141c",
    textoColor: "#f4f6fa",
    borde: "#f4f6fa",
    tamanoFuente: Math.floor(lado * 0.55),
  });
  return pegarCalcomania(scene, root, tex, `numero_${nombreCara(cara)}`, cara, pos, undefined, escala);
}

function nombreCara(cara: string): string {
  return cara === "techo" ? "techo" : cara === "izq" ? "ladoI" : cara === "der" ? "ladoD" : cara;
}

/**
 * Aplica una librea completa al vehículo según su tipo y categoría.
 * `numero` es el de carrera (jugador "01", rivales según rivales.json).
 */
export function aplicarLibrea(
  tipo: string,
  categoria: { color: string; colorSecundario: string },
  root: TransformNode,
  scene: Scene,
  _mat: MaterialesVehiculo,
  numero?: string,
): void {
  const { color, colorSecundario } = categoria;
  const n = numero ?? "01";

  switch (tipo) {
    case "nascar":
      libreaNascar(scene, root, color, colorSecundario, n);
      break;
    case "f1":
      libreaF1(scene, root, color, colorSecundario, n);
      break;
    case "motogp":
      libreaMotoGP(scene, root, color, colorSecundario, n);
      break;
    default:
      libreaAutoDeportivo(scene, root, tipo, color, colorSecundario, n);
      break;
  }
}

/* ------------------------------------------------------------------ */
/* Libreas por categoría                                              */
/* ------------------------------------------------------------------ */

function libreaAutoDeportivo(
  scene: Scene,
  root: TransformNode,
  tipo: string,
  color: string,
  colorSecundario: string,
  numero: string,
): void {
  // Dos tonos ya los lleva el material; aquí añaden calcomanías alusivas.
  // Franja central sobre el capó (color secundario).
  pegarFranja(
    scene,
    root,
    colorSecundario,
    "franjaCapo",
    [0.14, 0.02, 2.2],
    [0, 1.0, 0.6],
    [0, 0, 0],
  );
  // Número en ambas puertas laterales.
  const texNum = textoCalcomania(scene, numero, {
    ancho: 220,
    alto: 220,
    fondo: "#11141c",
    textoColor: "#f4f6fa",
    borde: colorSecundario,
    tamanoFuente: 120,
  });
  const escalaPuerta = tipo === "lamborghini" ? [0.9, 0.9, 1] : [1, 1, 1];
  pegarCalcomania(scene, root, texNum, "numeroPuertaI", "izq", [-0.95, 0.85, 0], undefined, escalaPuerta);
  pegarCalcomania(scene, root, texNum, "numeroPuertaD", "der", [0.95, 0.85, 0], undefined, escalaPuerta);
  // Patrocinador pequeño en el alerón trasero (solo si hay alerón alto: lamborghini/skyline/supra).
  if (tipo === "lamborghini" || tipo === "skyline" || tipo === "supra") {
    pegarCalcomania(
      scene,
      root,
      textoCalcomania(scene, "APEX", { ancho: 160, alto: 70, fondo: color, textoColor: "#fff" }),
      "patroAleron",
      "detras",
      [0, 1.25, -2.05],
      [0, 0, 0],
      [0.85, 0.85, 1],
    );
  }
}

function libreaNascar(
  scene: Scene,
  root: TransformNode,
  _color: string,
  colorSecundario: string,
  numero: string,
): void {
  // Número enorme en el techo (reutiliza el panel existente; aquí se refuerza con calco lateral).
  pegarFranja(
    scene,
    root,
    colorSecundario,
    "franjaLateralI",
    [0.04, 0.22, 3.6],
    [-0.99, 0.7, 0.15],
    [0, 0, 0],
  );
  pegarFranja(
    scene,
    root,
    colorSecundario,
    "franjaLateralD",
    [0.04, 0.22, 3.6],
    [0.99, 0.7, 0.15],
    [0, 0, 0],
  );
  // Número en puertas laterales.
  const texNum = textoCalcomania(scene, numero, {
    ancho: 260,
    alto: 260,
    fondo: "#11141c",
    textoColor: "#f4f6fa",
    borde: "#f4f6fa",
    tamanoFuente: 140,
  });
  pegarCalcomania(scene, root, texNum, "numeroPuertaI", "izq", [-0.95, 0.95, -0.2], undefined, [1, 1, 1]);
  pegarCalcomania(scene, root, texNum, "numeroPuertaD", "der", [0.95, 0.95, -0.2], undefined, [1, 1, 1]);
  // Patrocinadores laterales tipo NASCAR (varios stickers pequeños).
  const sponsors = PATROCINADORES.slice(0, 3);
  let offsetZ = 0.4;
  for (const s of sponsors) {
    pegarCalcomania(
      scene,
      root,
      textoCalcomania(scene, s, { ancho: 180, alto: 70, fondo: colorSecundario, textoColor: "#f4f6fa" }),
      `patroNascarI_${s}`,
      "izq",
      [-0.99, 1.05, offsetZ],
      undefined,
      [0.65, 0.65, 1],
    );
    pegarCalcomania(
      scene,
      root,
      textoCalcomania(scene, s, { ancho: 180, alto: 70, fondo: colorSecundario, textoColor: "#f4f6fa" }),
      `patroNascarD_${s}`,
      "der",
      [0.99, 1.05, offsetZ],
      undefined,
      [0.65, 0.65, 1],
    );
    offsetZ += 0.75;
  }
}

function libreaF1(
  scene: Scene,
  root: TransformNode,
  color: string,
  colorSecundario: string,
  numero: string,
): void {
  // Número en el morro y en los pontones laterales.
  pegarCalcomania(
    scene,
    root,
    textoCalcomania(scene, numero, { ancho: 200, alto: 110, fondo: colorSecundario, textoColor: "#fff", tamanoFuente: 90 }),
    "numeroMorro",
    "delante",
    [0, 0.5, 2.75],
    [0, 0, 0],
    [0.7, 0.7, 1],
  );
  pegarFranja(scene, root, colorSecundario, "franjaF1I", [0.05, 0.42, 1.5], [-0.62, 0.6, -0.35], [0, 0, 0]);
  pegarFranja(scene, root, colorSecundario, "franjaF1D", [0.05, 0.42, 1.5], [0.62, 0.6, -0.35], [0, 0, 0]);
  pegarCalcomania(
    scene,
    root,
    textoCalcomania(scene, "GP", { ancho: 150, alto: 70, fondo: color, textoColor: "#fff" }),
    "patroF1",
    "izq",
    [-0.62, 0.62, 0.6],
    undefined,
    [0.55, 0.55, 1],
  );
}

let contadorLibreas = 0;

/**
 * Aplica la librea a los GLB con mallas `Calcos` conformes: un único atlas
 * 1024×1024 por vehículo se asigna a todas las calcomanías del modelo. Devuelve
 * `false` si el GLB no trae calcomanías (entonces se usa la librea de cajas).
 */
export function aplicarLibreaGLB(
  tipo: string,
  categoria: { color: string; colorSecundario: string },
  root: TransformNode,
  scene: Scene,
  numero?: string,
): boolean {
  const mallas = root.getChildMeshes(false).filter((malla) => {
    const mat = malla.material;
    return mat instanceof PBRMaterial && mat.name.includes("Calco");
  });
  if (mallas.length === 0) return false;

  const atlas = crearAtlasLibrea(scene, {
    tipo,
    numero: numero ?? "01",
    color: categoria.color,
    colorSecundario: categoria.colorSecundario,
  });
  // Material propio del vehículo: al destruir la raíz se liberan material y atlas.
  const material = new PBRMaterial(`librea_${tipo}_${++contadorLibreas}`, scene);
  material.albedoTexture = atlas;
  material.albedoColor = Color3.White();
  material.metallic = 0.05;
  material.roughness = 0.55;
  material.emissiveTexture = atlas;
  // Emisivo suave: las pegatinas siguen legibles de noche sin iluminar de más.
  material.emissiveColor = new Color3(0.38, 0.38, 0.38);
  material.backFaceCulling = true;
  for (const malla of mallas) {
    malla.material = material;
    malla.isPickable = false;
  }
  return true;
}

function libreaMotoGP(
  scene: Scene,
  root: TransformNode,
  _color: string,
  colorSecundario: string,
  numero: string,
): void {
  // Número en el carenado lateral y en el depósito.
  pegarCalcomania(
    scene,
    root,
    textoCalcomania(scene, numero, { ancho: 200, alto: 140, fondo: "#11141c", textoColor: "#f4f6fa", tamanoFuente: 100 }),
    "numeroMoto",
    "izq",
    [-0.3, 0.85, 0.55],
    undefined,
    [0.85, 0.85, 1],
  );
  pegarFranja(scene, root, colorSecundario, "franjaMoto", [0.1, 0.06, 0.9], [0, 1.0, 0.62], [0, 0, 0]);
}
