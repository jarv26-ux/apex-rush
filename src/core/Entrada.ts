/**
 * Entrada: teclado + botones táctiles del HUD.
 * Convierte ambos dispositivos en una EntradaConduccion lista para FisicaAuto.
 */
import type { EntradaConduccion } from "../systems/FisicaAuto";

export type BotonTactil = "acelerar" | "frenar" | "izquierda" | "derecha" | "nitro" | "frenoMano";

const TECLAS_ACELERAR = ["KeyW", "ArrowUp"];
const TECLAS_FRENAR = ["KeyS", "ArrowDown"];
const TECLAS_IZQ = ["KeyA", "ArrowLeft"];
const TECLAS_DER = ["KeyD", "ArrowRight"];
const TECLAS_NITRO = ["ShiftLeft", "ShiftRight"];
const TECLAS_FRENO_MANO = ["Space"];
const TECLAS_PAUSA = ["KeyP", "Escape"];
const TECLAS_CAMARA = ["KeyC"];
const TECLAS_NOCHE = ["KeyN"];
const TECLAS_LLUVIA = ["KeyR"];

/** Detecta si el dispositivo principal es táctil (puntero grueso, o táctil sin ratón). */
export function esDispositivoTactil(): boolean {
  if (typeof window === "undefined") return false;
  const coincide = (consulta: string): boolean =>
    typeof window.matchMedia === "function" && window.matchMedia(consulta).matches;
  const grueso = coincide("(pointer: coarse)");
  const fino = coincide("(pointer: fine)");
  const toques = (typeof navigator !== "undefined" && (navigator.maxTouchPoints ?? 0) > 0) || "ontouchstart" in window;
  return grueso || (toques && !fino);
}

export class Entrada {
  private readonly objetivo: Window;
  private readonly teclas = new Set<string>();
  private readonly tactil: Record<BotonTactil, boolean> = {
    acelerar: false,
    frenar: false,
    izquierda: false,
    derecha: false,
    nitro: false,
    frenoMano: false,
  };
  private pausaPendiente = false;
  private camaraPendiente = false;
  private nochePendiente = false;
  private lluviaPendiente = false;

  private readonly alPulsar = (ev: KeyboardEvent): void => {
    this.teclas.add(ev.code);
    if (ev.repeat) return;
    if (TECLAS_PAUSA.includes(ev.code)) this.pausaPendiente = true;
    // Evitar que flechas y espacio desplacen la página.
    if (ev.code.startsWith("Arrow") || ev.code === "Space") ev.preventDefault();
    if (TECLAS_CAMARA.includes(ev.code)) this.camaraPendiente = true;
    if (TECLAS_NOCHE.includes(ev.code)) this.nochePendiente = true;
    if (TECLAS_LLUVIA.includes(ev.code)) this.lluviaPendiente = true;
  };

  private readonly alSoltar = (ev: KeyboardEvent): void => {
    this.teclas.delete(ev.code);
  };

  private readonly alPerderFoco = (): void => {
    this.teclas.clear();
    this.limpiarTactil();
  };

  constructor(objetivo: Window = window) {
    this.objetivo = objetivo;
    objetivo.addEventListener("keydown", this.alPulsar);
    objetivo.addEventListener("keyup", this.alSoltar);
    objetivo.addEventListener("blur", this.alPerderFoco);
  }

  dispose(): void {
    this.objetivo.removeEventListener("keydown", this.alPulsar);
    this.objetivo.removeEventListener("keyup", this.alSoltar);
    this.objetivo.removeEventListener("blur", this.alPerderFoco);
  }

  /** Estado de un botón táctil (lo llaman los controles del HUD). */
  fijarBotonTactil(boton: BotonTactil, activo: boolean): void {
    this.tactil[boton] = activo;
  }

  limpiarTactil(): void {
    for (const clave of Object.keys(this.tactil) as BotonTactil[]) {
      this.tactil[clave] = false;
    }
  }

  private pulsada(lista: string[]): boolean {
    return lista.some((codigo) => this.teclas.has(codigo));
  }

  /** Lee el estado combinado de teclado y táctil. */
  leer(): EntradaConduccion {
    const izquierda = this.pulsada(TECLAS_IZQ) || this.tactil.izquierda;
    const derecha = this.pulsada(TECLAS_DER) || this.tactil.derecha;
    return {
      acelerar: this.pulsada(TECLAS_ACELERAR) || this.tactil.acelerar ? 1 : 0,
      frenar: this.pulsada(TECLAS_FRENAR) || this.tactil.frenar ? 1 : 0,
      girar: (derecha ? 1 : 0) - (izquierda ? 1 : 0),
      nitro: this.pulsada(TECLAS_NITRO) || this.tactil.nitro,
      frenoMano: this.pulsada(TECLAS_FRENO_MANO) || this.tactil.frenoMano,
    };
  }

  /** Devuelve true una sola vez por cada pulsación de pausa (P, Esc o botón táctil). */
  consumirPausa(): boolean {
    const pendiente = this.pausaPendiente;
    this.pausaPendiente = false;
    return pendiente;
  }

  /** Devuelve true una sola vez por cada pulsación de C (cambia de cámara). */
  consumirCamara(): boolean {
    const pendiente = this.camaraPendiente;
    this.camaraPendiente = false;
    return pendiente;
  }

  /** Devuelve true una sola vez por cada pulsación de N (día/noche). */
  consumirNoche(): boolean {
    const pendiente = this.nochePendiente;
    this.nochePendiente = false;
    return pendiente;
  }

  /** Devuelve true una sola vez por cada pulsación de R (lluvia/seco). */
  consumirLluvia(): boolean {
    const pendiente = this.lluviaPendiente;
    this.lluviaPendiente = false;
    return pendiente;
  }

  /** Fuerza una solicitud de pausa (botón de pausa del HUD). */
  pedirPausa(): void {
    this.pausaPendiente = true;
  }

  /** Solicitudes desde botones táctiles (se consumen en el bucle de carrera). */
  pedirCamara(): void {
    this.camaraPendiente = true;
  }

  pedirNoche(): void {
    this.nochePendiente = true;
  }

  pedirLluvia(): void {
    this.lluviaPendiente = true;
  }
}
