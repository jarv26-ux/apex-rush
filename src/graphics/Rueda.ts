/**
 * Rueda procedural realista: neumático con perfil torneado (banda plana y hombros
 * redondeados), llanta multiradio con doble radio por paleta, buje y aro exterior.
 * Convención local: eje de giro en X, +Z hacia delante, origen en el centro de la rueda.
 */
import { Mesh, MeshBuilder, Vector3 } from "@babylonjs/core";
import { Scene, TransformNode } from "@babylonjs/core";
import type { MaterialesVehiculo, Rueda } from "./PiezasVehiculo";

/** Perfil del neumático en el plano (radio, posición axial) para tornear con lathe. */
function perfilNeumatico(radio: number, rin: number, medioAncho: number): Vector3[] {
  const goma = radio - rin;
  const w = medioAncho;
  // Media sección del flanco exterior al centro (y de -w a 0); el lathe espeja el resto.
  const mitad: Array<[number, number]> = [
    [rin - 0.005, -w],                  // filo exterior del neumático (radio de la llanta)
    [rin + goma * 0.22, -0.82 * w],     // inicio del flanco
    [rin + goma * 0.60, -0.42 * w],     // hombro redondeado
    [radio - 0.007, -0.10 * w],         // hombro hacia banda plana
    [radio - 0.005, 0],                 // centro: banda de rodadura plana
  ];
  const espejo = mitad.slice().reverse().map(([r, y]) => [r, -y] as [number, number]);
  return [...mitad, ...espejo].map(([r, axial]) => new Vector3(r, axial, 0));
}

/**
 * Crea una rueda con pivote de dirección y nodo interno para el giro de rodadura.
 * Se fusiona en dos mallas por rueda para no disparar draw calls:
 * - Goma: neumático torneado + barril interior oscuro (mat.goma / mat.negro).
 * - Llanta: aros, 10 radios en 5 paletas dobles, buje y tapa central (mat.llanta).
 */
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
  const ejeX = Math.PI / 2;

  const medioAncho = ancho * 0.5;
  const rin = radio * 0.67;

  // --- Neumático torneado: banda de rodadura plana, hombros y flancos suaves ---
  const neumatico = MeshBuilder.CreateLathe(
    nombre + "Neumatico",
    { shape: perfilNeumatico(radio, rin, medioAncho), tessellation: 28, sideOrientation: Mesh.DOUBLESIDE },
    scene,
  );
  neumatico.rotation.z = ejeX;

  // Barril interior oscuro: da profundidad entre los radios y tapa el hueco del eje.
  // Diámetro menor que el bore (2*rin) para quedar dentro del neumático.
  const barril = MeshBuilder.CreateCylinder(
    nombre + "Barril",
    { height: ancho * 0.72, diameter: rin * 1.9, tessellation: 24 },
    scene,
  );
  barril.rotation.z = ejeX;
  for (const m of [neumatico, barril]) m.computeWorldMatrix(true);
  const goma = Mesh.MergeMeshes([neumatico, barril], true, true, undefined, false, false);
  if (goma) {
    goma.name = nombre + "Goma";
    // El neumático usa goma mate; el barril comparte malla con el mismo material oscuro.
    goma.material = mat.goma;
    goma.parent = giro;
    goma.isPickable = false;
  }

  // --- Llanta metálica: aros, radios, buje y tapa ---
  const piezas: Mesh[] = [];
  // Aros exteriores (labio de la llanta) en ambos flancos.
  for (const signo of [-1, 1]) {
    const aro = MeshBuilder.CreateTorus(
      nombre + "Aro" + (signo < 0 ? "I" : "D"),
      { diameter: (rin - 0.012) * 2, thickness: Math.max(0.026, radio * 0.075), tessellation: 28 },
      scene,
    );
    aro.rotation.z = ejeX;
    aro.position.x = signo * ancho * 0.345;
    piezas.push(aro);
  }
  // 5 paletas de 2 radios (10 en total), separadas del centro para no verse como asterisco.
  const largoRayo = rin * 0.66;
  const radioMedio = rin * 0.59;
  const grosorRayo = Math.max(0.03, rin * 0.15);
  for (let k = 0; k < 5; k++) {
    const base = (k * Math.PI * 2) / 5 + Math.PI / 10;
    for (const lado of [-1, 1]) {
      const angulo = base + lado * 0.115;
      const rayo = MeshBuilder.CreateBox(
        `${nombre}Rayo${k}${lado < 0 ? "A" : "B"}`,
        { width: ancho * 0.5, height: largoRayo, depth: grosorRayo },
        scene,
      );
      rayo.rotation.x = angulo;
      rayo.position.set(0, Math.cos(angulo) * radioMedio, Math.sin(angulo) * radioMedio);
      piezas.push(rayo);
    }
  }
  // Buje y tapa central.
  const buje = MeshBuilder.CreateCylinder(
    nombre + "Buje",
    { height: ancho * 0.6, diameter: rin * 0.44, tessellation: 18 },
    scene,
  );
  buje.rotation.z = ejeX;
  piezas.push(buje);
  const tapa = MeshBuilder.CreateCylinder(
    nombre + "Tapa",
    { height: ancho * 0.68, diameter: rin * 0.24, tessellation: 14 },
    scene,
  );
  tapa.rotation.z = ejeX;
  piezas.push(tapa);

  for (const m of piezas) m.computeWorldMatrix(true);
  const llanta = Mesh.MergeMeshes(piezas, true, true, undefined, false, false);
  if (llanta) {
    llanta.name = nombre + "Llanta";
    llanta.material = mat.llanta;
    llanta.parent = giro;
    llanta.isPickable = false;
  }
  return { pivote, giro, radio };
}
