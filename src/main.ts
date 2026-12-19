/**
 * Punto de entrada del juego.
 * Crea el motor de Babylon.js, la escena de arranque y arranca el bucle de render.
 */
import { Game } from "./core/Game";

const contenedor = document.getElementById("app");
if (!contenedor) {
  throw new Error("No se encontró el contenedor #app en index.html");
}

try {
  const juego = new Game(contenedor);
  juego.start();
  if (import.meta.env.DEV) (window as unknown as {juego:Game}).juego=juego;
} catch (e) {
  console.error(e);
  contenedor.replaceChildren();
  const aviso = document.createElement("section");
  aviso.className="apex-error";
  aviso.setAttribute("role","alert");
  aviso.innerHTML="<h1>APEX RUSH</h1><p>No se pudo iniciar el motor 3D. Prueba con un navegador actualizado que tenga WebGL y aceleración gráfica activados.</p>";
  contenedor.append(aviso);
}
