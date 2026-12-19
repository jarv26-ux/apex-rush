/**
 * Escena de carrera: mundo (entorno + pista), vehículos, cámara, efectos, HUD y bucle de juego.
 * Máquina de estados: cuenta atrás → carrera → pausa / terminada. La lógica pura vive en Carrera.
 */
import { Scene } from "@babylonjs/core";
import type { DefaultRenderingPipeline } from "@babylonjs/core";
import { AdvancedDynamicTexture } from "@babylonjs/gui";
import { esDispositivoTactil } from "../core/Entrada";
import type { Entrada } from "../core/Entrada";
import { diferenciaAngular, interpolarAngulo, formatearPuntos, formatearTiempo, limitar } from "../core/Formato";
import type { ServiciosJuego } from "../core/Servicios";
import { aplicarCalidad, calidadPorDefecto } from "../graphics/Calidad";
import { crearEntorno } from "../graphics/Entorno";
import type { EntornoCarrera } from "../graphics/Entorno";
import { cargarModeloVehiculoGLB } from "../graphics/ModelosGLB";
import { crearMallasPista } from "../graphics/PistaMalla";
import { t } from "../i18n";
import type { Pose, SalaActiva } from "../online/Salas";
import {
  CamaraPersecucion,
  CamaraPrimeraPersona,
} from "../systems/Camara";
import { Carrera } from "../systems/Carrera";
import type { EventoCarrera, ResultadoCarrera, Rival } from "../systems/Carrera";
import {
  CONFIG_PISTA,
  RIVALES,
  categoriasParrillaMixta,
  obtenerCategoria,
  obtenerModo,
} from "../systems/Catalogo";
import type { Categoria, Modo } from "../systems/Catalogo";
import { PruebaDerrape } from "../systems/Derrape";
import type { EventoDerrape } from "../systems/Derrape";
import { entradaNeutra } from "../systems/FisicaAuto";
import type { EntradaConduccion } from "../systems/FisicaAuto";
import { posicionIA } from "../systems/IA";
import { Pista } from "../systems/Pista";
import { VehiculoVisual } from "../systems/Vehiculo";
import { ACENTO, EXITO, TEXTO, TEXTO_SUAVE } from "../ui/EstilosUI";
import { ControlesTactiles } from "../ui/ControlesTactiles";
import { Hud } from "../ui/Hud";
import type { DatosHud } from "../ui/Hud";
import { CabinaPrimeraPersona } from "../vfx/CabinaPrimeraPersona";
import { Efectos } from "../vfx/Efectos";

export class RaceScene {
  readonly scene: Scene;
  private readonly categoria: Categoria;
  private readonly modo: Modo;
  private readonly pista: Pista;
  private readonly carrera: Carrera;
  private readonly pruebaDerrape: PruebaDerrape | null;
  private readonly camara: CamaraPersecucion;
  private readonly camaraPrimeraPersona: CamaraPrimeraPersona;
  private readonly entorno: EntornoCarrera;
  private readonly jugador: VehiculoVisual;
  private readonly rivales: Array<{ rival: Rival; visual: VehiculoVisual }> = [];
  private readonly cabina: CabinaPrimeraPersona;
  private readonly efectos: Efectos;
  private readonly adt: AdvancedDynamicTexture;
  private readonly hud: Hud;
  private readonly controles: ControlesTactiles | null;
  private readonly pipeline: DefaultRenderingPipeline | null;
  private readonly recordInicial: number | null;
  private readonly yawRivales: number[] = [];
  private pausada = false;
  private terminada = false;
  private desechada = false;
  private nitroAnterior = false;
  private fueraAnterior = false;
  private usarPrimeraPersona = false;
  private lucesAltas: boolean | null = null;
  private remoto: VehiculoVisual | null = null;
  private poseRemota: Pose | null = null;
  private ultimoEstadoRed = "";
  private resultadoOnline: ResultadoCarrera | null = null;

  constructor(private readonly servicios: ServiciosJuego, categoriaId: string, modoId = "carrera", private readonly enLinea?: SalaActiva) {
    this.categoria = obtenerCategoria(categoriaId);
    this.modo = obtenerModo(modoId);
    const esDerrape = this.modo.id === "derrape";
    const esMixto = this.modo.id === "mixto";
    const scene = new Scene(servicios.engine);
    this.scene = scene;

    // Mundo: cielo, luces, decorado, puerta de salida, pista y línea de meta.
    this.pista = new Pista(CONFIG_PISTA);
    this.entorno = crearEntorno(scene, this.pista, servicios.esMovil);
    for (const malla of crearMallasPista(this.pista, scene)) malla.receiveShadows = true;

    this.camara = new CamaraPersecucion(scene, "camaraCarrera");
    this.camaraPrimeraPersona = new CamaraPrimeraPersona(scene, "camaraCabina");
    this.camaraPrimeraPersona.setMoto(this.categoria.tipo === "moto");
    this.cabina = new CabinaPrimeraPersona(scene, this.categoria.tipo === "moto");
    scene.activeCamera = this.camara.camara;
    const calidad = servicios.guardado.calidad ?? calidadPorDefecto(servicios.esMovil);
    // El pipeline se engancha a ambas cámaras para conservar el aspecto en persecución y cabina.
    this.pipeline = aplicarCalidad(scene, [this.camara.camara, this.camaraPrimeraPersona.camara], calidad);

    // Lógica de la partida (pura, sin Babylon): carrera, mixto o prueba de derrape.
    const rivales = esDerrape || enLinea ? 0 : Math.min(this.modo.rivales, RIVALES.nombres.length);
    this.recordInicial = esDerrape ? null : servicios.guardado.obtenerMejorVuelta(this.categoria.id);
    this.carrera = new Carrera({
      pista: this.pista,
      categoria: this.categoria,
      // En derrape no hay meta: se usan muchas vueltas y manda el cronómetro de la prueba.
      vueltas: esDerrape ? 99 : this.modo.vueltas,
      rivales,
      separacionSalida: CONFIG_PISTA.separacionSalida,
      carrilOnline: enLinea?.slot,
      recordPrevioMs: this.recordInicial,
      rivalesCategorias: esMixto ? categoriasParrillaMixta(this.categoria, rivales) : undefined,
    });
    this.pruebaDerrape = esDerrape
      ? new PruebaDerrape({
          duracionSeg: this.modo.tiempoDerrape,
          recordPrevio: servicios.guardado.obtenerMejorDerrape(this.categoria.id),
        })
      : null;

    // Vehículos: jugador y rivales con su propia carrocería (en mixto hay autos y motos).
    this.jugador = new VehiculoVisual(
      scene,
      {
        tipo: this.categoria.id,
        color: this.categoria.color,
        colorSecundario: this.categoria.colorSecundario,
        numero: enLinea?.slot === 1 ? "02" : "01",
      },
      this.categoria.inclinacionMax,
    );
    this.registrarSombras(this.jugador);
    for (const rival of this.carrera.rivales) {
      const visual = new VehiculoVisual(
        scene,
        {
          tipo: rival.categoria.id,
          color: rival.color,
          colorSecundario: rival.colorSecundario,
          numero: rival.numero,
        },
        rival.categoria.inclinacionMax,
      );
      this.registrarSombras(visual);
      this.rivales.push({ rival, visual });
      this.yawRivales.push(posicionIA(rival.estado, this.pista).yaw);
    }

    if (enLinea?.rival) {
      const rival = obtenerCategoria(enLinea.rival.vehiculo);
      const numero = enLinea.slot === 0 ? "02" : "01";
      const color = enLinea.slot === 0 ? "#26bdf0" : "#ff4d65";
      this.remoto = new VehiculoVisual(scene, {
        tipo: rival.id, color, colorSecundario: rival.colorSecundario, numero,
      }, rival.inclinacionMax);
      this.registrarSombras(this.remoto);
      const inicio = this.pista.posicionEn(-0.5 * CONFIG_PISTA.separacionSalida);
      const lateral = enLinea.slot === 0 ? 3 : -3;
      this.poseRemota = {x:inicio.x+inicio.rx*lateral,z:inicio.z+inicio.rz*lateral,yaw:inicio.yaw,vel:0,lap:1,dist:-0.5*CONFIG_PISTA.separacionSalida,seq:0};
      void this.reemplazarVisual(this.remoto, rival, color, numero);
    }
    this.efectos = new Efectos(scene);
    // Mejora progresiva: las carrocerías de Blender sustituyen a las procedurales en cuanto
    // terminan de cargar. Si el GLB falta, el vehículo procedural sigue funcionando.
    void this.cargarModelosGLB();

    // Interfaz: HUD + controles táctiles (solo en dispositivos táctiles) sobre el mismo ADT.
    this.adt = AdvancedDynamicTexture.CreateFullscreenUI("uiCarrera", true, scene);
    this.hud = new Hud(
      this.adt,
      {
        alReanudar: () => this.reanudar(),
        alReiniciar: () => this.reiniciar(),
        alMenu: () => this.salirAlMenu(),
      },
      this.modo.id,
      !!enLinea,
    );
    this.controles = esDispositivoTactil()
      ? new ControlesTactiles(this.adt, servicios.entrada, () => this.pausar())
      : null;

    servicios.audio.seleccionarPerfil(this.categoria.id);
    servicios.audio.iniciarMotor();
    this.hud.mostrarCuenta(t("hud.cuenta.3"), 1.0);
    this.sincronizarVisuales(0, entradaNeutra());
    this.actualizarHud(0);

    scene.onBeforeRenderObservable.add(() => {
      const dt = limitar(servicios.engine.getDeltaTime() / 1000, 0, 0.05);
      this.actualizar(dt);
    });
  }

  private registrarSombras(visual: VehiculoVisual): void {
    for (const malla of visual.mallas()) this.entorno.sombras.addShadowCaster(malla, false);
  }

  /** Carga las carrocerías GLB y sustituye los modelos procedurales sin bloquear la escena. */
  private async cargarModelosGLB(): Promise<void> {
    const tareas: Array<Promise<void>> = [
      this.reemplazarVisual(this.jugador, this.categoria, this.categoria.color, this.enLinea?.slot === 1 ? "02" : "01"),
    ];
    for (const { rival, visual } of this.rivales) {
      tareas.push(this.reemplazarVisual(visual, rival.categoria, rival.color, rival.numero));
    }
    await Promise.allSettled(tareas);
  }

  private async reemplazarVisual(
    visual: VehiculoVisual,
    categoria: Categoria,
    color: string,
    numero: string,
  ): Promise<void> {
    const nuevo = await cargarModeloVehiculoGLB(
      this.scene,
      categoria.id,
      color,
      categoria.colorSecundario,
      numero,
    );
    if (!nuevo || this.desechada) {
      nuevo?.root.dispose(false, true);
      return;
    }
    for (const malla of visual.mallas()) this.entorno.sombras.removeShadowCaster(malla, false);
    visual.reemplazarModelo(nuevo);
    for (const malla of visual.mallas()) this.entorno.sombras.addShadowCaster(malla, false);
  }

  /** Bucle de juego: entrada, lógica, eventos, visuales, audio y HUD. */
  private actualizar(dt: number): void {
    const entrada = this.servicios.entrada;
    if (entrada.consumirPausa()) {
      if (this.pausada) this.reanudar();
      else if (!this.terminada) this.pausar();
    }
    this.procesarAjustesRapidos(entrada);
    this.actualizarRed();
    if (this.pausada && !this.enLinea) return;

    if (this.terminada || this.resultadoOnline) {
      this.actualizarRivalRemoto(dt);
      this.hud.actualizar(this.datosHud(false), dt);
      return;
    }

    // Clima antes de la física: la lluvia actual moja el asfalto de este mismo paso.
    this.actualizarClima(dt);
    const jugador = this.carrera.estadoJugador;
    const lectura = this.pausada ? entradaNeutra() : entrada.leer();
    const enCuenta = this.carrera.fase === "cuenta";

    // Cuenta atrás: sin física, pero el acelerador hace rugir el motor.
    const inicio = this.enLinea?.room.inicio;
    const cuenta = inicio != null && this.enLinea ? (inicio - this.enLinea.tiempoServidor) / 1000 : undefined;
    for (const evento of this.carrera.paso(dt, enCuenta ? entradaNeutra() : lectura, cuenta)) {
      this.procesarEvento(evento);
    }
    if (enCuenta && this.carrera.fase === "cuenta") {
      this.sincronizarVisuales(dt, entradaNeutra());
      this.servicios.audio.actualizarMotor(0.16 + lectura.acelerar * 0.42, lectura.acelerar * 0.8);
      this.actualizarHud(dt);
      return;
    }

    // Si se cruzó la meta en este paso, alTerminar ya congeló visuales, sonido y humo.
    if (this.terminada) {
      this.actualizarHud(dt);
      return;
    }

    // Prueba de derrape: cronómetro y puntuación una vez dada la salida.
    if (this.pruebaDerrape) this.avanzarDerrape(dt);
    if (this.terminada) {
      this.actualizarHud(dt);
      return;
    }

    this.sincronizarVisuales(dt, lectura);
    this.actualizarHud(dt);

    // Audio del motor, nitro y avisos de fuera de pista.
    this.servicios.audio.actualizarMotor(
      limitar(Math.abs(jugador.velocidad) / this.categoria.velocidadMax, 0, 1.2),
      lectura.acelerar,
    );
    if (jugador.usandoNitro && !this.nitroAnterior) {
      this.servicios.audio.sfx("nitro");
      this.sacudirCamara(0.35);
    }
    this.nitroAnterior = jugador.usandoNitro;
    if (this.carrera.fueraPista && !this.fueraAnterior && this.carrera.fase === "corriendo") {
      this.sacudirCamara(0.32);
    }
    this.fueraAnterior = this.carrera.fueraPista;
  }

  /** Alterna cámara (C), día/noche (N) y lluvia (R); disponible también en pausa. */
  private procesarAjustesRapidos(entrada: Entrada): void {
    const aviso = (texto: string): void => {
      if (!this.pausada && !this.terminada) this.hud.mostrarMensaje(texto, TEXTO_SUAVE, 1.2);
    };
    if (entrada.consumirCamara()) {
      this.usarPrimeraPersona = !this.usarPrimeraPersona;
      this.scene.activeCamera = this.usarPrimeraPersona
        ? this.camaraPrimeraPersona.camara
        : this.camara.camara;
      this.cabina.establecerVisible(this.usarPrimeraPersona);
      // En cabina no se dibuja el modelo propio: taparía el salpicadero y la vista.
      this.jugador.establecerOculto(this.usarPrimeraPersona);
      if (this.usarPrimeraPersona) this.camaraPrimeraPersona.reiniciar();
      else this.camara.reiniciar();
      aviso(t(this.usarPrimeraPersona ? "hud.camaraCabina" : "hud.camaraPersecucion"));
    }
    if (entrada.consumirNoche() && !this.enLinea) {
      this.entorno.clima.alternarNoche();
      aviso(t(this.entorno.clima.esNoche ? "hud.noche" : "hud.dia"));
    }
    if (entrada.consumirLluvia() && !this.enLinea) {
      this.entorno.clima.alternarLluvia();
      aviso(t(this.entorno.clima.llueve ? "hud.lluvia" : "hud.seco"));
    }
  }

  /** Avanza el clima, sincroniza la lluvia con la física y enciende faros de noche o con lluvia. */
  private actualizarClima(dt: number): void {
    const j = this.carrera.estadoJugador;
    const clima = this.entorno.clima;
    if (this.enLinea) clima.fijarNoche(Math.floor(Math.max(0, this.enLinea.tiempoServidor-(this.enLinea.room.inicio ?? this.enLinea.tiempoServidor))/60000)%2===1);
    clima.actualizar(dt, { x: j.x, z: j.z, yaw: j.yaw, velocidad: j.velocidad }, !!this.enLinea);
    this.carrera.lluvia = clima.lluvia;
    const lucesAltas = clima.esNoche || clima.llueve;
    if (lucesAltas !== this.lucesAltas) {
      this.lucesAltas = lucesAltas;
      this.jugador.setNoche(lucesAltas);
      this.remoto?.setNoche(lucesAltas);
      for (const { visual } of this.rivales) visual.setNoche(lucesAltas);
    }
  }

  /** Traduce los eventos de la lógica de carrera en sonido, HUD y guardado. */
  private procesarEvento(evento: EventoCarrera): void {
    const audio = this.servicios.audio;
    switch (evento.tipo) {
      case "cuenta": {
        const esYa = evento.valor === "ya";
        this.hud.mostrarCuenta(esYa ? t("hud.cuenta.ya") : t(`hud.cuenta.${evento.valor}`), esYa ? 1.1 : 0.95);
        audio.sfx(esYa ? "salida" : "cuenta");
        if (esYa) this.sacudirCamara(0.18);
        break;
      }
      case "vuelta": {
        const texto = evento.esRecord
          ? t("hud.record")
          : evento.esMejor
            ? t("hud.vueltaRapida")
            : `${t("hud.vuelta")} ${evento.numero} · ${formatearTiempo(evento.tiempoMs)}`;
        this.hud.mostrarMensaje(texto, evento.esRecord ? EXITO : evento.esMejor ? ACENTO : TEXTO, 2.2);
        audio.sfx(evento.esMejor ? "vuelta" : "click");
        if (evento.esRecord) this.servicios.guardado.guardarMejorVuelta(this.categoria.id, evento.tiempoMs);
        break;
      }
      case "ultimaVuelta":
        this.hud.mostrarMensaje(t("hud.ultimaVuelta"), "#ffb347", 2.4);
        break;
      case "choque":
        audio.sfx("choque");
        this.efectos.chispasEn(evento.x, evento.z, evento.fuerza);
        this.sacudirCamara(0.22 + evento.fuerza * 0.35);
        if (evento.caidaMoto) {
          this.hud.mostrarMensaje(t("hud.caida"), "#ff5a4a", 1.6);
          this.sacudirCamara(0.2);
        }
        break;
      case "meta":
        if (this.enLinea) {
          this.resultadoOnline = evento.resultado;
          this.servicios.audio.detenerMotor();
          this.efectos.detenerEmisores();
          this.hud.mostrarMensaje("Meta · Confirmando resultado…", EXITO, 5);
        } else this.alTerminar(evento.resultado);
        break;
    }
  }

  private alTerminar(resultado: ResultadoCarrera): void {
    this.terminada = true;
    const mejor = resultado.mejorVueltaMs;
    if (mejor !== null) this.servicios.guardado.guardarMejorVuelta(this.categoria.id, mejor);
    const esRecord = mejor !== null && (this.recordInicial === null || mejor < this.recordInicial);
    this.hud.mostrarFin({
      modo: "carrera",
      posicion: resultado.posicion,
      total: resultado.total,
      mejorVueltaMs: mejor,
      esRecord,
    });
    this.servicios.audio.detenerMotor();
    this.servicios.audio.sfx("meta");
    this.efectos.detenerEmisores();
    this.sacudirCamara(0.25);
  }

  /** Avanza la prueba de derrape y traduce sus eventos a mensajes y récord. */
  private avanzarDerrape(dt: number): void {
    const prueba = this.pruebaDerrape;
    if (!prueba) return;
    const jugador = this.carrera.estadoJugador;
    const eventos = prueba.paso(dt, { derrape: jugador.derrape, velocidad: jugador.velocidad });
    for (const evento of eventos) this.procesarEventoDerrape(evento);
  }

  private procesarEventoDerrape(evento: EventoDerrape): void {
    switch (evento.tipo) {
      case "combo":
        this.hud.mostrarMensaje(
          t("hud.comboSube").replace("{multiplicador}", String(evento.multiplicador)),
          ACENTO,
          1.0,
        );
        this.servicios.audio.sfx("click");
        break;
      case "cadenaRota":
        if (evento.puntosCadena > 0) {
          this.hud.mostrarMensaje(`${t("hud.derrape")} · ${formatearPuntos(evento.puntosCadena)}`, TEXTO, 1.2);
        }
        break;
      case "fin":
        this.alTerminarDerrape(evento);
        break;
    }
  }

  private alTerminarDerrape(evento: Extract<EventoDerrape, { tipo: "fin" }>): void {
    this.terminada = true;
    this.servicios.guardado.guardarMejorDerrape(this.categoria.id, evento.puntos);
    this.hud.mostrarFin({
      modo: "derrape",
      puntos: evento.puntos,
      mejorMultiplicador: evento.mejorMultiplicador,
      esRecord: evento.esRecord,
    });
    this.servicios.audio.detenerMotor();
    this.servicios.audio.sfx(evento.esRecord ? "vuelta" : "meta");
    this.efectos.detenerEmisores();
    this.sacudirCamara(0.25);
  }

  /** Lleva el estado lógico a los modelos 3D, el humo, las sombras y la cámara. */
  private sincronizarVisuales(dt: number, lectura: EntradaConduccion): void {
    const jugador = this.carrera.estadoJugador;
    const esMoto = this.categoria.tipo === "moto";
    const cayendo = jugador.caida > 0;
    this.jugador.colocar(jugador.x, jugador.z, jugador.yaw);
    this.jugador.animar(dt, {
      velocidad: jugador.velocidad,
      giro: cayendo ? 0 : lectura.girar,
      nitro: jugador.usandoNitro,
      derrape: jugador.derrape,
      frenando: !cayendo && (lectura.frenar > 0 || lectura.frenoMano),
      caida: jugador.caida,
      invulnerable: jugador.invulnerable > 0,
    });

    this.rivales.forEach(({ rival, visual }, i) => {
      const pos = posicionIA(rival.estado, this.pista);
      visual.colocar(pos.x, pos.z, pos.yaw);
      // Giro aproximado por el cambio de rumbo: inclina las motos en las curvas del modo mixto.
      const yawPrevio = this.yawRivales[i] ?? pos.yaw;
      const giro = dt > 0 ? limitar(diferenciaAngular(pos.yaw, yawPrevio) / (1.2 * dt), -1, 1) : 0;
      this.yawRivales[i] = pos.yaw;
      visual.animar(dt, { velocidad: pos.velocidad, giro, nitro: false, derrape: 0 });
    });

    this.actualizarRivalRemoto(dt);

    // Humo en las ruedas traseras al derrapar o con el freno de mano.
    const velocidad = Math.abs(jugador.velocidad);
    const intensidad = velocidad > 3 ? Math.max(jugador.derrape, lectura.frenoMano && !cayendo ? 0.85 : 0) : 0;
    this.efectos.actualizarDerrape(jugador.x, jugador.z, jugador.yaw, intensidad, esMoto ? 0.5 : 0.78, esMoto ? 0.9 : 1.45);
    // Rocío/estela de agua en lluvia y chispas mientras la moto derrapa caída.
    this.efectos.actualizarRocio(
      jugador.x,
      jugador.z,
      jugador.yaw,
      jugador.velocidad,
      this.entorno.clima.lluvia,
      esMoto ? 0.45 : 0.78,
      esMoto ? 0.85 : 1.45,
    );
    this.efectos.actualizarCaida(jugador.x, jugador.z, esMoto && cayendo && velocidad > 1.5);
    // Chirrido de neumáticos: intensidad del derrape y velocidad relativa a la máxima.
    this.servicios.audio.actualizarDerrape(intensidad, limitar(velocidad / this.categoria.velocidadMax, 0, 1));

    this.entorno.centrarSombras(jugador.x, jugador.z);
    const foco = { x: jugador.x, y: 0.7, z: jugador.z, yaw: jugador.yaw };
    const velocidad01 = Math.abs(jugador.velocidad) / this.categoria.velocidadMax;
    if (this.usarPrimeraPersona) {
      this.camaraPrimeraPersona.actualizar(dt, foco, velocidad01, jugador.usandoNitro, lectura.girar, esMoto, cayendo);
      this.cabina.actualizar(dt, this.camaraPrimeraPersona.camara, {
        giro: cayendo ? 0 : lectura.girar,
        velocidad: jugador.velocidad,
        velocidadMax: this.categoria.velocidadMax,
        nitro: jugador.usandoNitro,
        lluvia: this.entorno.clima.lluvia,
        cayendo: esMoto && cayendo,
      });
    } else {
      this.camara.actualizar(dt, foco, velocidad01, jugador.usandoNitro);
    }
  }

  private datosHud(permitirAvisoPista: boolean): DatosHud {
    const c = this.carrera;
    const datos: DatosHud = {
      vuelta: c.vueltaActual,
      vueltasTotales: c.vueltas,
      puesto: this.enLinea ? ((this.enLinea.rival?.pose?.dist ?? this.poseRemota?.dist ?? -100) > c.distancia ? 2 : 1) : c.posicion,
      total: this.enLinea ? 2 : c.rivales.length + 1,
      tiempoVueltaMs: c.tiempoVueltaMs,
      mejorVueltaMs: c.mejorVueltaMs,
      velocidadMs: c.estadoJugador.velocidad,
      nitro: c.estadoJugador.nitro,
      fueraPista: permitirAvisoPista && c.fueraPista,
    };
    if (this.pruebaDerrape) {
      datos.puntos = this.pruebaDerrape.puntosTotales;
      datos.multiplicador = this.pruebaDerrape.multiplicadorActual;
      datos.combo = this.pruebaDerrape.puntosCadenaActual;
      datos.tiempoRestanteMs = this.pruebaDerrape.tiempoRestanteMs;
    }
    return datos;
  }

  private actualizarHud(dt: number): void {
    this.hud.actualizar(this.datosHud(this.carrera.fase === "corriendo"), dt);
  }

  /** Sacude la cámara activa (persecución o cabina). */
  private sacudirCamara(fuerza: number): void {
    if (this.usarPrimeraPersona) this.camaraPrimeraPersona.sacudir(fuerza);
    else this.camara.sacudir(fuerza);
  }

  private pausar(): void {
    if (this.pausada || this.terminada) return;
    this.pausada = true;
    this.hud.mostrarPausa(true);
    this.servicios.audio.detenerMotor();
    this.servicios.entrada.limpiarTactil();
    this.efectos.detenerEmisores();
  }

  private reanudar(): void {
    if (!this.pausada) return;
    this.pausada = false;
    this.hud.mostrarPausa(false);
    this.servicios.entrada.limpiarTactil();
    this.servicios.audio.iniciarMotor();
  }

  private reiniciar(): void {
    if (this.enLinea) this.salirAlMenu();
    else this.servicios.iniciarCarrera(this.categoria.id, this.modo.id);
  }

  private actualizarRed(): void {
    const sala = this.enLinea;
    if (!sala || this.terminada) return;
    const j = this.carrera.estadoJugador;
    const fin = this.resultadoOnline;
    sala.transmitir({x:j.x,z:j.z,yaw:j.yaw,vel:j.velocidad,lap:fin?3:this.carrera.vueltaActual,
      dist:limitar(this.carrera.distancia,-100,50000),...(fin?{fin:1}:{})});
    const texto = sala.sinConexion ? "Reconectando con la sala…" : (!sala.rival || sala.rival.fuera) ? "El otro piloto salió de la sala." : "";
    if (texto && texto!==this.ultimoEstadoRed) this.hud.mostrarMensaje(texto,TEXTO,4);
    this.ultimoEstadoRed=texto;
    const sello = sala.propia?.pose?.fin;
    const otro = sala.rival?.pose?.fin;
    if (fin && sello) {
      if (this.pausada) {this.pausada=false;this.hud.mostrarPausa(false);}
      this.alTerminar({...fin,total:2,posicion:otro && (otro<sello || (otro===sello && sala.slot===1))?2:1});
    }
  }

  private actualizarRivalRemoto(dt: number): void {
    const visual=this.remoto, anterior=this.poseRemota, sala=this.enLinea;
    if (!visual || !anterior || !sala) return;
    const rival=sala.rival;
    visual.establecerOculto(!rival || !!rival.fuera);
    const pos=rival?.pose;
    if(pos){
      const k=1-Math.exp(-12*dt);
      const yaw=interpolarAngulo(anterior.yaw,pos.yaw,k);
      const giro=dt>0?limitar(diferenciaAngular(yaw,anterior.yaw)/(1.2*dt),-1,1):0;
      anterior.x+=(pos.x-anterior.x)*k; anterior.z+=(pos.z-anterior.z)*k;
      anterior.vel+=(pos.vel-anterior.vel)*k; anterior.yaw=yaw;
      visual.animar(dt,{velocidad:anterior.vel,giro,nitro:false,derrape:0});
    }
    visual.colocar(anterior.x,anterior.z,anterior.yaw);
  }

  private salirAlMenu(): void {
    this.servicios.volverAlMenu();
  }

  dispose(): void {
    this.desechada = true;
    this.controles?.dispose();
    this.servicios.audio.detenerMotor();
    this.efectos.dispose();
    this.cabina.dispose();
    this.hud.dispose();
    this.entorno.clima.dispose();
    this.pipeline?.dispose();
    this.camara.dispose();
    this.camaraPrimeraPersona.dispose();
    this.scene.dispose();
  }
}
