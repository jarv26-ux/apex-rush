/**
 * Motor de combustión procedural (sin samples). La cadena fija de nodos vive en
 * CadenaMotor.ts: banco de sierras desafinadas + sub + armónico, escape filtrado,
 * saturación suave (WaveShaper), filtro resonante, parpadeo de combustión (AM) y turbo.
 * Aquí se programa su estado: tono (frecuencia de encendido f0), filtro y ganancia
 * siguen revoluciones y carga con `setTargetAtTime` (sin clics ni nodos por frame),
 * más los pops de escape al soltar el acelerador.
 */
import { limitar } from "../core/Formato";
import type { ConfigMotor } from "./ConfigAudio";
import { crearCadenaMotor } from "./CadenaMotor";
import type { CadenaMotor } from "./CadenaMotor";
import { gananciaCapa, resolverPerfil } from "./PerfilMotor";
import type { ValoresPerfil } from "./PerfilMotor";
import { dispararPop } from "./Pops";

export class Motor {
  private readonly cadena: CadenaMotor;
  private perfil: ValoresPerfil;
  private revoluciones = 0;
  private carga = 0;
  private cargando = false;
  private activo = false;
  private ultimoPop = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly ctx: AudioContext,
    destino: AudioNode,
    private readonly cfg: ConfigMotor,
    private readonly ruido: AudioBuffer,
    perfilId = "",
  ) {
    this.perfil = resolverPerfil(cfg, perfilId);
    this.cadena = crearCadenaMotor(ctx, destino, cfg, this.perfil, ruido);
  }

  /** Cambia el perfil de vehículo en caliente reutilizando el mismo banco de nodos. */
  aplicarPerfil(perfilId: string): void {
    this.perfil = resolverPerfil(this.cfg, perfilId);
    const t = this.ctx.currentTime;
    this.cfg.capas.forEach((capa, i) => {
      const nodo = this.cadena.capas[i];
      if (nodo) nodo.ganancia.gain.setTargetAtTime(gananciaCapa(capa, this.perfil), t, this.cfg.rampaGanancia);
    });
    this.actualizar(this.revoluciones, this.carga);
  }

  private gananciaObjetivo(): number {
    const cfg = this.cfg;
    return cfg.gananciaBase + this.carga * cfg.gananciaCarga + this.revoluciones * cfg.gananciaRevoluciones;
  }

  /** Arranca el rugido (al entrar en carrera o reanudar). */
  iniciar(): void {
    this.activo = true;
    this.cadena.salida.gain.setTargetAtTime(this.gananciaObjetivo(), this.ctx.currentTime, this.cfg.rampaArranque);
  }

  /** Silencia el motor con caída suave (pausa, meta o menú). */
  detener(): void {
    this.activo = false;
    this.cargando = false;
    this.cadena.salida.gain.setTargetAtTime(0, this.ctx.currentTime, this.cfg.rampaParada);
  }

  /** Actualiza tono, filtro y ganancia: revoluciones 0..revolucionesMax, carga 0..1. */
  actualizar(revoluciones: number, carga: number): void {
    const cfg = this.cfg;
    const p = this.perfil;
    const cadena = this.cadena;
    const r = limitar(revoluciones, 0, cfg.revolucionesMax);
    const c = limitar(carga, 0, 1);
    const t = this.ctx.currentTime;
    this.revoluciones = r;
    this.carga = c;

    // Tono: f0 sigue las revoluciones; cada capa va a su múltiplo (con desafinado fijo).
    const f0 = p.frecuenciaBase + r * p.recorridoFrecuencia;
    for (const capa of cadena.capas) capa.osc.frequency.setTargetAtTime(f0 * capa.multiplicador, t, cfg.rampaTono);
    cadena.lfo.frequency.setTargetAtTime(f0 * cfg.combustion.multiplicador, t, cfg.combustion.rampa);

    // Timbre: el filtro principal y el escape abren con revoluciones y carga.
    cadena.filtro.frequency.setTargetAtTime(p.filtroBase + r * p.filtroRecorrido + c * p.filtroCarga, t, cfg.rampaFiltro);
    const escape = cfg.escape;
    cadena.escapeFiltro.frequency.setTargetAtTime(escape.base + r * escape.recorrido + c * escape.carga, t, escape.rampa);
    cadena.escapeGanancia.gain.setTargetAtTime((escape.ganancia + c * escape.gananciaCarga) * p.rumor, t, escape.rampa);

    // Turbo: frecuencia y silbido proporcionales a revoluciones y carga.
    const turbo = cfg.turbo;
    cadena.turboOsc.frequency.setTargetAtTime(turbo.base + r * turbo.recorrido, t, turbo.rampa);
    cadena.turboGanancia.gain.setTargetAtTime(
      turbo.ganancia * p.turbo * (turbo.pesoCarga * c + turbo.pesoRevoluciones * r),
      t,
      turbo.rampa,
    );

    if (this.activo) cadena.salida.gain.setTargetAtTime(this.gananciaObjetivo(), t, cfg.rampaGanancia);
    this.procesarPop(r, c, t);
  }

  /** Pops de escape: soltar el acelerador tras carga alta y con revoluciones suficientes. */
  private procesarPop(r: number, c: number, t: number): void {
    const pop = this.cfg.pop;
    if (c >= pop.cargaAlta) this.cargando = true;
    if (c <= pop.cargaBaja) {
      const debe = this.activo && this.cargando && r >= pop.revolucionesMin && t - this.ultimoPop >= pop.espera;
      this.cargando = false;
      if (debe) {
        this.ultimoPop = t;
        dispararPop(this.ctx, this.ruido, this.cadena.salida, pop, r, t);
      }
    }
  }

  /** Libera osciladores y nodos fijos del motor. */
  dispose(): void {
    const cadena = this.cadena;
    for (const fuente of cadena.fuentes) {
      try {
        fuente.stop();
      } catch {
        // la fuente ya estaba detenida
      }
      fuente.disconnect();
    }
    cadena.salida.disconnect();
    cadena.filtro.disconnect();
    cadena.lfoProfundidad.disconnect();
    cadena.escapeFiltro.disconnect();
    cadena.escapeGanancia.disconnect();
    cadena.turboGanancia.disconnect();
    for (const capa of cadena.capas) capa.ganancia.disconnect();
  }
}
