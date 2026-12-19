import type { AdvancedDynamicTexture } from "@babylonjs/gui";
import type { BotonTactil, Entrada } from "../core/Entrada";
import { t } from "../i18n";
import "./controles-tactiles.css";

export type GrupoTactil = "giro" | "pedales" | "especiales";

export interface ZonaTactil {
  accion: BotonTactil;
  grupo: GrupoTactil;
}

/** Un dedo que empezó sobre los pedales no puede activar un botón de otro grupo al deslizarse. */
export function accionEnGrupo(zona: ZonaTactil | undefined, grupo: GrupoTactil): BotonTactil | null {
  return zona?.grupo === grupo ? zona.accion : null;
}

/** Mantiene independientes los dedos; soltar uno no cancela los demás. */
export class PulsacionesTactiles {
  private readonly dedos = new Map<number, BotonTactil | null>();

  constructor(private readonly fijar: (accion: BotonTactil, activa: boolean) => void) {}

  cambiar(id: number, accion: BotonTactil | null): void {
    const anterior = this.dedos.get(id);
    if (this.dedos.has(id) && anterior === accion) return;
    this.dedos.set(id, accion);
    if (anterior && !this.siguePulsada(anterior)) this.fijar(anterior, false);
    if (accion) this.fijar(accion, true);
  }

  soltar(id: number): void {
    const anterior = this.dedos.get(id);
    this.dedos.delete(id);
    if (anterior && !this.siguePulsada(anterior)) this.fijar(anterior, false);
  }

  limpiar(): void {
    const activas = new Set(this.dedos.values());
    this.dedos.clear();
    for (const accion of activas) if (accion) this.fijar(accion, false);
  }

  private siguePulsada(accion: BotonTactil): boolean {
    for (const pulsada of this.dedos.values()) if (pulsada === accion) return true;
    return false;
  }
}

/**
 * Controles nativos en píxeles CSS, independientes de la resolución de render de Babylon.
 * Izquierda para girar; derecha para gas, freno, derrape y nitro.
 */
export class ControlesTactiles {
  private readonly capa = document.createElement("div");
  private readonly eventos = new AbortController();
  private readonly grupos = new Map<number, GrupoTactil>();
  private readonly zonas = new Map<HTMLButtonElement, ZonaTactil>();
  private readonly botones = new Map<BotonTactil, HTMLButtonElement>();
  private readonly pulsaciones: PulsacionesTactiles;
  private readonly quitarObservador: () => void;

  constructor(adt: AdvancedDynamicTexture, private readonly entrada: Entrada, alPausar: () => void) {
    this.capa.className = "apex-touch";
    this.capa.setAttribute("aria-label", "Controles de carrera");
    this.pulsaciones = new PulsacionesTactiles((accion, activa) => {
      this.entrada.fijarBotonTactil(accion, activa);
      this.botones.get(accion)?.toggleAttribute("data-activo", activa);
    });

    const signal = this.eventos.signal;
    const crearGrupo = (clase: string, etiqueta: string): HTMLDivElement => {
      const grupo = document.createElement("div");
      grupo.className = "apex-touch__" + clase;
      grupo.setAttribute("role", "group");
      grupo.setAttribute("aria-label", etiqueta);
      this.capa.appendChild(grupo);
      return grupo;
    };
    const direccion = crearGrupo("direccion", "Dirección");
    const pedales = crearGrupo("pedales", "Pedales y nitro");
    const ajustes = crearGrupo("ajustes", "Ajustes de carrera");

    const boton = (grupo: HTMLElement, etiqueta: string, aria: string, estilo = ""): HTMLButtonElement => {
      const b = document.createElement("button");
      b.className = estilo;
      b.type = "button";
      b.textContent = etiqueta;
      b.setAttribute("aria-label", aria);
      grupo.appendChild(b);
      return b;
    };

    const continuo = (
      contenedor: HTMLElement, accion: BotonTactil, grupo: GrupoTactil,
      etiqueta: string, aria: string, estilo = "",
    ): void => {
      const b = boton(contenedor, etiqueta, aria, estilo);
      this.botones.set(accion, b);
      this.zonas.set(b, { accion, grupo });
      b.addEventListener("pointerdown", (ev) => {
        if (ev.button !== 0 || this.capa.hidden) return;
        ev.preventDefault();
        try { b.setPointerCapture(ev.pointerId); } catch { /* La ventana también recibe pointerup/cancel. */ }
        this.grupos.set(ev.pointerId, grupo);
        this.pulsaciones.cambiar(ev.pointerId, accion);
      }, { signal });
      b.addEventListener("lostpointercapture", this.soltar, { signal });
      // Si hay teclado conectado al móvil, los botones enfocados también se pueden mantener.
      b.addEventListener("keydown", (ev) => {
        if (ev.code !== "Space" && ev.code !== "Enter") return;
        ev.preventDefault();
        ev.stopPropagation();
        if (!ev.repeat) this.pulsaciones.cambiar(-1, accion);
      }, { signal });
      b.addEventListener("keyup", (ev) => {
        if (ev.code !== "Space" && ev.code !== "Enter") return;
        ev.preventDefault();
        ev.stopPropagation();
        this.pulsaciones.soltar(-1);
      }, { signal });
      b.addEventListener("blur", () => this.pulsaciones.soltar(-1), { signal });
    };

    continuo(direccion, "izquierda", "giro", "‹", "Girar a la izquierda");
    continuo(direccion, "derecha", "giro", "›", "Girar a la derecha");
    continuo(pedales, "frenoMano", "especiales", t("touch.derrape"), "Derrapar", "apex-touch__drift");
    continuo(pedales, "nitro", "especiales", t("touch.nitro"), "Activar nitro", "apex-touch__nitro");
    continuo(pedales, "frenar", "pedales", t("touch.freno"), "Frenar", "apex-touch__freno");
    continuo(pedales, "acelerar", "pedales", "GAS", "Acelerar", "apex-touch__gas");

    const rapido = (etiqueta: string, aria: string, accion: () => void): void => {
      boton(ajustes, etiqueta, aria).addEventListener("click", accion, { signal });
    };
    rapido(t("touch.camara"), "Cambiar cámara", () => this.entrada.pedirCamara());
    rapido(t("touch.noche"), "Cambiar entre día y noche", () => this.entrada.pedirNoche());
    rapido(t("touch.lluvia"), "Activar o quitar lluvia", () => this.entrada.pedirLluvia());
    rapido("Ⅱ", "Pausar", () => {
      this.limpiar();
      alPausar();
    });

    window.addEventListener("pointermove", this.mover, { signal, passive: true });
    window.addEventListener("pointerup", this.soltar, { signal });
    window.addEventListener("pointercancel", this.soltar, { signal });
    window.addEventListener("blur", this.limpiar, { signal });
    window.addEventListener("resize", this.limpiar, { signal, passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.limpiar();
    }, { signal });

    // En pausa o meta, el HUD de Babylon tiene que quedar accesible para reanudar/salir.
    const pausa = adt.getControlByName("hudOverlayPausa");
    const meta = adt.getControlByName("hudOverlayFin");
    const actualizarVisibilidad = (): void => {
      const ocultar = pausa?.isVisible === true || meta?.isVisible === true;
      if (this.capa.hidden === ocultar) return;
      if (ocultar) this.limpiar();
      this.capa.hidden = ocultar;
    };
    const observador = adt.onBeginRenderObservable.add(actualizarVisibilidad);
    this.quitarObservador = () => { adt.onBeginRenderObservable.remove(observador); };
    actualizarVisibilidad();

    document.body.appendChild(this.capa);
  }

  private readonly mover = (ev: PointerEvent): void => {
    const grupo = this.grupos.get(ev.pointerId);
    if (!grupo || grupo === "especiales") return;
    const objetivo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest("button");
    this.pulsaciones.cambiar(ev.pointerId, accionEnGrupo(
      objetivo instanceof HTMLButtonElement ? this.zonas.get(objetivo) : undefined,
      grupo,
    ));
  };

  private readonly soltar = (ev: PointerEvent): void => {
    this.grupos.delete(ev.pointerId);
    this.pulsaciones.soltar(ev.pointerId);
  };

  private readonly limpiar = (): void => {
    this.grupos.clear();
    this.pulsaciones.limpiar();
    this.entrada.limpiarTactil();
  };

  dispose(): void {
    this.eventos.abort();
    this.quitarObservador();
    this.limpiar();
    this.capa.remove();
  }
}
