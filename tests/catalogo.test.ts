import { describe, expect, it } from "vitest";
import {
  CATEGORIAS,
  CONFIG_PISTA,
  MODOS,
  RIVALES,
  categoriasParrillaMixta,
  obtenerCategoria,
  obtenerModo,
} from "../src/systems/Catalogo";
import { PruebaDerrape } from "../src/systems/Derrape";
import es from "../src/i18n/es.json";

describe("Catálogo", () => {
  it("incluye los quince vehículos del juego en el orden del menú", () => {
    const ids = CATEGORIAS.map((c) => c.id);
    expect(ids).toEqual([
      "lamborghini",
      "mustang",
      "mercedes",
      "skyline",
      "supra",
      "porsche",
      "bmw",
      "rx7",
      "viper",
      "f1",
      "nascar",
      "motogp",
      "vectra",
      "pulso",
      "cumbre",
    ]);
  });

  it("cada vehículo trae marca, modelo, año y tipo válidos", () => {
    for (const c of CATEGORIAS) {
      expect(c.marca.length).toBeGreaterThan(0);
      expect(c.modelo.length).toBeGreaterThan(0);
      expect(c.anio).toBeGreaterThanOrEqual(1990);
      expect(["auto", "moto"]).toContain(c.tipo);
    }
    expect(obtenerCategoria("motogp").tipo).toBe("moto");
    expect(obtenerCategoria("lamborghini").tipo).toBe("auto");
  });

  it("todas las categorías tienen estadísticas positivas y colores válidos", () => {
    for (const c of CATEGORIAS) {
      expect(c.nombre.length).toBeGreaterThan(0);
      expect(c.velocidadMax).toBeGreaterThan(50);
      expect(c.aceleracion).toBeGreaterThan(0);
      expect(c.frenada).toBeGreaterThan(0);
      expect(c.agarre).toBeGreaterThan(0);
      expect(c.giro).toBeGreaterThan(0);
      expect(c.nitroMultiplicador).toBeGreaterThan(1);
      expect(c.inclinacionMax).toBeGreaterThanOrEqual(0);
      expect(c.color).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(c.colorSecundario).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it("obtenerCategoria devuelve la categoría pedida o la primera por defecto", () => {
    expect(obtenerCategoria("motogp").id).toBe("motogp");
    expect(obtenerCategoria("f1").id).toBe("f1");
    expect(obtenerCategoria("inexistente").id).toBe(CATEGORIAS[0].id);
  });

  it("los modos carrera, derrape y mixto están configurados", () => {
    expect(MODOS.map((m) => m.id).sort()).toEqual(["carrera", "derrape", "mixto"]);
    const derrape = obtenerModo("derrape");
    expect(derrape.tiempoDerrape).toBeGreaterThanOrEqual(30);
    expect(derrape.rivales).toBe(0);
    const carrera = obtenerModo("carrera");
    expect(carrera.vueltas).toBeGreaterThanOrEqual(1);
    expect(carrera.rivales).toBeGreaterThanOrEqual(1);
    expect(obtenerModo("inexistente").id).toBe(MODOS[0].id);
  });

  it("la parrilla mixta alterna autos y motos sin repetir el vehículo del jugador", () => {
    for (const propia of CATEGORIAS) {
      const parrilla = categoriasParrillaMixta(propia, 5);
      expect(parrilla).toHaveLength(5);
      expect(parrilla.some((c) => c.id === propia.id)).toBe(false);
      // La parrilla completa (jugador + rivales) mezcla siempre autos y motos.
      const tipos = new Set([...parrilla, propia].map((c) => c.tipo));
      expect(tipos.has("moto")).toBe(true);
      expect(tipos.has("auto")).toBe(true);
      if (propia.tipo === "auto") {
        // Con auto propio, los rivales mezclan autos y motos y la moto abre en 2.ª posición.
        expect(parrilla.some((c) => c.tipo === "auto")).toBe(true);
        expect(parrilla.some((c) => c.tipo === "moto")).toBe(true);
        expect(parrilla[1].tipo).toBe("moto");
      } else {
        // Las demás motos también alternan en parrilla mixta.
        expect(parrilla[1].tipo).toBe("moto");
      }
    }
    // Es dinámica: cicla sin repetir la propia y sin duplicados mientras haya disponibles.
    const larga = categoriasParrillaMixta(obtenerCategoria("skyline"), 20);
    expect(larga).toHaveLength(20);
    expect(larga.some((c) => c.id === "skyline")).toBe(false);
    const primeros = larga.slice(0, CATEGORIAS.length - 1).map((c) => c.id);
    expect(new Set(primeros).size).toBe(CATEGORIAS.length - 1);
    expect(categoriasParrillaMixta(obtenerCategoria("f1"), 0)).toEqual([]);
  });

  it("la configuración de pista y rivales es coherente", () => {
    expect(CONFIG_PISTA.muestras).toBeGreaterThanOrEqual(60);
    expect(CONFIG_PISTA.ancho).toBeGreaterThan(8);
    expect(CONFIG_PISTA.vueltas).toBeGreaterThanOrEqual(1);
    expect(CONFIG_PISTA.rivales).toBeGreaterThanOrEqual(1);
    expect(CONFIG_PISTA.rivales).toBeLessThanOrEqual(RIVALES.nombres.length);
    const longitudes = [
      RIVALES.nombres.length,
      RIVALES.colores.length,
      RIVALES.secundarios.length,
      RIVALES.numeros.length,
      RIVALES.ritmo.length,
      RIVALES.aceleracionLateral.length,
    ];
    expect(new Set(longitudes).size).toBe(1);
    for (const ritmo of RIVALES.ritmo) {
      expect(ritmo).toBeGreaterThan(0.5);
      expect(ritmo).toBeLessThanOrEqual(1);
    }
  });
});

describe("Textos (i18n)", () => {
  it("contiene las claves de interfaz y de las cuatro categorías", () => {
    const claves = [
      "app.titulo",
      "menu.jugar",
      "menu.jugarCarrera",
      "menu.jugarDerrape",
      "menu.jugarMixto",
      "menu.mejorPuntos",
      "menu.calidad",
      "menu.sonido",
      "hud.vuelta",
      "hud.mejor",
      "hud.nitro",
      "hud.pausa",
      "hud.reanudar",
      "hud.reiniciar",
      "hud.menu",
      "hud.cuenta.3",
      "hud.cuenta.2",
      "hud.cuenta.1",
      "hud.cuenta.ya",
      "hud.vueltaRapida",
      "hud.record",
      "hud.ultimaVuelta",
      "hud.meta",
      "hud.fueraPista",
      "fin.titulo",
      "fin.posicion",
      "fin.mejorVuelta",
      "fin.record",
      "touch.izq",
      "touch.der",
      "touch.gas",
      "touch.freno",
      "touch.nitro",
      "touch.derrape",
      "touch.pausa",
      "stat.velocidad",
      "stat.aceleracion",
      "stat.agarre",
      "stat.giro",
    ];
    const tabla = es as Record<string, string>;
    for (const clave of claves) {
      expect(typeof tabla[clave]).toBe("string");
      expect(tabla[clave].length).toBeGreaterThan(0);
    }
    for (const c of CATEGORIAS) {
      expect(tabla[`cat.${c.id}.desc`]).toBeTruthy();
    }
    for (const m of MODOS) {
      expect(tabla[`modo.${m.id}.nombre`]).toBeTruthy();
      expect(tabla[`modo.${m.id}.desc`]).toBeTruthy();
    }
  });
});

describe("Modo derrape", () => {
  it("puntúa al derrapar con velocidad y sube el multiplicador", () => {
    const prueba = new PruebaDerrape({ duracionSeg: 90 });
    const eventos: string[] = [];
    for (let i = 0; i < 60 * 10; i++) {
      for (const evento of prueba.paso(1 / 60, { derrape: 0.7, velocidad: 42 })) {
        eventos.push(evento.tipo);
      }
    }
    expect(prueba.puntosTotales).toBeGreaterThan(0);
    expect(prueba.multiplicadorActual).toBeGreaterThan(1);
    expect(prueba.mejorMultiplicadorObtenido).toBeGreaterThan(1);
    expect(eventos).toContain("combo");
  });

  it("no puntúa parado ni con poco derrape", () => {
    const prueba = new PruebaDerrape({ duracionSeg: 90 });
    for (let i = 0; i < 120; i++) {
      prueba.paso(1 / 60, { derrape: 0.05, velocidad: 40 });
      prueba.paso(1 / 60, { derrape: 0.9, velocidad: 2 });
    }
    expect(prueba.puntosTotales).toBe(0);
    expect(prueba.multiplicadorActual).toBe(1);
  });

  it("rompe la cadena tras la ventana de gracia y conserva los puntos", () => {
    const prueba = new PruebaDerrape({ duracionSeg: 90 });
    for (let i = 0; i < 240; i++) prueba.paso(1 / 60, { derrape: 0.8, velocidad: 45 });
    const puntosAntes = prueba.puntosTotales;
    expect(prueba.multiplicadorActual).toBeGreaterThan(1);
    for (let i = 0; i < 120; i++) prueba.paso(1 / 60, { derrape: 0, velocidad: 20 });
    expect(prueba.multiplicadorActual).toBe(1);
    expect(prueba.puntosTotales).toBe(puntosAntes);
  });

  it("termina al agotarse el tiempo y detecta récord", () => {
    const prueba = new PruebaDerrape({ duracionSeg: 3, recordPrevio: 100 });
    let fin: { tipo: string; esRecord?: boolean } | null = null;
    for (let i = 0; i < 60 * 5 && !fin; i++) {
      for (const evento of prueba.paso(1 / 60, { derrape: 0.9, velocidad: 50 })) {
        if (evento.tipo === "fin") fin = evento;
      }
    }
    expect(prueba.terminada).toBe(true);
    expect(fin).not.toBeNull();
    expect(fin?.esRecord).toBe(true);
    expect(prueba.tiempoRestanteMs).toBe(0);
  });
});
