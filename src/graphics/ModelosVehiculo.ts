/**
 * Fábrica de modelos de vehículo: elige la carrocería según la categoría.
 */
import { TransformNode } from "@babylonjs/core";
import type { Mesh, Scene } from "@babylonjs/core";
import type { MaterialesVehiculo, ResultadoModelo, Rueda } from "./PiezasVehiculo";
import { crearMateriales } from "./PiezasVehiculo";
import { construirF1, construirHipercar, construirMercedes, construirMustang, construirNascar } from "./ModelosAutos";
import { construirMotoGP } from "./ModeloMotoGP";
import { construirMotoApex } from "./MotosApex";
import { aplicarLibrea } from "./Calcomanias";

export interface OpcionesModeloVehiculo {
  tipo: string; // lamborghini | mustang | mercedes | f1 | nascar | motogp
  color: string;
  colorSecundario: string;
  numero?: string;
}

export interface ModeloVehiculo {
  root: TransformNode;
  materiales: MaterialesVehiculo;
  ruedas: Rueda[];
  delanteras: Rueda[];
  llamas: Mesh[];
  alturaFoco: number;
}

/** Construye un vehículo procedural completo y devuelve su nodo raíz y piezas móviles. */
export function crearModeloVehiculo(scene: Scene, opciones: OpcionesModeloVehiculo): ModeloVehiculo {
  const root = new TransformNode("vehiculo_" + opciones.tipo, scene);
  const materiales = crearMateriales(scene, opciones.color, opciones.colorSecundario);
  let resultado: ResultadoModelo;
  let alturaFoco = 1.0;

  switch (opciones.tipo) {
    case "vectra":
    case "pulso":
    case "cumbre":
      resultado = construirMotoApex(scene, root, materiales, opciones.tipo);
      return { root, materiales, ...resultado, alturaFoco: opciones.tipo === "cumbre" ? 1.5 : 1.4 };
    case "f1":
      resultado = construirF1(scene, root, materiales);
      alturaFoco = 0.95;
      break;
    case "nascar":
      resultado = construirNascar(scene, root, materiales, opciones.numero);
      alturaFoco = 1.25;
      break;
    case "motogp":
      resultado = construirMotoGP(scene, root, materiales);
      alturaFoco = 1.4;
      break;
    case "mustang":
      resultado = construirMustang(scene, root, materiales);
      alturaFoco = 1.25;
      break;
    case "mercedes":
      resultado = construirMercedes(scene, root, materiales);
      alturaFoco = 1.2;
      break;
    default:
      // "lamborghini" y cualquier tipo desconocido usan la carrocería de superauto.
      resultado = construirHipercar(scene, root, materiales);
      alturaFoco = 0.95;
      break;
  }
  // Librea procedimental: colores combinados + calcomanías alusivas (sin logotipos reales).
  aplicarLibrea(
    opciones.tipo,
    { color: opciones.color, colorSecundario: opciones.colorSecundario },
    root,
    scene,
    materiales,
    opciones.numero,
  );
  return { root, materiales, ...resultado, alturaFoco };
}
