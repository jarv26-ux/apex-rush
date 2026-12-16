import { describe, expect, it } from "vitest";
import { Guardado } from "../src/core/Guardado";

describe("Guardado", () => {
  it("arranca con valores por defecto sin almacenamiento disponible", () => {
    const g = new Guardado("clave-test", 1);
    expect(g.obtenerMejorVuelta("f1")).toBeNull();
    expect(g.calidad).toBeNull();
    expect(g.silenciado).toBe(false);
  });

  it("registra la mejor vuelta por categoría y solo mejora con tiempos menores", () => {
    const g = new Guardado("clave-test", 1);
    expect(g.guardarMejorVuelta("f1", 70000)).toBe(true);
    expect(g.obtenerMejorVuelta("f1")).toBe(70000);
    expect(g.guardarMejorVuelta("f1", 75000)).toBe(false);
    expect(g.guardarMejorVuelta("f1", 70000)).toBe(false);
    expect(g.obtenerMejorVuelta("f1")).toBe(70000);
    expect(g.guardarMejorVuelta("f1", 65000)).toBe(true);
    expect(g.obtenerMejorVuelta("f1")).toBe(65000);
    // Otras categorías son independientes.
    expect(g.obtenerMejorVuelta("nascar")).toBeNull();
    expect(g.guardarMejorVuelta("nascar", 80000)).toBe(true);
    expect(g.obtenerMejorVuelta("nascar")).toBe(80000);
  });

  it("ignora tiempos inválidos", () => {
    const g = new Guardado("clave-test", 1);
    expect(g.guardarMejorVuelta("f1", 0)).toBe(false);
    expect(g.guardarMejorVuelta("f1", -100)).toBe(false);
    expect(g.guardarMejorVuelta("f1", Number.NaN)).toBe(false);
    expect(g.guardarMejorVuelta("f1", Number.POSITIVE_INFINITY)).toBe(false);
    expect(g.obtenerMejorVuelta("f1")).toBeNull();
  });

  it("guarda calidad y silencio", () => {
    const g = new Guardado("clave-test", 1);
    g.calidad = "alto";
    g.silenciado = true;
    expect(g.calidad).toBe("alto");
    expect(g.silenciado).toBe(true);
    g.calidad = null;
    expect(g.calidad).toBeNull();
    g.silenciado = false;
    expect(g.silenciado).toBe(false);
  });
});
