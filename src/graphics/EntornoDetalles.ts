/**
 * Detalles del entorno fuera de la pista (sin tocar el trazado):
 * - Skyline urbano en dos capas (cerca con ventanas y lejos en silueta azulada) + torres con balizas.
 * - Farolas laterales con lámpara emisiva (se encienden de noche desde ClimaEntorno).
 * - Vallas de protección rojas y blancas siguiendo los bordes.
 * Cada grupo se fusiona en una sola malla para no disparar los draw calls.
 */
import { Color3, Constants, Mesh, MeshBuilder, StandardMaterial, VertexData } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import type { Pista } from "../systems/Pista";
import { crearTexturaLuzSuelo, crearTexturaValla, crearTexturaVentanas } from "./Texturas";

export interface MaterialesEntornoExtra {
  matFachada: StandardMaterial;
  matFachadaLejos: StandardMaterial;
  matLampara: StandardMaterial;
  matBaliza: StandardMaterial;
  matValla: StandardMaterial;
  matLuzSuelo: StandardMaterial;
}

function fusionar(mallas: Mesh[], nombre: string, material: StandardMaterial): Mesh | null {
  if (mallas.length === 0) return null;
  const fusion = Mesh.MergeMeshes(mallas, true, true);
  if (!fusion) return null;
  fusion.name = nombre;
  fusion.material = material;
  fusion.isPickable = false;
  return fusion;
}

/** Devuelve la distancia al centro del circuito del punto más lejano de la pista. */
function radioCircuito(pista: Pista): number {
  let radioMax = 0;
  for (const p of pista.puntos) radioMax = Math.max(radioMax, Math.hypot(p.x, p.z));
  return radioMax;
}

/** Skyline en dos capas: edificios cercanos con ventanas y torres lejanas que dan profundidad. */
function crearSkyline(
  scene: Scene,
  pista: Pista,
  rnd: () => number,
  esMovil: boolean,
  matFachada: StandardMaterial,
  matFachadaLejos: StandardMaterial,
  matBaliza: StandardMaterial,
): void {
  const radioMax = radioCircuito(pista);

  // Capa cercana: edificios de oficinas y bloques con ventanas encendidas.
  const cercanos: Mesh[] = [];
  const totalCerca = esMovil ? 30 : 46;
  for (let i = 0; i < totalCerca; i++) {
    const angulo = rnd() * Math.PI * 2;
    const radio = radioMax + 34 + rnd() * 190;
    const x = Math.sin(angulo) * radio;
    const z = Math.cos(angulo) * radio;
    if (Math.abs(pista.masCercano(x, z).lateral) < 24) continue;
    const alto = 16 + rnd() * 44;
    const ancho = 11 + rnd() * 9;
    const fondo = 11 + rnd() * 9;
    const ed = MeshBuilder.CreateBox("edificio", { width: ancho, height: alto, depth: fondo }, scene);
    ed.position.set(x, alto / 2 - 0.04, z);
    ed.rotation.y = rnd() * Math.PI;
    cercanos.push(ed);
  }
  fusionar(cercanos, "skylineCerca", matFachada);

  // Capa lejana: torres altas más pálidas con ventanas menudas; al estar más lejos
  // se desplazan menos en pantalla y crean paralaje natural al girar la cámara.
  const lejanos: Mesh[] = [];
  const balizas: Mesh[] = [];
  const totalLejos = esMovil ? 32 : 52;
  for (let i = 0; i < totalLejos; i++) {
    const angulo = (i / totalLejos) * Math.PI * 2 + (rnd() - 0.5) * 0.14;
    const radio = radioMax + 240 + rnd() * 280;
    const x = Math.sin(angulo) * radio;
    const z = Math.cos(angulo) * radio;
    const esTorre = i % (esMovil ? 9 : 11) === 0;
    const alto = esTorre ? 118 + rnd() * 70 : 34 + rnd() * 78;
    const ancho = esTorre ? 22 + rnd() * 12 : 16 + rnd() * 16;
    const fondo = esTorre ? 22 + rnd() * 12 : 16 + rnd() * 16;
    const torre = MeshBuilder.CreateBox("torreLejana", { width: ancho, height: alto, depth: fondo }, scene);
    torre.position.set(x, alto / 2 - 0.04, z);
    torre.rotation.y = rnd() * Math.PI;
    lejanos.push(torre);
    if (esTorre) {
      // Antena y baliza roja en la cima (parpadea de noche desde ClimaEntorno).
      const antena = MeshBuilder.CreateCylinder("antenaTorre", { height: 16, diameter: 0.6, tessellation: 5 }, scene);
      antena.position.set(x, alto + 8, z);
      lejanos.push(antena);
      const baliza = MeshBuilder.CreateBox("balizaTorre", { width: 2.2, height: 2.2, depth: 2.2 }, scene);
      baliza.position.set(x, alto + 16.8, z);
      balizas.push(baliza);
    }
  }
  fusionar(lejanos, "skylineLejos", matFachadaLejos);
  fusionar(balizas, "balizasTorres", matBaliza);
}

/** Farolas a ambos lados del circuito: poste, brazo, lámpara emisiva y charco de luz en el suelo. */
function crearFarolas(
  scene: Scene,
  pista: Pista,
  esMovil: boolean,
  matLampara: StandardMaterial,
  matLuzSuelo: StandardMaterial,
): void {
  const mitad = pista.ancho / 2;
  const matPoste = new StandardMaterial("matPoste", scene);
  matPoste.diffuseColor = Color3.FromHexString("#2a3140");
  matPoste.specularColor = new Color3(0.25, 0.28, 0.34);
  matPoste.specularPower = 32;

  const postes: Mesh[] = [];
  const lamparas: Mesh[] = [];
  const charcos: Mesh[] = [];
  const separacion = esMovil ? 62 : 44;
  const largo = pista.longitud;
  const cantidad = Math.floor(largo / separacion);
  for (let i = 0; i < cantidad; i++) {
    const progreso = (i / cantidad) * largo;
    const p = pista.posicionEn(progreso);
    for (const lado of [-1, 1]) {
      const distPoste = mitad + 3.5;
      const bx = p.x + p.rx * lado * distPoste;
      const bz = p.z + p.rz * lado * distPoste;
      const poste = MeshBuilder.CreateCylinder("posteLuz", { height: 7.2, diameterTop: 0.12, diameterBottom: 0.22, tessellation: 6 }, scene);
      poste.position.set(bx, 3.6, bz);
      postes.push(poste);
      // Brazo perpendicular a la marcha, hacia dentro de la pista (rotación y = yaw alinea +X con la derecha).
      const brazo = MeshBuilder.CreateBox("brazoLuz", { width: 1.9, height: 0.1, depth: 0.12 }, scene);
      brazo.position.set(
        p.x + p.rx * lado * (distPoste - 0.9),
        7.12,
        p.z + p.rz * lado * (distPoste - 0.9),
      );
      brazo.rotation.y = p.yaw;
      postes.push(brazo);
      const lampara = MeshBuilder.CreateBox("lamparaLuz", { width: 0.6, height: 0.14, depth: 0.3 }, scene);
      lampara.position.set(
        p.x + p.rx * lado * (distPoste - 1.72),
        7.0,
        p.z + p.rz * lado * (distPoste - 1.72),
      );
      lampara.rotation.y = p.yaw;
      lamparas.push(lampara);
      // Charco de luz cálida sobre el asfalto/borde (se enciende de noche desde ClimaEntorno).
      const charco = MeshBuilder.CreatePlane("charcoLuz", { width: 9, height: 5 }, scene);
      charco.position.set(
        p.x + p.rx * lado * (distPoste - 3.3),
        0.035,
        p.z + p.rz * lado * (distPoste - 3.3),
      );
      charco.rotation.x = Math.PI / 2;
      charco.rotation.y = p.yaw;
      charcos.push(charco);
    }
  }
  fusionar(postes, "farolasPostes", matPoste);
  fusionar(lamparas, "farolasLuces", matLampara);
  fusionar(charcos, "farolasSuelo", matLuzSuelo);
}

/** Vallas laterales continuas (cinta vertical a ambos lados con textura a franjas). */
function crearVallas(scene: Scene, pista: Pista, matValla: StandardMaterial): void {
  const mitad = pista.ancho / 2;
  const n = pista.puntos.length;
  const posiciones: number[] = [];
  const normales: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const desplazamiento = mitad + 2.15;
  const altoInferior = 0.06;
  const altoSuperior = 0.62;
  const vEscala = Math.max(8, pista.longitud / 2.6);
  let base = 0;
  for (const lado of [-1, 1]) {
    for (let i = 0; i <= n; i++) {
      const p = pista.puntos[i % n];
      const cx = p.x + p.rx * lado * desplazamiento;
      const cz = p.z + p.rz * lado * desplazamiento;
      posiciones.push(cx, altoInferior, cz, cx, altoSuperior, cz);
      // Normal hacia el interior de la pista.
      normales.push(-lado * p.rx, 0, -lado * p.rz, -lado * p.rx, 0, -lado * p.rz);
      const v = (i / n) * vEscala;
      uvs.push(v, 0, v, 1);
      if (i < n) {
        const a = base + i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    base += (n + 1) * 2;
  }
  const malla = new Mesh("vallasPista", scene);
  const datos = new VertexData();
  datos.positions = posiciones;
  datos.normals = normales;
  datos.uvs = uvs;
  datos.indices = indices;
  datos.applyToMesh(malla);
  malla.material = matValla;
  malla.isPickable = false;
  malla.alwaysSelectAsActiveMesh = true;
}

/** Construye todos los detalles del entorno y devuelve los materiales que el clima modula. */
export function crearDetallesEntorno(
  scene: Scene,
  pista: Pista,
  rnd: () => number,
  esMovil: boolean,
): MaterialesEntornoExtra {
  const matFachada = new StandardMaterial("matFachada", scene);
  const texVentanas = crearTexturaVentanas(scene);
  texVentanas.uScale = 1.5;
  texVentanas.vScale = 2.4;
  matFachada.diffuseTexture = texVentanas;
  matFachada.emissiveTexture = texVentanas;
  matFachada.emissiveColor = new Color3(0.75, 0.72, 0.68);
  matFachada.specularColor = new Color3(0.08, 0.08, 0.1);

  const matFachadaLejos = new StandardMaterial("matFachadaLejos", scene);
  const texLejos = crearTexturaVentanas(scene);
  texLejos.uScale = 1.2;
  texLejos.vScale = 3.6;
  matFachadaLejos.diffuseColor = new Color3(0.24, 0.3, 0.5);
  matFachadaLejos.diffuseTexture = texLejos;
  matFachadaLejos.emissiveTexture = texLejos;
  matFachadaLejos.emissiveColor = new Color3(0.1, 0.12, 0.2);
  matFachadaLejos.specularColor = new Color3(0.02, 0.03, 0.05);

  const matLampara = new StandardMaterial("matLampara", scene);
  matLampara.diffuseColor = new Color3(0, 0, 0);
  matLampara.emissiveColor = new Color3(0.55, 0.48, 0.3);
  matLampara.specularColor = new Color3(0, 0, 0);
  matLampara.disableLighting = true;

  const matBaliza = new StandardMaterial("matBaliza", scene);
  matBaliza.diffuseColor = new Color3(0, 0, 0);
  matBaliza.emissiveColor = new Color3(0.6, 0.08, 0.08);
  matBaliza.specularColor = new Color3(0, 0, 0);
  matBaliza.disableLighting = true;

  const matValla = new StandardMaterial("matValla", scene);
  const texValla = crearTexturaValla(scene);
  matValla.diffuseTexture = texValla;
  matValla.diffuseColor = new Color3(0.92, 0.92, 0.95);
  matValla.specularColor = new Color3(0.12, 0.12, 0.14);
  matValla.backFaceCulling = false;

  // Charco de luz de las farolas: aditivo, sin escritura de profundidad, apagado de día.
  const matLuzSuelo = new StandardMaterial("matLuzSuelo", scene);
  const texLuzSuelo = crearTexturaLuzSuelo(scene);
  matLuzSuelo.diffuseColor = new Color3(0, 0, 0);
  matLuzSuelo.emissiveTexture = texLuzSuelo;
  matLuzSuelo.emissiveColor = new Color3(1, 0.9, 0.74);
  matLuzSuelo.opacityTexture = texLuzSuelo;
  matLuzSuelo.specularColor = new Color3(0, 0, 0);
  matLuzSuelo.disableLighting = true;
  matLuzSuelo.alphaMode = Constants.ALPHA_ADD;
  matLuzSuelo.alpha = 0;
  matLuzSuelo.backFaceCulling = false;
  matLuzSuelo.disableDepthWrite = true;

  crearSkyline(scene, pista, rnd, esMovil, matFachada, matFachadaLejos, matBaliza);
  crearFarolas(scene, pista, esMovil, matLampara, matLuzSuelo);
  crearVallas(scene, pista, matValla);

  return { matFachada, matFachadaLejos, matLampara, matBaliza, matValla, matLuzSuelo };
}
