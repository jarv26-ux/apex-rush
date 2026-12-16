/**
 * Texturas procedurales (DynamicTexture). Ningún asset externo: todo se dibuja en canvas.
 * Cada función devuelve una textura lista para usar en un StandardMaterial.
 */
import { DynamicTexture, Texture } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import { crearAleatorio } from "../core/Formato";

/**
 * Devuelve el contexto 2D real de una DynamicTexture.
 * La interfaz ICanvasRenderingContext de Babylon no declara textAlign/textBaseline,
 * aunque en navegador el objeto es un CanvasRenderingContext2D completo.
 */
export function contextoTexto(tex: DynamicTexture): CanvasRenderingContext2D {
  return tex.getContext() as unknown as CanvasRenderingContext2D;
}

/** Aplica repetición si procede y sube la textura a la GPU. */
export function preparar(tex: DynamicTexture, repetir: boolean): DynamicTexture {
  if (repetir) {
    tex.wrapU = Texture.WRAP_ADDRESSMODE;
    tex.wrapV = Texture.WRAP_ADDRESSMODE;
  }
  tex.update();
  return tex;
}

/** Asfalto con grano, líneas de borde y línea central discontinua. U: ancho de vía, V: largo. */
export function crearTexturaAsfalto(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texAsfalto", { width: 256, height: 512 }, scene, true);
  const ctx = tex.getContext();
  ctx.fillStyle = "#343943";
  ctx.fillRect(0, 0, 256, 512);
  const rnd = crearAleatorio(7);
  for (let i = 0; i < 1400; i++) {
    const g = 44 + Math.floor(rnd() * 42);
    ctx.fillStyle = `rgb(${g},${g + 3},${g + 8})`;
    const s = 1 + Math.floor(rnd() * 3);
    ctx.fillRect(Math.floor(rnd() * 256), Math.floor(rnd() * 512), s, s);
  }
  ctx.fillStyle = "rgba(190,200,215,0.16)";
  for (let i = 0; i < 320; i++) {
    ctx.fillRect(Math.floor(rnd() * 256), Math.floor(rnd() * 512), 2, 2);
  }
  // Líneas de borde continuas.
  ctx.fillStyle = "#e9edf2";
  ctx.fillRect(8, 0, 9, 512);
  ctx.fillRect(239, 0, 9, 512);
  // Línea central discontinua.
  ctx.fillStyle = "#f6f1df";
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(124, y + 16, 8, 76);
  }
  return preparar(tex, true);
}

/** Bordillo rojo y blanco a franjas (cada tile contiene una franja de cada color). */
export function crearTexturaBordillo(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texBordillo", { width: 64, height: 64 }, scene, true);
  const ctx = tex.getContext();
  ctx.fillStyle = "#e63946";
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = "#f7f4ef";
  ctx.fillRect(0, 32, 64, 32);
  return preparar(tex, true);
}

/** Damero blanco y negro para la línea de meta y el cartel de salida. */
export function crearTexturaMeta(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texMeta", { width: 128, height: 128 }, scene, true);
  const ctx = tex.getContext();
  const celda = 16;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#f5f6f8" : "#12141a";
      ctx.fillRect(x * celda, y * celda, celda, celda);
    }
  }
  return preparar(tex, true);
}

/**
 * Cielo en degradado (azul profundo arriba, naranja cálido en el horizonte).
 * En la esfera de fondo, la fila inferior del canvas es el cenit.
 */
export function crearTexturaCielo(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texCielo", { width: 16, height: 256 }, scene, false);
  const ctx = tex.getContext();
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, "#071335"); // cenit
  g.addColorStop(0.25, "#0f3a8c");
  g.addColorStop(0.4, "#3f7be0");
  g.addColorStop(0.485, "#ff8a4c"); // resplandor sobre el horizonte
  g.addColorStop(0.505, "#ffb066"); // horizonte
  g.addColorStop(0.56, "#ffd089");
  g.addColorStop(1, "#3a2a44"); // bajo el horizonte
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  return preparar(tex, true);
}

/** Fachada de edificio con ventanas encendidas (textura para difuso y emisivo). */
export function crearTexturaVentanas(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texVentanas", { width: 128, height: 128 }, scene, true);
  const ctx = tex.getContext();
  ctx.fillStyle = "#1a2033";
  ctx.fillRect(0, 0, 128, 128);
  const rnd = crearAleatorio(31);
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 8; x++) {
      const r = rnd();
      ctx.fillStyle = r > 0.45 ? (r > 0.8 ? "#9fe8ff" : "#ffd27a") : "#2b3550";
      ctx.fillRect(x * 16 + 3, y * 12.8 + 2, 10, 8);
    }
  }
  return preparar(tex, true);
}

/** Bola de humo suave con transparencia para las partículas de derrape. */
export function crearTexturaHumo(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texHumo", { width: 64, height: 64 }, scene, true);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, 64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, "rgba(255,255,255,0.85)");
  g.addColorStop(0.5, "rgba(235,235,240,0.4)");
  g.addColorStop(1, "rgba(220,220,230,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  tex.hasAlpha = true;
  return preparar(tex, false);
}
