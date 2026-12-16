/**
 * Utilidades compartidas de la interfaz (Babylon GUI).
 * La UI se diseña en unidades lógicas (base 1100x640) y se multiplica por un factor de escala
 * calculado a partir de la ventana: `idealWidth` no escala los tamaños de los controles.
 */
import { Button, Control, Rectangle, TextBlock } from "@babylonjs/gui";
import { limitar } from "../core/Formato";

export const FUENTE_UI = "Segoe UI, Arial, sans-serif";
export const TEXTO = "#f5f8ff";
export const TEXTO_SUAVE = "#a9b8d6";
export const ACENTO = "#ffd23f";
export const PELIGRO = "#ff5a4f";
export const EXITO = "#4dff9a";
export const FONDO_PANEL = "rgba(8, 12, 26, 0.76)";
export const FONDO_BOTON = "rgba(18, 27, 52, 0.92)";

/** Factor de escala manual según el tamaño de la ventana (mínimo 0.6 para que los textos sean legibles). */
/**
 * Relación píxel de render / píxel CSS del lienzo (hardware scaling).
 * La GUI de Babylon trabaja en píxeles del render: sin este factor, en móviles (ratio 1.5)
 * o pantallas retina los controles se verían un 33–50 % más pequeños de lo diseñado.
 */
export function factorRender(): number {
  if (typeof document !== "undefined") {
    const lienzo = document.querySelector("canvas");
    if (lienzo && lienzo.clientWidth > 0 && lienzo.width > 0) {
      return Math.max(1, lienzo.width / lienzo.clientWidth);
    }
  }
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  return Math.max(1, dpr);
}

export function escalaUI(): number {
  const ancho = typeof window === "undefined" ? 1280 : window.innerWidth || 1280;
  const alto = typeof window === "undefined" ? 720 : window.innerHeight || 720;
  return limitar(Math.min(ancho / 1100, alto / 640), 0.75, 1.5) * factorRender();
}

/** Crea un TextBlock con la tipografía del juego. */
export function crearTexto(
  nombre: string,
  contenido: string,
  tamanoPx: number,
  color = TEXTO,
  grosor = "bold",
): TextBlock {
  const t = new TextBlock(nombre, contenido);
  t.fontFamily = FUENTE_UI;
  t.fontSize = Math.max(9, Math.round(tamanoPx));
  t.color = color;
  t.fontWeight = grosor;
  t.outlineColor = "rgba(0, 0, 0, 0.65)";
  t.outlineWidth = 2;
  return t;
}

/** Crea un panel redondeado semitransparente. */
export function crearPanel(nombre: string, fondo = FONDO_PANEL, radio = 12): Rectangle {
  const r = new Rectangle(nombre);
  r.background = fondo;
  r.color = "rgba(255, 255, 255, 0.16)";
  r.thickness = 1;
  r.cornerRadius = Math.round(radio);
  return r;
}

/** Crea un botón con texto centrado y estilo uniforme. */
export function crearBoton(
  nombre: string,
  etiqueta: string,
  anchoPx: number,
  altoPx: number,
  tamanoTextoPx: number,
  fondo = FONDO_BOTON,
  colorTexto = TEXTO,
): Button {
  const b = Button.CreateSimpleButton(nombre, etiqueta);
  b.width = `${Math.max(1, Math.round(anchoPx))}px`;
  b.height = `${Math.max(1, Math.round(altoPx))}px`;
  b.background = fondo;
  b.color = "rgba(255, 255, 255, 0.85)";
  b.thickness = 2;
  b.cornerRadius = Math.min(14, Math.max(4, Math.round(altoPx / 2)));
  const tb = b.textBlock;
  if (tb) {
    tb.color = colorTexto;
    tb.fontFamily = FUENTE_UI;
    tb.fontSize = Math.max(9, Math.round(tamanoTextoPx));
    tb.fontWeight = "bold";
    tb.outlineWidth = 0;
  }
  return b;
}

/** Fila transparente de altura fija (para colocar controles con alineación izquierda/derecha). */
export function crearFila(nombre: string, altoPx: number): Rectangle {
  const r = new Rectangle(nombre);
  r.width = "100%";
  r.height = `${Math.max(1, Math.round(altoPx))}px`;
  r.thickness = 0;
  r.background = "";
  r.color = "transparent";
  return r;
}

/** Coloca un TextBlock dentro de un contenedor con alineación y márgenes en px. */
export function colocarTexto(
  t: TextBlock,
  horizontal: number,
  vertical: number,
  anchoPx: number | string,
  altoPx: number,
  leftPx = 0,
  topPx = 0,
): TextBlock {
  t.horizontalAlignment = horizontal;
  t.verticalAlignment = vertical;
  t.width = typeof anchoPx === "number" ? `${Math.max(1, Math.round(anchoPx))}px` : anchoPx;
  t.height = `${Math.max(1, Math.round(altoPx))}px`;
  t.left = `${Math.round(leftPx)}px`;
  t.top = `${Math.round(topPx)}px`;
  return t;
}

/** Atajos de alineación de Control para no repetir nombres largos. */
export const ALIN = {
  IZQ: Control.HORIZONTAL_ALIGNMENT_LEFT,
  DER: Control.HORIZONTAL_ALIGNMENT_RIGHT,
  CENTRO: Control.HORIZONTAL_ALIGNMENT_CENTER,
  ARRIBA: Control.VERTICAL_ALIGNMENT_TOP,
  ABAJO: Control.VERTICAL_ALIGNMENT_BOTTOM,
  MEDIO: Control.VERTICAL_ALIGNMENT_CENTER,
} as const;
