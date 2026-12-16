import { describe, expect, it } from "vitest";
import {
  crearAleatorio,
  diferenciaAngular,
  formatearPuesto,
  formatearTiempo,
  formatearVelocidad,
  interpolar,
  interpolarAngulo,
  limitar,
} from "../src/core/Formato";

describe("Formato", () => {
  it("formatea tiempos como mm:ss.cc", () => {
    expect(formatearTiempo(0)).toBe("00:00.00");
    expect(formatearTiempo(12345)).toBe("00:12.34");
    expect(formatearTiempo(67350)).toBe("01:07.35");
    expect(formatearTiempo(600000)).toBe("10:00.00");
  });

  it("devuelve guiones para tiempos inválidos", () => {
    expect(formatearTiempo(-1)).toBe("--:--.--");
    expect(formatearTiempo(Number.NaN)).toBe("--:--.--");
    expect(formatearTiempo(Number.POSITIVE_INFINITY)).toBe("--:--.--");
  });

  it("formatea velocidad en km/h y puestos ordinales", () => {
    expect(formatearVelocidad(0)).toBe("0");
    expect(formatearVelocidad(27.78)).toBe("100");
    expect(formatearVelocidad(-10)).toBe("36");
    expect(formatearPuesto(1)).toBe("1º");
    expect(formatearPuesto(6)).toBe("6º");
    expect(formatearPuesto(0)).toBe("1º");
  });

  it("limita e interpola valores", () => {
    expect(limitar(5, 0, 3)).toBe(3);
    expect(limitar(-2, 0, 3)).toBe(0);
    expect(limitar(1.5, 0, 3)).toBe(1.5);
    expect(interpolar(10, 20, 0.5)).toBe(15);
    expect(interpolar(10, 20, 2)).toBe(20);
    expect(interpolar(10, 20, -1)).toBe(10);
  });

  it("calcula diferencias angulares por el camino más corto", () => {
    const dosPi = Math.PI * 2;
    expect(diferenciaAngular(0.2, 0.1)).toBeCloseTo(0.1, 9);
    expect(diferenciaAngular(0.1, dosPi - 0.1)).toBeCloseTo(0.2, 9);
    expect(diferenciaAngular(dosPi - 0.1, 0.1)).toBeCloseTo(-0.2, 9);
    const medio = interpolarAngulo(dosPi - 0.2, 0.2, 0.5);
    expect(Math.abs(diferenciaAngular(medio, 0))).toBeLessThan(1e-9);
  });

  it("genera números pseudoaleatorios deterministas en [0, 1)", () => {
    const a = crearAleatorio(123);
    const b = crearAleatorio(123);
    const c = crearAleatorio(456);
    const secuenciaA = Array.from({ length: 8 }, () => a());
    const secuenciaB = Array.from({ length: 8 }, () => b());
    const secuenciaC = Array.from({ length: 8 }, () => c());
    expect(secuenciaA).toEqual(secuenciaB);
    expect(secuenciaA).not.toEqual(secuenciaC);
    for (const valor of secuenciaA) {
      expect(valor).toBeGreaterThanOrEqual(0);
      expect(valor).toBeLessThan(1);
    }
  });
});
