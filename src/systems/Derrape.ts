/**
 * Prueba de derrape: lógica pura de puntuación (sin Babylon, testeable en Node).
 * Los puntos crecen con la velocidad y el ángulo de derrape; mantener la cadena
 * sube el multiplicador (x1 a x5). Al dejar de derrapar hay una pequeña ventana
 * de gracia para corregir sin perder el combo.
 */
import { limitar } from "../core/Formato";

export interface OpcionesDerrape {
  duracionSeg: number;
  recordPrevio?: number | null;
}

export interface EntradaDerrape {
  derrape: number; // 0..1, deslizamiento lateral normalizado
  velocidad: number; // m/s sobre el eje del vehículo (se usa el valor absoluto)
}

export type EventoDerrape =
  | { tipo: "combo"; multiplicador: number }
  | { tipo: "cadenaRota"; puntosCadena: number; mejorCadena: number }
  | { tipo: "fin"; puntos: number; mejorCadena: number; mejorMultiplicador: number; esRecord: boolean };

const UMBRAL_DERRAPE = 0.24;
const VELOCIDAD_MINIMA = 9; // m/s (~32 km/h) para que el derrape puntúe
const GRACIA_SIN_DERRAPE = 1.15; // segundos antes de romper la cadena
const ESCALA_PUNTOS = 4.5; // puntos por (m/s × derrape × segundo)
/** Tiempo de cadena necesario para cada multiplicador (índice + 1). */
const TIEMPOS_MULTIPLICADOR = [0, 1.6, 3.4, 5.6, 8.0] as const;

export class PruebaDerrape {
  readonly duracionSeg: number;
  readonly recordPrevio: number | null;
  private puntos = 0;
  private multiplicador = 1;
  private mejorMultiplicador = 1;
  private tiempoCadena = 0;
  private puntosCadena = 0;
  private mejorCadena = 0;
  private tiempoSinDerrape = 0;
  private restante: number;
  private derrapando = false;
  private finalizada = false;

  constructor(opciones: OpcionesDerrape) {
    this.duracionSeg = Math.max(1, opciones.duracionSeg);
    this.restante = this.duracionSeg;
    this.recordPrevio = opciones.recordPrevio ?? null;
  }

  get terminada(): boolean {
    return this.finalizada;
  }

  get puntosTotales(): number {
    return Math.round(this.puntos);
  }

  get multiplicadorActual(): number {
    return this.multiplicador;
  }

  get mejorMultiplicadorObtenido(): number {
    return this.mejorMultiplicador;
  }

  /** Puntos de la cadena en curso (se reinicia al romperse). */
  get puntosCadenaActual(): number {
    return Math.round(this.puntosCadena);
  }

  get mejorCadenaPuntos(): number {
    return Math.round(this.mejorCadena);
  }

  get tiempoRestanteMs(): number {
    return Math.max(0, Math.round(this.restante * 1000));
  }

  get enDerrape(): boolean {
    return this.derrapando;
  }

  /** Avanza la prueba dt segundos con el estado del vehículo. */
  paso(dtBruto: number, entrada: EntradaDerrape): EventoDerrape[] {
    const eventos: EventoDerrape[] = [];
    if (this.finalizada) return eventos;
    const dt = limitar(dtBruto, 0, 0.05);
    if (dt <= 0) return eventos;

    this.restante -= dt;
    const velocidad = Math.abs(entrada.velocidad);
    const derrape = limitar(entrada.derrape, 0, 1);
    const vale = derrape >= UMBRAL_DERRAPE && velocidad >= VELOCIDAD_MINIMA;

    if (vale) {
      this.derrapando = true;
      this.tiempoSinDerrape = 0;
      this.tiempoCadena += dt;
      const ganancia = velocidad * derrape * ESCALA_PUNTOS * this.multiplicador * dt;
      this.puntos += ganancia;
      this.puntosCadena += ganancia;
      const nuevo = this.multiplicadorPara(this.tiempoCadena);
      if (nuevo > this.multiplicador) {
        this.multiplicador = nuevo;
        this.mejorMultiplicador = Math.max(this.mejorMultiplicador, nuevo);
        eventos.push({ tipo: "combo", multiplicador: nuevo });
      }
    } else {
      this.derrapando = false;
      this.tiempoSinDerrape += dt;
      // La cadena aguanta un instante de corrección antes de romperse.
      if (this.puntosCadena > 0 && this.tiempoSinDerrape >= GRACIA_SIN_DERRAPE) {
        this.romperCadena(eventos);
      }
    }

    if (this.restante <= 0) {
      this.restante = 0;
      this.finalizada = true;
      this.mejorCadena = Math.max(this.mejorCadena, this.puntosCadena);
      const total = this.puntosTotales;
      eventos.push({
        tipo: "fin",
        puntos: total,
        mejorCadena: this.mejorCadenaPuntos,
        mejorMultiplicador: this.mejorMultiplicador,
        esRecord: total > 0 && (this.recordPrevio === null || total > this.recordPrevio),
      });
    }
    return eventos;
  }

  private multiplicadorPara(tiempoCadena: number): number {
    let mult = 1;
    for (let i = 0; i < TIEMPOS_MULTIPLICADOR.length; i++) {
      if (tiempoCadena >= TIEMPOS_MULTIPLICADOR[i]) mult = i + 1;
    }
    return mult;
  }

  private romperCadena(eventos: EventoDerrape[]): void {
    this.mejorCadena = Math.max(this.mejorCadena, this.puntosCadena);
    eventos.push({
      tipo: "cadenaRota",
      puntosCadena: Math.round(this.puntosCadena),
      mejorCadena: this.mejorCadenaPuntos,
    });
    this.puntosCadena = 0;
    this.tiempoCadena = 0;
    this.multiplicador = 1;
  }
}
