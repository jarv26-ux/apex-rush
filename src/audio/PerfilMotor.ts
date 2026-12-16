/**
 * Perfiles de motor: mezclan los ajustes del vehículo (bloque `perfiles` de
 * audio.json) con la base común y calculan la ganancia de cada capa del banco.
 * Funciones puras, sin nodos de audio, para poder probarlas con Vitest.
 */
import type { CapaMotor, ConfigMotor, PerfilMotor } from "./ConfigAudio";

/** Valores ya resueltos (base × perfil) que usa el sintetizador del motor. */
export interface ValoresPerfil {
  frecuenciaBase: number;
  recorridoFrecuencia: number;
  filtroBase: number;
  filtroRecorrido: number;
  filtroCarga: number;
  rumor: number;
  turbo: number;
  sub: number;
  armonico: number;
}

/** Resuelve el perfil pedido; si el id no existe se usa la configuración base. */
export function resolverPerfil(cfg: ConfigMotor, perfilId: string): ValoresPerfil {
  const p: PerfilMotor = cfg.perfiles[perfilId] ?? {};
  const factor = (valor: number | undefined): number => valor ?? 1;
  const brillo = factor(p.brillo);
  return {
    frecuenciaBase: p.frecuenciaBase ?? cfg.frecuenciaBase,
    recorridoFrecuencia: p.recorridoFrecuencia ?? cfg.recorridoFrecuencia,
    filtroBase: cfg.filtro.base * brillo,
    filtroRecorrido: cfg.filtro.recorrido * brillo,
    filtroCarga: cfg.filtro.carga * brillo,
    rumor: factor(p.rumor),
    turbo: factor(p.turbo),
    sub: factor(p.sub),
    armonico: factor(p.armonico),
  };
}

/** Ganancia de una capa del banco de osciladores según su familia y el perfil activo. */
export function gananciaCapa(capa: CapaMotor, p: ValoresPerfil): number {
  if (capa.familia === "sub") return capa.ganancia * p.sub;
  if (capa.familia === "armonico") return capa.ganancia * p.armonico;
  return capa.ganancia;
}
