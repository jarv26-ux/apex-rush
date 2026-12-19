import { Color3, DynamicTexture, Mesh, StandardMaterial, VertexData } from "@babylonjs/core";
import type { Scene } from "@babylonjs/core";
import { crearAleatorio } from "../core/Formato";
import type { Pista } from "../systems/Pista";
import { contextoTexto } from "./Texturas";

export function crearTexturaPradera(scene: Scene): DynamicTexture {
  const lado=128, tex=new DynamicTexture("pradera",{width:lado,height:lado},scene,true);
  const ctx=contextoTexto(tex),pixels=ctx.createImageData(lado,lado),rng=crearAleatorio(20261219);
  for(let y=0;y<lado;y++)for(let x=0;x<lado;x++){
    const u=x/lado*2*Math.PI,v=y/lado*2*Math.PI,t=8*Math.sin(2*u+v)+8*Math.cos(u-3*v)+5*Math.sin(5*u+4*v)+17*(rng()-.5);
    pixels.data.set([63+t,86+t,42+t*.68,255],(y*lado+x)*4);
  }
  ctx.putImageData(pixels,0,0);tex.update();
  tex.uScale=96;tex.vScale=96;tex.anisotropicFilteringLevel=4;return tex;
}

export function crearHorizonte(scene: Scene,pista: Pista,movil: boolean):void {
  const n=movil?64:96,fuera=pista.config.radioBase+pista.config.lobulos.reduce((s,l)=>s+Math.abs(l.amplitud),pista.ancho+85);
  for(const lejos of [true,false]){
    const radios=[fuera+(lejos?300:0),fuera+(lejos?420:70),fuera+(lejos?530:145),fuera+(lejos?650:225)];
    const pos:number[]=[], ind:number[]=[], normales:number[]=[], colores:number[]=[];
    const base=Color3.FromHexString(lejos?"#53636a":"#354639"), cima=Color3.FromHexString(lejos?"#858384":"#626255");
    for(let j=0;j<radios.length;j++)for(let i=0;i<n;i++){
      const a=i/n*2*Math.PI,b=a+(lejos?.62:0),y=[-.045,.42,1,-.045][j];
      const perfil=41+24*Math.sin(4*b+.25)+11*Math.sin(9*b)+8*Math.cos(15*b);
      pos.push(Math.cos(a)*radios[j],y<0?y:y*(14+perfil)*(lejos?2.15:1),Math.sin(a)*radios[j]);
      const c=Color3.Lerp(base,cima,Math.max(0,y)*(.68+.14*Math.cos(8*b)));colores.push(c.r,c.g,c.b,1);
      if(j+1<radios.length){const p=j*n+i,q=j*n+(i+1)%n;ind.push(p,q,p+n,q,q+n,p+n);}
    }
    VertexData.ComputeNormals(pos,ind,normales,{useRightHandedSystem:scene.useRightHandedSystem});
    const data=new VertexData();data.positions=pos;data.indices=ind;data.normals=normales;data.colors=colores;
    const mesh=new Mesh(lejos?"cordilleraLejana":"colinas",scene);data.applyToMesh(mesh);
    const material=new StandardMaterial("mat_"+mesh.name,scene);
    material.backFaceCulling=false;material.specularColor=Color3.Black();material.emissiveColor=new Color3(.055,.055,.06);
    mesh.material=material;mesh.isPickable=false;mesh.freezeWorldMatrix();
  }
}
