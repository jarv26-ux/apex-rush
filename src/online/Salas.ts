export const SERVICIO_SALAS = "https://apex-rush-salas.jarv26.chatgpt.site";
export interface Pose {
  x: number; z: number; yaw: number; vel: number; lap: number; dist?: number; fin?: number; seq: number;
}
export interface Sala {
  codigo: string; modo: string; pista: string; host: number; inicio: number | null; ahora: number;
  jugadores: {slot: number; vehiculo: string; pose: Pose | null; fuera?: boolean}[];
}
export interface Sesion {codigo: string; token: string; slot: number; room: Sala}
interface Estado {room: Sala}
export async function salasApi<T>(ruta: string, body: Record<string,unknown>): Promise<T> {
  const res = await fetch(SERVICIO_SALAS + ruta, {
    method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body),
    credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(5500),
  });
  const data = await res.json() as T & {error?:string};
  if (!res.ok) throw new Error(data.error || "No se pudo conectar con la sala.");
  return data;
}
export class SalaActiva {
  room: Sala;
  private desfase: number;
  private solicitud = false;
  private siguiente = 0;
  private consecutivo = 0;
  private fallo = false;
  private cerrada = false;
  constructor(private sesion: Sesion) {
    this.room = sesion.room;
    this.desfase = this.room.ahora - Date.now();
  }
  get propia() { return this.room.jugadores.find(j => j.slot === this.sesion.slot); }
  get rival() { return this.room.jugadores.find(j => j.slot !== this.sesion.slot); }
  get slot() { return this.sesion.slot; }
  get sinConexion() { return this.fallo; }
  get agotada() { return this.cerrada; }
  get tiempoServidor() { return Date.now() + this.desfase; }
  async refrescar(ruta = "/estado", pose?: Pose): Promise<void> {
    const antes = Date.now();
    const datos = await salasApi<Estado>(ruta, {codigo:this.sesion.codigo, token:this.sesion.token, ...(pose ? {pose} : {})});
    this.desfase = datos.room.ahora - (antes + Date.now()) / 2;
    this.room = datos.room;
  }
  transmitir(pose: Omit<Pose,"seq">): void {
    const ahora = performance.now();
    if (this.cerrada || this.solicitud || ahora < this.siguiente) return;
    this.solicitud = true;
    this.siguiente = ahora + 160;
    void this.refrescar("/estado", {...pose,seq:++this.consecutivo}).then(
      () => { this.fallo = false; },
      () => { this.fallo = true; this.siguiente = performance.now() + 800; },
    ).finally(() => {this.solicitud = false;});
  }
  salir(): void {
    if (this.cerrada) return;
    this.cerrada = true;
    void salasApi("/salir", {codigo:this.sesion.codigo,token:this.sesion.token}).catch(() => undefined);
  }
}
