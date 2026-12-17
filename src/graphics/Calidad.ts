/**
 * Calidad gráfica: aplica el DefaultRenderingPipeline de Babylon según el preset.
 * - bajo: sin post-proceso (móvil modesto o preset manual).
 * - medio: FXAA + bloom + tone mapping (aspecto vivo tipo arcade).
 * - alto: añade aberración cromática, grano, sharpen y más intensidad de bloom.
 */
import { DefaultRenderingPipeline, ImageProcessingConfiguration } from "@babylonjs/core";
import type { Camera, Scene } from "@babylonjs/core";

export type Calidad = "bajo" | "medio" | "alto";
export const CALIDADES: Calidad[] = ["bajo", "medio", "alto"];

/** Siguiente preset en el ciclo bajo → medio → alto → bajo. */
export function siguienteCalidad(actual: Calidad): Calidad {
  const i = CALIDADES.indexOf(actual);
  return CALIDADES[(i + 1) % CALIDADES.length];
}

/** Devuelve la calidad por defecto según el dispositivo. */
export function calidadPorDefecto(esMovil: boolean): Calidad {
  return esMovil ? "bajo" : "medio";
}

/**
 * Crea (o no) el pipeline de post-proceso para la cámara o cámaras indicadas.
 * Devuelve null en calidad baja.
 */
export function aplicarCalidad(
  scene: Scene,
  camara: Camera | Camera[],
  calidad: Calidad,
): DefaultRenderingPipeline | null {
  if (calidad === "bajo") return null;
  const camaras = Array.isArray(camara) ? camara : [camara];

  const pipeline = new DefaultRenderingPipeline("pipeline", false, scene, camaras);
  pipeline.fxaaEnabled = true;
  // MSAA del pipeline: FXAA ya suaviza en medio/bajo coste; en alto se suma 4x MSAA.
  // En presets medios se deja en 1 muestra para no bajar de 60 FPS en GPU integrada.
  pipeline.samples = calidad === "alto" ? 4 : 1;

  pipeline.bloomEnabled = true;
  pipeline.bloomThreshold = calidad === "alto" ? 0.72 : 0.8;
  pipeline.bloomWeight = calidad === "alto" ? 0.34 : 0.24;
  pipeline.bloomKernel = calidad === "alto" ? 64 : 48;
  pipeline.bloomScale = 0.5;

  pipeline.imageProcessingEnabled = true;
  pipeline.imageProcessing.toneMappingEnabled = true;
  pipeline.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  pipeline.imageProcessing.exposure = calidad === "alto" ? 1.25 : 1.15;
  pipeline.imageProcessing.contrast = calidad === "alto" ? 1.28 : 1.2;

  if (calidad === "alto") {
    pipeline.chromaticAberrationEnabled = true;
    pipeline.chromaticAberration.aberrationAmount = 14;
    pipeline.chromaticAberration.radialIntensity = 0.55;
    pipeline.grainEnabled = true;
    pipeline.grain.intensity = 5;
    pipeline.grain.animated = true;
    pipeline.sharpenEnabled = true;
    pipeline.sharpen.edgeAmount = 0.22;
    pipeline.sharpen.colorAmount = 1;
  }
  return pipeline;
}
