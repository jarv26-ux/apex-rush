import { describe, expect, it } from "vitest";
import { limitar } from "../src/core/Formato";
import type { EventoCarrera, ResultadoCarrera } from "../src/systems/Carrera";
import { Carrera } from "../src/systems/Carrera";
import { CONFIG_PISTA, obtenerCategoria } from "../src/systems/Catalogo";
import { entradaNeutra } from "../src/systems/FisicaAuto";
import type { EntradaConduccion } from "../src/systems/FisicaAuto";
import { posicionIA } from "../src/systems/IA";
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

  it("choque contra el muro: emite evento con punto de impacto, pierde velocidad y rebota", () => {
    const c = crearCarrera();
    while (c.fase === "cuenta") c.paso(DT, entradaNeutra());
    const e = c.estadoJugador;
    const p = c.pista.posicionEn(60);
    const ub = c.pista.masCercano(p.x, p.z);
    const limite = c.pista.ancho / 2 + c.pista.config.margenLateral;
    const dist = limite + 0.12;
    e.x = ub.punto.x + ub.punto.rx * dist;
    e.z = ub.punto.z + ub.punto.rz * dist;
    e.yaw = p.yaw;
    e.vx = ub.punto.rx * 20 + Math.sin(p.yaw) * 24;
    e.vz = ub.punto.rz * 20 + Math.cos(p.yaw) * 24;
    e.velocidad = e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw);
    const velAntes = Math.hypot(e.vx, e.vz);

    const eventos = c.paso(DT, entradaNeutra());
    const choque = eventos.find((ev) => ev.tipo === "choque");
    expect(choque).toBeDefined();
    if (choque && choque.tipo === "choque") {
      expect(choque.fuerza).toBeGreaterThan(0.15);
      expect(choque.caidaMoto).toBe(false); // es un auto: no hay caída
      expect(Math.hypot(choque.x - p.x, choque.z - p.z)).toBeLessThan(limite + 4);
    }
    const velDespues = Math.hypot(e.vx, e.vz);
    expect(velDespues).toBeLessThan(velAntes);
    // Rebote: la velocidad lateral resultante apunta hacia el interior de la pista.
    const lateralDespues = e.vx * ub.punto.rx + e.vz * ub.punto.rz;
    expect(lateralDespues).toBeLessThan(0);
  });

  it("choque frontal con un rival emite evento, rebota y frena a ambos", () => {
    const c = crearCarrera();
    const control = crearCarrera(); // misma carrera sin colisión para comparar la velocidad del rival
    while (c.fase === "cuenta") c.paso(DT, entradaNeutra());
    while (control.fase === "cuenta") control.paso(DT, entradaNeutra());
    const e = c.estadoJugador;
    const rival = c.rivales[0];
    const rivalControl = control.rivales[0];
    // Colocar al jugador justo detrás del rival, cerrando a más velocidad.
    for (const r of [rival, rivalControl]) {
      r.estado.progreso = Math.max(r.estado.progreso, 260);
      r.estado.velocidad = 20;
    }
    const p = posicionIA(rival.estado, c.pista);
    e.x = p.x - Math.sin(p.yaw) * 1.6;
    e.z = p.z - Math.cos(p.yaw) * 1.6;
    e.yaw = p.yaw;
    e.vx = Math.sin(p.yaw) * 34;
    e.vz = Math.cos(p.yaw) * 34;
    e.velocidad = 34;
    control.paso(DT, entradaNeutra());

    const eventos = c.paso(DT, entradaNeutra());
    const choque = eventos.find((ev) => ev.tipo === "choque");
    expect(choque).toBeDefined();
    if (choque && choque.tipo === "choque") {
      expect(choque.fuerza).toBeGreaterThanOrEqual(0.2);
      expect(choque.caidaMoto).toBe(false);
    }
    expect(e.velocidad).toBeLessThan(34);
    // El rival frena respecto a la misma carrera sin choque.
    expect(rival.estado.velocidad).toBeLessThan(rivalControl.estado.velocidad);
  });

  it("caída de moto: ~1,5 s sin control, invulnerabilidad y recuperación del mando", () => {
    const moto = new Carrera({
      pista: new Pista(CONFIG_PISTA),
      categoria: obtenerCategoria("motogp"),
      vueltas: CONFIG_PISTA.vueltas,
      rivales: 0,
      separacionSalida: CONFIG_PISTA.separacionSalida,
      recordPrevioMs: null,
    });
    while (moto.fase === "cuenta") moto.paso(DT, entradaNeutra());
    const e = moto.estadoJugador;
    const p = moto.pista.posicionEn(60);
    const ub = moto.pista.masCercano(p.x, p.z);
    const limite = moto.pista.ancho / 2 + moto.pista.config.margenLateral;
    const dist = limite + 0.12;
    e.x = ub.punto.x + ub.punto.rx * dist;
    e.z = ub.punto.z + ub.punto.rz * dist;
    e.yaw = p.yaw;
    // Impacto lateral fuerte contra el muro: debe provocar la caída.
    e.vx = ub.punto.rx * 30 + Math.sin(p.yaw) * 12;
    e.vz = ub.punto.rz * 30 + Math.cos(p.yaw) * 12;
    e.velocidad = e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw);

    const eventosCaida = moto.paso(DT, entradaNeutra());
    const choque = eventosCaida.find((ev) => ev.tipo === "choque");
    expect(choque?.tipo === "choque" ? choque.caidaMoto : false).toBe(true);
    expect(e.caida).toBeGreaterThan(1.3);
    expect(e.caida).toBeLessThanOrEqual(1.5);
    expect(e.invulnerable).toBeGreaterThan(e.caida); // dura también la invulnerabilidad posterior

    // Durante la caída no hay control: acelerar y girar no cambian el rumbo ni aceleran.
    const yawEnCaida = e.yaw;
    for (let i = 0; i < 30 && e.caida > 0; i++) {
      moto.paso(DT, { ...entradaNeutra(), acelerar: 1, girar: 1, nitro: true });
    }
    expect(e.yaw).toBeCloseTo(yawEnCaida, 5);
    expect(e.usandoNitro).toBe(false);
    expect(e.derrape).toBeGreaterThanOrEqual(0.3);

    // Se acaba la caída (~1,5 s en total) pero sigue la invulnerabilidad.
    let pasos = 0;
    while (e.caida > 0 && pasos < 200) {
      moto.paso(DT, entradaNeutra());
      pasos++;
    }
    expect(e.caida).toBe(0);
    expect(e.invulnerable).toBeGreaterThan(0.8);

    // Mientras es invulnerable no se registran nuevos choques (golpe contra el muro).
    const pCentro = moto.pista.posicionEn(60);
    e.x = pCentro.x;
    e.z = pCentro.z;
    e.yaw = pCentro.yaw;
    e.vx = 0;
    e.vz = 0;
    const ubInv = moto.pista.masCercano(e.x, e.z);
    const lateralMuro = 1;
    const exceso = limite + 0.1;
    e.x = ubInv.punto.x + ubInv.punto.rx * lateralMuro * exceso;
    e.z = ubInv.punto.z + ubInv.punto.rz * lateralMuro * exceso;
    e.vx = ubInv.punto.rx * lateralMuro * 10;
    e.vz = ubInv.punto.rz * lateralMuro * 10;
    const eventosInv = moto.paso(DT, entradaNeutra());
    expect(eventosInv.some((ev) => ev.tipo === "choque")).toBe(false);

    // Al terminar la invulnerabilidad se recupera el control (en el centro de la pista).
    e.x = pCentro.x;
    e.z = pCentro.z;
    e.yaw = pCentro.yaw;
    e.vx = 0;
    e.vz = 0;
    e.velocidad = 0;
    pasos = 0;
    while (e.invulnerable > 0 && pasos < 200) {
      moto.paso(DT, entradaNeutra());
      pasos++;
    }
    expect(e.invulnerable).toBe(0);
    const yawRecuperado = e.yaw;
    for (let i = 0; i < 60; i++) moto.paso(DT, { ...entradaNeutra(), acelerar: 1, girar: 1 });
    expect(e.velocidad).toBeGreaterThan(4);
    expect(e.yaw).not.toBeCloseTo(yawRecuperado, 2);
  });
});
