/**
 * Punto de entrada del juego.
 * Crea el motor de Babylon.js, la escena de arranque y arranca el bucle de render.
 */
import { Game } from "./core/Game";

const contenedor = document.getElementById("app");
if (!contenedor) {
  throw new Error("No se encontró el contenedor #app en index.html");
}

const juego = new Game(contenedor);
juego.start();

// Expuesto en desarrollo para depurar desde la consola del navegador.
if (import.meta.env.DEV) {
  (window as unknown as { juego: Game }).juego = juego;
}
