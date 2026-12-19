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
  entradaNeutra,
  mezclarSuperficie,
  pasoFisica,
  SUPERFICIE_ASFALTO,
  SUPERFICIE_HIERBA,
  SUPERFICIE_MOJADA,
} from "./FisicaAuto";
import type { EntradaConduccion, EstadoVehiculo } from "./FisicaAuto";
import { calcularBandaElastica, crearEstadoIA, pasoIA, posicionIA } from "./IA";
import type { EstadoIA, ParametrosIA } from "./IA";
import type { Pista } from "./Pista";

export type FaseCarrera = "cuenta" | "corriendo" | "terminada";
/** Duración de la caída/derrape sin control de la moto (s) y de la invulnerabilidad posterior (s). */
export const DURACION_CAIDA_MOTO = 1.5;
export const DURACION_INVULNERABILIDAD_MOTO = 1.5;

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
  | { tipo: "choque"; fuerza: number; x: number; z: number; caidaMoto?: boolean };

export interface OpcionesCarrera {
  pista: Pista;
  categoria: Categoria;
  vueltas: number;
  rivales: number;
  separacionSalida: number;
  /** En duelo ambos pilotos salen a la misma altura en carriles distintos. */
  carrilOnline?: number;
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
  /** Intensidad de lluvia 0..1; la escena la sincroniza con el clima para mojar el asfalto. */
  lluvia = 0;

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
    const lateralJugador = (opciones.carrilOnline ?? filaJugador) % 2 === 0 ? -3 : 3;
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
  paso(dtBruto: number, entrada: EntradaConduccion, cuentaOnline?: number): EventoCarrera[] {
    const eventos: EventoCarrera[] = [];
    const dt = limitar(dtBruto, 0, 0.05);
    if (this.fase === "terminada" || dt <= 0) return eventos;

    // Cuenta atrás: 3, 2, 1 y salida.
    if (this.fase === "cuenta") {
      this.tiempoCuenta = cuentaOnline ?? this.tiempoCuenta - dt;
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
    e.caida = Math.max(0, e.caida - dt);
    e.invulnerable = Math.max(0, e.invulnerable - dt);
    const cayendo = e.caida > 0;
    const mitad = this.pista.ancho / 2;
    // Superficie: césped fuera de pista; si llueve el asfalto se mezcla con el mojado.
    const superficie = this.fueraPista
      ? SUPERFICIE_HIERBA
      : mezclarSuperficie(SUPERFICIE_ASFALTO, SUPERFICIE_MOJADA, this.lluvia);
    // Durante la caída de la moto no hay control: solo inercia y frenado progresivo.
    pasoFisica(e, cayendo ? entradaNeutra() : entrada, this.categoria, dt, superficie);
    if (cayendo) {
      const frenado = Math.exp(-1.15 * dt);
      e.vx *= frenado;
      e.vz *= frenado;
      e.velocidad = e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw);
      e.derrape = Math.max(e.derrape, limitar(Math.abs(e.velocidad) / 22, 0.3, 0.95));
      e.usandoNitro = false;
    }

    // Ubicación en pista, límite lateral blando y estado de superficie.
    let ub = this.pista.masCercano(e.x, e.z, this.indiceCercano);
    this.indiceCercano = ub.indice;
    const limite = mitad + this.pista.config.margenLateral;
    const fueraMuro = Math.abs(ub.lateral) > limite;
    const signoMuro = Math.sign(ub.lateral);
    const velLatMuro = e.vx * ub.punto.rx + e.vz * ub.punto.rz;
    const impactoMuro = fueraMuro && velLatMuro * signoMuro > 0 ? Math.abs(velLatMuro) : 0;
    if (contenerEnPista(e, ub.lateral, ub.punto.rx, ub.punto.rz, limite)) {
      ub = this.pista.masCercano(e.x, e.z, this.indiceCercano);
      // El muro blando pudo anular parte de la velocidad: reflejarlo en el HUD y el sonido.
      e.velocidad = e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw);
      // Golpe contra el muro: pérdida de velocidad, chispas, sacudida y posible caída en moto.
      if (impactoMuro > 4 && !cayendo && e.invulnerable <= 0 && this.enfriamientoChoque <= 0) {
        const fuerza = limitar(impactoMuro / 32, 0.12, 1);
        const perdida = 1 - 0.16 * fuerza;
        e.vx *= perdida;
        e.vz *= perdida;
        e.velocidad = e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw);
        this.enfriamientoChoque = 0.4;
        this.registrarChoque(e, fuerza, eventos, fuerza >= 0.3);
      }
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
      // Invulnerable (tras una caída) o en el suelo: no hay colisión con rivales.
      if (e.caida > 0 || e.invulnerable > 0) continue;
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
        if (this.enfriamientoChoque <= 0) {
          // Velocidad de cierre a lo largo de la normal para graduar el golpe.
          const rvx = Math.sin(pos.yaw) * pos.velocidad;
          const rvz = Math.cos(pos.yaw) * pos.velocidad;
          const cierre = limitar(((e.vx - rvx) * nx + (e.vz - rvz) * nz) / 30, 0, 1);
          const fuerza = limitar(0.2 + 0.7 * cierre, 0.2, 1);
          // Rebote lateral y pérdida extra de velocidad.
          e.vx = e.vx * (1 - 0.12 * fuerza) + nx * (1.4 + 3.4 * fuerza);
          e.vz = e.vz * (1 - 0.12 * fuerza) + nz * (1.4 + 3.4 * fuerza);
          this.enfriamientoChoque = 0.45;
          this.registrarChoque(e, fuerza, eventos, fuerza >= 0.55);
        }
        e.velocidad = e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw);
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

  /**
   * Registra un choque: emite el evento con el punto de impacto y, si procede en moto,
   * inicia la caída (~1,5 s sin control) seguida de invulnerabilidad parpadeante.
   */
  private registrarChoque(
    e: EstadoVehiculo,
    fuerza: number,
    eventos: EventoCarrera[],
    permiteCaida: boolean,
  ): void {
    let caidaMoto = false;
    if (permiteCaida && this.categoria.tipo === "moto" && e.caida <= 0 && e.invulnerable <= 0) {
      caidaMoto = true;
      e.caida = DURACION_CAIDA_MOTO;
      e.invulnerable = DURACION_CAIDA_MOTO + DURACION_INVULNERABILIDAD_MOTO;
      e.yaw += 0.35;
      e.usandoNitro = false;
    }
    eventos.push({ tipo: "choque", fuerza, x: e.x, z: e.z, caidaMoto });
  }
}
