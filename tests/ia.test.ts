import { describe, expect, it } from "vitest";
import { CONFIG_PISTA, obtenerCategoria } from "../src/systems/Catalogo";
import {
  calcularBandaElastica,
  crearEstadoIA,
  pasoIA,
  posicionIA,
  velocidadObjetivoIA,
} from "../src/systems/IA";
import { Pista } from "../src/systems/Pista";

const pista = new Pista(CONFIG_PISTA);
const stats = obtenerCategoria("f1");
const params = { ritmo: 0.9, aceleracionLateral: 22 };

describe("IA", () => {
  it("modula la velocidad objetivo según las curvas que vienen", () => {
    let maxObjetivo = 0;
    let minObjetivo = Number.POSITIVE_INFINITY;
    for (let s = 0; s < pista.longitud; s += 5) {
      const v = velocidadObjetivoIA(crearEstadoIA(s, 0), pista, stats, params);
      maxObjetivo = Math.max(maxObjetivo, v);
      minObjetivo = Math.min(minObjetivo, v);
    }
    const punta = stats.velocidadMax * params.ritmo;
    expect(maxObjetivo).toBeLessThanOrEqual(punta + 1e-6);
    expect(maxObjetivo).toBeGreaterThan(punta * 0.55);
    expect(minObjetivo).toBeLessThan(maxObjetivo * 0.8);
    expect(minObjetivo).toBeGreaterThanOrEqual(12);
  });

  it("la banda elástica aprieta al que va detrás y afloja al que va delante", () => {
    expect(calcularBandaElastica(100, 100)).toBe(1);
    expect(calcularBandaElastica(100, -40)).toBeCloseTo(1.07, 6); // rival 140 m por detrás: aprieta al máximo
    expect(calcularBandaElastica(100, 60)).toBeCloseTo(1.02, 6); // 40 m por detrás: aprieta de forma proporcional
    expect(calcularBandaElastica(100, 240)).toBeCloseTo(0.94, 6); // rival 140 m por delante: afloja al máximo
    expect(calcularBandaElastica(100, 5000)).toBeCloseTo(0.94, 6);
    expect(calcularBandaElastica(100, -5000)).toBeCloseTo(1.07, 6);
  });

  it("avanza, acelera y frena según su velocidad objetivo", () => {
    const e = crearEstadoIA(0, 2);
    const inicial = e.progreso;
    for (let i = 0; i < 300; i++) pasoIA(e, 1 / 60, pista, stats, params);
    expect(e.progreso).toBeGreaterThan(inicial + 30);
    expect(e.velocidad).toBeGreaterThan(10);
    expect(e.lateral).toBeGreaterThanOrEqual(2 - 1e-6); // ya está en su carril
    expect(e.lateral).toBeLessThanOrEqual(2 + 1e-6);

    // Con la banda al 1.07 puede alcanzar algo más de velocidad que con 0.94.
    const rapido = crearEstadoIA(0, 0);
    const lento = crearEstadoIA(0, 0);
    lento.velocidad = 60;
    for (let i = 0; i < 600; i++) {
      pasoIA(rapido, 1 / 60, pista, stats, params, 1.07);
      pasoIA(lento, 1 / 60, pista, stats, params, 0.94);
    }
    expect(rapido.velocidad).toBeGreaterThanOrEqual(lento.velocidad - 1e-6);
  });

  it("cambia de carril suavemente y respeta el desplazamiento lateral", () => {
    const e = crearEstadoIA(50, -3);
    e.carril = 4;
    pasoIA(e, 0.05, pista, stats, params);
    expect(e.lateral).toBeGreaterThan(-3);
    expect(e.lateral).toBeLessThan(4);
    expect(e.lateral - -3).toBeLessThanOrEqual(2.4 * 0.05 + 1e-9);
  });

  it("posicionIA coloca al rival sobre la pista en su carril", () => {
    const e = crearEstadoIA(320, 3);
    const pos = posicionIA(e, pista);
    const base = pista.posicionEn(320);
    expect(pos.x).toBeCloseTo(base.x + base.rx * 3, 9);
    expect(pos.z).toBeCloseTo(base.z + base.rz * 3, 9);
    expect(pos.yaw).toBeCloseTo(base.yaw, 9);
    expect(pos.velocidad).toBe(e.velocidad);
  });
});
