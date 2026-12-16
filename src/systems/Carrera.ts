/**
 * Carrera: lógica pura de una prueba arcade (sin Babylon, testeable en Node).
 * Gestiona cuenta atrás, física del jugador, rivales IA, colisiones, vueltas,
 * tiempos, récords y clasificación final.
 */
import { limitar } from "../core/Formato";
import type { Categoria } from "./Catalogo";
import { RIVALES } from "./Catalogo";
import {
  contenerEnPista,
  crearEstadoVehiculo,
  pasoFisica,
  SUPERFICIE_ASFALTO,
  SUPERFICIE_HIERBA,
} from "./FisicaAuto";
import type { EntradaConduccion, EstadoVehiculo } from "./FisicaAuto";
import { calcularBandaElastica, crearEstadoIA, pasoIA, posicionIA } from "./IA";
import type { EstadoIA, ParametrosIA } from "./IA";
import type { Pista } from "./Pista";

export type FaseCarrera = "cuenta" | "corriendo" | "terminada";

export interface Rival {
  nombre: string;
  color: string;
  colorSecundario: string;
  numero: string;
  /** Vehículo que conduce: en el modo mixto alterna autos y motos. */
  categoria: Categoria;
  estado: EstadoIA;
  parametros: ParametrosIA;
}

export interface ResultadoCarrera {
  posicion: number;
  total: number;
  mejorVueltaMs: number | null;
  tiempoTotalMs: number;
}

export type EventoCarrera =
  | { tipo: "cuenta"; valor: number | "ya" }
  | { tipo: "vuelta"; numero: number; tiempoMs: number; esMejor: boolean; esRecord: boolean }
  | { tipo: "ultimaVuelta" }
  | { tipo: "meta"; resultado: ResultadoCarrera }
  | { tipo: "choque"; fuerza: number };

export interface OpcionesCarrera {
  pista: Pista;
  categoria: Categoria;
  vueltas: number;
  rivales: number;
  separacionSalida: number;
  recordPrevioMs?: number | null;
  /** Categorías de los rivales, una por coche/moto (modo mixto). Si falta, todos usan la del jugador. */
  rivalesCategorias?: Categoria[];
}

export class Carrera {
  readonly pista: Pista;
  readonly categoria: Categoria;
  readonly vueltas: number;
  readonly estadoJugador: EstadoVehiculo;
  readonly rivales: Rival[];
  fase: FaseCarrera = "cuenta";
  tiempoCuenta = 3;
  fueraPista = false;
  mejorVueltaMs: number | null = null;

  private anuncioCuenta = 0;
  private tiempoTotal = 0;
  private tiempoVuelta = 0;
  private vueltasCompletadas = 0;
  private distanciaJugador: number;
  private progresoAnterior: number;
  private indiceCercano = -1;
  private enfriamientoChoque = 0;
  private recordPrevioMs: number | null;

  constructor(opciones: OpcionesCarrera) {
    const { pista, categoria } = opciones;
    this.pista = pista;
    this.categoria = categoria;
    this.vueltas = opciones.vueltas;
    this.recordPrevioMs = opciones.recordPrevioMs ?? null;

    // Jugador: última fila de la parrilla (siempre sale último).
    const filaJugador = opciones.rivales;
    const progresoJugador = -(0.5 + filaJugador) * opciones.separacionSalida;
    const lateralJugador = filaJugador % 2 === 0 ? -3 : 3;
    const inicio = pista.posicionEn(progresoJugador);
    this.estadoJugador = crearEstadoVehiculo(
      inicio.x + inicio.rx * lateralJugador,
      inicio.z + inicio.rz * lateralJugador,
      inicio.yaw,
    );
    this.distanciaJugador = progresoJugador;
    this.progresoAnterior = pista.normalizarProgreso(progresoJugador);

    // Rivales: los más rápidos salen delante.
    this.rivales = [];
    const total = RIVALES.nombres.length;
    const parrilla = opciones.rivalesCategorias;
    for (let i = 0; i < opciones.rivales; i++) {
      const progreso = -(0.5 + i) * opciones.separacionSalida;
      const carril = (i % 2 === 0 ? -1 : 1) * 3;
      this.rivales.push({
        nombre: RIVALES.nombres[i % total],
        color: RIVALES.colores[i % total],
        colorSecundario: RIVALES.secundarios[i % total],
        numero: RIVALES.numeros[i % total],
        categoria: parrilla && parrilla.length > 0 ? parrilla[i % parrilla.length] : categoria,
        estado: crearEstadoIA(progreso, carril),
        parametros: {
          ritmo: RIVALES.ritmo[i % total],
          aceleracionLateral: RIVALES.aceleracionLateral[i % total],
        },
      });
    }
  }

  /** Metros recorridos por el jugador desde la línea de salida (negativo en la parrilla). */
  get distancia(): number {
    return this.distanciaJugador;
  }

  /** Puesto actual del jugador (1 = primero). */
  get posicion(): number {
    let delante = 0;
    for (const rival of this.rivales) {
      if (rival.estado.progreso > this.distanciaJugador) delante++;
    }
    return 1 + delante;
  }

  get vueltaActual(): number {
    return Math.min(this.vueltas, this.vueltasCompletadas + 1);
  }

  get tiempoVueltaMs(): number {
    return Math.round(this.tiempoVuelta * 1000);
  }

  get tiempoTotalMs(): number {
    return Math.round(this.tiempoTotal * 1000);
  }

  /** Clasificación final (válida también durante la carrera). */
  resultado(): ResultadoCarrera {
    return {
      posicion: this.posicion,
      total: this.rivales.length + 1,
      mejorVueltaMs: this.mejorVueltaMs,
      tiempoTotalMs: Math.round(this.tiempoTotal * 1000),
    };
  }

  /** Avanza la carrera un paso dt con la entrada del jugador. Devuelve los eventos ocurridos. */
  paso(dtBruto: number, entrada: EntradaConduccion): EventoCarrera[] {
    const eventos: EventoCarrera[] = [];
    const dt = limitar(dtBruto, 0, 0.05);
    if (this.fase === "terminada" || dt <= 0) return eventos;

    // Cuenta atrás: 3, 2, 1 y salida.
    if (this.fase === "cuenta") {
      this.tiempoCuenta -= dt;
      if (this.tiempoCuenta <= 0) {
        this.tiempoCuenta = 0;
        this.fase = "corriendo";
        eventos.push({ tipo: "cuenta", valor: "ya" });
        return eventos;
      }
      const numero = Math.ceil(this.tiempoCuenta);
      if (numero !== this.anuncioCuenta) {
        this.anuncioCuenta = numero;
        eventos.push({ tipo: "cuenta", valor: numero });
      }
      return eventos;
    }

    this.tiempoTotal += dt;
    this.tiempoVuelta += dt;
    this.enfriamientoChoque = Math.max(0, this.enfriamientoChoque - dt);

    const e = this.estadoJugador;
    const mitad = this.pista.ancho / 2;
    const superficie = this.fueraPista ? SUPERFICIE_HIERBA : SUPERFICIE_ASFALTO;
    pasoFisica(e, entrada, this.categoria, dt, superficie);

    // Ubicación en pista, límite lateral blando y estado de superficie.
    let ub = this.pista.masCercano(e.x, e.z, this.indiceCercano);
    this.indiceCercano = ub.indice;
    const limite = mitad + this.pista.config.margenLateral;
    if (contenerEnPista(e, ub.lateral, ub.punto.rx, ub.punto.rz, limite)) {
      ub = this.pista.masCercano(e.x, e.z, this.indiceCercano);
      // El muro blando pudo anular parte de la velocidad: reflejarlo en el HUD y el sonido.
      e.velocidad = e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw);
    }
    this.fueraPista = Math.abs(ub.lateral) > mitad + 0.3;

    // Distancia acumulada con envoltura de la línea de meta.
    const largo = this.pista.longitud;
    let delta = ub.progreso - this.progresoAnterior;
    if (delta > largo / 2) delta -= largo;
    else if (delta < -largo / 2) delta += largo;
    this.distanciaJugador += delta;
    this.progresoAnterior = ub.progreso;

    // Rivales y colisiones simples con el jugador.
    for (const rival of this.rivales) {
      const banda = calcularBandaElastica(this.distanciaJugador, rival.estado.progreso);
      // Cada rival usa las prestaciones de su propio vehículo (clave en el modo mixto).
      pasoIA(rival.estado, dt, this.pista, rival.categoria, rival.parametros, banda);
      const pos = posicionIA(rival.estado, this.pista);
      const dx = e.x - pos.x;
      const dz = e.z - pos.z;
      const dist = Math.hypot(dx, dz);
      const distMin = 2.6;
      if (dist > 0.0001 && dist < distMin) {
        const nx = dx / dist;
        const nz = dz / dist;
        const empuje = (distMin - dist) * 0.65;
        e.x += nx * empuje;
        e.z += nz * empuje;
        // Pérdida de velocidad independiente de los FPS: ~mitad por segundo de roce continuo.
        const roce = Math.pow(0.5, dt);
        e.vx *= roce;
        e.vz *= roce;
        rival.estado.velocidad *= Math.pow(0.6, dt);
        e.velocidad = e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw);
        if (this.enfriamientoChoque <= 0) {
          this.enfriamientoChoque = 0.45;
          eventos.push({ tipo: "choque", fuerza: limitar((distMin - dist) / distMin, 0, 1) });
        }
      }
    }

    // Vueltas completadas y meta.
    const completadas = Math.floor(Math.max(0, this.distanciaJugador) / largo);
    while (this.vueltasCompletadas < completadas && this.fase === "corriendo") {
      this.vueltasCompletadas++;
      const tiempoMs = Math.round(this.tiempoVuelta * 1000);
      this.tiempoVuelta = 0;
      const esMejor = this.mejorVueltaMs === null || tiempoMs < this.mejorVueltaMs;
      if (esMejor) this.mejorVueltaMs = tiempoMs;
      const esRecord = esMejor && (this.recordPrevioMs === null || tiempoMs < this.recordPrevioMs);
      if (esRecord) this.recordPrevioMs = tiempoMs;

      if (this.vueltasCompletadas >= this.vueltas) {
        this.fase = "terminada";
        eventos.push({ tipo: "meta", resultado: this.resultado() });
      } else {
        eventos.push({ tipo: "vuelta", numero: this.vueltasCompletadas, tiempoMs, esMejor, esRecord });
        if (this.vueltasCompletadas === this.vueltas - 1) {
          eventos.push({ tipo: "ultimaVuelta" });
        }
      }
    }
    return eventos;
  }
}
