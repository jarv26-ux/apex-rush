/**
 * ClimaEntorno: ciclo día/noche y lluvia sobre el entorno ya creado (sin mallas nuevas).
 * Interpola luces, cielo, niebla, ventanas, farolas y brillo del asfalto; la lluvia es un
 * ParticleSystem cuya inclinación sigue la velocidad del jugador.
 */
import { Color3, Color4, ParticleSystem, Vector3 } from "@babylonjs/core";
import type {
  DirectionalLight,
  DynamicTexture,
  HemisphericLight,
  Scene,
  StandardMaterial,
} from "@babylonjs/core";
import { limitar } from "../core/Formato";
import { crearTexturaCieloNoche, crearTexturaLluvia } from "./Texturas";

export interface VistaClima {
  x: number;
  z: number;
  yaw: number;
  velocidad: number;
}

export interface ConfigClima {
  scene: Scene;
  hemi: HemisphericLight;
  luz: DirectionalLight;
  matFachada: StandardMaterial;
  matFachadaLejos?: StandardMaterial;
  matLampara?: StandardMaterial;
  matBaliza?: StandardMaterial;
  matLuzSuelo?: StandardMaterial;
  esMovil: boolean;
}

const DIA_FONDO = new Color4(0.05, 0.09, 0.22, 1);
const NOCHE_FONDO = new Color4(0.015, 0.028, 0.075, 1);
const FOG_DIA = new Color3(0.96, 0.6, 0.41);
const FOG_NOCHE = new Color3(0.07, 0.11, 0.22);
const FOG_LLUVIA = new Color3(0.42, 0.47, 0.55);
const LUZ_DIA = new Color3(1, 0.86, 0.72);
const LUZ_NOCHE = new Color3(0.46, 0.56, 0.9);
const HEMI_DIA_DIFUSA = new Color3(1, 0.9, 0.82);
const HEMI_NOCHE_DIFUSA = new Color3(0.38, 0.48, 0.86);
const HEMI_DIA_SUELO = new Color3(0.28, 0.24, 0.36);
const HEMI_NOCHE_SUELO = new Color3(0.07, 0.085, 0.17);
const ASF_SECO = new Color3(0.16, 0.17, 0.2);
const ASF_MOJADO = new Color3(0.62, 0.7, 0.86);
const LAMPARA_DIA = new Color3(0.5, 0.44, 0.28);
const LAMPARA_NOCHE = new Color3(2.5, 2.05, 1.25);
const BALIZA_DIA = new Color3(0.55, 0.07, 0.07);
const BALIZA_NOCHE = new Color3(2.6, 0.3, 0.22);
const SEGUNDOS_CICLO_DIA_NOCHE = 60;

export class ClimaEntorno {
  noche = 0; // 0 = día, 1 = noche
  lluvia = 0; // 0 = seco, 1 = lluvia intensa
  private objetivoNoche = 0;
  private objetivoLluvia = 0;
  private readonly scena: Scene;
  private readonly hemi: HemisphericLight;
  private readonly luz: DirectionalLight;
  private readonly matFachada: StandardMaterial;
  private readonly matFachadaLejos: StandardMaterial | null;
  private readonly matLampara: StandardMaterial | null;
  private readonly matBaliza: StandardMaterial | null;
  private readonly matLuzSuelo: StandardMaterial | null;
  private readonly matCielo: StandardMaterial | null;
  private readonly matAsfalto: StandardMaterial | null;
  private readonly cieloDia: DynamicTexture | null;
  private readonly cieloNoche: DynamicTexture;
  private readonly texturaLluvia: DynamicTexture;
  private readonly lluviaSistema: ParticleSystem;
  private readonly emisor = new Vector3(0, 8, 0);
  private readonly direccionA = new Vector3(-0.25, -1, -0.25);
  private readonly direccionB = new Vector3(0.25, -1, 0.25);
  private cieloEsNoche = false;
  private relojCiclo = 0;
  private tiempo = 0;
  private readonly tasaDia: number;
  private readonly capacidadLluvia: number;

  constructor(config: ConfigClima) {
    this.scena = config.scene;
    this.hemi = config.hemi;
    this.luz = config.luz;
    this.matFachada = config.matFachada;
    this.matFachadaLejos = config.matFachadaLejos ?? null;
    this.matLampara = config.matLampara ?? null;
    this.matBaliza = config.matBaliza ?? null;
    this.matLuzSuelo = config.matLuzSuelo ?? null;
    this.tasaDia = config.esMovil ? 0.25 : 0.5;
    this.matCielo = (this.scena.getMaterialByName("matCielo") as StandardMaterial | null) ?? null;
    this.matAsfalto = (this.scena.getMaterialByName("matAsfalto") as StandardMaterial | null) ?? null;
    this.cieloDia = (this.matCielo?.emissiveTexture as DynamicTexture | null) ?? null;
    this.cieloNoche = crearTexturaCieloNoche(this.scena);
    this.texturaLluvia = crearTexturaLluvia(this.scena);

    this.capacidadLluvia = config.esMovil ? 240 : 560;
    this.lluviaSistema = new ParticleSystem("lluvia", this.capacidadLluvia, this.scena);
    this.lluviaSistema.particleTexture = this.texturaLluvia;
    this.lluviaSistema.emitter = this.emisor;
    this.lluviaSistema.minEmitBox = new Vector3(-20, -1.5, -20);
    this.lluviaSistema.maxEmitBox = new Vector3(20, 1.5, 20);
    this.lluviaSistema.color1 = new Color4(0.72, 0.84, 1, 0.42);
    this.lluviaSistema.color2 = new Color4(0.6, 0.75, 0.95, 0.3);
    this.lluviaSistema.colorDead = new Color4(0.5, 0.65, 0.9, 0);
    this.lluviaSistema.minSize = 0.5;
    this.lluviaSistema.maxSize = 1.0;
    this.lluviaSistema.minLifeTime = 0.32;
    this.lluviaSistema.maxLifeTime = 0.62;
    this.lluviaSistema.emitRate = 0;
    this.lluviaSistema.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    this.lluviaSistema.gravity = new Vector3(0, -11, 0);
    this.lluviaSistema.direction1 = this.direccionA;
    this.lluviaSistema.direction2 = this.direccionB;
    this.lluviaSistema.minEmitPower = 12;
    this.lluviaSistema.maxEmitPower = 18;
    this.lluviaSistema.updateSpeed = 0.016;
    this.lluviaSistema.start();
    this.aplicar(null);
  }

  get esNoche(): boolean {
    return this.objetivoNoche > 0.5;
  }

  get llueve(): boolean {
    return this.objetivoLluvia > 0.5;
  }

  alternarNoche(): void {
    this.objetivoNoche = this.objetivoNoche > 0.5 ? 0 : 1;
  }

  alternarLluvia(): void {
    this.objetivoLluvia = this.objetivoLluvia > 0.5 ? 0 : 1;
  }

  fijarNoche(activa: boolean): void {
    this.objetivoNoche = activa ? 1 : 0;
  }

  fijarLluvia(activa: boolean): void {
    this.objetivoLluvia = activa ? 1 : 0;
  }

  /** Avanza transiciones y el ciclo automático día/noche (cada 60 s). */
  actualizar(dtBruto: number, vista: VistaClima | null, relojCompartido = false): void {
    const dt = limitar(dtBruto, 0, 0.05);
    if (dt > 0) {
      this.tiempo += dt;
      this.relojCiclo += dt;
      if (!relojCompartido && this.relojCiclo >= SEGUNDOS_CICLO_DIA_NOCHE) {
        this.relojCiclo = 0;
        this.alternarNoche();
      }
      this.noche += (this.objetivoNoche - this.noche) * (1 - Math.exp(-0.9 * dt));
      this.lluvia += (this.objetivoLluvia - this.lluvia) * (1 - Math.exp(-1.6 * dt));
    }
    this.aplicar(vista);
  }

  private aplicar(vista: VistaClima | null): void {
    const n = this.noche;
    const l = this.lluvia;

    // Luces: al anochecer baja la intensidad y vira a azul; la lluvia atenúa el sol.
    // Se mantiene un mínimo azulado para que la pista siga siendo legible de noche.
    this.hemi.intensity = 0.82 * (1 - 0.5 * n) * (1 - 0.2 * l);
    Color3.LerpToRef(HEMI_DIA_DIFUSA, HEMI_NOCHE_DIFUSA, n, this.hemi.diffuse);
    Color3.LerpToRef(HEMI_DIA_SUELO, HEMI_NOCHE_SUELO, n, this.hemi.groundColor);
    this.luz.intensity = 2.1 * (1 - 0.72 * n) * (1 - 0.45 * l);
    Color3.LerpToRef(LUZ_DIA, LUZ_NOCHE, n, this.luz.diffuse);
    Color3.LerpToRef(LUZ_DIA, LUZ_NOCHE, n, this.luz.specular);

    // Fondo y niebla.
    const fondo = Color4.Lerp(DIA_FONDO, NOCHE_FONDO, n);
    this.scena.clearColor.set(fondo.r, fondo.g, fondo.b, fondo.a);
    const niebla = Color3.Lerp(Color3.Lerp(FOG_DIA, FOG_NOCHE, n), FOG_LLUVIA, l * 0.7);
    this.scena.fogColor.set(niebla.r, niebla.g, niebla.b);
    this.scena.fogStart = 170 - 70 * l;
    this.scena.fogEnd = 900 - 420 * l - 150 * n;
    this.scena.environmentIntensity = 1.15 * (1 - 0.5 * n);

    // Cielo: textura nocturna cuando cruza el umbral.
    if (this.matCielo) {
      const esNoche = n > 0.5;
      if (esNoche !== this.cieloEsNoche) {
        this.cieloEsNoche = esNoche;
        this.matCielo.emissiveTexture = esNoche ? this.cieloNoche : this.cieloDia;
      }
    }

    // Ventanas del skyline: apagadas de día, encendidas de noche; la capa lejana más tenue.
    this.matFachada.emissiveColor.set(0.32 + 0.78 * n, 0.3 + 0.74 * n, 0.28 + 0.66 * n);
    if (this.matFachadaLejos) {
      this.matFachadaLejos.emissiveColor.set(0.1 + 0.62 * n, 0.12 + 0.64 * n, 0.2 + 0.72 * n);
    }

    // Farolas: apagadas de día, encendidas de noche; las balizas altas parpadean.
    if (this.matLampara) {
      Color3.LerpToRef(LAMPARA_DIA, LAMPARA_NOCHE, n, this.matLampara.emissiveColor);
    }
    if (this.matBaliza) {
      const parpadeo = n > 0.25 ? 0.55 + 0.45 * Math.sin(this.tiempo * 3.4) : 1;
      Color3.LerpToRef(BALIZA_DIA, BALIZA_NOCHE, n, this.matBaliza.emissiveColor);
      this.matBaliza.emissiveColor.scaleInPlace(parpadeo);
    }
    // Charcos de luz de las farolas: aparecen con la noche (algo más vivos con lluvia).
    if (this.matLuzSuelo) {
      this.matLuzSuelo.alpha = limitar(n * (0.85 + 0.1 * l), 0, 1);
    }

    // Asfalto mojado: más especular, algo más oscuro y con brillo más ancho.
    if (this.matAsfalto) {
      Color3.LerpToRef(ASF_SECO, ASF_MOJADO, l, this.matAsfalto.specularColor);
      // De noche el brillo sube para reflejar farolas y cielo; leve luz ambiental azulada.
      this.matAsfalto.specularColor.scaleInPlace(1 + 0.7 * n);
      this.matAsfalto.specularPower = 48 + 34 * l;
      const gris = 1 - 0.32 * l;
      this.matAsfalto.diffuseColor.set(gris, gris, gris);
      this.matAsfalto.emissiveColor.set(0.02 * n, 0.03 * n, 0.06 * n);
    }

    // Lluvia: tasa según intensidad y dirección inclinada por la velocidad del jugador.
    this.lluviaSistema.emitRate = l > 0.02 ? Math.min(this.capacidadLluvia * 1.1, this.tasaDia * 1100 * l) : 0;
    if (vista) {
      const fx = Math.sin(vista.yaw);
      const fz = Math.cos(vista.yaw);
      const vel = limitar(vista.velocidad, -20, 60);
      this.emisor.set(vista.x + fx * 7, 8.5, vista.z + fz * 7);
      const sesgo = -vel * 0.02;
      this.direccionA.set(fx * sesgo - 0.25, -1, fz * sesgo - 0.25);
      this.direccionB.set(fx * sesgo + 0.25, -1, fz * sesgo + 0.25);
    }
  }

  dispose(): void {
    this.lluviaSistema.dispose(false);
    this.cieloNoche.dispose();
    this.texturaLluvia.dispose();
  }
}
