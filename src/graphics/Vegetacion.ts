/**
 * Vegetación y rocas procedurales alrededor del circuito.
 * Se colocan con rechazo (nunca sobre la pista ni en la zona de escape) y se fusionan
 * en unas pocas mallas para no disparar los draw calls.
 */
import { Color3, Mesh, MeshBuilder, StandardMaterial } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import { crearAleatorio } from "../core/Formato";
import type { Pista } from "../systems/Pista";

function fusionar(meshes: Mesh[], nombre: string, material: StandardMaterial): Mesh | null {
  if (meshes.length === 0) return null;
  const fusion = Mesh.MergeMeshes(meshes, true, true);
  if (!fusion) return null;
  fusion.name = nombre;
  fusion.material = material;
  fusion.isPickable = false;
  return fusion;
}

/** Crea árboles (pinos y copas redondas) y rocas alrededor de la pista. */
export function crearVegetacion(scene: Scene, pista: Pista, esMovil: boolean): void {
  const rnd = crearAleatorio(20261215);
  const mitad = pista.ancho / 2;
  const margen = pista.config.margenLateral;
  const inicioExclusion = 18;
  const finExclusion = pista.longitud - 58;

  const matTronco = new StandardMaterial("matTronco", scene);
  matTronco.diffuseColor = Color3.FromHexString("#5a3a26");
  matTronco.specularColor = new Color3(0.02, 0.02, 0.02);
  const crearMatCopa = (nombre: string, hex: string): StandardMaterial => {
    const m = new StandardMaterial(nombre, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.specularColor = new Color3(0.03, 0.04, 0.03);
    return m;
  };
  const matCopaA = crearMatCopa("matCopaA", "#1d7a3c");
  const matCopaB = crearMatCopa("matCopaB", "#2f9e52");
  const matRoca = new StandardMaterial("matRoca", scene);
  matRoca.diffuseColor = Color3.FromHexString("#707a88");
  matRoca.specularColor = new Color3(0.08, 0.08, 0.1);

  const troncos: Mesh[] = [];
  const copasA: Mesh[] = [];
  const copasB: Mesh[] = [];
  const rocas: Mesh[] = [];

  /** Busca una posición libre fuera de la zona de escape; null si cae mal. */
  const buscarSitio = (distanciaMin: number, distanciaExtra: number): { x: number; z: number } | null => {
    const base = pista.posicionEn(rnd() * pista.longitud);
    const lado = rnd() < 0.5 ? -1 : 1;
    const dist = mitad + distanciaMin + rnd() * rnd() * distanciaExtra;
    const avance = (rnd() - 0.5) * 16;
    const x = base.x + base.rx * lado * dist + base.tx * avance;
    const z = base.z + base.rz * lado * dist + base.tz * avance;
    const ub = pista.masCercano(x, z);
    if (Math.abs(ub.lateral) < mitad + margen + 0.8) return null;
    if (ub.progreso < inicioExclusion || ub.progreso > finExclusion) return null;
    return { x, z };
  };

  const cantidadArboles = esMovil ? 120 : 230;
  let intentos = 0;
  while (troncos.length < cantidadArboles && intentos < cantidadArboles * 10) {
    intentos++;
    const sitio = buscarSitio(margen + 1.5, 60);
    if (!sitio) continue;
    const { x, z } = sitio;
    const escala = 0.75 + rnd() * 0.95;

    const tronco = MeshBuilder.CreateCylinder(
      "tronco",
      { height: 2.2 * escala, diameterTop: 0.3 * escala, diameterBottom: 0.52 * escala, tessellation: 6 },
      scene,
    );
    tronco.position.set(x, 1.1 * escala, z);
    troncos.push(tronco);

    const esPino = rnd() < 0.62;
    let copa: Mesh;
    if (esPino) {
      copa = MeshBuilder.CreateCylinder(
        "copaPino",
        { height: 5.4 * escala, diameterTop: 0, diameterBottom: 3.0 * escala, tessellation: 7 },
        scene,
      );
      copa.position.set(x, 4.7 * escala, z);
    } else {
      copa = MeshBuilder.CreateIcoSphere("copaRedonda", { radius: 1.9 * escala, subdivisions: 1 }, scene);
      copa.scaling.y = 1.1;
      copa.position.set(x, 3.4 * escala, z);
    }
    (rnd() < 0.5 ? copasA : copasB).push(copa);
  }

  const cantidadRocas = esMovil ? 22 : 44;
  for (let i = 0; i < cantidadRocas; i++) {
    const sitio = buscarSitio(margen + 1.2, 34);
    if (!sitio) continue;
    const radio = 0.5 + rnd() * 1.4;
    const roca = MeshBuilder.CreateIcoSphere("roca", { radius: radio, subdivisions: 1 }, scene);
    roca.scaling.set(1 + rnd() * 0.5, 0.55 + rnd() * 0.3, 1 + rnd() * 0.4);
    roca.rotation.y = rnd() * Math.PI;
    roca.position.set(sitio.x, radio * 0.3, sitio.z);
    rocas.push(roca);
  }

  fusionar(troncos, "troncos", matTronco);
  fusionar(copasA, "copasA", matCopaA);
  fusionar(copasB, "copasB", matCopaB);
  fusionar(rocas, "rocas", matRoca);
}
