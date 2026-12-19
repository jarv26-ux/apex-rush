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
  // Perfil deportivo: neumático de flanco más bajo y llanta de mayor diámetro.
  const rin = radio * 0.72;

  // --- Neumático torneado: banda de rodadura plana, hombros y flancos suaves ---
  const neumatico = MeshBuilder.CreateLathe(
    nombre + "Neumatico",
    { shape: perfilNeumatico(radio, rin, medioAncho), tessellation: 28, sideOrientation: Mesh.DOUBLESIDE },
    scene,
  );
  neumatico.rotation.z = ejeX;

  // Barril interior oscuro y RECOGIDO en el centro: da fondo entre los radios sin taparlos.
  // Si ocupara casi todo el ancho, la llanta se vería como un disco negro plano.
  const barril = MeshBuilder.CreateCylinder(
    nombre + "Barril",
    { height: ancho * 0.30, diameter: rin * 1.94, tessellation: 24 },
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

  // --- Llanta metálica: aros, radios, buje, pernos y tapa ---
  const piezas: Mesh[] = [];
  const grosorAro = Math.max(0.03, radio * 0.085);
  const planoAro = ancho * 0.33;
  // Aros exteriores (labio de la llanta) en ambos flancos.
  for (const signo of [-1, 1]) {
    const aro = MeshBuilder.CreateTorus(
      nombre + "Aro" + (signo < 0 ? "I" : "D"),
      { diameter: (rin - 0.012) * 2, thickness: grosorAro, tessellation: 28 },
      scene,
    );
    aro.rotation.z = ejeX;
    aro.position.x = signo * planoAro;
    piezas.push(aro);
  }
  // 5 paletas de 2 radios en "V" (10 en total). Ocupan algo más de la mitad del ancho
  // para sobresalir del barril y leerse desde ambos lados del coche.
  const largoRayo = rin * 0.74;
  const radioMedio = rin * 0.6;
  const grosorRayo = Math.max(0.036, rin * 0.17);
  const anchoRayo = ancho * 0.46;
  for (let k = 0; k < 5; k++) {
    const base = (k * Math.PI * 2) / 5 + Math.PI / 10;
    for (const lado of [-1, 1]) {
      const angulo = base + lado * 0.13;
      const rayo = MeshBuilder.CreateBox(
        `${nombre}Rayo${k}${lado < 0 ? "A" : "B"}`,
        { width: anchoRayo, height: largoRayo, depth: grosorRayo },
        scene,
      );
      rayo.rotation.x = angulo;
      rayo.position.set(0, Math.cos(angulo) * radioMedio, Math.sin(angulo) * radioMedio);
      piezas.push(rayo);
    }
  }
  // Buje, 5 pernos por cara y tapa central.
  const buje = MeshBuilder.CreateCylinder(
    nombre + "Buje",
    { height: ancho * 0.6, diameter: rin * 0.5, tessellation: 20 },
    scene,
  );
  buje.rotation.z = ejeX;
  piezas.push(buje);
  // Los pernos van en las dos caras para que la llanta se lea igual desde ambos lados.
  for (let k = 0; k < 5; k++) {
    const angulo = (k * Math.PI * 2) / 5;
    for (const signo of [-1, 1]) {
      const perno = MeshBuilder.CreateCylinder(
        `${nombre}Perno${k}${signo < 0 ? "I" : "D"}`,
        { height: Math.max(0.024, ancho * 0.06), diameter: rin * 0.1, tessellation: 8 },
        scene,
      );
      perno.rotation.z = ejeX;
      perno.position.set(signo * ancho * 0.305, Math.cos(angulo) * rin * 0.19, Math.sin(angulo) * rin * 0.19);
      piezas.push(perno);
    }
  }
  const tapa = MeshBuilder.CreateCylinder(
    nombre + "Tapa",
    { height: ancho * 0.68, diameter: rin * 0.2, tessellation: 16 },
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
