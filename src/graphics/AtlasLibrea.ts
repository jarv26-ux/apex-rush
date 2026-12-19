/**
 * Atlas de librea (1024×1024) dibujado en canvas por vehículo. Las calcomanías son
 * mallas conformes de los GLB con UV dentro de estas celdas; aquí solo se pinta el
 * arte: números de carrera, patrocinadores genéricos y etiquetas alusivas a cada
 * modelo (sin logotipos reales).
 *
 * Las celdas deben coincidir con `CELDAS` de `tools/blender/lib_calcos.py`.
 */
import { DynamicTexture, Texture } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import { LIBREAS } from "../systems/Catalogo";

const OSCURO = "#11141c";
const CLARO = "#f4f6fa";
const NEUTRO = "#8b93a7";

/** Celdas del atlas: [x0, y0, x1, y1] en píxeles, origen arriba-izquierda. */
export const CELDAS_LIBREA = {
  num: [0, 0, 512, 360],
  num2: [512, 0, 1024, 360],
  lat1: [0, 360, 512, 552],
  lat2: [512, 360, 1024, 552],
  capo: [0, 568, 512, 760],
  tras: [512, 568, 1024, 760],
  extra: [0, 768, 1024, 1024],
} as const;

export type CeldaLibrea = keyof typeof CELDAS_LIBREA;

export interface DatosLibrea {
  tipo: string;
  numero: string;
  color: string;
  colorSecundario: string;
}

/** Luminancia relativa WCAG (0..1) de un color hexadecimal. */
function luminancia(hex: string): number {
  const limpio = hex.replace("#", "");
  const completo = limpio.length === 3 ? limpio.split("").map((c) => c + c).join("") : limpio;
  const n = Number.parseInt(completo, 16);
  const canales = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * canales[0] + 0.7152 * canales[1] + 0.0722 * canales[2];
}

/** Tinta clara u oscura según el fondo para que el texto siempre contraste. */
function tintaSobre(fondo: string): string {
  return luminancia(fondo) > 0.2 ? OSCURO : CLARO;
}

function fuenteLibrea(tamano: number): string {
  return `italic 900 ${Math.max(10, Math.floor(tamano))}px "Arial Black", Impact, Arial, sans-serif`;
}

/** Ajusta la fuente al ancho disponible y la deja asignada al contexto. */
function ajustarTexto(ctx: CanvasRenderingContext2D, texto: string, anchoMax: number, tamano: number, minimo = 16): void {
  let t = tamano;
  while (t > minimo) {
    ctx.font = fuenteLibrea(t);
    if (ctx.measureText(texto).width <= anchoMax) break;
    t -= 2;
  }
  ctx.font = fuenteLibrea(t);
}

/** Panel de número de carreras (puertas, techo, morro): fondo claro, bandas de color y cifra enorme. */
function pintarNumero(ctx: CanvasRenderingContext2D, celda: CeldaLibrea, numero: string, color: string, colorSec: string, titulo: string, pie: string): void {
  const [x0, y0, x1, y1] = CELDAS_LIBREA[celda];
  const w = x1 - x0;
  const h = y1 - y0;
  const bandaSup = 54;
  const bandaPie = 28;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  ctx.fillStyle = CLARO;
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x0, y0, w, bandaSup);
  ctx.fillStyle = colorSec;
  ctx.fillRect(x0, y1 - bandaPie, w, bandaPie);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = tintaSobre(color);
  ajustarTexto(ctx, titulo, w - 52, 34, 18);
  ctx.fillText(titulo, x0 + w / 2, y0 + bandaSup / 2 + 2);
  ctx.fillStyle = tintaSobre(colorSec);
  ajustarTexto(ctx, pie, w - 52, 21, 12);
  ctx.fillText(pie, x0 + w / 2, y1 - bandaPie / 2 + 1);

  ctx.fillStyle = OSCURO;
  ajustarTexto(ctx, numero, w * 0.74, 248, 40);
  ctx.fillText(numero, x0 + w / 2, y0 + bandaSup + (h - bandaSup - bandaPie) / 2 + 4);

  ctx.strokeStyle = OSCURO;
  ctx.lineWidth = 8;
  ctx.strokeRect(x0 + 5, y0 + 5, w - 10, h - 10);
  ctx.restore();
}

/** Banda de patrocinador (laterales y faldones): chevrones de acento y texto centrado. */
function pintarBanda(ctx: CanvasRenderingContext2D, celda: CeldaLibrea, texto: string, fondo: string, tinta: string, acento: string): void {
  const [x0, y0, x1, y1] = CELDAS_LIBREA[celda];
  const w = x1 - x0;
  const h = y1 - y0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  ctx.fillStyle = fondo;
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = acento;
  ctx.fillRect(x0, y0, w, 12);
  ctx.fillRect(x0, y1 - 12, w, 12);
  for (const lado of [-1, 1]) {
    const borde = lado < 0 ? x0 : x1;
    ctx.beginPath();
    ctx.moveTo(borde, y0);
    ctx.lineTo(borde + lado * 46, y0);
    ctx.lineTo(borde + lado * 86, y1);
    ctx.lineTo(borde + lado * 40, y1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = tinta;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ajustarTexto(ctx, texto, w - 230, 118, 28);
  ctx.fillText(texto, x0 + w / 2, y0 + h / 2 + 4);
  ctx.restore();
}

/** Insignia de capó/cubierta: bloque de etiqueta en color primario y texto en el secundario. */
function pintarInsignia(ctx: CanvasRenderingContext2D, celda: CeldaLibrea, color: string, colorSec: string, etiqueta: string, texto: string): void {
  const [x0, y0, x1, y1] = CELDAS_LIBREA[celda];
  const w = x1 - x0;
  const h = y1 - y0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  ctx.fillStyle = colorSec;
  ctx.fillRect(x0, y0, w, h);
  const anchoEtiqueta = Math.round(w * 0.3);
  ctx.fillStyle = color;
  ctx.fillRect(x0, y0, anchoEtiqueta, h);
  ctx.fillStyle = OSCURO;
  ctx.beginPath();
  ctx.moveTo(x0 + anchoEtiqueta, y0);
  ctx.lineTo(x0 + anchoEtiqueta + 20, y0);
  ctx.lineTo(x0 + anchoEtiqueta - 4, y1);
  ctx.lineTo(x0 + anchoEtiqueta - 24, y1);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = tintaSobre(color);
  ajustarTexto(ctx, etiqueta, anchoEtiqueta - 34, 76, 20);
  ctx.fillText(etiqueta, x0 + anchoEtiqueta / 2 - 2, y0 + h / 2 + 4);
  ctx.fillStyle = tintaSobre(colorSec);
  const anchoTexto = w - anchoEtiqueta - 56;
  ajustarTexto(ctx, texto, anchoTexto, 112, 24);
  ctx.fillText(texto, x0 + anchoEtiqueta + 22 + anchoTexto / 2, y0 + h / 2 + 6);

  ctx.strokeStyle = OSCURO;
  ctx.lineWidth = 10;
  ctx.strokeRect(x0 + 5, y0 + 5, w - 10, h - 10);
  ctx.restore();
}

/** Cenefa larga de patrocinadores repetidos (faldones). */
function pintarCenefa(ctx: CanvasRenderingContext2D, color: string, tokens: string[]): void {
  if (tokens.length === 0) return;
  const [x0, y0, x1, y1] = CELDAS_LIBREA.extra;
  const w = x1 - x0;
  const h = y1 - y0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  ctx.fillStyle = OSCURO;
  ctx.fillRect(x0, y0, w, h);
  const acento = luminancia(color) > 0.16 ? color : NEUTRO;
  ctx.fillStyle = acento;
  ctx.fillRect(x0, y0, w, 16);
  ctx.fillStyle = CLARO;
  ctx.fillRect(x0, y1 - 16, w, 16);

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = fuenteLibrea(100);
  const separador = " /// ";
  const anchoSep = ctx.measureText(separador).width;
  let x = x0 + 24;
  let i = 0;
  while (x < x1) {
    const token = tokens[i % tokens.length];
    const ancho = ctx.measureText(token).width;
    if (x + ancho > x1 - 20) break;
    ctx.fillStyle = i % 2 === 0 ? CLARO : acento;
    ctx.fillText(token, x, y0 + h / 2 + 6);
    x += ancho;
    if (x + anchoSep < x1 - 20) {
      ctx.fillStyle = NEUTRO;
      ctx.fillText(separador, x, y0 + h / 2 + 6);
      x += anchoSep;
    }
    i++;
  }
  ctx.restore();
}

/** Patrocinadores/etiquetas de una categoría; si no hay datos, usa los genéricos. */
function etiquetasDe(tipo: string): string[] {
  const propias = LIBREAS.porCategoria[tipo] ?? [];
  return [...propias, ...LIBREAS.patrocinadores];
}

/** Crea el atlas de librea del vehículo con la orientación de UV de los GLB (sin invertir Y). */
export function crearAtlasLibrea(scene: Scene, datos: DatosLibrea): DynamicTexture {
  const tex = new DynamicTexture(
    "atlasLibrea",
    { width: 1024, height: 1024 },
    scene,
    true,
    Texture.TRILINEAR_SAMPLINGMODE,
    undefined,
    false,
  );
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  const etiquetas = etiquetasDe(datos.tipo);
  const [e0, e1, e2] = etiquetas;
  const { color, colorSecundario: colorSec, numero } = datos;

  pintarNumero(ctx, "num", numero, color, colorSec, `${e0} // ${e1}`, `APEX RUSH · ${e2}`);
  pintarNumero(ctx, "num2", numero, color, colorSec, `${e0} // ${e1}`, `APEX RUSH · ${e2}`);
  pintarBanda(ctx, "lat1", e0, OSCURO, CLARO, color);
  pintarBanda(ctx, "lat2", e1, color, tintaSobre(color), colorSec);
  pintarInsignia(ctx, "capo", color, colorSec, e1, e2);
  pintarInsignia(ctx, "tras", color, colorSec, e2, e0);
  pintarCenefa(ctx, color, etiquetas.slice(0, 6));
  tex.anisotropicFilteringLevel = 8;
  // Sin invertir Y: la fila 0 del lienzo corresponde a v = 0 (convención glTF).
  tex.update(false);
  return tex;
}
