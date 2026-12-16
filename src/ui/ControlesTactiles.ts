/**
 * Controles táctiles en pantalla: dirección (izquierda/derecha), GAS, FRENO, NITRO, DERAPE y pausa.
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

    const boton = (
      nombre: string,
      etiqueta: string,
      tamano: number,
      fuente: number,
      fondo: string,
      botonLogico: BotonTactil | null,
    ) => {
      const b = crearBoton(nombre, etiqueta, tamano, tamano, fuente, fondo, "#ffffff");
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
    const bIzq = boton("touchIzq", t("touch.izq"), sGiro, fuenteGiro, "rgba(15, 23, 42, 0.58)", "izquierda");
    bIzq.horizontalAlignment = ALIN.IZQ;
    bIzq.verticalAlignment = ALIN.ABAJO;
    bIzq.left = `${margen}px`;
    bIzq.top = `${-margen}px`;

    const bDer = boton("touchDer", t("touch.der"), sGiro, fuenteGiro, "rgba(15, 23, 42, 0.58)", "derecha");
    bDer.horizontalAlignment = ALIN.IZQ;
    bDer.verticalAlignment = ALIN.ABAJO;
    bDer.left = `${margen + sGiro + hueco}px`;
    bDer.top = `${-margen}px`;

    // Columna derecha: GAS abajo a la derecha, FRENO a su izquierda, NITRO encima de GAS, DRIFT encima de FRENO.
    const colDer = `-${margen}px`;
    const colIzq = `-${margen + sPedal + hueco}px`;
    const filaAbajo = `-${margen}px`;
    const filaArriba = `-${margen + sPedal + hueco}px`;

    const colocar = (b: ReturnType<typeof boton>, left: string, top: string): void => {
      b.horizontalAlignment = ALIN.DER;
      b.verticalAlignment = ALIN.ABAJO;
      b.left = left;
      b.top = top;
    };

    colocar(boton("touchGas", t("touch.gas"), sPedal, fuentePedal, "rgba(34, 197, 94, 0.5)", "acelerar"), colDer, filaAbajo);
    colocar(boton("touchFreno", t("touch.freno"), sPedal, fuentePedal, "rgba(239, 68, 68, 0.48)", "frenar"), colIzq, filaAbajo);
    colocar(boton("touchNitro", t("touch.nitro"), sPedal, fuentePedal, "rgba(6, 182, 212, 0.5)", "nitro"), colDer, filaArriba);
    colocar(boton("touchDrift", t("touch.derrape"), sPedal, fuentePedal, "rgba(245, 158, 11, 0.5)", "frenoMano"), colIzq, filaArriba);

    // Pausa: arriba en el centro (64 -> objetivo táctil de ~44-48 px CSS).
    const sPausa = Math.max(48, Math.round(64 * e));
    const bPausa = boton("touchPausa", t("touch.pausa"), sPausa, Math.max(14, Math.round(22 * e)), "rgba(8, 12, 26, 0.62)", null);
    bPausa.horizontalAlignment = ALIN.CENTRO;
    bPausa.verticalAlignment = ALIN.ARRIBA;
    bPausa.top = `${margen}px`;
    bPausa.onPointerClickObservable.add(() => alPausar());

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
