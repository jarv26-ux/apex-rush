/**
 * Entorno de reflejos para los materiales PBR: genera un mapa equirectangular
 * procedural (atardecer con sol y nubes) y lo usa como `scene.environmentTexture`.
 * Así la pintura metalizada y los cristales reflejan algo sin descargar HDR externos.
 */
import { EquiRectangularCubeTexture } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";

/** Pinta el cielo equirectangular en un lienzo y devuelve su data URL. */
function crearImagenEntorno(): string | null {
  if (typeof document === "undefined") return null;
  const lienzo = document.createElement("canvas");
  lienzo.width = 512;
  lienzo.height = 256;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return null;

  // Degradado vertical: cénit nocturno, banda cálida del horizonte y suelo oscuro.
  const cielo = ctx.createLinearGradient(0, 0, 0, 256);
  cielo.addColorStop(0, "#0a1330");
  cielo.addColorStop(0.34, "#37497f");
  cielo.addColorStop(0.48, "#c76a54");
  cielo.addColorStop(0.53, "#ffb271");
  cielo.addColorStop(0.58, "#3a3048");
  cielo.addColorStop(0.72, "#171a26");
  cielo.addColorStop(1, "#080a10");
  ctx.fillStyle = cielo;
  ctx.fillRect(0, 0, 512, 256);

  // Sol bajo con halo, situado en la mitad derecha del panorama.
  const sol = ctx.createRadialGradient(356, 128, 3, 356, 128, 62);
  sol.addColorStop(0, "rgba(255, 248, 214, 1)");
  sol.addColorStop(0.18, "rgba(255, 214, 140, 0.9)");
  sol.addColorStop(0.55, "rgba(255, 150, 82, 0.32)");
  sol.addColorStop(1, "rgba(255, 120, 60, 0)");
  ctx.fillStyle = sol;
  ctx.fillRect(0, 0, 512, 256);

  // Franjas de nubes alargadas para que el reflejo no sea un degradado liso.
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = "#f7d7bb";
  for (let i = 0; i < 9; i++) {
    const y = 62 + i * 7 + ((i * 37) % 11);
    const x = (i * 83) % 512;
    const ancho = 90 + ((i * 53) % 140);
    ctx.beginPath();
    ctx.ellipse(x, y, ancho * 0.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  return lienzo.toDataURL("image/png");
}

/**
 * Instala el entorno de reflejos en la escena. Llamar antes de crear materiales PBR.
 * Si el navegador no permite canvas (tests), no hace nada.
 */
export function crearEntornoReflejos(scene: Scene): void {
  const imagen = crearImagenEntorno();
  if (!imagen) return;
  const textura = new EquiRectangularCubeTexture(imagen, scene, 256, false, true);
  textura.name = "entornoReflejos";
  scene.environmentTexture = textura;
  // Intensidad alta: la pintura y los cristales PBR necesitan reflejos visibles.
  scene.environmentIntensity = 1.15;
}
