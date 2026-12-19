import { describe, expect, it } from "vitest";
import { Carrera } from "../src/systems/Carrera";
import { CONFIG_PISTA, obtenerCategoria } from "../src/systems/Catalogo";
import { entradaNeutra } from "../src/systems/FisicaAuto";
import { Pista } from "../src/systems/Pista";

describe("duelo con reloj compartido", () => {
 it("ubica a ambos pilotos en carriles distintos a la misma altura", () => {
   const pista=new Pista(CONFIG_PISTA);
   const crear=(carrilOnline:number)=>new Carrera({pista,categoria:obtenerCategoria("vectra"),vueltas:3,rivales:0,separacionSalida:7,carrilOnline});
   const h=crear(0), g=crear(1);
   const p=pista.posicionEn(-3.5);
   expect(h.distancia).toBe(g.distancia);
   expect(Math.hypot(h.estadoJugador.x-g.estadoJugador.x,h.estadoJugador.z-g.estadoJugador.z)).toBeCloseTo(6);
   expect(h.estadoJugador.x).toBeCloseTo(p.x-p.rx*3);
   expect(g.estadoJugador.x).toBeCloseTo(p.x+p.rx*3);
   expect(h.rivales).toHaveLength(0);
 });
 it("no adelanta la salida si el render va por delante del servidor", () => {
   const c=new Carrera({pista:new Pista(CONFIG_PISTA),categoria:obtenerCategoria("cumbre"),vueltas:3,rivales:0,separacionSalida:7,carrilOnline:1});
   const distancia=c.distancia;
   for(let i=0;i<130;i++) c.paso(.05,{...entradaNeutra(),acelerar:1},.2);
   expect(c.fase).toBe("cuenta");
   expect(c.distancia).toBe(distancia);
   expect(c.paso(.016,entradaNeutra(),0)).toEqual([{tipo:"cuenta",valor:"ya"}]);
   expect(c.fase).toBe("corriendo");
 });
});
