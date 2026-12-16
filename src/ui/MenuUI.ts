/**
 * Menú principal (Babylon GUI): título, selector de categoría con estadísticas y récord,
 * ajustes de calidad/sonido y botón de correr. Se adapta a orientación horizontal o vertical.
 */
import { Rectangle, StackPanel } from "@babylonjs/gui";
import type { AdvancedDynamicTexture, Button, TextBlock } from "@babylonjs/gui";
import { formatearPuntos, formatearTiempo, limitar } from "../core/Formato";
import { siguienteCalidad } from "../graphics/Calidad";
import type { Calidad } from "../graphics/Calidad";
import { esDispositivoTactil } from "../core/Entrada";
import { t } from "../i18n";
import { CATEGORIAS, MODOS } from "../systems/Catalogo";
import type { Categoria, Modo } from "../systems/Catalogo";
import {
  ACENTO,
  ALIN,
  FONDO_BOTON,
  FONDO_PANEL,
  TEXTO,
  TEXTO_SUAVE,
  colocarTexto,
  crearBoton,
  crearFila,
  crearPanel,
  crearTexto,
  escalaUI,
} from "./EstilosUI";

export interface AccionesMenu {
  obtenerMejorVuelta: (categoriaId: string) => number | null;
  obtenerMejorDerrape: (categoriaId: string) => number | null;
  alCambiarCategoria: (categoria: Categoria) => void;
  alCambiarCalidad: (calidad: Calidad) => void;
  alCambiarSonido: (silenciado: boolean) => void;
  alJugar: (categoria: Categoria, modo: Modo) => void;
  sfxClick: () => void;
}

export class MenuUI {
  private indice: number;
  private indiceModo: number;
  private calidad: Calidad;
  private silenciado: boolean;
  private readonly nombreCategoria: TextBlock;
  private readonly descripcion: TextBlock;
  private readonly labelMejor: TextBlock;
  private readonly textoMejor: TextBlock;
  private readonly botonCalidad: Button;
  private readonly botonSonido: Button;
  private readonly botonJugar: Button;
  private readonly botonesModo: Button[] = [];
  private readonly barras: Rectangle[] = [];

  constructor(
    adt: AdvancedDynamicTexture,
    categoriaInicialId: string,
    modoInicialId: string,
    calidadInicial: Calidad,
    silenciadoInicial: boolean,
    private readonly acciones: AccionesMenu,
  ) {
    const idx = CATEGORIAS.findIndex((c) => c.id === categoriaInicialId);
    this.indice = idx >= 0 ? idx : 0;
    const idxModo = MODOS.findIndex((m) => m.id === modoInicialId);
    this.indiceModo = idxModo >= 0 ? idxModo : 0;
    this.calidad = calidadInicial;
    this.silenciado = silenciadoInicial;

    const e = escalaUI();
    const px = (n: number): number => Math.max(1, Math.round(n));
    const anchoVentana = typeof window === "undefined" ? 1280 : window.innerWidth || 1280;
    const altoVentana = typeof window === "undefined" ? 720 : window.innerHeight || 720;
    const vertical = altoVentana > anchoVentana * 1.05;

    // Título: fuera del panel en vertical (deja libre el centro para el coche).
    if (vertical) {
      const titulo = crearTexto("menuTitulo", t("app.titulo"), 74 * e, ACENTO);
      titulo.outlineWidth = 4;
      colocarTexto(titulo, ALIN.CENTRO, ALIN.ARRIBA, "92%", 80 * e, 0, px(26 * e));
      adt.addControl(titulo);
      const subtitulo = crearTexto("menuSubtitulo", t("app.subtitulo"), 22 * e, TEXTO);
      colocarTexto(subtitulo, ALIN.CENTRO, ALIN.ARRIBA, "92%", 28 * e, 0, px(108 * e));
      adt.addControl(subtitulo);
    }

    // Panel principal.
    const panel = crearPanel("menuPanel", FONDO_PANEL, 18 * e);
    if (vertical) {
      panel.width = "92%";
      panel.height = `${px(528 * e)}px`;
      panel.horizontalAlignment = ALIN.CENTRO;
      panel.verticalAlignment = ALIN.ABAJO;
      panel.top = `${-px(12 * e)}px`;
    } else {
      panel.width = "40%";
      panel.height = "96%";
      panel.horizontalAlignment = ALIN.IZQ;
      panel.verticalAlignment = ALIN.ARRIBA;
      panel.left = `${px(28 * e)}px`;
      panel.top = "2%";
    }
    adt.addControl(panel);

    const pila = new StackPanel("menuPila");
    pila.isVertical = true;
    pila.width = vertical ? "90%" : "88%";
    pila.height = "100%";
    pila.horizontalAlignment = ALIN.CENTRO;
    pila.verticalAlignment = ALIN.ARRIBA;
    pila.spacing = px((vertical ? 6 : 3) * e);
    pila.top = `${px((vertical ? 8 : 4) * e)}px`;
    panel.addControl(pila);

    if (!vertical) {
      const titulo = crearTexto("menuTitulo", t("app.titulo"), 50 * e, ACENTO);
      titulo.outlineWidth = 4;
      titulo.width = "100%";
      titulo.height = `${px(54 * e)}px`;
      pila.addControl(titulo);
      const subtitulo = crearTexto("menuSubtitulo", t("app.subtitulo"), 16 * e, TEXTO);
      subtitulo.width = "100%";
      subtitulo.height = `${px(20 * e)}px`;
      pila.addControl(subtitulo);
    }

    // Selector de modo: carrera clásica, prueba de derrape o parrilla mixta.
    const altoModos = (vertical ? 42 : 34) * e;
    const filaModos = crearFila("menuFilaModos", altoModos);
    for (let i = 0; i < MODOS.length; i++) {
      const modo = MODOS[i];
      const boton = crearBoton(
        "menuModo_" + modo.id,
        t(`modo.${modo.id}.nombre`),
        10,
        altoModos,
        (vertical ? 16 : 14) * e,
        FONDO_BOTON,
        TEXTO,
      );
      boton.width = "32%";
      boton.height = "100%";
      boton.horizontalAlignment = i === 0 ? ALIN.IZQ : i === MODOS.length - 1 ? ALIN.DER : ALIN.CENTRO;
      boton.verticalAlignment = ALIN.MEDIO;
      boton.onPointerClickObservable.add(() => this.elegirModo(i));
      filaModos.addControl(boton);
      this.botonesModo.push(boton);
    }
    pila.addControl(filaModos);

    // Selector de categoría (en vertical, controles algo más altos para el toque).
    const altoSelector = (vertical ? 52 : 44) * e;
    const filaSelector = crearFila("menuFilaSelector", altoSelector);
    const bPrev = crearBoton("menuPrev", "<", 54 * e, altoSelector, 24 * e, FONDO_BOTON, TEXTO);
    bPrev.horizontalAlignment = ALIN.IZQ;
    bPrev.verticalAlignment = ALIN.MEDIO;
    bPrev.onPointerClickObservable.add(() => this.mover(-1));
    filaSelector.addControl(bPrev);
    const bNext = crearBoton("menuNext", ">", 54 * e, altoSelector, 24 * e, FONDO_BOTON, TEXTO);
    bNext.horizontalAlignment = ALIN.DER;
    bNext.verticalAlignment = ALIN.MEDIO;
    bNext.onPointerClickObservable.add(() => this.mover(1));
    filaSelector.addControl(bNext);
    this.nombreCategoria = crearTexto("menuNombreCategoria", "", 28 * e, TEXTO);
    colocarTexto(this.nombreCategoria, ALIN.CENTRO, ALIN.MEDIO, "84%", 40 * e, 0, 0);
    filaSelector.addControl(this.nombreCategoria);
    pila.addControl(filaSelector);

    // Descripción de la categoría.
    this.descripcion = crearTexto("menuDescripcion", "", (vertical ? 19 : 17) * e, TEXTO_SUAVE, "normal");
    this.descripcion.outlineWidth = 0;
    this.descripcion.textWrapping = true;
    this.descripcion.width = "94%";
    this.descripcion.height = `${px((vertical ? 56 : 46) * e)}px`;
    pila.addControl(this.descripcion);

    // Barras de estadísticas.
    const estadisticas: Array<[string, string]> = [
      ["velocidad", t("stat.velocidad")],
      ["aceleracion", t("stat.aceleracion")],
      ["agarre", t("stat.agarre")],
      ["giro", t("stat.giro")],
    ];
    for (const [clave, etiqueta] of estadisticas) {
      const fila = crearFila("menuStat_" + clave, (vertical ? 23 : 18) * e);
      const label = crearTexto("menuStatLabel_" + clave, etiqueta, (vertical ? 18 : 16) * e, "#cfe0ff", "normal");
      label.outlineWidth = 0;
      label.textHorizontalAlignment = ALIN.IZQ;
      colocarTexto(label, ALIN.IZQ, ALIN.MEDIO, "42%", 24 * e, 0, 0);
      fila.addControl(label);

      const pista = new Rectangle("menuStatPista_" + clave);
      pista.width = "54%";
      pista.height = `${px((vertical ? 10 : 9) * e)}px`;
      pista.horizontalAlignment = ALIN.DER;
      pista.verticalAlignment = ALIN.MEDIO;
      pista.thickness = 0;
      pista.cornerRadius = px(6 * e);
      pista.background = "rgba(255, 255, 255, 0.14)";
      fila.addControl(pista);

      const relleno = new Rectangle("menuStatRelleno_" + clave);
      relleno.width = "50%";
      relleno.height = "100%";
      relleno.horizontalAlignment = ALIN.IZQ;
      relleno.verticalAlignment = ALIN.MEDIO;
      relleno.thickness = 0;
      relleno.cornerRadius = px(6 * e);
      relleno.background = ACENTO;
      pista.addControl(relleno);
      this.barras.push(relleno);
      pila.addControl(fila);
    }

    // Mejor vuelta (o mejor puntuación de derrape) registrada para la categoría.
    const filaMejor = crearFila("menuFilaMejor", (vertical ? 30 : 27) * e);
    this.labelMejor = crearTexto("menuLabelMejor", t("menu.mejorVuelta"), (vertical ? 18 : 17) * e, TEXTO_SUAVE);
    this.labelMejor.outlineWidth = 0;
    this.labelMejor.textHorizontalAlignment = ALIN.IZQ;
    colocarTexto(this.labelMejor, ALIN.IZQ, ALIN.MEDIO, "54%", 28 * e, 0, 0);
    filaMejor.addControl(this.labelMejor);
    this.textoMejor = crearTexto("menuTextoMejor", t("menu.sinRegistro"), (vertical ? 24 : 22) * e, ACENTO);
    this.textoMejor.textHorizontalAlignment = ALIN.DER;
    colocarTexto(this.textoMejor, ALIN.DER, ALIN.MEDIO, "46%", 28 * e, 0, 0);
    filaMejor.addControl(this.textoMejor);
    pila.addControl(filaMejor);

    // Ajustes: calidad y sonido.
    const altoAjustes = (vertical ? 48 : 35) * e;
    const filaAjustes = crearFila("menuFilaAjustes", altoAjustes);
    this.botonCalidad = crearBoton("menuCalidad", "", 10, altoAjustes, (vertical ? 17 : 15) * e, FONDO_BOTON, TEXTO);
    this.botonCalidad.width = "48%";
    this.botonCalidad.height = "100%";
    this.botonCalidad.horizontalAlignment = ALIN.IZQ;
    this.botonCalidad.verticalAlignment = ALIN.MEDIO;
    this.botonCalidad.onPointerClickObservable.add(() => this.alternarCalidad());
    filaAjustes.addControl(this.botonCalidad);
    this.botonSonido = crearBoton("menuSonido", "", 10, altoAjustes, (vertical ? 17 : 15) * e, FONDO_BOTON, TEXTO);
    this.botonSonido.width = "48%";
    this.botonSonido.height = "100%";
    this.botonSonido.horizontalAlignment = ALIN.DER;
    this.botonSonido.verticalAlignment = ALIN.MEDIO;
    this.botonSonido.onPointerClickObservable.add(() => this.alternarSonido());
    filaAjustes.addControl(this.botonSonido);
    pila.addControl(filaAjustes);

    // Botón principal (en vertical, más alto: ~48 px CSS de alto en un teléfono de 390 px).
    this.botonJugar = crearBoton("menuJugar", t("menu.jugarCarrera"), 10, (vertical ? 68 : 54) * e, (vertical ? 32 : 28) * e, ACENTO, "#10131c");
    this.botonJugar.width = "86%";
    this.botonJugar.cornerRadius = px(14 * e);
    this.botonJugar.onPointerClickObservable.add(() => {
      this.acciones.sfxClick();
      this.acciones.alJugar(this.categoria, this.modo);
    });
    pila.addControl(this.botonJugar);

    // Ayuda de controles.
    const pistaControles = esDispositivoTactil() ? t("menu.controlesTactil") : t("menu.controles");
    const ayuda = crearTexto("menuAyuda", pistaControles, 15 * e, "rgba(220, 230, 250, 0.78)", "normal");
    ayuda.outlineWidth = 0;
    ayuda.textWrapping = true;
    ayuda.width = "96%";
    ayuda.height = `${px(42 * e)}px`;
    pila.addControl(ayuda);

    this.refrescar();
  }

  private get categoria(): Categoria {
    return CATEGORIAS[this.indice];
  }

  private get modo(): Modo {
    return MODOS[this.indiceModo];
  }

  private elegirModo(indice: number): void {
    if (indice === this.indiceModo) return;
    this.indiceModo = indice;
    this.acciones.sfxClick();
    this.refrescar();
  }

  private mover(direccion: number): void {
    this.indice = (this.indice + direccion + CATEGORIAS.length) % CATEGORIAS.length;
    this.acciones.sfxClick();
    this.refrescar();
    this.acciones.alCambiarCategoria(this.categoria);
  }

  private alternarCalidad(): void {
    this.calidad = siguienteCalidad(this.calidad);
    this.acciones.sfxClick();
    this.refrescar();
    this.acciones.alCambiarCalidad(this.calidad);
  }

  private alternarSonido(): void {
    this.silenciado = !this.silenciado;
    this.acciones.sfxClick();
    this.refrescar();
    this.acciones.alCambiarSonido(this.silenciado);
  }

  private refrescar(): void {
    const c = this.categoria;
    const modo = this.modo;
    const nombre = `${c.nombre} · ${this.indice + 1}/${CATEGORIAS.length}`;
    this.nombreCategoria.text = nombre;
    // Los nombres largos (Mustang Dark Horse) reducen la tipografía para no salir del selector.
    this.nombreCategoria.fontSizeInPixels = Math.round((nombre.length > 21 ? 24 : 28) * escalaUI());
    this.descripcion.text = t(`cat.${c.id}.desc`);

    const valores = [
      limitar(c.velocidadMax / 112, 0, 1),
      limitar(c.aceleracion / 36, 0, 1),
      limitar(c.agarre / 1.15, 0, 1),
      limitar(c.giro / 1.3, 0, 1),
    ];
    valores.forEach((valor, i) => {
      const relleno = this.barras[i];
      relleno.width = `${Math.round(valor * 100)}%`;
      relleno.background = c.color;
    });

    // Estilo del selector de modo: el activo se resalta en amarillo.
    this.botonesModo.forEach((boton, i) => {
      const activo = i === this.indiceModo;
      boton.background = activo ? ACENTO : FONDO_BOTON;
      const tb = boton.textBlock;
      if (tb) tb.color = activo ? "#10131c" : TEXTO;
    });

    // Récord: tiempo de vuelta en carrera/mixto, puntos en derrape.
    const esDerrape = modo.id === "derrape";
    this.labelMejor.text = t(esDerrape ? "menu.mejorPuntos" : "menu.mejorVuelta");
    const mejor = esDerrape
      ? this.acciones.obtenerMejorDerrape(c.id)
      : this.acciones.obtenerMejorVuelta(c.id);
    this.textoMejor.text = esDerrape
      ? mejor !== null
        ? formatearPuntos(mejor)
        : t("menu.sinRegistroPuntos")
      : mejor !== null
        ? formatearTiempo(mejor)
        : t("menu.sinRegistro");

    const tbJugar = this.botonJugar.textBlock;
    if (tbJugar) {
      tbJugar.text =
        modo.id === "derrape"
          ? t("menu.jugarDerrape")
          : modo.id === "mixto"
            ? t("menu.jugarMixto")
            : t("menu.jugarCarrera");
    }

    const tbCalidad = this.botonCalidad.textBlock;
    if (tbCalidad) tbCalidad.text = `${t("menu.calidad")}: ${this.calidad.toUpperCase()}`;
    const tbSonido = this.botonSonido.textBlock;
    if (tbSonido) tbSonido.text = `${t("menu.sonido")}: ${this.silenciado ? t("menu.no") : t("menu.si")}`;
  }
}
