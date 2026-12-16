import { describe, expect, it } from "vitest";
import { CONFIG_PISTA } from "../src/systems/Catalogo";
import { Pista } from "../src/systems/Pista";

const pista = new Pista(CONFIG_PISTA);

/** Distancia circular en metros entre dos progresos. */
function distanciaCircular(a: number, b: number): number {
  const d = Math.abs(a - b) % pista.longitud;
  return Math.min(d, pista.longitud - d);
}

describe("Pista", () => {
  it("genera un circuito cerrado con tangentes unitarias", () => {
    expect(pista.puntos).toHaveLength(CONFIG_PISTA.muestras);
    expect(pista.longitud).toBeGreaterThan(900);
    expect(pista.longitud).toBeLessThan(1500);
    expect(pista.ancho).toBe(CONFIG_PISTA.ancho);

    const fin = pista.posicionEn(pista.longitud - 0.01);
    const inicio = pista.posicionEn(0);
    expect(Math.hypot(fin.x - inicio.x, fin.z - inicio.z)).toBeLessThan(0.2);

    for (const p of pista.puntos) {
      expect(Math.hypot(p.tx, p.tz)).toBeCloseTo(1, 5);
      expect(Math.hypot(p.rx, p.rz)).toBeCloseTo(1, 5);
      expect(p.tx * p.rx + p.tz * p.rz).toBeCloseTo(0, 5);
    }
  });

  it("tiene curvas de radio variado (trazado no circular)", () => {
    let kMin = Number.POSITIVE_INFINITY;
    let kMax = 0;
    let radioMax = 0;
    for (let s = 0; s < pista.longitud; s += 4) {
      const k = Math.abs(pista.curvaturaEn(s));
      kMin = Math.min(kMin, k);
      kMax = Math.max(kMax, k);
    }
    for (const p of pista.puntos) radioMax = Math.max(radioMax, Math.hypot(p.x, p.z));
    expect(kMax).toBeGreaterThan(kMin * 1.5);
    expect(1 / kMax).toBeGreaterThan(15); // ninguna curva es imposible
    expect(radioMax).toBeGreaterThan(190);
  });

  it("normaliza el progreso con vueltas negativas o múltiples", () => {
    expect(pista.normalizarProgreso(0)).toBe(0);
    expect(pista.normalizarProgreso(-5)).toBeCloseTo(pista.longitud - 5, 6);
    expect(pista.normalizarProgreso(pista.longitud * 2 + 7)).toBeCloseTo(7, 6);
    expect(pista.normalizarProgreso(pista.longitud)).toBeCloseTo(0, 6);
  });

  it("interpola posición, rumbo y curvatura de forma coherente", () => {
    const a = pista.posicionEn(100);
    const b = pista.posicionEn(100 + pista.longitud);
    expect(b.x).toBeCloseTo(a.x, 6);
    expect(b.z).toBeCloseTo(a.z, 6);
    expect(b.yaw).toBeCloseTo(a.yaw, 6);
    expect(a.tx).toBeCloseTo(Math.sin(a.yaw), 8);
    expect(a.tz).toBeCloseTo(Math.cos(a.yaw), 8);
    expect(a.rx).toBeCloseTo(Math.cos(a.yaw), 8);
    expect(a.rz).toBeCloseTo(-Math.sin(a.yaw), 8);

    const medio = pista.posicionEn(pista.longitud / 2);
    expect(Number.isFinite(medio.x)).toBe(true);
    expect(Number.isFinite(medio.z)).toBe(true);
    expect(pista.curvaturaEn(pista.longitud / 2)).toBe(medio.curvatura);
  });

  it("localiza el punto más cercano con el signo lateral correcto", () => {
    const p = pista.posicionEn(300);
    const derecha = pista.masCercano(p.x + p.rx * 3, p.z + p.rz * 3);
    expect(derecha.lateral).toBeGreaterThan(0);
    expect(Math.abs(derecha.lateral - 3)).toBeLessThan(0.6);
    expect(distanciaCircular(derecha.progreso, 300)).toBeLessThan(8);

    const izquierda = pista.masCercano(p.x - p.rx * 3, p.z - p.rz * 3);
    expect(izquierda.lateral).toBeLessThan(0);
    expect(Math.abs(izquierda.lateral + 3)).toBeLessThan(0.6);

    const enCentro = pista.masCercano(p.x, p.z);
    expect(Math.abs(enCentro.lateral)).toBeLessThan(0.01);

    // Búsqueda con índice previo (ventana local) alrededor del inicio.
    const p0 = pista.posicionEn(0);
    const local = pista.masCercano(p0.x + p0.rx * 2, p0.z + p0.rz * 2, 0);
    expect(local.lateral).toBeGreaterThan(1.5);
    expect(local.indice).toBeGreaterThanOrEqual(0);
    expect(local.indice).toBeLessThan(pista.puntos.length);
  });

  it("el progreso avanza de forma monótona a lo largo de la línea central", () => {
    let previo = -1;
    for (let i = 0; i < pista.puntos.length; i++) {
      const ub = pista.masCercano(pista.puntos[i].x, pista.puntos[i].z);
      expect(ub.progreso).toBeGreaterThanOrEqual(previo - 1e-6);
      previo = ub.progreso;
    }
  });
});
