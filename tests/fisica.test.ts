import { describe, expect, it } from "vitest";
import { obtenerCategoria } from "../src/systems/Catalogo";
import {
  contenerEnPista,
  crearEstadoVehiculo,
  DURACION_NITRO,
  entradaNeutra,
  mezclarSuperficie,
  pasoFisica,
  SUPERFICIE_ASFALTO,
  SUPERFICIE_HIERBA,
  SUPERFICIE_MOJADA,
} from "../src/systems/FisicaAuto";
import type {
  EntradaConduccion,
  EstadisticasVehiculo,
  EstadoVehiculo,
  Superficie,
} from "../src/systems/FisicaAuto";

const stats: EstadisticasVehiculo = obtenerCategoria("hipercar");
const DT = 1 / 60;

function simular(
  estado: EstadoVehiculo,
  segundos: number,
  entrada: Partial<EntradaConduccion>,
  superficie: Superficie = SUPERFICIE_ASFALTO,
): void {
  const pasos = Math.round(segundos / DT);
  const completa: EntradaConduccion = { ...entradaNeutra(), ...entrada };
  for (let i = 0; i < pasos; i++) pasoFisica(estado, completa, stats, DT, superficie);
}

describe("FisicaAuto", () => {
  it("acelera desde parado y se acerca a la velocidad máxima sin superarla", () => {
    const e = crearEstadoVehiculo(0, 0, 0);
    simular(e, 10, { acelerar: 1 });
    expect(e.velocidad).toBeGreaterThan(stats.velocidadMax * 0.9);
    expect(e.velocidad).toBeLessThanOrEqual(stats.velocidadMax + 0.01);
    expect(e.z).toBeGreaterThan(100);
    expect(e.x).toBeCloseTo(0, 5);
    expect(e.derrape).toBe(0);
  });

  it("frena hasta detenerse y después da marcha atrás", () => {
    const e = crearEstadoVehiculo(0, 0, 0);
    simular(e, 3, { acelerar: 1 });
    const vel = e.velocidad;
    expect(vel).toBeGreaterThan(20);
    simular(e, 0.5, { frenar: 1 });
    expect(e.velocidad).toBeLessThan(vel);

    const marchaAtras = crearEstadoVehiculo(0, 0, 0);
    simular(marchaAtras, 2, { acelerar: 1 });
    simular(marchaAtras, 12, { frenar: 1 });
    expect(marchaAtras.velocidad).toBeLessThan(0);
    expect(marchaAtras.velocidad).toBeGreaterThanOrEqual(-stats.velocidadMax * 0.25 - 0.01);
  });

  it("no gira si está parado y gira cuando rueda", () => {
    const quieto = crearEstadoVehiculo(0, 0, 0);
    simular(quieto, 1, { girar: 1 });
    expect(quieto.yaw).toBe(0);

    const e = crearEstadoVehiculo(0, 0, 0);
    simular(e, 2, { acelerar: 1, girar: 1 });
    expect(e.yaw).toBeGreaterThan(0.2);
    expect(e.x).toBeGreaterThan(0.5);
  });

  it("con el acelerador pisado mantiene algo de giro a baja velocidad", () => {
    // Ayuda a salir si el coche quedó apoyado de morro contra el muro blando.
    const conGas = crearEstadoVehiculo(0, 0, 0);
    simular(conGas, 0.5, { acelerar: 1, girar: 1 });
    expect(conGas.yaw).toBeGreaterThan(0.1);
    expect(conGas.x).toBeGreaterThan(0.1);
  });

  it("el freno de mano suelta el agarre lateral y derrapa más", () => {
    const normal = crearEstadoVehiculo(0, 0, 0);
    const derrape = crearEstadoVehiculo(0, 0, 0);
    simular(normal, 3, { acelerar: 1 });
    simular(derrape, 3, { acelerar: 1 });
    simular(normal, 0.8, { acelerar: 0.4, girar: 1 });
    simular(derrape, 0.8, { acelerar: 0.4, girar: 1, frenoMano: true });
    expect(derrape.derrape).toBeGreaterThan(normal.derrape);
    expect(derrape.derrape).toBeGreaterThan(0.15);
    expect(Math.abs(derrape.yaw)).toBeGreaterThan(Math.abs(normal.yaw));
  });

  it("el nitro da más velocidad punta y se gasta al usarlo", () => {
    const e = crearEstadoVehiculo(0, 0, 0);
    expect(e.nitro).toBe(0.5); // depósito inicial a media carga
    simular(e, 15, { acelerar: 1 });
    expect(e.nitro).toBe(1);
    expect(e.usandoNitro).toBe(false);

    simular(e, 1.5, { acelerar: 1, nitro: true });
    expect(e.usandoNitro).toBe(true);
    expect(e.velocidad).toBeGreaterThan(stats.velocidadMax);
    expect(e.nitro).toBeLessThan(1);
    expect(e.nitro).toBeCloseTo(1 - 1.5 / DURACION_NITRO, 1);

    // Al soltar el acelerador el sobrante de velocidad se disipa.
    simular(e, 4, { acelerar: 0 });
    expect(e.usandoNitro).toBe(false);
    expect(e.velocidad).toBeLessThanOrEqual(stats.velocidadMax + 0.01);
  });

  it("el nitro no se activa sin acelerar o con el depósito vacío", () => {
    const e = crearEstadoVehiculo(0, 0, 0);
    simular(e, 3, { acelerar: 1 });
    simular(e, 0.5, { acelerar: 0, nitro: true });
    expect(e.usandoNitro).toBe(false);

    const vacio = crearEstadoVehiculo(0, 0, 0);
    simular(vacio, 3, { acelerar: 1 });
    vacio.nitro = 0.01;
    simular(vacio, 0.3, { acelerar: 1, nitro: true });
    expect(vacio.usandoNitro).toBe(false);
    expect(vacio.velocidad).toBeLessThanOrEqual(stats.velocidadMax + 0.01);
  });

  it("fuera de pista (césped) pierde velocidad y agarre", () => {
    const asfalto = crearEstadoVehiculo(0, 0, 0);
    const cesped = crearEstadoVehiculo(0, 0, 0);
    simular(asfalto, 10, { acelerar: 1 });
    simular(cesped, 10, { acelerar: 1 }, SUPERFICIE_HIERBA);
    expect(cesped.velocidad).toBeLessThan(asfalto.velocidad);
    expect(cesped.velocidad).toBeLessThanOrEqual(stats.velocidadMax * 0.62 + 0.1);
    expect(SUPERFICIE_HIERBA.agarre).toBeLessThan(SUPERFICIE_ASFALTO.agarre);
  });

  it("derrapar recarga el nitro", () => {
    const e = crearEstadoVehiculo(0, 0, 0);
    e.nitro = 0.05;
    simular(e, 3, { acelerar: 1 });
    simular(e, 2, { acelerar: 0.5, girar: 1, frenoMano: true });
    expect(e.derrape).toBeGreaterThan(0.3);
    expect(e.nitro).toBeGreaterThan(0.2);
  });

  it("en mojado frena más largo, acelera menos y desliza más el eje lateral", () => {
    // Aceleración: la tracción menor da menos velocidad en el mismo tiempo.
    const seco = crearEstadoVehiculo(0, 0, 0);
    const mojado = crearEstadoVehiculo(0, 0, 0);
    simular(seco, 3, { acelerar: 1 });
    simular(mojado, 3, { acelerar: 1 }, SUPERFICIE_MOJADA);
    expect(mojado.velocidad).toBeLessThan(seco.velocidad);

    // Frenada: en mojado se recorre más velocidad (frena más largo).
    const secoFreno = crearEstadoVehiculo(0, 0, 0);
    const mojadoFreno = crearEstadoVehiculo(0, 0, 0);
    simular(secoFreno, 3, { acelerar: 1 });
    simular(mojadoFreno, 3, { acelerar: 1 }, SUPERFICIE_MOJADA);
    const velInicialMojado = mojadoFreno.velocidad;
    simular(secoFreno, 1, { frenar: 1 });
    simular(mojadoFreno, 1, { frenar: 1 }, SUPERFICIE_MOJADA);
    const perdidaSeco = seco.velocidad - secoFreno.velocidad;
    const perdidaMojado = velInicialMojado - mojadoFreno.velocidad;
    expect(perdidaMojado).toBeLessThan(perdidaSeco);

    // Curva: con menos agarre lateral el derrape (deslizamiento) es mayor.
    const curvaSeco = crearEstadoVehiculo(0, 0, 0);
    const curvaMojado = crearEstadoVehiculo(0, 0, 0);
    simular(curvaSeco, 3, { acelerar: 1 });
    simular(curvaMojado, 3, { acelerar: 1 }, SUPERFICIE_MOJADA);
    simular(curvaSeco, 1, { acelerar: 0.4, girar: 1 });
    simular(curvaMojado, 1, { acelerar: 0.4, girar: 1 }, SUPERFICIE_MOJADA);
    expect(curvaMojado.derrape).toBeGreaterThan(curvaSeco.derrape);

    // Mezcla por intensidad de lluvia: 0 = seco, 1 = mojado, 0.5 = intermedio.
    const mitad = mezclarSuperficie(SUPERFICIE_ASFALTO, SUPERFICIE_MOJADA, 0.5);
    expect(mitad.agarre).toBeLessThan(SUPERFICIE_ASFALTO.agarre);
    expect(mitad.agarre).toBeGreaterThan(SUPERFICIE_MOJADA.agarre);
    expect(mezclarSuperficie(SUPERFICIE_ASFALTO, SUPERFICIE_MOJADA, 0)).toEqual({
      agarre: 1,
      limiteVelocidad: 1,
      frenada: 1,
      traccion: 1,
    });
  });

  it("contenerEnPista empuja hacia dentro y anula la velocidad saliente", () => {
    const e = crearEstadoVehiculo(10, 0, 0);
    e.vx = 5;
    e.vz = 3;
    expect(contenerEnPista(e, 10, 1, 0, 9)).toBe(true);
    expect(e.x).toBeCloseTo(9, 6);
    expect(e.vx).toBeLessThan(0); // pequeño rebote hacia el interior
    expect(e.vz).toBe(3); // la velocidad tangencial se conserva
    expect(contenerEnPista(e, 8.5, 1, 0, 9)).toBe(false);
    expect(e.x).toBeCloseTo(9, 6);
  });
});
