import { describe, expect, it } from "vitest";
import { limitar } from "../src/core/Formato";
import type { EventoCarrera, ResultadoCarrera } from "../src/systems/Carrera";
import { Carrera } from "../src/systems/Carrera";
import { CONFIG_PISTA, obtenerCategoria } from "../src/systems/Catalogo";
import { entradaNeutra } from "../src/systems/FisicaAuto";
import type { EntradaConduccion } from "../src/systems/FisicaAuto";
import { Pista } from "../src/systems/Pista";

const DT = 1 / 60;

function crearCarrera(recordPrevioMs: number | null = null, vueltas = CONFIG_PISTA.vueltas): Carrera {
  return new Carrera({
    pista: new Pista(CONFIG_PISTA),
    categoria: obtenerCategoria("hipercar"),
    vueltas,
    rivales: CONFIG_PISTA.rivales,
    separacionSalida: CONFIG_PISTA.separacionSalida,
    recordPrevioMs,
  });
}

/** Piloto de prueba: persigue un punto de la línea central por delante y acelera siempre. */
function pilotoAutomatico(carrera: Carrera): EntradaConduccion {
  const e = carrera.estadoJugador;
  const adelanto = 9 + Math.abs(e.velocidad) * 0.32;
  const objetivo = carrera.pista.posicionEn(carrera.distancia + adelanto);
  let dif = Math.atan2(objetivo.x - e.x, objetivo.z - e.z) - e.yaw;
  dif = Math.atan2(Math.sin(dif), Math.cos(dif));
  return { ...entradaNeutra(), acelerar: 1, girar: limitar(dif * 2.4, -1, 1) };
}

describe("Carrera", () => {
  it("coloca al jugador último en la parrilla y a los rivales por delante", () => {
    const c = crearCarrera();
    expect(c.fase).toBe("cuenta");
    expect(c.rivales).toHaveLength(CONFIG_PISTA.rivales);
    expect(c.posicion).toBe(CONFIG_PISTA.rivales + 1);
    const maxRival = Math.max(...c.rivales.map((r) => r.estado.progreso));
    expect(c.distancia).toBeLessThan(maxRival);
    expect(c.vueltaActual).toBe(1);
    expect(c.mejorVueltaMs).toBeNull();
    expect(c.resultado().total).toBe(CONFIG_PISTA.rivales + 1);
  });

  it("hace la cuenta atrás 3, 2, 1, ya sin mover los coches", () => {
    const c = crearCarrera();
    const eventos: EventoCarrera[] = [];
    const xInicial = c.estadoJugador.x;
    const zInicial = c.estadoJugador.z;
    let pasos = 0;
    while (c.fase === "cuenta" && pasos < 60 * 5) {
      eventos.push(...c.paso(DT, entradaNeutra()));
      pasos++;
    }
    const cuentas = eventos.filter((ev) => ev.tipo === "cuenta").map((ev) => (ev.tipo === "cuenta" ? ev.valor : null));
    expect(cuentas).toEqual([3, 2, 1, "ya"]);
    expect(c.fase).toBe("corriendo");
    expect(pasos).toBeGreaterThanOrEqual(179);
    expect(pasos).toBeLessThanOrEqual(181);
    expect(c.estadoJugador.x).toBe(xInicial);
    expect(c.estadoJugador.z).toBe(zInicial);
    expect(c.tiempoTotalMs).toBe(0);
  });

  it("completa tres vueltas con piloto automático y emite vueltas, última vuelta y meta", () => {
    const c = crearCarrera(null);
    // Saltar la cuenta atrás.
    while (c.fase === "cuenta") c.paso(DT, entradaNeutra());

    const eventos: EventoCarrera[] = [];
    let pasos = 0;
    const maxPasos = 60 * 240;
    while (c.fase === "corriendo" && pasos < maxPasos) {
      eventos.push(...c.paso(DT, pilotoAutomatico(c)));
      pasos++;
    }

    expect(pasos).toBeLessThan(maxPasos);
    expect(c.fase).toBe("terminada");

    const vueltas = eventos.filter((ev) => ev.tipo === "vuelta");
    expect(vueltas).toHaveLength(2);
    const meta = eventos.filter((ev) => ev.tipo === "meta");
    expect(meta).toHaveLength(1);
    const ultimas = eventos.filter((ev) => ev.tipo === "ultimaVuelta");
    expect(ultimas).toHaveLength(1);
    // La última vuelta se anuncia justo después de completar la penúltima (2ª de 3).
    const indicesVuelta = eventos.map((ev, i) => (ev.tipo === "vuelta" ? i : -1)).filter((i) => i >= 0);
    expect(indicesVuelta).toHaveLength(2);
    expect(eventos[indicesVuelta[1] + 1].tipo).toBe("ultimaVuelta");
    expect(vueltas[0].tipo === "vuelta" ? vueltas[0].numero : 0).toBe(1);
    expect(vueltas[1].tipo === "vuelta" ? vueltas[1].numero : 0).toBe(2);

    const primera = vueltas[0];
    if (primera.tipo !== "vuelta") throw new Error("evento inesperado");
    expect(primera.numero).toBe(1);
    expect(primera.tiempoMs).toBeGreaterThan(5000);
    expect(primera.esMejor).toBe(true);
    expect(primera.esRecord).toBe(true); // sin récord previo
    expect(c.mejorVueltaMs).not.toBeNull();
    expect(c.tiempoTotalMs).toBeGreaterThan(3 * primera.tiempoMs * 0.6);

    const fin = meta[0];
    if (fin.tipo !== "meta") throw new Error("evento inesperado");
    const resultado: ResultadoCarrera = fin.resultado;
    expect(resultado.total).toBe(CONFIG_PISTA.rivales + 1);
    expect(resultado.posicion).toBeGreaterThanOrEqual(1);
    expect(resultado.posicion).toBeLessThanOrEqual(resultado.total);
    expect(resultado.mejorVueltaMs).toBe(c.mejorVueltaMs);
    expect(resultado.mejorVueltaMs ?? 0).toBeGreaterThan(0);
    expect(resultado.mejorVueltaMs ?? 0).toBeLessThanOrEqual(primera.tiempoMs);
    expect(resultado.tiempoTotalMs).toBeGreaterThan(primera.tiempoMs * 2);
    // Los rivales también han avanzado varias vueltas.
    for (const rival of c.rivales) {
      expect(rival.estado.progreso).toBeGreaterThan(c.pista.longitud * 1.5);
    }

    // Tras la meta la carrera ya no avanza ni emite más eventos.
    const congelado = c.tiempoTotalMs;
    expect(c.paso(DT, pilotoAutomatico(c))).toEqual([]);
    expect(c.tiempoTotalMs).toBe(congelado);
  });

  it("marca esRecord según el récord previo", () => {
    const conRecord = crearCarrera(1); // récord inalcanzable
    while (conRecord.fase === "cuenta") conRecord.paso(DT, entradaNeutra());
    const eventos: EventoCarrera[] = [];
    while (conRecord.fase === "corriendo" && eventos.filter((e) => e.tipo === "vuelta").length < 1) {
      eventos.push(...conRecord.paso(DT, pilotoAutomatico(conRecord)));
    }
    const primera = eventos.find((e) => e.tipo === "vuelta");
    expect(primera?.tipo).toBe("vuelta");
    if (primera?.tipo === "vuelta") {
      expect(primera.esMejor).toBe(true);
      expect(primera.esRecord).toBe(false);
    }
  });

  it("al terminar devuelve resultado estable con la clasificación final", () => {
    const c = crearCarrera(null, 1); // una sola vuelta: la primera completa es la meta
    while (c.fase === "cuenta") c.paso(DT, entradaNeutra());
    const eventos: EventoCarrera[] = [];
    let pasos = 0;
    while (c.fase === "corriendo" && pasos < 60 * 120) {
      eventos.push(...c.paso(DT, pilotoAutomatico(c)));
      pasos++;
    }
    expect(c.fase).toBe("terminada");
    expect(eventos.some((e) => e.tipo === "vuelta")).toBe(false);
    const meta = eventos.find((e) => e.tipo === "meta");
    expect(meta?.tipo).toBe("meta");
    if (meta?.tipo === "meta") {
      expect(meta.resultado.posicion).toBeGreaterThanOrEqual(1);
      expect(meta.resultado.posicion).toBeLessThanOrEqual(CONFIG_PISTA.rivales + 1);
      expect(meta.resultado.mejorVueltaMs).toBe(c.mejorVueltaMs);
    }
    expect(c.resultado()).toEqual(meta?.tipo === "meta" ? meta.resultado : null);
  });
});
