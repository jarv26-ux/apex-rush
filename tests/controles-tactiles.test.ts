import { describe, expect, it } from "vitest";
import { Entrada, type BotonTactil } from "../src/core/Entrada";
import { accionEnGrupo, PulsacionesTactiles } from "../src/ui/ControlesTactiles";

function controles() {
  const entrada = new Entrada(new EventTarget() as Window);
  const registro: [BotonTactil, boolean][] = [];
  const tactil = new PulsacionesTactiles((accion, activa) => {
    entrada.fijarBotonTactil(accion, activa);
    registro.push([accion, activa]);
  });
  return { entrada, registro, tactil };
}

describe("controles táctiles horizontales", () => {
  it("acelera, gira y usa nitro simultáneamente; cancelar un dedo no afecta otros", () => {
    const { entrada, tactil } = controles();
    tactil.cambiar(1, "acelerar");
    tactil.cambiar(2, "izquierda");
    tactil.cambiar(3, "nitro");
    expect(entrada.leer()).toMatchObject({ acelerar: 1, girar: -1, nitro: true });
    tactil.soltar(2);
    expect(entrada.leer()).toMatchObject({ acelerar: 1, girar: 0, nitro: true });
    tactil.limpiar();
    expect(entrada.leer()).toEqual({ acelerar: 0, frenar: 0, girar: 0, nitro: false, frenoMano: false });
  });

  it("mantiene pulsado un botón si queda otro dedo sobre él", () => {
    const { entrada, tactil, registro } = controles();
    tactil.cambiar(1, "acelerar");
    tactil.cambiar(2, "acelerar");
    tactil.soltar(1);
    expect(entrada.leer().acelerar).toBe(1);
    tactil.soltar(2);
    tactil.soltar(2);
    expect(entrada.leer().acelerar).toBe(0);
    expect(registro.filter(([, activa]) => !activa)).toEqual([["acelerar", false]]);
  });

  it("desliza entre izquierda y derecha sin dejar pulsado el lado anterior", () => {
    const { entrada, tactil } = controles();
    tactil.cambiar(41, "izquierda");
    tactil.cambiar(41, null);
    expect(entrada.leer().girar).toBe(0);
    tactil.cambiar(41, "derecha");
    expect(entrada.leer().girar).toBe(1);
    tactil.soltar(41);
    expect(entrada.leer().girar).toBe(0);
  });

  it("permite cambiar de gas a freno sin disparar nitro o dirección por accidente", () => {
    expect(accionEnGrupo({ accion: "frenar", grupo: "pedales" }, "pedales")).toBe("frenar");
    expect(accionEnGrupo({ accion: "nitro", grupo: "especiales" }, "pedales")).toBeNull();
    expect(accionEnGrupo({ accion: "derecha", grupo: "giro" }, "pedales")).toBeNull();
    expect(accionEnGrupo(undefined, "pedales")).toBeNull();
    const { entrada, tactil } = controles();
    tactil.cambiar(10, "acelerar");
    tactil.cambiar(10, "frenar");
    expect(entrada.leer()).toMatchObject({ acelerar: 0, frenar: 1 });
  });

  it("permite volver a tocar después de limpiar el estado al pausar o girar la pantalla", () => {
    const { entrada, tactil } = controles();
    tactil.cambiar(1, "derecha");
    tactil.limpiar();
    tactil.soltar(1);
    tactil.cambiar(1, "izquierda");
    expect(entrada.leer().girar).toBe(-1);
    tactil.soltar(1);
    expect(entrada.leer().girar).toBe(0);
  });
});
