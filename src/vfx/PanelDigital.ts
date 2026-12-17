/**
 * PanelDigital: textura dinámica para los paneles de cabina (auto y moto).
 * Dibuja velocidad en km/h, barra de RPM segmentada y marca de nitro sobre un lienzo 2:1.
 */
import { DynamicTexture } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import { limitar } from "../core/Formato";
import { contextoTexto } from "../graphics/Texturas";

const ANCHO = 256;
const ALTO = 128;

export class PanelDigital {
  readonly textura: DynamicTexture;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(scene: Scene, nombre: string) {
    this.textura = new DynamicTexture(nombre, { width: ANCHO, height: ALTO }, scene, true);
    this.textura.hasAlpha = false;
    this.ctx = contextoTexto(this.textura);
    this.dibujar(0, false);
  }

  /** Redibuja el panel; `velocidadMs` admite signo (marcha atrás) y `nitro` tinta la barra. */
  dibujar(velocidadMs: number, nitro: boolean): void {
    const ctx = this.ctx;
    ctx.fillStyle = "#050a12";
    ctx.fillRect(0, 0, ANCHO, ALTO);
    ctx.strokeStyle = nitro ? "#ffb347" : "#2fd4f0";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, ANCHO - 8, ALTO - 8);

    const kmh = Math.max(0, Math.round(Math.abs(velocidadMs) * 3.6));
    ctx.fillStyle = nitro ? "#ffd27a" : "#7df9ff";
    ctx.font = "bold 68px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(kmh), 108, 54);
    ctx.font = "bold 18px monospace";
    ctx.fillStyle = "#8fb8d8";
    ctx.fillText("KM/H", 206, 72);

    // RPM estimadas a partir de la velocidad relativa + empuje extra del nitro.
    const rel = limitar(Math.abs(velocidadMs) / 82, 0, 1);
    const rpm = limitar(1800 + rel * 9600 + (nitro ? 1800 : 0), 0, 13000);
    const segmentos = 18;
    const activos = Math.round((rpm / 13000) * segmentos);
    for (let i = 0; i < segmentos; i++) {
      const x = 14 + i * 12.8;
      ctx.fillStyle =
        i >= activos
          ? "#122030"
          : i >= segmentos - 4
            ? "#ff4d4d"
            : i >= segmentos - 8
              ? "#ffd24d"
              : "#3ff0c0";
      ctx.fillRect(x, 98, 9.5, 16);
    }
    ctx.fillStyle = "#8fb8d8";
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "left";
    ctx.fillText(`${Math.round(rpm / 100) / 10}k RPM`, 14, 90);
    this.textura.update();
  }

  dispose(): void {
    this.textura.dispose();
  }
}
