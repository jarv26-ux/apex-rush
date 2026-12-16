/**
 * Mallas de la pista: calzada, bordillos y línea de meta.
 * Se construyen como cintas (VertexData) a partir de la línea central de Pista.
 */
import { Color3, Mesh, MeshBuilder, StandardMaterial, Vector3, VertexData } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import type { Pista } from "../systems/Pista";
import { crearTexturaAsfalto, crearTexturaBordillo, crearTexturaMeta } from "./Texturas";

interface OpcionesCinta {
  desplazamiento: number; // distancia lateral del centro de la cinta
  ancho: number;
  altura: number;
  vEscala: number;
}

/** Genera una cinta horizontal que sigue la pista (n+1 filas para cerrar la costura UV). */
function crearCinta(pista: Pista, nombre: string, opciones: OpcionesCinta, scene: Scene): Mesh {
  const n = pista.puntos.length;
  const posiciones: number[] = [];
  const normales: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = pista.puntos[i % n];
    const centroDesp = opciones.desplazamiento;
    const cx = p.x + p.rx * centroDesp;
    const cz = p.z + p.rz * centroDesp;
    const mitad = opciones.ancho / 2;
    // Izquierda y derecha de la cinta.
    posiciones.push(cx - p.rx * mitad, opciones.altura, cz - p.rz * mitad);
    posiciones.push(cx + p.rx * mitad, opciones.altura, cz + p.rz * mitad);
    normales.push(0, 1, 0, 0, 1, 0);
    const v = (i / n) * opciones.vEscala;
    uvs.push(0, v, 1, v);
    if (i < n) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const malla = new Mesh(nombre, scene);
  const datos = new VertexData();
  datos.positions = posiciones;
  datos.normals = normales;
  datos.uvs = uvs;
  datos.indices = indices;
  datos.applyToMesh(malla);
  malla.alwaysSelectAsActiveMesh = true;
  return malla;
}

/** Construye calzada, bordillos y línea de meta. Devuelve la raíz con todas las mallas. */
export function crearMallasPista(pista: Pista, scene: Scene): Mesh[] {
  const mitad = pista.ancho / 2;
  const largo = pista.longitud;

  // Calzada.
  const calzada = crearCinta(pista, "calzada", { desplazamiento: 0, ancho: pista.ancho, altura: 0.02, vEscala: largo / 16 }, scene);
  const matAsfalto = new StandardMaterial("matAsfalto", scene);
  matAsfalto.diffuseTexture = crearTexturaAsfalto(scene);
  matAsfalto.specularColor = new Color3(0.16, 0.17, 0.2);
  matAsfalto.specularPower = 48;
  matAsfalto.backFaceCulling = false;
  calzada.material = matAsfalto;

  // Bordillos a ambos lados.
  const matBordillo = new StandardMaterial("matBordillo", scene);
  matBordillo.diffuseTexture = crearTexturaBordillo(scene);
  matBordillo.specularColor = new Color3(0.08, 0.08, 0.08);
  matBordillo.backFaceCulling = false;
  const mallas: Mesh[] = [calzada];
  for (const lado of [-1, 1]) {
    const bordillo = crearCinta(
      pista,
      lado < 0 ? "bordilloIzq" : "bordilloDer",
      { desplazamiento: lado * (mitad + 0.55), ancho: 1.1, altura: 0.05, vEscala: largo / 4 },
      scene,
    );
    bordillo.material = matBordillo;
    mallas.push(bordillo);
  }

  // Línea de meta (damero) en el punto 0 de la pista.
  const p0 = pista.posicionEn(0);
  const meta = MeshBuilder.CreateGround("lineaMeta", { width: pista.ancho, height: 3.2 }, scene);
  const matMeta = new StandardMaterial("matMeta", scene);
  const texMeta = crearTexturaMeta(scene);
  texMeta.uScale = 3;
  texMeta.vScale = 0.5;
  matMeta.diffuseTexture = texMeta;
  matMeta.specularColor = new Color3(0.1, 0.1, 0.1);
  meta.material = matMeta;
  meta.position = new Vector3(p0.x, 0.065, p0.z);
  meta.rotation.y = p0.yaw;
  meta.receiveShadows = true;
  mallas.push(meta);

  return mallas;
}
