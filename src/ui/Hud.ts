/**
 * HUD de carrera (Babylon GUI): puesto, vuelta, tiempos, velocidad, nitro,
 * cuenta atrás, mensajes, aviso de fuera de pista y overlays de pausa y meta.
 * En el modo derrape los paneles muestran puntos, multiplicador, combo y tiempo restante.
 * Comparte el AdvancedDynamicTexture con los controles táctiles.
 */
import { Rectangle, StackPanel, TextBlock } from "@babylonjs/gui";
import type { AdvancedDynamicTexture } from "@babylonjs/gui";
import {
  formatearPuesto,
  formatearPuntos,
  formatearTiempo,
  formatearVelocidad,
  limitar,
} from "../core/Formato";
import { t } from "../i18n";
import {
  ACENTO,
  ALIN,
  EXITO,
  FONDO_BOTON,
  FONDO_PANEL,
  PELIGRO,
  TEXTO,
  TEXTO_SUAVE,
  colocarTexto,
  crearBoton,
  crearFila,
  crearPanel,
  crearTexto,
  escalaUI,
} from "./EstilosUI";

export interface DatosHud {
  vuelta: number;
  vueltasTotales: number;
  puesto: number;
  total: number;
  tiempoVueltaMs: number;
  mejorVueltaMs: number | null;
  velocidadMs: number;
  nitro: number; // 0..1
  fueraPista: boolean;
  /** Solo modo derrape. */
  puntos?: number;
  multiplicador?: number;
  combo?: number;
  tiempoRestanteMs?: number;
}

export interface AccionesHud {
  alReanudar: () => void;
  alReiniciar: () => void;
  alMenu: () => void;
}

export type ResultadoHud =
  | {
      modo: "carrera";
      posicion: number;
      total: number;
      mejorVueltaMs: number | null;
      esRecord: boolean;
    }
  | {
      modo: "derrape";
      puntos: number;
      mejorMultiplicador: number;
      esRecord: boolean;
    };

export class Hud {
  private readonly puesto: TextBlock;
  private readonly vuelta: TextBlock;
  private readonly mejor: TextBlock;
  private readonly velocidad: TextBlock;
  private readonly tiempoVuelta: TextBlock;
  private readonly nitroRelleno: Rectangle;
  private readonly cuenta: TextBlock;
  private readonly mensaje: TextBlock;
  private readonly avisoPista: TextBlock;
  private readonly overlayPausa: Rectangle;
  private readonly overlayFin: Rectangle;
  private readonly tituloFin: TextBlock;
  private readonly finPosicion: TextBlock;
  private readonly finMejor: TextBlock;
  private readonly finRecord: TextBlock;
  private readonly esDerrape: boolean;
  private restanteCuenta = 0;
  private restanteMensaje = 0;

  constructor(
    private readonly adt: AdvancedDynamicTexture,
    acciones: AccionesHud,
    modo = "carrera",
    enLinea = false,
  ) {
    this.esDerrape = modo === "derrape";
    const e = escalaUI();
    const px = (n: number): number => Math.max(1, Math.round(n));
    const m = px(16 * e);
    const anchoVentana = typeof window === "undefined" ? 1280 : window.innerWidth || 1280;
    const altoVentana = typeof window === "undefined" ? 720 : window.innerHeight || 720;
    const vertical = altoVentana > anchoVentana * 1.05;

    // Panel superior izquierdo: puesto, vuelta y mejor vuelta (o puntos y combo).
    const panelPos = crearPanel("hudPanelPos", FONDO_PANEL, 12 * e);
    panelPos.width = `${px((vertical ? 184 : 210) * e)}px`;
    panelPos.height = `${px(124 * e)}px`;
    panelPos.horizontalAlignment = ALIN.IZQ;
    panelPos.verticalAlignment = ALIN.ARRIBA;
    panelPos.left = `${m}px`;
    panelPos.top = `${m}px`;
    adt.addControl(panelPos);

    this.puesto = crearTexto("hudPuesto", this.esDerrape ? "0" : "1º/6", 38 * e, TEXTO);
    this.puesto.textHorizontalAlignment = ALIN.IZQ;
    panelPos.addControl(colocarTexto(this.puesto, ALIN.IZQ, ALIN.ARRIBA, "90%", 46 * e, 14 * e, 6 * e));
    this.vuelta = crearTexto("hudVuelta", "", 18 * e, "#cfe0ff");
    this.vuelta.textHorizontalAlignment = ALIN.IZQ;
    panelPos.addControl(colocarTexto(this.vuelta, ALIN.IZQ, ALIN.ARRIBA, "90%", 24 * e, 14 * e, 54 * e));
    this.mejor = crearTexto("hudMejor", "", 17 * e, ACENTO);
    this.mejor.textHorizontalAlignment = ALIN.IZQ;
    panelPos.addControl(colocarTexto(this.mejor, ALIN.IZQ, ALIN.ARRIBA, "92%", 26 * e, 14 * e, 84 * e));

    // Panel superior derecho: velocidad y tiempo de la vuelta (o tiempo restante).
    const panelVel = crearPanel("hudPanelVel", FONDO_PANEL, 12 * e);
    panelVel.width = `${px((vertical ? 184 : 200) * e)}px`;
    panelVel.height = `${px(124 * e)}px`;
    panelVel.horizontalAlignment = ALIN.DER;
    panelVel.verticalAlignment = ALIN.ARRIBA;
    panelVel.left = `${-m}px`;
    panelVel.top = `${m}px`;
    adt.addControl(panelVel);

    this.velocidad = crearTexto("hudVelocidad", "0", 44 * e, TEXTO);
    this.velocidad.textHorizontalAlignment = ALIN.DER;
    panelVel.addControl(colocarTexto(this.velocidad, ALIN.DER, ALIN.ARRIBA, "84%", 48 * e, -14 * e, 4 * e));
    const kmh = crearTexto("hudKmh", t("hud.kmh"), 14 * e, TEXTO_SUAVE);
    kmh.textHorizontalAlignment = ALIN.DER;
    panelVel.addControl(colocarTexto(kmh, ALIN.DER, ALIN.ARRIBA, "84%", 18 * e, -14 * e, 50 * e));
    this.tiempoVuelta = crearTexto("hudTiempoVuelta", "00:00.00", (this.esDerrape && vertical ? 22 : 26) * e, "#9fe8ff");
    this.tiempoVuelta.textHorizontalAlignment = ALIN.DER;
    panelVel.addControl(colocarTexto(this.tiempoVuelta, ALIN.DER, ALIN.ARRIBA, "88%", 32 * e, -14 * e, 78 * e));
    if (this.esDerrape) {
      // En derrape el cronómetro es tiempo restante: se etiqueta para no confundirlo con una vuelta.
      const etiquetaTiempo = crearTexto("hudEtiquetaTiempo", t("hud.tiempo"), (vertical ? 11 : 13) * e, TEXTO_SUAVE);
      etiquetaTiempo.textHorizontalAlignment = ALIN.IZQ;
      panelVel.addControl(colocarTexto(etiquetaTiempo, ALIN.IZQ, ALIN.ARRIBA, "52%", 18 * e, 14 * e, 88 * e));
    }

    // Barra de nitro (abajo en el centro; en vertical se sube por encima de los controles táctiles).
    const nitroAbajo = vertical ? 215 : 18;
    const etiquetaNitro = crearTexto("hudNitroEtiqueta", t("hud.nitro"), 13 * e, "#9fe8ff");
    colocarTexto(etiquetaNitro, ALIN.CENTRO, ALIN.ABAJO, px(120 * e), 16 * e, 0, -px((nitroAbajo + 20) * e));
    adt.addControl(etiquetaNitro);

    const nitroPista = crearPanel("hudNitroPista", "rgba(4, 8, 18, 0.66)", 8 * e);
    nitroPista.width = `${px(200 * e)}px`;
    nitroPista.height = `${px(15 * e)}px`;
    nitroPista.horizontalAlignment = ALIN.CENTRO;
    nitroPista.verticalAlignment = ALIN.ABAJO;
    nitroPista.top = `${-px(nitroAbajo * e)}px`;
    nitroPista.thickness = 1;
    adt.addControl(nitroPista);

    this.nitroRelleno = new Rectangle("hudNitroRelleno");
    this.nitroRelleno.width = "50%";
    this.nitroRelleno.height = "100%";
    this.nitroRelleno.horizontalAlignment = ALIN.IZQ;
    this.nitroRelleno.verticalAlignment = ALIN.MEDIO;
    this.nitroRelleno.thickness = 0;
    this.nitroRelleno.cornerRadius = 7;
    this.nitroRelleno.background = "#27e0ff";
    nitroPista.addControl(this.nitroRelleno);

    // Aviso de fuera de pista (arriba, entre los dos paneles).
    this.avisoPista = crearTexto("hudAvisoPista", t("hud.fueraPista"), 26 * e, PELIGRO);
    colocarTexto(this.avisoPista, ALIN.CENTRO, ALIN.ARRIBA, "84%", 36 * e, 0, m + px(132 * e));
    this.avisoPista.isVisible = false;
    adt.addControl(this.avisoPista);

    // Cuenta atrás grande en el centro y mensajes de vuelta.
    this.cuenta = crearTexto("hudCuenta", "", 150 * e, ACENTO);
    this.cuenta.outlineWidth = 6;
    colocarTexto(this.cuenta, ALIN.CENTRO, ALIN.MEDIO, "86%", 180 * e, 0, -px(20 * e));
    this.cuenta.isVisible = false;
    adt.addControl(this.cuenta);

    this.mensaje = crearTexto("hudMensaje", "", 34 * e, EXITO);
    colocarTexto(this.mensaje, ALIN.CENTRO, ALIN.MEDIO, "92%", 50 * e, 0, px(104 * e));
    this.mensaje.isVisible = false;
    adt.addControl(this.mensaje);

    // Overlay de pausa (botones de 60 px lógicos: ~45 px CSS en móvil vertical).
    this.overlayPausa = this.crearOverlay("hudOverlayPausa", 20);
    const pilaPausa = this.crearPila("hudPilaPausa", 300 * e, 340 * e, 14 * e);
    this.overlayPausa.addControl(pilaPausa);
    const tituloPausa = crearTexto("hudTituloPausa", enLinea ? "La carrera sigue" : t("hud.pausa"), (enLinea ? 36 : 58) * e, ACENTO);
    tituloPausa.width = "100%";
    tituloPausa.height = `${px(78 * e)}px`;
    pilaPausa.addControl(tituloPausa);
    pilaPausa.addControl(this.botonPila("hudBtnReanudar", t("hud.reanudar"), 60 * e, 24 * e, ACENTO, "#10131c", acciones.alReanudar));
    if (!enLinea) pilaPausa.addControl(this.botonPila("hudBtnReiniciar", t("hud.reiniciar"), 60 * e, 22 * e, FONDO_BOTON, TEXTO, acciones.alReiniciar));
    pilaPausa.addControl(this.botonPila("hudBtnMenu", t("hud.menu"), 60 * e, 22 * e, FONDO_BOTON, TEXTO, acciones.alMenu));

    // Overlay de fin de carrera o de prueba de derrape.
    this.overlayFin = this.crearOverlay("hudOverlayFin", 21);
    const pilaFin = this.crearPila("hudPilaFin", 420 * e, 330 * e, 10 * e);
    this.overlayFin.addControl(pilaFin);
    this.tituloFin = crearTexto("hudTituloFin", this.esDerrape ? t("fin.derrapeTitulo") : t("fin.titulo"), 34 * e, ACENTO);
    this.tituloFin.width = "100%";
    this.tituloFin.height = `${px(54 * e)}px`;
    pilaFin.addControl(this.tituloFin);
    this.finPosicion = crearTexto("hudFinPosicion", this.esDerrape ? "0" : "1º/6", 56 * e, TEXTO);
    this.finPosicion.width = "100%";
    this.finPosicion.height = `${px(70 * e)}px`;
    pilaFin.addControl(this.finPosicion);
    this.finMejor = crearTexto("hudFinMejor", "", 22 * e, "#9fe8ff");
    this.finMejor.width = "100%";
    this.finMejor.height = `${px(34 * e)}px`;
    pilaFin.addControl(this.finMejor);
    this.finRecord = crearTexto("hudFinRecord", t(this.esDerrape ? "fin.recordPuntos" : "fin.record"), 20 * e, EXITO);
    this.finRecord.width = "100%";
    this.finRecord.height = `${px(28 * e)}px`;
    pilaFin.addControl(this.finRecord);

    const filaBotones = crearFila("hudFilaBotonesFin", 60 * e);
    const bReiniciar = crearBoton("hudFinReiniciar", t("hud.reiniciar"), 10, 60 * e, 20 * e, ACENTO, "#10131c");
    bReiniciar.width = "48%";
    bReiniciar.height = "100%";
    bReiniciar.horizontalAlignment = ALIN.IZQ;
    bReiniciar.verticalAlignment = ALIN.MEDIO;
    bReiniciar.left = "0px";
    bReiniciar.onPointerClickObservable.add(() => acciones.alReiniciar());
    if (!enLinea) filaBotones.addControl(bReiniciar);

    const bMenu = crearBoton("hudFinMenu", t("hud.menu"), 10, 60 * e, 20 * e, FONDO_BOTON, TEXTO);
    bMenu.width = enLinea ? "100%" : "48%";
    bMenu.height = "100%";
    bMenu.horizontalAlignment = ALIN.DER;
    bMenu.verticalAlignment = ALIN.MEDIO;
    bMenu.left = "0px";
    bMenu.onPointerClickObservable.add(() => acciones.alMenu());
    filaBotones.addControl(bMenu);
    pilaFin.addControl(filaBotones);
  }

  private crearOverlay(nombre: string, zIndex: number): Rectangle {
    const overlay = new Rectangle(nombre);
    overlay.width = "100%";
    overlay.height = "100%";
    overlay.background = "rgba(4, 7, 16, 0.8)";
    overlay.thickness = 0;
    overlay.color = "transparent";
    overlay.zIndex = zIndex;
    overlay.isPointerBlocker = true;
    overlay.isVisible = false;
    this.adt.addControl(overlay);
    return overlay;
  }

  private crearPila(nombre: string, anchoPx: number, altoPx: number, separacionPx: number): StackPanel {
    const pila = new StackPanel(nombre);
    pila.isVertical = true;
    pila.width = `${Math.max(1, Math.round(anchoPx))}px`;
    pila.height = `${Math.max(1, Math.round(altoPx))}px`;
    pila.spacing = Math.max(1, Math.round(separacionPx));
    pila.horizontalAlignment = ALIN.CENTRO;
    pila.verticalAlignment = ALIN.MEDIO;
    return pila;
  }

  private botonPila(
    nombre: string,
    etiqueta: string,
    altoPx: number,
    tamanoTextoPx: number,
    fondo: string,
    colorTexto: string,
    accion: () => void,
  ): ReturnType<typeof crearBoton> {
    const b = crearBoton(nombre, etiqueta, 10, altoPx, tamanoTextoPx, fondo, colorTexto);
    b.width = "100%";
    b.onPointerClickObservable.add(() => accion());
    return b;
  }

  /** Refresca los indicadores y avanza los temporizadores de cuenta atrás y mensajes. */
  actualizar(datos: DatosHud, dt: number): void {
    if (this.esDerrape) {
      this.puesto.text = formatearPuntos(datos.puntos ?? 0);
      this.puesto.color = ACENTO;
      this.vuelta.text = `${t("hud.multiplicador")} x${datos.multiplicador ?? 1}`;
      this.mejor.text = `${t("hud.combo")} ${formatearPuntos(datos.combo ?? 0)}`;
      this.tiempoVuelta.text = formatearTiempo(datos.tiempoRestanteMs ?? 0);
      this.tiempoVuelta.color = (datos.tiempoRestanteMs ?? 0) < 10_000 ? PELIGRO : "#9fe8ff";
    } else {
      this.puesto.text = `${formatearPuesto(datos.puesto)}/${datos.total}`;
      this.puesto.color = TEXTO;
      this.vuelta.text = `${t("hud.vuelta")} ${datos.vuelta}/${datos.vueltasTotales}`;
      this.mejor.text = `${t("hud.mejor")} ${formatearTiempo(datos.mejorVueltaMs ?? -1)}`;
      this.tiempoVuelta.text = formatearTiempo(datos.tiempoVueltaMs);
      this.tiempoVuelta.color = "#9fe8ff";
    }
    this.velocidad.text = formatearVelocidad(datos.velocidadMs);
    this.nitroRelleno.width = `${Math.round(limitar(datos.nitro, 0, 1) * 100)}%`;
    this.avisoPista.isVisible = datos.fueraPista;

    if (this.restanteCuenta > 0) {
      this.restanteCuenta -= dt;
      if (this.restanteCuenta <= 0) this.cuenta.isVisible = false;
    }
    if (this.restanteMensaje > 0) {
      this.restanteMensaje -= dt;
      if (this.restanteMensaje <= 0) this.mensaje.isVisible = false;
    }
  }

  /** Muestra un texto grande en el centro (cuenta atrás) durante `duracion` segundos. */
  mostrarCuenta(texto: string, duracion = 0.95): void {
    this.cuenta.text = texto;
    this.cuenta.isVisible = true;
    this.restanteCuenta = duracion;
  }

  /** Muestra un mensaje temporal (vuelta rápida, récord, última vuelta...). */
  mostrarMensaje(texto: string, color = EXITO, duracion = 2.2): void {
    this.mensaje.text = texto;
    this.mensaje.color = color;
    this.mensaje.isVisible = true;
    this.restanteMensaje = duracion;
  }

  mostrarPausa(visible: boolean): void {
    this.overlayPausa.isVisible = visible;
  }

  mostrarFin(resultado: ResultadoHud): void {
    if (resultado.modo === "derrape") {
      this.tituloFin.text = t("fin.derrapeTitulo");
      this.finPosicion.text = formatearPuntos(resultado.puntos);
      this.finMejor.text = `${t("fin.mejorCombo")} x${resultado.mejorMultiplicador}`;
      this.finRecord.text = t("fin.recordPuntos");
      this.finRecord.isVisible = resultado.esRecord;
    } else {
      this.tituloFin.text = t("fin.titulo");
      this.finPosicion.text = `${formatearPuesto(resultado.posicion)}/${resultado.total}`;
      this.finMejor.text = `${t("fin.mejorVuelta")}  ${formatearTiempo(resultado.mejorVueltaMs ?? -1)}`;
      this.finRecord.text = t("fin.record");
      this.finRecord.isVisible = resultado.esRecord;
    }
    this.overlayFin.isVisible = true;
  }

  ocultarOverlays(): void {
    this.overlayPausa.isVisible = false;
    this.overlayFin.isVisible = false;
  }

  dispose(): void {
    this.adt.dispose();
  }
}
