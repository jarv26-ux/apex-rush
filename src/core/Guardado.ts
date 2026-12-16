/**
 * Guardado local (localStorage): mejores vueltas por categoría, calidad y sonido.
 * Si localStorage no está disponible (modo privado, tests en Node) funciona en memoria.
 */
import type { Calidad } from "../graphics/Calidad";

export interface DatosGuardado {
  version: number;
  mejorVuelta: Record<string, number>;
  mejorDerrape: Record<string, number>;
  calidad: Calidad | null;
  silenciado: boolean;
}

function esCalidad(valor: unknown): valor is Calidad {
  return valor === "bajo" || valor === "medio" || valor === "alto";
}

export class Guardado {
  private readonly clave: string;
  private readonly datos: DatosGuardado;

  constructor(clave: string, version: number) {
    this.clave = clave;
    this.datos = { version, mejorVuelta: {}, mejorDerrape: {}, calidad: null, silenciado: false };
    this.cargar(version);
  }

  private cargar(version: number): void {
    if (typeof localStorage === "undefined") return;
    try {
      const crudo = localStorage.getItem(this.clave);
      if (!crudo) return;
      const json: unknown = JSON.parse(crudo);
      if (typeof json !== "object" || json === null) return;
      const obj = json as Record<string, unknown>;
      if (obj.version !== version) return;
      if (typeof obj.mejorVuelta === "object" && obj.mejorVuelta !== null) {
        for (const [clave, valor] of Object.entries(obj.mejorVuelta as Record<string, unknown>)) {
          if (typeof valor === "number" && Number.isFinite(valor) && valor > 0) {
            this.datos.mejorVuelta[clave] = valor;
          }
        }
      }
      if (typeof obj.mejorDerrape === "object" && obj.mejorDerrape !== null) {
        for (const [clave, valor] of Object.entries(obj.mejorDerrape as Record<string, unknown>)) {
          if (typeof valor === "number" && Number.isFinite(valor) && valor > 0) {
            this.datos.mejorDerrape[clave] = valor;
          }
        }
      }
      if (esCalidad(obj.calidad)) this.datos.calidad = obj.calidad;
      if (typeof obj.silenciado === "boolean") this.datos.silenciado = obj.silenciado;
    } catch {
      // Datos corruptos o almacenamiento bloqueado: se mantienen los valores por defecto.
    }
  }

  private persistir(): void {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(this.clave, JSON.stringify(this.datos));
    } catch {
      // Sin cuota o bloqueado: el progreso de esta sesión sigue en memoria.
    }
  }

  obtenerMejorVuelta(categoria: string): number | null {
    return this.datos.mejorVuelta[categoria] ?? null;
  }

  /** Guarda la vuelta si es mejor que la registrada. Devuelve true si hubo récord. */
  guardarMejorVuelta(categoria: string, ms: number): boolean {
    if (!Number.isFinite(ms) || ms <= 0) return false;
    const actual = this.datos.mejorVuelta[categoria];
    if (actual !== undefined && actual <= ms) return false;
    this.datos.mejorVuelta[categoria] = ms;
    this.persistir();
    return true;
  }

  obtenerMejorDerrape(categoria: string): number | null {
    return this.datos.mejorDerrape[categoria] ?? null;
  }

  /** Guarda la puntuación de derrape si supera la registrada. Devuelve true si hay récord. */
  guardarMejorDerrape(categoria: string, puntos: number): boolean {
    if (!Number.isFinite(puntos) || puntos <= 0) return false;
    const actual = this.datos.mejorDerrape[categoria];
    if (actual !== undefined && actual >= puntos) return false;
    this.datos.mejorDerrape[categoria] = Math.round(puntos);
    this.persistir();
    return true;
  }

  get calidad(): Calidad | null {
    return this.datos.calidad;
  }

  set calidad(valor: Calidad | null) {
    this.datos.calidad = valor;
    this.persistir();
  }

  get silenciado(): boolean {
    return this.datos.silenciado;
  }

  set silenciado(valor: boolean) {
    this.datos.silenciado = valor;
    this.persistir();
  }
}
