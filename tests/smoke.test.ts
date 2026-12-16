/**
 * Prueba de humo del proyecto base.
 * Verifica que la configuración técnica se puede importar y tiene los campos esperados.
 * (No carga Babylon.js para mantener el test rápido y sin WebGL.)
 */
import { describe, expect, it } from "vitest";
import config from "../src/data/config.json";

describe("configuración base", () => {
  it("define una calidad por defecto válida", () => {
    expect(["bajo", "medio", "alto"]).toContain(config.calidadPorDefecto);
  });

  it("define un objetivo de FPS razonable", () => {
    expect(config.fpsObjetivo).toBeGreaterThanOrEqual(30);
    expect(config.fpsObjetivo).toBeLessThanOrEqual(144);
  });

  it("incluye versión de guardado", () => {
    expect(config.guardado.version).toBeGreaterThanOrEqual(1);
  });
});
