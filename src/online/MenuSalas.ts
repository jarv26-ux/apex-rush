import { SalaActiva, salasApi } from "./Salas";
import type { Sesion } from "./Salas";
import "./salas.css";

export class MenuSalas {
  private readonly boton = document.createElement("button");
  private readonly dialogo = document.createElement("dialog");
  private sesion: SalaActiva | null = null;
  private intervalo = 0;
  private pendiente = false;
  private generacion = 0;
  private readonly codigo: HTMLInputElement;
  private readonly mensaje: HTMLElement;
  private readonly acciones: HTMLElement;
  private readonly espera: HTMLElement;
  private readonly iniciar: HTMLButtonElement;
  private readonly compartir: HTMLButtonElement;
  constructor(contenedor: HTMLElement, private vehiculo: () => string, private alJugar: (sala:SalaActiva)=>void) {
    this.boton.type = "button";
    this.boton.className = "apex-online";
    this.boton.textContent = "Multijugador";
    this.dialogo.className = "apex-salas";
    this.dialogo.setAttribute("aria-labelledby","titulo-sala");
    this.dialogo.innerHTML = '<h2 id="titulo-sala">Carrera en línea</h2><div class="apex-acciones"><p>Elige tu vehículo en el menú. Dos pilotos, tres vueltas.</p><button type="button" data-crear>Crear sala</button><form><label for="apex-codigo">Código de sala</label><div class="apex-campo"><input id="apex-codigo" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123" pattern="[A-Za-z0-9]{6}" required><button type="submit">Unirme</button></div></form></div><div class="apex-espera" hidden><strong class="apex-codigo-visible"></strong><button type="button" data-compartir>Copiar enlace</button><button type="button" data-iniciar hidden>Iniciar carrera</button></div><p class="apex-estado" role="status" aria-live="polite"></p><button type="button" data-cerrar>Volver</button>';
    this.codigo=this.dialogo.querySelector("input")!;
    this.mensaje=this.dialogo.querySelector(".apex-estado")!;
    this.acciones=this.dialogo.querySelector(".apex-acciones")!;
    this.espera=this.dialogo.querySelector(".apex-espera")!;
    this.iniciar=this.dialogo.querySelector("[data-iniciar]")!;
    this.compartir=this.dialogo.querySelector("[data-compartir]")!;
    this.dialogo.querySelector<HTMLButtonElement>("[data-crear]")!.onclick = () => void this.abrirSala(false);
    this.dialogo.querySelector("form")!.onsubmit = (e) => {e.preventDefault();void this.abrirSala(true);};
    this.dialogo.querySelector<HTMLButtonElement>("[data-cerrar]")!.onclick = () => this.cerrar();
    this.dialogo.addEventListener("cancel",e=>{e.preventDefault(); this.cerrar();});
    this.boton.onclick=()=>this.abrir();
    this.iniciar.onclick=()=>void this.consultar(true);
    this.compartir.onclick=()=>void this.copiar();
    contenedor.append(this.boton,this.dialogo);
    const enlace = new URL(location.href);
    const codigo = enlace.searchParams.get("sala");
    if (codigo && /^[A-Z0-9]{6}$/i.test(codigo)) {
      this.codigo.value=codigo.toUpperCase();
      enlace.searchParams.delete("sala");
      history.replaceState(null,"",enlace);
      this.abrir();
    }
  }
  private abrir(): void {
    if (this.dialogo.open) return;
    this.acciones.hidden=false;
    this.espera.hidden=true;
    this.mensaje.textContent="";
    this.dialogo.showModal();
  }
  private async abrirSala(unirse: boolean): Promise<void> {
    if(this.pendiente) return;
    const gen = this.generacion;
    this.pendiente=true;
    this.mensaje.textContent = unirse ? "Entrando…" : "Creando sala…";
    try {
      const datos=await salasApi<Sesion>(unirse?"/unir":"/crear",{
        ...(unirse ? {codigo:this.codigo.value.trim().toUpperCase()} : {modo:"carrera",pista:"urbano"}),
        vehiculo:this.vehiculo(),
      });
      if(gen!==this.generacion) {new SalaActiva(datos).salir();return;}
      this.sesion=new SalaActiva(datos);
      this.acciones.hidden=true;
      this.espera.hidden=false;
      this.espera.querySelector("strong")!.textContent=datos.codigo;
      this.actualizar();
      this.intervalo=window.setInterval(()=>void this.consultar(),420);
    } catch(e) {
      if(gen===this.generacion) this.mensaje.textContent = e instanceof Error ? e.message : "No hay conexión.";
    } finally { if(gen===this.generacion) this.pendiente=false; }
  }
  private async consultar(arrancar = false): Promise<void> {
    const s=this.sesion;
    if(!s||this.pendiente) return;
    const gen=this.generacion;
    this.pendiente=true;
    try {
      await s.refrescar(arrancar?"/iniciar":"/estado");
      if(gen===this.generacion) this.actualizar();
    } catch(e) {
      if(gen===this.generacion) this.mensaje.textContent = e instanceof Error ? e.message : "Reconectando…";
    } finally {if(gen===this.generacion) this.pendiente=false;}
  }
  private actualizar(): void {
    const s=this.sesion;
    if (!s) return;
    const listos=s.room.jugadores.length===2;
    this.iniciar.hidden=s.slot!==s.room.host || !listos;
    if (s.room.inicio!==null && listos) {
      this.sesion=null;
      this.cerrar();
      this.alJugar(s);
      return;
    }
    this.mensaje.textContent=listos?(s.slot===s.room.host?"2 de 2 pilotos. Ya puedes iniciar.":"2 de 2 pilotos. Esperando al anfitrión."):"1 de 2 pilotos. Comparte el código.";
  }
  private async copiar(): Promise<void> {
    const codigo=this.sesion?.room.codigo;
    if(!codigo)return;
    const enlace=new URL(location.href);
    enlace.searchParams.set("sala",codigo);
    try {await navigator.clipboard.writeText(enlace.href);this.mensaje.textContent="Enlace copiado.";}
    catch {this.mensaje.textContent="Comparte el código "+codigo+" en el otro celular.";}
  }
  private cerrar():void {
    ++this.generacion;
    this.pendiente=false;
    window.clearInterval(this.intervalo);
    this.sesion?.salir();
    this.sesion=null;
    if(this.dialogo.open)this.dialogo.close();
  }
  dispose():void {this.cerrar();this.boton.remove();this.dialogo.remove();}
}
