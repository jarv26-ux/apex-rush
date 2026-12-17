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

  // Detalles de asfalto: parches, juntas selladas, grietas y huellas de neumático.
  const detalles = crearAleatorio(99);
  ctx.fillStyle = "rgba(22, 25, 32, 0.45)";
  ctx.fillRect(30, 118, 74, 92);
  ctx.fillRect(150, 356, 82, 70);
  ctx.fillStyle = "rgba(95, 102, 116, 0.22)";
  ctx.fillRect(36, 124, 62, 80);
  // Juntas de alquitrán (líneas negras brillantes).
  ctx.strokeStyle = "rgba(14, 16, 22, 0.8)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    let x = 20 + detalles() * 210;
    let y = detalles() * 512;
    ctx.moveTo(x, y);
    for (let k = 0; k < 6; k++) {
      x += (detalles() - 0.5) * 26;
      y += 6 + detalles() * 16;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Grietas finas.
  ctx.strokeStyle = "rgba(18, 20, 26, 0.55)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const x0 = 16 + detalles() * 224;
    const y0 = detalles() * 512;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + (detalles() - 0.5) * 18, y0 + 8 + detalles() * 10);
    ctx.lineTo(x0 + (detalles() - 0.5) * 24, y0 + 16 + detalles() * 14);
    ctx.stroke();
  }
  // Huellas de frenada/derrape: dos bandas oscuras gastadas en un carril.
  ctx.fillStyle = "rgba(12, 13, 17, 0.34)";
  ctx.fillRect(58, 200, 15, 170);
  ctx.fillRect(82, 205, 15, 150);
  ctx.fillStyle = "rgba(12, 13, 17, 0.22)";
  ctx.fillRect(168, 20, 13, 120);
  ctx.fillRect(190, 28, 13, 104);

  // Línea central discontinua.
  ctx.fillStyle = "#f6f1df";
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(124, y + 16, 8, 76);
  }
  return preparar(tex, true);
}

/** Valla de protección con franjas rojas y blancas en diagonal (se repite a lo largo). */
export function crearTexturaValla(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texValla", { width: 64, height: 64 }, scene, true);
  const ctx = tex.getContext();
  ctx.fillStyle = "#eef1f6";
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = "#d9272e";
  for (let i = -64; i < 128; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i + 16 + 64, 64);
    ctx.lineTo(i + 64, 64);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "rgba(15, 18, 26, 0.35)";
  ctx.fillRect(0, 52, 64, 12);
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

/** Cielo nocturno: azul profundo, estrellas y halo de luna. Misma orientación que el cielo diurno. */
export function crearTexturaCieloNoche(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texCieloNoche", { width: 16, height: 256 }, scene, false);
  const ctx = tex.getContext();
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, "#02050f");
  g.addColorStop(0.3, "#071434");
  g.addColorStop(0.46, "#12245c");
  g.addColorStop(0.5, "#31457f");
  g.addColorStop(0.53, "#1d2547");
  g.addColorStop(1, "#070a16");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const rnd = crearAleatorio(4242);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rnd() * 16);
    const y = 96 + Math.floor(rnd() * 155);
    ctx.fillStyle = rnd() > 0.75 ? "#ffffff" : "#cdd8ff";
    ctx.fillRect(x, y, 1, 1);
  }
  // Luna con halo suave.
  const luna = ctx.createRadialGradient(8, 128, 1, 8, 128, 26);
  luna.addColorStop(0, "rgba(235,240,255,0.95)");
  luna.addColorStop(0.2, "rgba(205,220,255,0.55)");
  luna.addColorStop(1, "rgba(150,180,255,0)");
  ctx.fillStyle = luna;
  ctx.fillRect(0, 96, 16, 64);
  return preparar(tex, false);
}

/** Gota alargada de lluvia (textura para el ParticleSystem de lluvia). */
export function crearTexturaLluvia(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texLluvia", { width: 16, height: 64 }, scene, true);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, 16, 64);
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, "rgba(200,225,255,0)");
  g.addColorStop(0.35, "rgba(200,225,255,0.75)");
  g.addColorStop(0.75, "rgba(220,238,255,0.65)");
  g.addColorStop(1, "rgba(200,225,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(6, 0, 4, 64);
  tex.hasAlpha = true;
  return preparar(tex, false);
}

/** Chispa·destello para impactos y caídas de moto. */
export function crearTexturaChispa(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texChispa", { width: 32, height: 32 }, scene, true);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, 32, 32);
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, "rgba(255,252,220,1)");
  g.addColorStop(0.35, "rgba(255,200,80,0.9)");
  g.addColorStop(1, "rgba(255,120,20,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  tex.hasAlpha = true;
  return preparar(tex, false);
}

/** Gotas de lluvia sobre el parabrisas/cúpula de la cabina (textura con transparencia). */
export function crearTexturaGotas(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texGotas", { width: 512, height: 256 }, scene, true);
  const ctx = contextoTexto(tex);
  ctx.clearRect(0, 0, 512, 256);
  const rnd = crearAleatorio(515);
  for (let i = 0; i < 190; i++) {
    const x = rnd() * 512;
    // Más gotas y regueros en la mitad inferior (se acumulan y escurren).
    const y = Math.pow(rnd(), 0.8) * 256;
    const r = 0.55 + rnd() * 1.25 + (rnd() > 0.94 ? 1.4 : 0);
    // Reguero vertical tenue que deja la gota al escurrir.
    if (rnd() > 0.35) {
      const largo = 5 + rnd() * 16;
      const curva = (rnd() - 0.5) * 3;
      ctx.strokeStyle = `rgba(185, 215, 240, ${(0.1 + rnd() * 0.08).toFixed(2)})`;
      ctx.lineWidth = Math.max(0.6, r * 0.55);
      ctx.beginPath();
      ctx.moveTo(x, y + r * 0.3);
      ctx.quadraticCurveTo(x + curva, y + r * 0.3 + largo * 0.5, x + curva, y + r * 0.3 + largo);
      ctx.stroke();
    }
    // Gota con brillo arriba a la izquierda (sin halo redondo blanco).
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r * 1.15);
    g.addColorStop(0, "rgba(226, 242, 255, 0.62)");
    g.addColorStop(0.45, "rgba(150, 195, 232, 0.26)");
    g.addColorStop(1, "rgba(120, 170, 215, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.85, r * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  tex.hasAlpha = true;
  return preparar(tex, true);
}

/** Cristal de parabrisas/cúpula: trapecio con brillos diagonales y bordes suaves (RGBA). */
export function crearTexturaCristal(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texCristal", { width: 128, height: 64 }, scene, true);
  const ctx = contextoTexto(tex);
  ctx.clearRect(0, 0, 128, 64);
  const cuerpo = ctx.createLinearGradient(0, 4, 0, 62);
  cuerpo.addColorStop(0, "rgba(205, 228, 255, 0.22)");
  cuerpo.addColorStop(0.5, "rgba(165, 200, 240, 0.14)");
  cuerpo.addColorStop(1, "rgba(130, 170, 220, 0.08)");
  const trapecio = (): void => {
    ctx.beginPath();
    ctx.moveTo(7, 62);
    ctx.quadraticCurveTo(20, 22, 34, 4);
    ctx.lineTo(94, 4);
    ctx.quadraticCurveTo(108, 22, 121, 62);
    ctx.closePath();
  };
  ctx.fillStyle = cuerpo;
  trapecio();
  ctx.fill();
  // Reflejos diagonales recortados al trapecio.
  ctx.save();
  trapecio();
  ctx.clip();
  ctx.fillStyle = "rgba(235, 246, 255, 0.15)";
  ctx.beginPath();
  ctx.moveTo(30, 64);
  ctx.lineTo(58, 0);
  ctx.lineTo(71, 0);
  ctx.lineTo(43, 64);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(235, 246, 255, 0.08)";
  ctx.beginPath();
  ctx.moveTo(52, 64);
  ctx.lineTo(80, 0);
  ctx.lineTo(86, 0);
  ctx.lineTo(58, 64);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Borde superior del cristal.
  ctx.strokeStyle = "rgba(220, 238, 255, 0.2)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(34, 4);
  ctx.lineTo(94, 4);
  ctx.stroke();
  tex.hasAlpha = true;
  return preparar(tex, false);
}

/** Charco de luz cálida de las farolas sobre el suelo (se enciende de noche desde ClimaEntorno). */
export function crearTexturaLuzSuelo(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texLuzSuelo", { width: 128, height: 128 }, scene, true);
  const ctx = contextoTexto(tex);
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(255, 234, 186, 0.78)");
  g.addColorStop(0.35, "rgba(255, 206, 132, 0.4)");
  g.addColorStop(0.7, "rgba(255, 172, 92, 0.12)");
  g.addColorStop(1, "rgba(255, 150, 70, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  tex.hasAlpha = true;
  return preparar(tex, false);
}

/** Pequeña salpicadura de agua para el rocío de las ruedas en mojado. */
export function crearTexturaRocio(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("texRocio", { width: 32, height: 32 }, scene, true);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, 32, 32);
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, "rgba(230,244,255,0.85)");
  g.addColorStop(0.6, "rgba(190,220,250,0.35)");
  g.addColorStop(1, "rgba(190,220,250,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  tex.hasAlpha = true;
  return preparar(tex, false);
}
