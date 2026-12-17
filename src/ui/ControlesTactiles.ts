/**
 * Controles táctiles en pantalla: dirección (izquierda/derecha), ACELERAR, FRENO, NITRO, DERAPE y pausa.
 * Solo se muestran en dispositivos táctiles. Cada botón escribe directamente en Entrada.
 */
import type { AdvancedDynamicTexture } from "@babylonjs/gui";
import type { BotonTactil, Entrada } from "../core/Entrada";
import { t } from "../i18n";
import { ALIN, crearBoton, escalaUI } from "./EstilosUI";

export class ControlesTactiles {
  private readonly alCancelar = (): void => {
    this.entrada.limpiarTactil();
  };

  constructor(adt: AdvancedDynamicTexture, private readonly entrada: Entrada, alPausar: () => void) {
    const e = escalaUI();
    const margen = Math.max(10, Math.round(14 * e));
    const hueco = Math.max(6, Math.round(8 * e));
    const sGiro = Math.max(58, Math.round(88 * e));
    const sPedal = Math.max(56, Math.round(84 * e));
    const fuenteGiro = Math.max(20, Math.round(36 * e));
    const fuentePedal = Math.max(12, Math.round(22 * e));

    // El botón de acelerar es rectangular: su ancho depende de la etiqueta (p. ej. "ACELERAR")
    // para que quepa completa con la fuente del pedal y sin recortes (≈0,72 em por letra mayúscula + aire).
    const etiquetaGas = t("touch.gas");
    const anchoGas = Math.max(sPedal, Math.round(fuentePedal * 0.72 * etiquetaGas.length + 24 * e));

    const boton = (
      nombre: string,
      etiqueta: string,
      ancho: number,
      alto: number,
      fuente: number,
      fondo: string,
      botonLogico: BotonTactil | null,
    ) => {
      const b = crearBoton(nombre, etiqueta, ancho, alto, fuente, fondo, "#ffffff");
      b.color = "rgba(255, 255, 255, 0.42)";
      b.alpha = 0.92;
      if (botonLogico) {
        b.onPointerDownObservable.add(() => this.entrada.fijarBotonTactil(botonLogico, true));
        b.onPointerUpObservable.add(() => this.entrada.fijarBotonTactil(botonLogico, false));
      }
      adt.addControl(b);
      return b;
    };

    // Columna izquierda: girar.
    const bIzq = boton("touchIzq", t("touch.izq"), sGiro, sGiro, fuenteGiro, "rgba(15, 23, 42, 0.58)", "izquierda");
    bIzq.horizontalAlignment = ALIN.IZQ;
    bIzq.verticalAlignment = ALIN.ABAJO;
    bIzq.left = `${margen}px`;
    bIzq.top = `${-margen}px`;

    const bDer = boton("touchDer", t("touch.der"), sGiro, sGiro, fuenteGiro, "rgba(15, 23, 42, 0.58)", "derecha");
    bDer.horizontalAlignment = ALIN.IZQ;
    bDer.verticalAlignment = ALIN.ABAJO;
    bDer.left = `${margen + sGiro + hueco}px`;
    bDer.top = `${-margen}px`;

    // Columna derecha: ACELERAR (botón ancho) abajo a la derecha; FRENO a su izquierda usando el ancho real
    // de ACELERAR; NITRO encima de ACELERAR alineado a su borde derecho; DRIFT encima de FRENO.
    const colDer = `-${margen}px`;
    const colFreno = `-${margen + anchoGas + hueco}px`;
    const filaAbajo = `-${margen}px`;
    const filaArriba = `-${margen + sPedal + hueco}px`;

    const colocar = (b: ReturnType<typeof boton>, left: string, top: string): void => {
      b.horizontalAlignment = ALIN.DER;
      b.verticalAlignment = ALIN.ABAJO;
      b.left = left;
      b.top = top;
    };

    colocar(
      boton("touchGas", etiquetaGas, anchoGas, sPedal, fuentePedal, "rgba(34, 197, 94, 0.5)", "acelerar"),
      colDer,
      filaAbajo,
    );
    colocar(
      boton("touchFreno", t("touch.freno"), sPedal, sPedal, fuentePedal, "rgba(239, 68, 68, 0.48)", "frenar"),
      colFreno,
      filaAbajo,
    );
    colocar(
      boton("touchNitro", t("touch.nitro"), sPedal, sPedal, fuentePedal, "rgba(6, 182, 212, 0.5)", "nitro"),
      colDer,
      filaArriba,
    );
    colocar(
      boton("touchDrift", t("touch.derrape"), sPedal, sPedal, fuentePedal, "rgba(245, 158, 11, 0.5)", "frenoMano"),
      colFreno,
      filaArriba,
    );

    // Pausa: arriba en el centro (64 -> objetivo táctil de ~44-48 px CSS).
    const sPausa = Math.max(48, Math.round(64 * e));
    const bPausa = boton(
      "touchPausa",
      t("touch.pausa"),
      sPausa,
      sPausa,
      Math.max(14, Math.round(22 * e)),
      "rgba(8, 12, 26, 0.62)",
      null,
    );
    bPausa.horizontalAlignment = ALIN.CENTRO;
    bPausa.verticalAlignment = ALIN.ARRIBA;
    bPausa.top = `${margen}px`;
    bPausa.onPointerClickObservable.add(() => alPausar());

    // Ajustes en juego: cámara (cabina/persecución), día/noche y lluvia. Fila compacta
    // bajo el panel superior izquierdo para no tapar el HUD ni los pedales.
    const fuenteAjuste = Math.max(12, Math.round(14 * e));
    const altoAjuste = Math.max(44, Math.round(48 * e));
    const anchoAjuste = (etiqueta: string): number =>
      Math.max(48, Math.round(fuenteAjuste * 0.72 * etiqueta.length + 22 * e));
    const ajustes: Array<{ nombre: string; etiqueta: string; accion: () => void }> = [
      { nombre: "touchCamara", etiqueta: t("touch.camara"), accion: () => this.entrada.pedirCamara() },
      { nombre: "touchNoche", etiqueta: t("touch.noche"), accion: () => this.entrada.pedirNoche() },
      { nombre: "touchLluvia", etiqueta: t("touch.lluvia"), accion: () => this.entrada.pedirLluvia() },
    ];
    let xAjuste = margen;
    const yAjuste = margen + Math.round(124 * e) + hueco;
    for (const ajuste of ajustes) {
      const ancho = anchoAjuste(ajuste.etiqueta);
      const b = boton(ajuste.nombre, ajuste.etiqueta, ancho, altoAjuste, fuenteAjuste, "rgba(15, 23, 42, 0.58)", null);
      b.horizontalAlignment = ALIN.IZQ;
      b.verticalAlignment = ALIN.ARRIBA;
      b.left = `${xAjuste}px`;
      b.top = `${yAjuste}px`;
      b.onPointerClickObservable.add(ajuste.accion);
      xAjuste += ancho + hueco;
    }

    // Si el sistema cancela los toques (llamada, notificación), se sueltan todos los botones.
    window.addEventListener("pointercancel", this.alCancelar);
    window.addEventListener("blur", this.alCancelar);
  }

  dispose(): void {
    window.removeEventListener("pointercancel", this.alCancelar);
    window.removeEventListener("blur", this.alCancelar);
    this.entrada.limpiarTactil();
  }
}
