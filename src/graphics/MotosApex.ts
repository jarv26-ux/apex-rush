import { MeshBuilder } from "@babylonjs/core";
import type { Material, Scene, TransformNode } from "@babylonjs/core";
import { caja, cilindro, crearLlamas, crearRueda } from "./PiezasVehiculo";
import type { MaterialesVehiculo, ResultadoModelo } from "./PiezasVehiculo";

export function construirMotoApex(scene: Scene, root: TransformNode, m: MaterialesVehiculo, tipo: "vectra" | "pulso" | "cumbre"): ResultadoModelo {
  const rally = tipo === "cumbre", sport = tipo === "vectra", alza = rally ? .12 : 0;
  const bola = (n: string, d: [number, number, number], p: [number, number, number], mat: Material, giro = 0) => {
    const pieza = MeshBuilder.CreateSphere(n, { diameter: 1, segments: 10 }, scene);
    pieza.scaling.set(...d); pieza.position.set(...p); pieza.rotation.x = giro;
    pieza.material = mat; pieza.parent = root; pieza.isPickable = false;
  };
  caja("motor", [.34,.37,.45], [0,.56+alza,.04], m.negro, root, scene);
  bola("tanque", [.42,.32,.62], [0,.91+alza,.16], m.carroceria, -.22);
  bola("sillin", [.30,.095,.54], [0,.95+alza,-.39], m.negro, -.14);
  bola("colin", [.32,.19,.41], [0,.91+alza,-.65], m.carroceria, .12);
  caja("stop", [.17,.045,.036], [0,.925+alza,-.84], m.luzRoja, root, scene);
  caja("barraManillar", [rally?.74:.60,.04,.05], [0,1.08+alza,.44], m.negro, root, scene);
  for (const lado of [-1, 1]) {
    cilindro("horquilla", .054, .058, .65+alza, [.105*lado,.61+alza/2,.69], m.llanta, root, scene, [-.30,0,0], 8);
    caja("basculante", [.07,.11,.63], [.155*lado,.41+alza/2,-.38], m.secundario, root, scene, [-.1,0,0]);
    if (sport) {
      bola("carenadoCompleto", [.18,.45,.87], [.19*lado,.72,.32], m.carroceria, -.18);
      caja("franjaInferior", [.045,.07,.43], [.272*lado,.61,.24], m.secundario, root, scene, [-.10,0,0]);
      caja("faroFino", [.125,.057,.044], [.11*lado,.87,.977], m.luzBlanca, root, scene,[0,lado*.16,lado*.14]);
    } else if (rally) {
      caja("protector", [.13,.36,.36], [.19*lado,.79+alza,.35], m.carroceria, root, scene,[-.22,0,0]);
      caja("protectorMano", [.16,.075,.08], [.32*lado,1.1+alza,.47], m.secundario, root, scene);
    } else {
      caja("chasisExpuesto", [.06,.08,.52], [.19*lado,.75,-.01], m.carroceria, root, scene,[.29,0,0]);
      bola("tapaMotor", [.09,.24,.23], [.18*lado,.54,.10], m.llanta);
    }
  }
  if (sport) {
    bola("morroAerodinamico", [.38,.29,.49], [0,.91,.76], m.carroceria,-.22);
    bola("cupulaBaja", [.33,.15,.24], [0,1.064,.65], m.cristal,-.32);
  } else if (rally) {
    bola("guardabarroAlto", [.26,.105,.66], [0,.87,.73], m.secundario);
    caja("torreRally", [.27,.34,.18], [0,1.01+alza,.79], m.carroceria, root, scene,[-.22,0,0]);
    caja("pantallaRally", [.26,.26,.054], [0,1.27+alza,.71], m.cristal, root, scene,[-.20,0,0]);
    caja("faroRally", [.19,.16,.056], [0,1.01+alza,.909], m.luzBlanca, root, scene);
  } else {
    cilindro("carcasaFaroRedondo", .245,.23,.13,[0,.89,.78],m.negro,root,scene,[Math.PI/2,0,0],16);
    cilindro("faroRedondo", .195,.195,.018,[0,.89,.85],m.luzBlanca,root,scene,[Math.PI/2,0,0],16);
  }
  const escapeY = rally ? .76 : .47;
  cilindro("escape", .10,.125,.38,[.26,escapeY,-.60],m.llanta,root,scene,[Math.PI/2,0,0],10);
  bola("torsoPiloto", [.37,.48,.24],[0,(sport ? 1.20:1.31)+alza,-.19],m.secundario,sport?.62:.28);
  const cascoY = (sport?1.44:1.59)+alza;
  bola("cascoPiloto", [.27,.29,.31],[0,cascoY,.04],m.carroceria);
  bola("visorPiloto", [.245,.110,.075],[0,cascoY+.013,.166],m.cristal);
  for(const lado of [-1,1]){
    bola("brazoPiloto",[.11,.12,.5],[.218*lado,1.15+alza,.13],m.secundario,sport?.47:.63);
    bola("musloPiloto",[.145,.17,.46],[.198*lado,.86+alza,-.17],m.secundario,.56);
    bola("botaPiloto",[.13,.37,.13],[.218*lado,.61+alza,-.14],m.negro,-.37);
  }
  const ruedas=[crearRueda("ruedaDel",0,.80,rally?.39:.34,rally?.105:.15,scene,root,m),crearRueda("ruedaTras",0,-.72,rally?.37:.35,rally?.14:.21,scene,root,m)];
  return {ruedas,delanteras:[],llamas:crearLlamas("llama",[[.26,escapeY,-.83]],scene,root,m.llama)};
}
