import { describe, expect, it } from "vitest";
import { IDS_SFX } from "../src/audio/ConfigAudio";
import type { CapaSfx, RecetaSfx } from "../src/audio/ConfigAudio";
import { gananciaCapa, resolverPerfil } from "../src/audio/PerfilMotor";
import { AUDIO, CATEGORIAS } from "../src/systems/Catalogo";

const ONDAS = ["sine", "triangle", "sawtooth", "square"];
const FILTROS = ["lowpass", "highpass", "bandpass"];
const BUSES = ["master", "motor", "sfx", "ui", "derrape"];

/** Instante en que termina la capa (retraso + ataque + caída; en arpegios, la última nota). */
function finCapa(capa: CapaSfx): number {
  const retraso = capa.retraso ?? 0;
  if (capa.tipo === "tono" && capa.notas && capa.notas.length > 0) {
    return retraso + (capa.notas.length - 1) * (capa.paso ?? 0) + capa.ataque + capa.caida;
  }
  return retraso + capa.ataque + capa.caida;
}

describe("Audio: datos (src/data/audio.json)", () => {
  it("define todos los SFX con receta, bus y capas válidas", () => {
    expect(Object.keys(AUDIO.sfx).sort()).toEqual([...IDS_SFX].sort());
    for (const id of IDS_SFX) {
      const receta: RecetaSfx = AUDIO.sfx[id];
      expect(["sfx", "ui"]).toContain(receta.bus);
      expect(receta.ganancia).toBeGreaterThan(0);
      expect(receta.ganancia).toBeLessThanOrEqual(1);
      expect(receta.duracion).toBeGreaterThan(0);
      expect(receta.capas.length).toBeGreaterThan(0);
      for (const capa of receta.capas) {
        expect(capa.ganancia).toBeGreaterThan(0);
        expect(capa.ataque).toBeGreaterThanOrEqual(0);
        expect(capa.caida).toBeGreaterThan(0);
        expect(capa.frecuencia).toBeGreaterThan(0);
        expect(finCapa(capa)).toBeLessThanOrEqual(receta.duracion + 1e-9);
        if (capa.tipo === "ruido") {
          expect(FILTROS).toContain(capa.filtro);
          expect(capa.q).toBeGreaterThan(0);
          if (capa.frecuenciaFinal !== undefined) expect(capa.frecuenciaFinal).toBeGreaterThan(0);
        } else {
          expect(ONDAS).toContain(capa.onda);
          if (capa.frecuenciaFinal !== undefined) expect(capa.frecuenciaFinal).toBeGreaterThan(0);
          if (capa.notas) {
            expect(capa.notas.length).toBeGreaterThan(1);
            expect(capa.paso ?? 0).toBeGreaterThan(0);
            for (const nota of capa.notas) expect(nota).toBeGreaterThan(0);
          }
          if (capa.filtro) {
            expect(FILTROS).toContain(capa.filtro.tipo);
            expect(capa.filtro.frecuencia).toBeGreaterThan(0);
            expect(capa.filtro.q).toBeGreaterThan(0);
          }
          if (capa.fm) {
            expect(capa.fm.ratio).toBeGreaterThan(0);
            expect(capa.fm.indice).toBeGreaterThan(0);
            expect(capa.fm.caida).toBeGreaterThan(0);
          }
          if (capa.vibrato) {
            expect(capa.vibrato.frecuencia).toBeGreaterThan(0);
            expect(capa.vibrato.profundidad).toBeGreaterThan(0);
            expect(capa.vibrato.rampa).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it("los buses y el compresor están dentro de rangos seguros", () => {
    expect(AUDIO.ruidoDuracion).toBeGreaterThanOrEqual(0.5);
    for (const bus of BUSES) {
      const volumen = AUDIO.buses[bus as keyof typeof AUDIO.buses];
      expect(volumen).toBeGreaterThan(0);
      expect(volumen).toBeLessThanOrEqual(1);
    }
    const c = AUDIO.compresor;
    expect(c.umbral).toBeGreaterThanOrEqual(-100);
    expect(c.umbral).toBeLessThan(0);
    expect(c.rodilla).toBeGreaterThanOrEqual(0);
    expect(c.rodilla).toBeLessThanOrEqual(40);
    expect(c.ratio).toBeGreaterThanOrEqual(1);
    expect(c.ratio).toBeLessThanOrEqual(20);
    expect(c.ataque).toBeGreaterThan(0);
    expect(c.liberacion).toBeGreaterThan(0);
  });

  it("el motor tiene capas, saturación, filtros y perfiles coherentes", () => {
    const m = AUDIO.motor;
    expect(m.revolucionesMax).toBeGreaterThan(1);
    expect(m.frecuenciaBase).toBeGreaterThan(0);
    expect(m.recorridoFrecuencia).toBeGreaterThan(0);
    expect(m.capas.length).toBeGreaterThanOrEqual(3);
    expect(m.capas.some((c) => c.familia === "sub")).toBe(true);
    expect(m.capas.some((c) => c.familia === "armonico")).toBe(true);
    for (const capa of m.capas) {
      expect(ONDAS).toContain(capa.onda);
      expect(capa.multiplicador).toBeGreaterThan(0);
      expect(capa.ganancia).toBeGreaterThan(0);
      expect(Number.isFinite(capa.desafinado)).toBe(true);
    }
    // Nada de onda cuadrada seca dominante: las sierras desafinadas llevan el cuerpo.
    const sierras = m.capas.filter((c) => c.onda === "sawtooth");
    expect(sierras.length).toBeGreaterThanOrEqual(2);
    expect(new Set(sierras.map((c) => c.desafinado)).size).toBe(sierras.length);
    expect(m.distorsion.curva).toBeGreaterThan(0);
    expect(m.distorsion.mezcla).toBeGreaterThan(0);
    expect(m.distorsion.mezcla).toBeLessThanOrEqual(1);
    expect(["none", "2x", "4x"]).toContain(m.distorsion.sobremuestreo);
    expect(m.filtro.base).toBeGreaterThan(0);
    expect(m.filtro.q).toBeGreaterThan(0);
    expect(m.escape.base).toBeGreaterThan(0);
    expect(m.escape.ganancia).toBeGreaterThan(0);
    expect(m.combustion.profundidad).toBeGreaterThan(0);
    expect(m.combustion.profundidad).toBeLessThan(0.5);
    expect(m.turbo.base).toBeGreaterThan(0);
    expect(m.pop.caida).toBeGreaterThan(0);
    expect(m.pop.cargaAlta).toBeGreaterThan(m.pop.cargaBaja);
    for (const rampa of [m.rampaTono, m.rampaFiltro, m.rampaGanancia, m.rampaArranque, m.rampaParada]) {
      expect(rampa).toBeGreaterThan(0);
    }
    // Cada vehículo del catálogo tiene perfil propio con valores positivos.
    for (const categoria of CATEGORIAS) {
      const perfil = m.perfiles[categoria.id];
      expect(perfil).toBeDefined();
      for (const valor of Object.values(perfil ?? {})) {
        expect(valor).toBeGreaterThan(0);
      }
    }
  });

  it("los perfiles cambian el carácter del motor y los desconocidos usan la base", () => {
    const base = resolverPerfil(AUDIO.motor, "inexistente");
    expect(base.frecuenciaBase).toBe(AUDIO.motor.frecuenciaBase);
    const f1 = resolverPerfil(AUDIO.motor, "f1");
    const mustang = resolverPerfil(AUDIO.motor, "mustang");
    expect(f1.frecuenciaBase + f1.recorridoFrecuencia).toBeGreaterThan(
      mustang.frecuenciaBase + mustang.recorridoFrecuencia,
    );
    expect(mustang.sub).toBeGreaterThan(f1.sub);
    const sub = AUDIO.motor.capas.find((c) => c.familia === "sub");
    const armonico = AUDIO.motor.capas.find((c) => c.familia === "armonico");
    expect(sub && armonico).toBeTruthy();
    if (sub && armonico) {
      expect(gananciaCapa(sub, mustang)).toBeCloseTo(sub.ganancia * mustang.sub);
      expect(gananciaCapa(armonico, f1)).toBeCloseTo(armonico.ganancia * f1.armonico);
    }
  });

  it("el derrape continuo tiene parámetros válidos", () => {
    const d = AUDIO.derrape;
    for (const valor of [
      d.frecuenciaRuido,
      d.recorridoRuido,
      d.qRuido,
      d.frecuenciaSilbido,
      d.recorridoSilbido,
      d.qSilbido,
      d.vibratoBase,
      d.vibratoRecorrido,
      d.vibratoProfundidad,
      d.gananciaRuido,
      d.gananciaSilbido,
      d.ganancia,
      d.rampa,
      d.rampaApagado,
    ]) {
      expect(valor).toBeGreaterThan(0);
    }
    expect(d.velocidadMinima).toBeGreaterThan(0);
    expect(d.velocidadMinima).toBeLessThanOrEqual(1);
    expect(d.umbral).toBeGreaterThanOrEqual(0);
    expect(d.umbral).toBeLessThan(0.5);
  });
});
