/**
 * Tipos de la configuración de audio (`src/data/audio.json`, leída a través de Catalogo).
 * Sin lógica: solo el contrato que comparten los datos y la síntesis procedural.
 */

export type OndaAudio = "sine" | "triangle" | "sawtooth" | "square";
export type FiltroAudio = "lowpass" | "highpass" | "bandpass";
export type BusAudio = "master" | "motor" | "sfx" | "ui" | "derrape";

/** Efectos de un solo disparo (los continuos —motor y derrape— tienen su propia config). */
export const IDS_SFX = ["click", "cuenta", "salida", "vuelta", "meta", "nitro", "choque"] as const;
export type SfxId = (typeof IDS_SFX)[number];

export interface ConfigAudio {
  /** Duración del búfer de ruido blanco compartido por todas las capas de ruido. */
  ruidoDuracion: number;
  buses: Record<BusAudio, number>;
  compresor: {
    umbral: number;
    rodilla: number;
    ratio: number;
    ataque: number;
    liberacion: number;
  };
  motor: ConfigMotor;
  derrape: ConfigDerrape;
  sfx: Record<SfxId, RecetaSfx>;
}

/** Ajustes por vehículo sobre el motor base (todos opcionales). */
export interface PerfilMotor {
  frecuenciaBase?: number;
  recorridoFrecuencia?: number;
  /** Multiplica la apertura del filtro principal (más brillo = más agudo). */
  brillo?: number;
  /** Multiplica la ganancia del escape (más rumor = más ronco). */
  rumor?: number;
  /** Multiplica el silbido de turbo. */
  turbo?: number;
  /** Multiplica las capas graves. */
  sub?: number;
  /** Multiplica las capas de armónicos superiores. */
  armonico?: number;
}

export interface CapaMotor {
  onda: OndaAudio;
  /** Múltiplo de la frecuencia de encendido (0,5 = medio orden, 2 = segundo armónico). */
  multiplicador: number;
  /** Desafinado en cents para engordar el banco de osciladores. */
  desafinado: number;
  ganancia: number;
  familia: "base" | "sub" | "armonico";
}

export interface ConfigMotor {
  revolucionesMax: number;
  frecuenciaBase: number;
  recorridoFrecuencia: number;
  rampaTono: number;
  rampaFiltro: number;
  rampaGanancia: number;
  gananciaBase: number;
  gananciaCarga: number;
  gananciaRevoluciones: number;
  rampaArranque: number;
  rampaParada: number;
  capas: CapaMotor[];
  preGanancia: number;
  distorsion: {
    curva: number;
    sesgo: number;
    mezcla: number;
    sobremuestreo: "none" | "2x" | "4x";
  };
  filtro: { base: number; recorrido: number; carga: number; q: number };
  escape: {
    base: number;
    recorrido: number;
    carga: number;
    q: number;
    ganancia: number;
    gananciaCarga: number;
    rampa: number;
  };
  combustion: { multiplicador: number; profundidad: number; rampa: number };
  turbo: {
    base: number;
    recorrido: number;
    ganancia: number;
    rampa: number;
    pesoCarga: number;
    pesoRevoluciones: number;
  };
  pop: {
    cargaAlta: number;
    cargaBaja: number;
    revolucionesMin: number;
    espera: number;
    frecuencia: number;
    recorrido: number;
    q: number;
    ganancia: number;
    variacion: number;
    ataque: number;
    caida: number;
  };
  perfiles: Record<string, PerfilMotor>;
}

export interface ConfigDerrape {
  frecuenciaRuido: number;
  recorridoRuido: number;
  qRuido: number;
  frecuenciaSilbido: number;
  recorridoSilbido: number;
  qSilbido: number;
  vibratoBase: number;
  vibratoRecorrido: number;
  vibratoProfundidad: number;
  gananciaRuido: number;
  gananciaSilbido: number;
  ganancia: number;
  /** Factor de ganancia con el coche casi parado (0..1). */
  velocidadMinima: number;
  umbral: number;
  rampa: number;
  rampaApagado: number;
}

export interface FiltroCapa {
  tipo: FiltroAudio;
  frecuencia: number;
  q: number;
}

export interface VibratoCapa {
  frecuencia: number;
  /** Desviación de tono en Hz. */
  profundidad: number;
  retraso: number;
  rampa: number;
}

export interface FmCapa {
  /** Frecuencia del modulador relativa a la portadora (inarmónica = campana). */
  ratio: number;
  /** Índice de modulación (desviación en múltiplos de la frecuencia portadora). */
  indice: number;
  caida: number;
}

export interface CapaTono {
  tipo: "tono";
  onda: OndaAudio;
  frecuencia: number;
  /** Barrido exponencial de tono a lo largo de la caída. */
  frecuenciaFinal?: number;
  /** Arpegio: notas consecutivas cada `paso` segundos (ignora `frecuencia`). */
  notas?: number[];
  paso?: number;
  ganancia: number;
  ataque: number;
  caida: number;
  retraso?: number;
  vibrato?: VibratoCapa;
  fm?: FmCapa;
  filtro?: FiltroCapa;
}

export interface CapaRuido {
  tipo: "ruido";
  filtro: FiltroAudio;
  frecuencia: number;
  frecuenciaFinal?: number;
  q: number;
  ganancia: number;
  ataque: number;
  caida: number;
  retraso?: number;
}

export type CapaSfx = CapaTono | CapaRuido;

export interface RecetaSfx {
  bus: "sfx" | "ui";
  ganancia: number;
  /** Duración total de referencia (la usan la documentación y las pruebas). */
  duracion: number;
  capas: CapaSfx[];
}
