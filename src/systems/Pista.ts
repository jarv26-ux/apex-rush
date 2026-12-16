/**
 * Pista: geometría matemática del circuito cerrado (sin Babylon, testeable en Node).
 * El trazado es una curva polar r(θ) = radioBase + Σ amplitud·sin(frecuencia·θ + fase).
 * Convención: avance con θ creciente; forward = (sin yaw, cos yaw); derecha = (cos yaw, -sin yaw).
 */
import { diferenciaAngular, interpolarAngulo, limitar } from "../core/Formato";
import type { ConfigPista } from "./Catalogo";

export interface PuntoPista {
  x: number;
  z: number;
  tx: number;
  tz: number;
  rx: number;
  rz: number;
  yaw: number;
  curvatura: number;
}

export interface PosicionPista extends PuntoPista {
  /** Progreso normalizado en [0, longitud). */
  progreso: number;
}

export interface UbicacionPista {
  indice: number;
  /** Distancia lateral con signo: positivo a la derecha del sentido de marcha. */
  lateral: number;
  /** Progreso continuo en metros, normalizado en [0, longitud). */
  progreso: number;
  punto: PuntoPista;
}

export class Pista {
  readonly puntos: PuntoPista[];
  readonly distancias: number[];
  readonly longitud: number;
  readonly paso: number;
  readonly ancho: number;
  readonly config: ConfigPista;

  constructor(config: ConfigPista) {
    this.config = config;
    this.ancho = config.ancho;
    const n = config.muestras;
    const px: number[] = [];
    const pz: number[] = [];

    // 1) Muestrear la curva polar.
    for (let i = 0; i < n; i++) {
      const theta = (i / n) * Math.PI * 2;
      let r = config.radioBase;
      for (const lob of config.lobulos) {
        r += lob.amplitud * Math.sin(lob.frecuencia * theta + lob.fase);
      }
      px.push(Math.sin(theta) * r);
      pz.push(Math.cos(theta) * r);
    }

    // 2) Longitudes de segmento y distancias acumuladas.
    const ds: number[] = [];
    const distancias: number[] = [0];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const d = Math.hypot(px[j] - px[i], pz[j] - pz[i]);
      ds.push(d);
      if (i > 0) distancias.push(distancias[i - 1] + ds[i - 1]);
    }
    const longitud = distancias[n - 1] + ds[n - 1];
    this.distancias = distancias;
    this.longitud = longitud;
    this.paso = longitud / n;

    // 3) Tangentes, vectores derecha, yaw y curvatura firmada por muestra.
    const yawSegmento: number[] = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      yawSegmento.push(Math.atan2(px[j] - px[i], pz[j] - pz[i]));
    }
    const puntos: PuntoPista[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i - 1 + n) % n;
      const b = (i + 1) % n;
      const tx0 = px[b] - px[a];
      const tz0 = pz[b] - pz[a];
      const norma = Math.hypot(tx0, tz0) || 1;
      const tx = tx0 / norma;
      const tz = tz0 / norma;
      const yaw = Math.atan2(tx, tz);
      const dsMedio = (ds[a] + ds[i]) / 2 || 1;
      const curvatura = diferenciaAngular(yawSegmento[i], yawSegmento[a]) / dsMedio;
      puntos.push({ x: px[i], z: pz[i], tx, tz, rx: tz, rz: -tx, yaw, curvatura });
    }
    this.puntos = puntos;
  }

  /** Envuelve un progreso cualquiera al intervalo [0, longitud). */
  normalizarProgreso(progreso: number): number {
    const l = this.longitud;
    return ((progreso % l) + l) % l;
  }

  /** Posición, tangente y curvatura interpoladas en un progreso en metros. */
  posicionEn(progreso: number): PosicionPista {
    const n = this.puntos.length;
    const p = this.normalizarProgreso(progreso);
    // Búsqueda binaria del segmento que contiene p.
    let lo = 0;
    let hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.distancias[mid] <= p) lo = mid;
      else hi = mid - 1;
    }
    const i = lo;
    const j = (i + 1) % n;
    const ds =
      (i === n - 1 ? this.longitud - this.distancias[n - 1] : this.distancias[i + 1] - this.distancias[i]) ||
      this.paso;
    const inicio = this.distancias[i];
    const t = limitar((p - inicio) / ds, 0, 1);
    const a = this.puntos[i];
    const b = this.puntos[j];
    const yaw = interpolarAngulo(a.yaw, b.yaw, t);
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      tx: Math.sin(yaw),
      tz: Math.cos(yaw),
      rx: Math.cos(yaw),
      rz: -Math.sin(yaw),
      yaw,
      curvatura: a.curvatura + (b.curvatura - a.curvatura) * t,
      progreso: p,
    };
  }

  /** Curvatura firmada (rad/m) en un progreso dado. */
  curvaturaEn(progreso: number): number {
    return this.posicionEn(progreso).curvatura;
  }

  /**
   * Punto de la pista más cercano a (x, z).
   * Si se pasa indicePrevio se busca solo en una ventana alrededor (rápido por frame);
   * con -1 se recorre toda la pista.
   */
  masCercano(x: number, z: number, indicePrevio = -1): UbicacionPista {
    const n = this.puntos.length;
    let mejor = 0;
    let mejorDist = Number.POSITIVE_INFINITY;
    const desde = indicePrevio >= 0 ? indicePrevio - 10 : 0;
    const hasta = indicePrevio >= 0 ? indicePrevio + 10 : n - 1;
    for (let k = desde; k <= hasta; k++) {
      const i = ((k % n) + n) % n;
      const p = this.puntos[i];
      const dx = x - p.x;
      const dz = z - p.z;
      const d = dx * dx + dz * dz;
      if (d < mejorDist) {
        mejorDist = d;
        mejor = i;
      }
    }
    const punto = this.puntos[mejor];
    const dx = x - punto.x;
    const dz = z - punto.z;
    const lateral = dx * punto.rx + dz * punto.rz;
    const avance = dx * punto.tx + dz * punto.tz;
    return {
      indice: mejor,
      lateral,
      progreso: this.normalizarProgreso(this.distancias[mejor] + avance),
      punto,
    };
  }
}
