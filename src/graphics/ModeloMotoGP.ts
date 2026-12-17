/**
 * Modelo procedural de MotoGP: moto con carenado, horquilla, escape y piloto inclinado.
 * El piloto va en la misma raíz para que la moto se incline completa en curva.
 */
import { MeshBuilder } from "@babylonjs/core";
import type { Scene, TransformNode } from "@babylonjs/core";
import type { MaterialesVehiculo, ResultadoModelo } from "./PiezasVehiculo";
import { caja, cilindro, crearLlamas, crearRueda } from "./PiezasVehiculo";

/** Construye la moto y su piloto sobre el nodo raíz. */
export function construirMotoGP(scene: Scene, root: TransformNode, mat: MaterialesVehiculo): ResultadoModelo {
  // Parte ciclo.
  caja("motor", [0.34, 0.42, 0.95], [0, 0.58, 0.02], mat.secundario, root, scene);
  caja("deposito", [0.42, 0.28, 0.55], [0, 0.92, 0.08], mat.carroceria, root, scene);
  caja("carenado", [0.5, 0.46, 0.5], [0, 0.82, 0.58], mat.carroceria, root, scene);
  cilindro("morro", 0.02, 0.36, 0.55, [0, 0.86, 0.95], mat.carroceria, root, scene, [Math.PI / 2, 0, 0], 10);
  caja("cupula", [0.36, 0.28, 0.06], [0, 1.08, 0.66], mat.cristal, root, scene, [-0.55, 0, 0]);
  caja("colin", [0.32, 0.2, 0.62], [0, 0.96, -0.52], mat.carroceria, root, scene, [0.18, 0, 0]);
  caja("carenadoLatIzq", [0.09, 0.32, 0.58], [-0.27, 0.72, 0.34], mat.carroceria, root, scene);
  caja("carenadoLatDer", [0.09, 0.32, 0.58], [0.27, 0.72, 0.34], mat.carroceria, root, scene);
  caja("wingletIzq", [0.2, 0.03, 0.2], [-0.36, 0.86, 0.6], mat.secundario, root, scene, [0, 0, 0.2]);
  caja("wingletDer", [0.2, 0.03, 0.2], [0.36, 0.86, 0.6], mat.secundario, root, scene, [0, 0, -0.2]);
  caja("colaAleta", [0.22, 0.04, 0.34], [0, 0.92, -0.8], mat.secundario, root, scene, [0.35, 0, 0]);
  cilindro("escape", 0.1, 0.13, 0.56, [0.27, 0.5, -0.58], mat.llanta, root, scene, [Math.PI / 2, 0, 0], 10);
  cilindro("salidaEscape", 0.15, 0.12, 0.12, [0.27, 0.5, -0.9], mat.negro, root, scene, [Math.PI / 2, 0, 0], 10);
  caja("horquillaIzq", [0.045, 0.72, 0.07], [-0.13, 0.56, 0.76], mat.secundario, root, scene, [-0.35, 0, 0]);
  caja("horquillaDer", [0.045, 0.72, 0.07], [0.13, 0.56, 0.76], mat.secundario, root, scene, [-0.35, 0, 0]);
  caja("manillar", [0.62, 0.05, 0.06], [0, 1.08, 0.48], mat.negro, root, scene);
  caja("basculanteIzq", [0.05, 0.07, 0.7], [-0.16, 0.5, -0.4], mat.secundario, root, scene);
  caja("basculanteDer", [0.05, 0.07, 0.7], [0.16, 0.5, -0.4], mat.secundario, root, scene);
  caja("estriberaIzq", [0.08, 0.05, 0.12], [-0.24, 0.42, -0.2], mat.negro, root, scene);
  caja("estriberaDer", [0.08, 0.05, 0.12], [0.24, 0.42, -0.2], mat.negro, root, scene);

  // Piloto: torso inclinado hacia delante, casco, brazos y piernas recogidas.
  caja("torso", [0.42, 0.56, 0.26], [0, 1.2, -0.16], mat.secundario, root, scene, [0.7, 0, 0]);
  caja("joroba", [0.26, 0.18, 0.36], [0, 1.38, -0.42], mat.carroceria, root, scene, [0.15, 0, 0]);
  caja("brazoIzq", [0.11, 0.11, 0.58], [-0.23, 1.24, 0.25], mat.secundario, root, scene, [0.55, 0, 0]);
  caja("brazoDer", [0.11, 0.11, 0.58], [0.23, 1.24, 0.25], mat.secundario, root, scene, [0.55, 0, 0]);
  // Muslos, espinillas y botas.
  caja("musloIzq", [0.16, 0.18, 0.5], [-0.21, 0.86, -0.18], mat.secundario, root, scene, [0.6, 0, 0]);
  caja("musloDer", [0.16, 0.18, 0.5], [0.21, 0.86, -0.18], mat.secundario, root, scene, [0.6, 0, 0]);
  caja("espinillaIzq", [0.14, 0.16, 0.48], [-0.23, 0.57, -0.1], mat.secundario, root, scene, [-0.55, 0, 0]);
  caja("espinillaDer", [0.14, 0.16, 0.48], [0.23, 0.57, -0.1], mat.secundario, root, scene, [-0.55, 0, 0]);
  caja("botaIzq", [0.14, 0.16, 0.32], [-0.23, 0.4, -0.22], mat.negro, root, scene, [-0.2, 0, 0]);
  caja("botaDer", [0.14, 0.16, 0.32], [0.23, 0.4, -0.22], mat.negro, root, scene, [-0.2, 0, 0]);

  // Casco con visor.
  const casco = MeshBuilder.CreateSphere("casco", { diameter: 0.32, segments: 12 }, scene);
  casco.position.set(0, 1.56, 0.14);
  casco.scaling.set(1, 0.95, 1.15);
  casco.material = mat.carroceria;
  casco.parent = root;
  casco.isPickable = false;
  caja("visor", [0.26, 0.09, 0.09], [0, 1.58, 0.29], mat.cristal, root, scene);
  caja("mentonera", [0.24, 0.1, 0.14], [0, 1.5, 0.24], mat.carroceria, root, scene);

  // Faro delantero en el morro y piloto trasero en la cola (se encienden de noche/lluvia).
  caja("faro", [0.22, 0.08, 0.05], [0, 0.82, 1.13], mat.luzBlanca, root, scene);
  caja("piloto", [0.18, 0.07, 0.05], [0, 0.99, -0.92], mat.luzRoja, root, scene);

  // Ruedas (sin pivote de dirección visual: la moto gira inclinándose).
  const ruedas = [
    crearRueda("ruedaDel", 0, 0.8, 0.34, 0.16, scene, root, mat),
    crearRueda("ruedaTras", 0, -0.72, 0.35, 0.22, scene, root, mat),
  ];
  const llamas = crearLlamas("llama", [[0.27, 0.5, -0.96]], scene, root, mat.llama);
  return { ruedas, delanteras: [], llamas };
}
