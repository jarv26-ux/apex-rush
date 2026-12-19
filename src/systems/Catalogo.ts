/**
 * Catálogo de datos ajustables del juego (categorías y circuito).
 * Única puerta de entrada a los JSON de src/data para el resto del código.
 */
import audioJson from "../data/audio.json";
import categoriasJson from "../data/categorias.json";
import libreasJson from "../data/libreas.json";
import modosJson from "../data/modos.json";
import pistaJson from "../data/pista.json";
import rivalesJson from "../data/rivales.json";
import type { ConfigAudio } from "../audio/ConfigAudio";
import type { EstadisticasVehiculo } from "./FisicaAuto";

export type TipoVehiculo = "auto" | "moto";

export interface Categoria extends EstadisticasVehiculo {
  id: string;
  nombre: string;
  marca: string;
  modelo: string;
  anio: number;
  tipo: TipoVehiculo;
  color: string;
  colorSecundario: string;
  inclinacionMax: number;
}

export interface Modo {
  id: string;
  nombre: string;
  descripcion: string;
  vueltas: number;
  rivales: number;
  /** Duración de la prueba de derrape en segundos (0 en los demás modos). */
  tiempoDerrape: number;
}

export interface LobuloPista {
  amplitud: number;
  frecuencia: number;
  fase: number;
}

export interface ConfigPista {
  radioBase: number;
  lobulos: LobuloPista[];
  muestras: number;
  ancho: number;
  vueltas: number;
  rivales: number;
  margenLateral: number;
  separacionSalida: number;
  escalaFondo: number;
}

export const CATEGORIAS: Categoria[] = categoriasJson.categorias as Categoria[];
export const CONFIG_PISTA: ConfigPista = pistaJson;

/** Parámetros de audio (buses, motor, derrape y recetas de SFX) validados por tests. */
export const AUDIO: ConfigAudio = audioJson as ConfigAudio;

export interface ConfigRivales {
  nombres: string[];
  colores: string[];
  secundarios: string[];
  numeros: string[];
  ritmo: number[];
  aceleracionLateral: number[];
}

/** Plantilla de los rivales: nombres, colores, ritmo y agarre en curva. */
export const RIVALES: ConfigRivales = rivalesJson;

export interface ConfigLibreas {
  /** Patrocinadores genéricos/alusivos (sin logotipos registrados). */
  patrocinadores: string[];
  /** Etiquetas alusivas a cada modelo (marca, motor, país...) por categoría. */
  porCategoria: Record<string, string[]>;
}

/** Textos de librea: patrocinadores y etiquetas alusivas por categoría. */
export const LIBREAS: ConfigLibreas = libreasJson;

/** Devuelve la categoría pedida o la primera si el id no existe. */
export function obtenerCategoria(id: string): Categoria {
  return CATEGORIAS.find((c) => c.id === id) ?? CATEGORIAS[0];
}

/** Modos disponibles: carrera clásica, prueba de derrape y parrilla mixta. */
export const MODOS: Modo[] = modosJson.modos;

/** Devuelve el modo pedido o el primero si el id no existe. */
export function obtenerModo(id: string): Modo {
  return MODOS.find((m) => m.id === id) ?? MODOS[0];
}

/**
 * Parrilla mixta dinámica: excluye la categoría del jugador y alterna autos y
 * motos disponibles (si el jugador lleva auto, la primera moto entra en la 2.ª
 * posición; si se acaban las motos, siguen los autos). Cicla si faltan rivales.
 */
export function categoriasParrillaMixta(propia: Categoria, cantidad: number): Categoria[] {
  const disponibles = CATEGORIAS.filter((c) => c.id !== propia.id);
  const autos = disponibles.filter((c) => c.tipo === "auto");
  const motos = disponibles.filter((c) => c.tipo === "moto");
  const orden: Categoria[] = [];
  let iAuto = 0;
  let iMoto = 0;
  while (iAuto < autos.length || iMoto < motos.length) {
    if (iAuto < autos.length) orden.push(autos[iAuto++]);
    if (iMoto < motos.length) orden.push(motos[iMoto++]);
  }
  const total = Math.max(0, Math.floor(cantidad));
  if (orden.length === 0) return [];
  const resultado: Categoria[] = [];
  for (let i = 0; i < total; i++) {
    resultado.push(orden[i % orden.length]);
  }
  return resultado;
}

