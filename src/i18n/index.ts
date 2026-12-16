/**
 * Cargador de textos multi-idioma.
 * Uso: t("menu.jugar"). Si falta la clave, devuelve la clave y avisa en desarrollo.
 */
import es from "./es.json";

export type Idioma = "es";

const TEXTOS: Record<Idioma, Record<string, string>> = { es };

let idiomaActual: Idioma = "es";

/** Cambia el idioma activo. */
export function setIdioma(idioma: Idioma): void {
  idiomaActual = idioma;
}

/** Devuelve el texto de una clave en el idioma activo. */
export function t(clave: string): string {
  const tabla = TEXTOS[idiomaActual];
  const texto = tabla[clave];
  if (texto === undefined) {
    if (import.meta.env.DEV) {
      console.warn(`[i18n] Falta la clave: ${clave}`);
    }
    return clave;
  }
  return texto;
}
