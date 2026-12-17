/**
 * Modelos procedurales de auto: Hipercar, Fórmula 1 y NASCAR.
 * Cada función añade las piezas al nodo raíz y devuelve ruedas y llamas de nitro.
 */
import { Color3, DynamicTexture, MeshBuilder, StandardMaterial } from "@babylonjs/core";
import type { Mesh, Scene, TransformNode } from "@babylonjs/core";
import type { MaterialesVehiculo, ResultadoModelo } from "./PiezasVehiculo";
import { caja, crearLlamas, crearRueda } from "./PiezasVehiculo";
import { contextoTexto } from "./Texturas";

/** Superauto: carrocería ancha y baja, cabina de cristal, alerón trasero y faldones. */
export function construirHipercar(scene: Scene, root: TransformNode, mat: MaterialesVehiculo): ResultadoModelo {
  caja("chasis", [2.0, 0.44, 4.5], [0, 0.46, 0], mat.carroceria, root, scene);
  caja("capo", [1.86, 0.2, 1.55], [0, 0.74, 1.35], mat.carroceria, root, scene, [0.06, 0, 0]);
  caja("splitter", [2.08, 0.08, 0.5], [0, 0.27, 2.28], mat.secundario, root, scene);
  caja("cabina", [1.56, 0.46, 1.75], [0, 0.98, -0.25], mat.cristal, root, scene);
  caja("techo", [1.44, 0.08, 1.15], [0, 1.23, -0.35], mat.carroceria, root, scene);
  caja("faldonIzq", [0.1, 0.12, 2.5], [-1.02, 0.3, 0.05], mat.secundario, root, scene);
  caja("faldonDer", [0.1, 0.12, 2.5], [1.02, 0.3, 0.05], mat.secundario, root, scene);
  caja("aleron", [1.92, 0.07, 0.46], [0, 1.2, -2.05], mat.secundario, root, scene);
  caja("soporteIzq", [0.08, 0.34, 0.2], [-0.62, 1.02, -2.0], mat.negro, root, scene);
  caja("soporteDer", [0.08, 0.34, 0.2], [0.62, 1.02, -2.0], mat.negro, root, scene);
  caja("difusor", [1.9, 0.18, 0.26], [0, 0.34, -2.27], mat.secundario, root, scene);
  caja("aletaAleronIzq", [0.06, 0.22, 0.5], [-0.97, 1.22, -2.05], mat.secundario, root, scene);
  caja("aletaAleronDer", [0.06, 0.22, 0.5], [0.97, 1.22, -2.05], mat.secundario, root, scene);
  for (const x of [-0.66, -0.22, 0.22, 0.66]) {
    caja("aletaDifusor", [0.05, 0.18, 0.28], [x, 0.34, -2.22], mat.negro, root, scene);
  }
  caja("branquiaIzq", [0.05, 0.16, 0.6], [-1.01, 0.58, -0.85], mat.negro, root, scene);
  caja("branquiaDer", [0.05, 0.16, 0.6], [1.01, 0.58, -0.85], mat.negro, root, scene);
  caja("faroIzq", [0.44, 0.08, 0.06], [-0.6, 0.63, 2.25], mat.luzBlanca, root, scene);
  caja("faroDer", [0.44, 0.08, 0.06], [0.6, 0.63, 2.25], mat.luzBlanca, root, scene);
  caja("pilotoIzq", [0.5, 0.09, 0.06], [-0.58, 0.72, -2.27], mat.luzRoja, root, scene);
  caja("pilotoDer", [0.5, 0.09, 0.06], [0.58, 0.72, -2.27], mat.luzRoja, root, scene);

  const ruedas = [
    crearRueda("ruedaDI", -0.9, 1.42, 0.42, 0.34, scene, root, mat),
    crearRueda("ruedaDD", 0.9, 1.42, 0.42, 0.34, scene, root, mat),
    crearRueda("ruedaTI", -0.9, -1.42, 0.42, 0.34, scene, root, mat),
    crearRueda("ruedaTD", 0.9, -1.42, 0.42, 0.34, scene, root, mat),
  ];
  const llamas = crearLlamas("llama", [[-0.42, 0.44, -2.42], [0.42, 0.44, -2.42]], scene, root, mat.llama);
  return { ruedas, delanteras: ruedas.slice(0, 2), llamas };
}

/** Muscle car: capó largo, cabina compacta, franjas y alerón discreto. */
export function construirMustang(scene: Scene, root: TransformNode, mat: MaterialesVehiculo): ResultadoModelo {
  caja("carroceria", [1.94, 0.5, 4.7], [0, 0.56, 0], mat.carroceria, root, scene);
  caja("capo", [1.76, 0.16, 1.9], [0, 0.88, 1.25], mat.carroceria, root, scene, [0.03, 0, 0]);
  caja("tomaCapo", [0.5, 0.06, 0.4], [0, 0.97, 1.25], mat.negro, root, scene);
  caja("parrilla", [1.28, 0.22, 0.08], [0, 0.64, 2.38], mat.negro, root, scene);
  caja("parachoquesDel", [1.86, 0.2, 0.24], [0, 0.4, 2.32], mat.secundario, root, scene);
  caja("cabina", [1.58, 0.5, 1.7], [0, 1.06, -0.45], mat.carroceria, root, scene);
  caja("techo", [1.44, 0.08, 1.2], [0, 1.33, -0.5], mat.carroceria, root, scene);
  caja("parabrisas", [1.38, 0.34, 0.06], [0, 1.08, 0.42], mat.cristal, root, scene, [-0.42, 0, 0]);
  caja("luneta", [1.22, 0.3, 0.06], [0, 1.08, -1.3], mat.cristal, root, scene, [0.48, 0, 0]);
  caja("ventanaIzq", [0.05, 0.26, 0.86], [-0.8, 1.1, -0.45], mat.cristal, root, scene);
  caja("ventanaDer", [0.05, 0.26, 0.86], [0.8, 1.1, -0.45], mat.cristal, root, scene);
  caja("franjaIzq", [0.16, 0.02, 4.2], [-0.24, 0.96, 0.05], mat.secundario, root, scene);
  caja("franjaDer", [0.16, 0.02, 4.2], [0.24, 0.96, 0.05], mat.secundario, root, scene);
  caja("spoiler", [1.78, 0.06, 0.3], [0, 1.05, -2.2], mat.secundario, root, scene);
  caja("difusor", [1.72, 0.14, 0.24], [0, 0.34, -2.36], mat.negro, root, scene);
  caja("aletaSpoilerIzq", [0.05, 0.16, 0.32], [-0.9, 1.07, -2.2], mat.secundario, root, scene);
  caja("aletaSpoilerDer", [0.05, 0.16, 0.32], [0.9, 1.07, -2.2], mat.secundario, root, scene);
  caja("soporteSpoilerIzq", [0.07, 0.14, 0.16], [-0.52, 0.98, -2.16], mat.negro, root, scene);
  caja("soporteSpoilerDer", [0.07, 0.14, 0.16], [0.52, 0.98, -2.16], mat.negro, root, scene);
  for (const x of [-0.56, 0, 0.56]) {
    caja("aletaDifusor", [0.05, 0.14, 0.26], [x, 0.34, -2.32], mat.secundario, root, scene);
  }
  caja("faroIzq", [0.4, 0.1, 0.05], [-0.56, 0.78, 2.39], mat.luzBlanca, root, scene);
  caja("faroDer", [0.4, 0.1, 0.05], [0.56, 0.78, 2.39], mat.luzBlanca, root, scene);
  caja("pilotoIzq", [0.38, 0.12, 0.05], [-0.6, 0.8, -2.39], mat.luzRoja, root, scene);
  caja("pilotoDer", [0.38, 0.12, 0.05], [0.6, 0.8, -2.39], mat.luzRoja, root, scene);
  const ruedas = [
    crearRueda("ruedaDI", -0.9, 1.5, 0.4, 0.36, scene, root, mat),
    crearRueda("ruedaDD", 0.9, 1.5, 0.4, 0.36, scene, root, mat),
    crearRueda("ruedaTI", -0.9, -1.5, 0.4, 0.36, scene, root, mat),
    crearRueda("ruedaTD", 0.9, -1.5, 0.4, 0.36, scene, root, mat),
  ];
  const llamas = crearLlamas("llama", [[-0.4, 0.36, -2.5], [0.4, 0.36, -2.5]], scene, root, mat.llama);
  return { ruedas, delanteras: ruedas.slice(0, 2), llamas };
}

/** GT de capó largo y techo redondeado, con parrilla de lamas verticales. */
export function construirMercedes(scene: Scene, root: TransformNode, mat: MaterialesVehiculo): ResultadoModelo {
  caja("carroceria", [1.9, 0.48, 4.6], [0, 0.56, 0], mat.carroceria, root, scene);
  caja("capo", [1.72, 0.18, 1.95], [0, 0.86, 1.18], mat.carroceria, root, scene, [0.02, 0, 0]);
  caja("parrilla", [1.24, 0.3, 0.08], [0, 0.62, 2.32], mat.negro, root, scene);
  for (let i = -5; i <= 5; i++) {
    caja("lama" + i, [0.035, 0.26, 0.05], [i * 0.1, 0.62, 2.36], mat.llanta, root, scene);
  }
  caja("splitter", [1.88, 0.06, 0.3], [0, 0.28, 2.28], mat.secundario, root, scene);
  caja("cabina", [1.5, 0.48, 1.8], [0, 1.04, -0.45], mat.carroceria, root, scene);
  caja("techo", [1.36, 0.08, 1.1], [0, 1.3, -0.45], mat.carroceria, root, scene);
  caja("parabrisas", [1.34, 0.32, 0.06], [0, 1.06, 0.5], mat.cristal, root, scene, [-0.5, 0, 0]);
  caja("luneta", [1.2, 0.28, 0.06], [0, 1.04, -1.38], mat.cristal, root, scene, [0.55, 0, 0]);
  caja("ventanaIzq", [0.05, 0.24, 0.82], [-0.76, 1.08, -0.45], mat.cristal, root, scene);
  caja("ventanaDer", [0.05, 0.24, 0.82], [0.76, 1.08, -0.45], mat.cristal, root, scene);
  caja("aleron", [1.7, 0.06, 0.28], [0, 1.02, -2.12], mat.secundario, root, scene);
  caja("difusor", [1.74, 0.16, 0.24], [0, 0.32, -2.3], mat.negro, root, scene);
  caja("aletaAleronIzq", [0.05, 0.18, 0.34], [-0.86, 1.03, -2.12], mat.secundario, root, scene);
  caja("aletaAleronDer", [0.05, 0.18, 0.34], [0.86, 1.03, -2.12], mat.secundario, root, scene);
  caja("soporteAleronIzq", [0.06, 0.12, 0.14], [-0.48, 0.96, -2.1], mat.negro, root, scene);
  caja("soporteAleronDer", [0.06, 0.12, 0.14], [0.48, 0.96, -2.1], mat.negro, root, scene);
  for (const x of [-0.58, 0, 0.58]) {
    caja("aletaDifusor", [0.05, 0.16, 0.26], [x, 0.32, -2.26], mat.negro, root, scene);
  }
  caja("faroIzq", [0.46, 0.09, 0.05], [-0.54, 0.76, 2.33], mat.luzBlanca, root, scene);
  caja("faroDer", [0.46, 0.09, 0.05], [0.54, 0.76, 2.33], mat.luzBlanca, root, scene);
  caja("pilotoIzq", [0.42, 0.1, 0.05], [-0.56, 0.8, -2.33], mat.luzRoja, root, scene);
  caja("pilotoDer", [0.42, 0.1, 0.05], [0.56, 0.8, -2.33], mat.luzRoja, root, scene);
  const ruedas = [
    crearRueda("ruedaDI", -0.9, 1.45, 0.39, 0.35, scene, root, mat),
    crearRueda("ruedaDD", 0.9, 1.45, 0.39, 0.35, scene, root, mat),
    crearRueda("ruedaTI", -0.9, -1.45, 0.39, 0.35, scene, root, mat),
    crearRueda("ruedaTD", 0.9, -1.45, 0.39, 0.35, scene, root, mat),
  ];
  const llamas = crearLlamas("llama", [[-0.4, 0.36, -2.42], [0.4, 0.36, -2.42]], scene, root, mat.llama);
  return { ruedas, delanteras: ruedas.slice(0, 2), llamas };
}

/** Fórmula 1: monoplaza con ruedas expuestas, alerones y halo. */
export function construirF1(scene: Scene, root: TransformNode, mat: MaterialesVehiculo): ResultadoModelo {
  caja("monocasco", [0.64, 0.34, 3.2], [0, 0.42, 0.25], mat.carroceria, root, scene);
  caja("morro", [0.36, 0.22, 1.5], [0, 0.4, 2.1], mat.carroceria, root, scene);
  caja("punta", [0.56, 0.07, 0.4], [0, 0.3, 2.8], mat.secundario, root, scene);
  caja("aleronDelantero", [1.95, 0.07, 0.52], [0, 0.2, 2.62], mat.secundario, root, scene);
  caja("endplateIzq", [0.07, 0.28, 0.56], [-0.97, 0.24, 2.62], mat.carroceria, root, scene);
  caja("endplateDer", [0.07, 0.28, 0.56], [0.97, 0.24, 2.62], mat.carroceria, root, scene);
  caja("lateralIzq", [0.52, 0.4, 1.7], [-0.62, 0.42, -0.35], mat.carroceria, root, scene);
  caja("lateralDer", [0.52, 0.4, 1.7], [0.62, 0.42, -0.35], mat.carroceria, root, scene);
  caja("tomaIzq", [0.44, 0.26, 0.08], [-0.62, 0.46, 0.52], mat.negro, root, scene);
  caja("tomaDer", [0.44, 0.26, 0.08], [0.62, 0.46, 0.52], mat.negro, root, scene);
  caja("cabina", [0.5, 0.26, 0.82], [0, 0.7, -0.05], mat.cristal, root, scene);
  caja("halo", [0.68, 0.06, 0.06], [0, 0.9, 0.24], mat.secundario, root, scene);
  caja("haloIzq", [0.05, 0.24, 0.05], [-0.32, 0.8, 0.3], mat.secundario, root, scene);
  caja("haloDer", [0.05, 0.24, 0.05], [0.32, 0.8, 0.3], mat.secundario, root, scene);
  caja("airbox", [0.34, 0.3, 0.56], [0, 0.9, -0.56], mat.carroceria, root, scene);
  caja("motor", [0.5, 0.42, 1.5], [0, 0.7, -1.35], mat.carroceria, root, scene);
  caja("aleta", [0.06, 0.2, 1.25], [0, 1.0, -1.5], mat.secundario, root, scene);
  caja("soporteIzq", [0.08, 0.58, 0.2], [-0.3, 0.76, -2.3], mat.negro, root, scene);
  caja("soporteDer", [0.08, 0.58, 0.2], [0.3, 0.76, -2.3], mat.negro, root, scene);
  caja("aleronTrasero", [1.5, 0.09, 0.42], [0, 1.08, -2.42], mat.secundario, root, scene);
  caja("flapDrs", [1.44, 0.06, 0.2], [0, 1.27, -2.56], mat.carroceria, root, scene);
  caja("endplateTrasIzq", [0.06, 0.52, 0.56], [-0.76, 1.0, -2.45], mat.secundario, root, scene);
  caja("endplateTrasDer", [0.06, 0.52, 0.56], [0.76, 1.0, -2.45], mat.secundario, root, scene);
  caja("luzFreno", [0.16, 0.14, 0.06], [0, 0.78, -2.84], mat.luzRoja, root, scene);
  // Suspensiones visibles.
  for (const lado of [-1, 1]) {
    caja("brazoDel", [0.5, 0.04, 0.07], [lado * 0.6, 0.44, 1.58], mat.negro, root, scene);
    caja("brazoTras", [0.5, 0.04, 0.07], [lado * 0.6, 0.46, -1.52], mat.negro, root, scene);
  }
  const ruedas = [
    crearRueda("ruedaDI", -0.92, 1.58, 0.36, 0.34, scene, root, mat),
    crearRueda("ruedaDD", 0.92, 1.58, 0.36, 0.34, scene, root, mat),
    crearRueda("ruedaTI", -0.9, -1.5, 0.4, 0.44, scene, root, mat),
    crearRueda("ruedaTD", 0.9, -1.5, 0.4, 0.44, scene, root, mat),
  ];
  const llamas = crearLlamas("llama", [[0, 0.8, -2.9]], scene, root, mat.llama);
  return { ruedas, delanteras: ruedas.slice(0, 2), llamas };
}

/** NASCAR: stock car con cabina, parabrisas, alerón trasero y número en el techo. */
export function construirNascar(
  scene: Scene,
  root: TransformNode,
  mat: MaterialesVehiculo,
  numero?: string,
): ResultadoModelo {
  caja("carroceria", [1.96, 0.52, 4.9], [0, 0.58, 0], mat.carroceria, root, scene);
  caja("capo", [1.78, 0.14, 1.7], [0, 0.9, 1.45], mat.carroceria, root, scene);
  caja("frontal", [1.94, 0.34, 0.2], [0, 0.6, 2.42], mat.carroceria, root, scene);
  caja("splitter", [2.02, 0.07, 0.32], [0, 0.3, 2.5], mat.negro, root, scene);
  caja("rejilla", [0.92, 0.16, 0.05], [0, 0.66, 2.53], mat.negro, root, scene);
  caja("cabina", [1.72, 0.44, 1.9], [0, 1.2, -0.35], mat.carroceria, root, scene);
  caja("techo", [1.62, 0.08, 1.4], [0, 1.45, -0.4], mat.carroceria, root, scene);
  caja("parabrisas", [1.5, 0.32, 0.06], [0, 1.24, 0.62], mat.cristal, root, scene, [-0.35, 0, 0]);
  caja("luneta", [1.36, 0.28, 0.06], [0, 1.24, -1.31], mat.cristal, root, scene, [0.3, 0, 0]);
  caja("ventanaIzq", [0.05, 0.28, 1.0], [-0.88, 1.26, -0.35], mat.cristal, root, scene);
  caja("ventanaDer", [0.05, 0.28, 1.0], [0.88, 1.26, -0.35], mat.cristal, root, scene);
  caja("maletero", [1.84, 0.2, 0.9], [0, 0.92, -2.0], mat.carroceria, root, scene);
  caja("parachoquesTras", [1.96, 0.38, 0.2], [0, 0.55, -2.45], mat.carroceria, root, scene);
  caja("spoiler", [1.86, 0.08, 0.36], [0, 1.18, -2.3], mat.secundario, root, scene);
  caja("aletaSpoilerIzq", [0.05, 0.22, 0.42], [-0.93, 1.14, -2.3], mat.secundario, root, scene);
  caja("aletaSpoilerDer", [0.05, 0.22, 0.42], [0.93, 1.14, -2.3], mat.secundario, root, scene);
  for (const x of [-0.62, -0.21, 0.21, 0.62]) {
    caja("aletaDifusor", [0.05, 0.2, 0.3], [x, 0.4, -2.38], mat.negro, root, scene);
  }
  caja("franjaIzq", [0.03, 0.22, 3.5], [-0.99, 0.7, 0.15], mat.secundario, root, scene);
  caja("franjaDer", [0.03, 0.22, 3.5], [0.99, 0.7, 0.15], mat.secundario, root, scene);
  caja("faroIzq", [0.38, 0.12, 0.05], [-0.68, 0.74, 2.53], mat.luzBlanca, root, scene);
  caja("faroDer", [0.38, 0.12, 0.05], [0.68, 0.74, 2.53], mat.luzBlanca, root, scene);
  caja("pilotoIzq", [0.42, 0.1, 0.05], [-0.64, 0.78, -2.56], mat.luzRoja, root, scene);
  caja("pilotoDer", [0.42, 0.1, 0.05], [0.64, 0.78, -2.56], mat.luzRoja, root, scene);

  if (numero) crearPanelNumero(scene, root, numero, PANEL_TECHO_PROCEDURAL);

  const ruedas = [
    crearRueda("ruedaDI", -0.88, 1.5, 0.42, 0.36, scene, root, mat),
    crearRueda("ruedaDD", 0.88, 1.5, 0.42, 0.36, scene, root, mat),
    crearRueda("ruedaTI", -0.88, -1.5, 0.42, 0.36, scene, root, mat),
    crearRueda("ruedaTD", 0.88, -1.5, 0.42, 0.36, scene, root, mat),
  ];
  const llamas = crearLlamas("llama", [[-0.36, 0.36, -2.6], [0.36, 0.36, -2.6]], scene, root, mat.llama);
  return { ruedas, delanteras: ruedas.slice(0, 2), llamas };
}

/** Posición y tamaño del panel de número sobre el techo (coordenadas locales del vehículo). */
export interface PanelNumero {
  y: number;
  z: number;
  ancho: number;
  largo: number;
}

// Techo de la carrocería GLB de NASCAR (alto 1,25 m) y del respaldo procedural (alto 1,49 m).
const PANEL_TECHO_GLB: PanelNumero = { y: 1.258, z: -0.24, ancho: 1.0, largo: 0.82 };
const PANEL_TECHO_PROCEDURAL: PanelNumero = { y: 1.5, z: -0.4, ancho: 1.2, largo: 1.0 };

/**
 * Panel del número de carreras sobre el techo del NASCAR. Lo usan la carrocería GLB
 * (por defecto, techo a 1,25 m) y el modelo procedural de respaldo.
 */
export function crearPanelNumero(
  scene: Scene,
  root: TransformNode,
  numero: string,
  ubicacion: PanelNumero = PANEL_TECHO_GLB,
): Mesh {
  const panel = MeshBuilder.CreateGround(
    "panelNumero",
    { width: ubicacion.ancho, height: ubicacion.largo },
    scene,
  );
  panel.position.set(0, ubicacion.y, ubicacion.z);
  panel.rotation.x = 0.028;
  panel.parent = root;
  panel.isPickable = false;
  panel.material = crearMaterialNumero(scene, numero);
  return panel;
}

/** Material con el número de carreras sobre panel claro (para el techo del NASCAR). */
function crearMaterialNumero(scene: Scene, numero: string): StandardMaterial {
  const tex = new DynamicTexture("texNumero", { width: 128, height: 128 }, scene, true);
  const ctx = contextoTexto(tex);
  ctx.fillStyle = "#f4f6fa";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#11141c";
  ctx.fillRect(4, 4, 120, 120);
  ctx.fillStyle = "#f4f6fa";
  ctx.fillRect(10, 10, 108, 108);
  ctx.fillStyle = "#11141c";
  ctx.font = "bold 84px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(numero, 64, 70);
  tex.update();
  const m = new StandardMaterial("matNumero", scene);
  m.diffuseTexture = tex;
  m.emissiveTexture = tex;
  m.emissiveColor = new Color3(0.6, 0.6, 0.6);
  m.specularColor = new Color3(0.1, 0.1, 0.1);
  return m;
}
