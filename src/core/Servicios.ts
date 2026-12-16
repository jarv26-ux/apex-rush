/**
 * Servicios que el bucle de juego (Game) ofrece a las escenas: motor, guardado, audio, entrada
 * y las transiciones entre menú y carrera.
 */
import type { Engine } from "@babylonjs/core";
import type { AudioManager } from "../audio/AudioManager";
import type { Entrada } from "./Entrada";
import type { Guardado } from "./Guardado";

export interface ServiciosJuego {
  engine: Engine;
  guardado: Guardado;
  audio: AudioManager;
  entrada: Entrada;
  esMovil: boolean;
  /** Recuerda la categoría elegida en el menú sin salir de él. */
  alCambiarCategoria(categoriaId: string): void;
  /** Inicia o reinicia una partida con la categoría y el modo indicados. */
  iniciarCarrera(categoriaId: string, modoId?: string): void;
  /** Vuelve al menú principal. */
  volverAlMenu(): void;
}
