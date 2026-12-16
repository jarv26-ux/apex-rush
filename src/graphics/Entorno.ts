/**
 * Entorno de carrera: cielo en degradado, luces, sombras, suelo, puerta de salida,
 * gradas, skyline de edificios y vegetación. Estética arcade saturada (atardecer).
 */
import {
  Color3,
  Color4,
  DirectionalLight,
  DynamicTexture,
  HemisphericLight,
  Mesh,
  MeshBuilder,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  TransformNode,
  Vector3,
} from "@babylonjs/core";
import { crearAleatorio } from "../core/Formato";
import type { Pista } from "../systems/Pista";
import { crearEntornoReflejos } from "./Reflejos";
import { contextoTexto, crearTexturaCielo, crearTexturaVentanas } from "./Texturas";
import { crearVegetacion } from "./Vegetacion";

export interface EntornoCarrera {
  luzDireccional: DirectionalLight;
  sombras: ShadowGenerator;
  /** Recentra la sombra de la luz direccional alrededor del jugador. */
  centrarSombras(x: number, z: number): void;
}

/** Textura del cartel luminoso de la puerta de salida. */
function crearTexturaBanner(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texBanner", { width: 1024, height: 128 }, scene, true);
  const ctx = contextoTexto(tex);
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, 0, 1024, 128);
  for (let lado = 0; lado < 2; lado++) {
    const x0 = lado === 0 ? 0 : 1024 - 192;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 12; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#f5f6f8" : "#11141c";
        ctx.fillRect(x0 + x * 16, y * 16, 16, 16);
      }
    }
  }
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 82px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("APEX RUSH", 512, 68);
  tex.update();
  return tex;
}

/** Esfera de cielo infinitamente lejana con el degradado de atardecer. */
export function crearCielo(scene: Scene, diametro: number): Mesh {
  const cielo = MeshBuilder.CreateSphere("cielo", { diameter: diametro, segments: 16 }, scene);
  const matCielo = new StandardMaterial("matCielo", scene);
  matCielo.emissiveTexture = crearTexturaCielo(scene);
  // El color emisivo se SUMA a la textura en StandardMaterial: debe ser negro para no lavarla a blanco.
  matCielo.emissiveColor = new Color3(0, 0, 0);
  matCielo.diffuseColor = new Color3(0, 0, 0);
  matCielo.specularColor = new Color3(0, 0, 0);
  matCielo.disableLighting = true;
  matCielo.backFaceCulling = false;
  matCielo.fogEnabled = false;
  cielo.material = matCielo;
  cielo.infiniteDistance = true;
  cielo.isPickable = false;
  return cielo;
}

/** Construye todo el entorno de la carrera y devuelve luces/sombras para los vehículos. */
export function crearEntorno(scene: Scene, pista: Pista, esMovil: boolean): EntornoCarrera {
  const mitad = pista.ancho / 2;
  const rnd = crearAleatorio(987654321);

  // Color de fondo, niebla cálida de atardecer y ambiente.
  scene.clearColor = new Color4(0.05, 0.09, 0.22, 1);
  scene.ambientColor = new Color3(0.2, 0.2, 0.26);
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogStart = 170;
  scene.fogEnd = 900;
  scene.fogColor = Color3.FromHexString("#f59a68");

  // Reflejos PBR (atardecer procedural) y cielo: esfera infinita con degradado emisivo.
  crearEntornoReflejos(scene);
  crearCielo(scene, pista.config.escalaFondo * 2);

  // Suelo de césped.
  const suelo = MeshBuilder.CreateGround("suelo", { width: 3000, height: 3000, subdivisions: 1 }, scene);
  suelo.position.y = -0.04;
  const matSuelo = new StandardMaterial("matSuelo", scene);
  matSuelo.diffuseColor = Color3.FromHexString("#215436");
  matSuelo.specularColor = new Color3(0.02, 0.03, 0.02);
  suelo.material = matSuelo;
  suelo.receiveShadows = true;
  suelo.isPickable = false;

  // Luces: hemisférica de ambiente + direccional con sombras centradas en el jugador.
  const hemi = new HemisphericLight("luzAmbiente", new Vector3(0.2, 1, -0.15), scene);
  hemi.intensity = 0.82;
  hemi.diffuse = new Color3(1, 0.9, 0.82);
  hemi.groundColor = new Color3(0.28, 0.24, 0.36);
  hemi.specular = new Color3(0.25, 0.22, 0.2);

  const luz = new DirectionalLight("luzSol", new Vector3(-0.45, -0.8, 0.35).normalize(), scene);
  luz.position.set(45, 85, -35);
  luz.intensity = 2.1;
  luz.diffuse = new Color3(1, 0.86, 0.72);
  luz.specular = new Color3(1, 0.88, 0.72);
  luz.autoUpdateExtends = false;
  luz.shadowFrustumSize = 95;

  const sombras = new ShadowGenerator(esMovil ? 1024 : 2048, luz);
  sombras.useBlurExponentialShadowMap = true;
  sombras.blurKernel = 16;
  sombras.bias = 0.002;

  // Materiales compartidos de estructuras.
  const matMetal = new StandardMaterial("matMetal", scene);
  matMetal.diffuseColor = Color3.FromHexString("#1a2236");
  matMetal.specularColor = new Color3(0.4, 0.45, 0.55);
  matMetal.specularPower = 64;
  const matNeon = new StandardMaterial("matNeon", scene);
  matNeon.emissiveColor = new Color3(0.15, 1.4, 1.8);
  matNeon.diffuseColor = new Color3(0, 0, 0);
  matNeon.specularColor = new Color3(0, 0, 0);
  matNeon.disableLighting = true;

  // Puerta de salida y gradas (en el sistema local de la línea de meta).
  const p0 = pista.posicionEn(0);
  const puerta = new TransformNode("puertaSalida", scene);
  puerta.position.set(p0.x, 0, p0.z);
  puerta.rotation.y = p0.yaw;
  const anchoPuerta = mitad + 2.8;
  for (const lado of [-1, 1]) {
    const pilar = MeshBuilder.CreateBox("pilar", { width: 0.8, height: 8.8, depth: 0.8 }, scene);
    pilar.position.set(lado * anchoPuerta, 4.4, 0);
    pilar.parent = puerta;
    pilar.material = matMetal;
    pilar.isPickable = false;
    const tira = MeshBuilder.CreateBox("tiraNeon", { width: 0.1, height: 7.4, depth: 0.14 }, scene);
    tira.position.set(lado * (anchoPuerta - 0.42), 4.3, 0.42);
    tira.parent = puerta;
    tira.material = matNeon;
    tira.isPickable = false;
  }
  const viga = MeshBuilder.CreateBox("vigaSalida", { width: (anchoPuerta + 0.4) * 2, height: 0.5, depth: 0.6 }, scene);
  viga.position.set(0, 8.95, 0);
  viga.parent = puerta;
  viga.material = matMetal;
  viga.isPickable = false;

  const cartelTex = crearTexturaBanner(scene);
  const matCartel = new StandardMaterial("matCartel", scene);
  matCartel.emissiveTexture = cartelTex;
  matCartel.diffuseTexture = cartelTex;
  matCartel.emissiveColor = new Color3(1, 1, 1);
  matCartel.specularColor = new Color3(0, 0, 0);
  const cartel = MeshBuilder.CreateBox("cartelSalida", { width: 2 * anchoPuerta - 1.2, height: 1.7, depth: 0.3 }, scene);
  cartel.position.set(0, 7.8, 0);
  cartel.parent = puerta;
  cartel.material = matCartel;
  cartel.isPickable = false;

  const gradas = [
    { lado: -1, color: "#1d4ed8", techo: "#e2e8f0" },
    { lado: 1, color: "#c02626", techo: "#f8fafc" },
  ];
  for (const g of gradas) {
    const mat = new StandardMaterial("matGrada", scene);
    mat.diffuseColor = Color3.FromHexString(g.color);
    mat.specularColor = new Color3(0.08, 0.08, 0.08);
    const base = MeshBuilder.CreateBox("grada", { width: 10, height: 6, depth: 36 }, scene);
    base.position.set(g.lado * (mitad + 15.5), 3, -14);
    base.parent = puerta;
    base.material = mat;
    base.isPickable = false;
    const matTecho = new StandardMaterial("matTecho", scene);
    matTecho.diffuseColor = Color3.FromHexString(g.techo);
    matTecho.specularColor = new Color3(0.1, 0.1, 0.1);
    const techo = MeshBuilder.CreateBox("techoGrada", { width: 11.5, height: 0.32, depth: 37 }, scene);
    techo.position.set(g.lado * (mitad + 15), 6.8, -14);
    techo.parent = puerta;
    techo.material = matTecho;
    techo.isPickable = false;
    const franja = MeshBuilder.CreateBox("franjaGrada", { width: 10.15, height: 0.45, depth: 36.15 }, scene);
    franja.position.set(g.lado * (mitad + 15.5), 5.4, -14);
    franja.parent = puerta;
    franja.material = matNeon;
    franja.isPickable = false;
  }

  // Skyline de edificios con ventanas encendidas, fusionados en una sola malla.
  let radioMax = 0;
  for (const p of pista.puntos) radioMax = Math.max(radioMax, Math.hypot(p.x, p.z));
  const matFachada = new StandardMaterial("matFachada", scene);
  const texVentanas = crearTexturaVentanas(scene);
  texVentanas.uScale = 1.5;
  texVentanas.vScale = 2.4;
  matFachada.diffuseTexture = texVentanas;
  matFachada.emissiveTexture = texVentanas;
  matFachada.emissiveColor = new Color3(0.75, 0.72, 0.68);
  matFachada.specularColor = new Color3(0.08, 0.08, 0.1);
  const edificios: Mesh[] = [];
  for (let i = 0; i < 46; i++) {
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
    edificios.push(ed);
  }
  if (edificios.length > 0) {
    const fusion = Mesh.MergeMeshes(edificios, true, true);
    if (fusion) {
      fusion.name = "skyline";
      fusion.material = matFachada;
      fusion.isPickable = false;
    }
  }

  crearVegetacion(scene, pista, esMovil);

  return {
    luzDireccional: luz,
    sombras,
    centrarSombras(x: number, z: number): void {
      luz.position.set(x + 45, 85, z - 35);
    },
  };
}
