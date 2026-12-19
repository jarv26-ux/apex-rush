const ORIGINS = new Set(["https://jarv26-ux.github.io","https://apex-rush-carreras.jarv26.chatgpt.site"]);
const LOCAL = /^http:\/\/(?:localhost|127\.0\.0\.1):(?:5173|4173)$/;
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LOBBY=900000, RACE=2100000, START=4000;
const CODE=/^[A-HJ-NP-Z2-9]{6}$/, ID=/^[a-z0-9][a-z0-9_-]{0,31}$/, TOKEN=/^[0-9a-f-]{36}$/;
class Fault extends Error { constructor(status,text){super(text);this.status=status;} }
const fail=(status,text)=>{throw new Fault(status,text);};
const query=(db,sql,...args)=>db.prepare(sql).bind(...args).first();
const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>ABC[x&31]).join("");
const id=(s)=>{if(typeof s!=="string"||!ID.test(s))fail(400,"Selección inválida.");return s;};
const codigo=(s)=>{const c=typeof s==="string"?s.trim().toUpperCase():"";if(!CODE.test(c))fail(400,"Código de sala inválido.");return c;};
const token=(s)=>{if(typeof s!=="string"||!TOKEN.test(s))fail(401,"Sesión inválida.");return s;};
const rango=(n,min,max)=>typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;
function poseOf(p){
 if(p==null)return null;
 if(typeof p!=="object"||Array.isArray(p)||!rango(p.x,-5000,5000)||!rango(p.z,-5000,5000)||!rango(p.yaw,-10000,10000)||!rango(p.vel,-500,500)||!Number.isInteger(p.lap)||!rango(p.lap,0,3)||!Number.isSafeInteger(p.seq)||!rango(p.seq,0,2147483647)||(p.dist!=null&&!rango(p.dist,-100,50000)))fail(400,"Movimiento inválido.");
 return {x:p.x,z:p.z,yaw:p.yaw,vel:p.vel,lap:p.lap,seq:p.seq,...(p.dist!=null?{dist:p.dist}:{}),...(p.lap===3&&p.fin?{fin:true}:{})};
}
async function read(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get("content-type")||""))fail(415,"Formato JSON requerido.");
 if(Number(req.headers.get("content-length"))>2048||!req.body)fail(413,"Solicitud demasiado grande.");
 const reader=req.body.getReader();let bytes=0,s="";const td=new TextDecoder();
 try{for(;;){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>2048){await reader.cancel();fail(413,"Solicitud demasiado grande.");}s+=td.decode(value,{stream:true});}s+=td.decode();}finally{reader.releaseLock();}
 let data;try{data=JSON.parse(s);}catch{fail(400,"JSON inválido.");}
 if(!data||typeof data!=="object"||Array.isArray(data))fail(400,"JSON inválido.");return data;
}
function result(r,t,now,includeToken=false){
 const slot=r.t0===t?0:1;
 const jugadores=[{slot:0,vehiculo:r.v0,fuera:!!r.l0,pose:r.p0?JSON.parse(r.p0):null}];
 if(r.t1)jugadores.push({slot:1,vehiculo:r.v1,fuera:!!r.l1,pose:r.p1?JSON.parse(r.p1):null});
 return {codigo:r.codigo,slot,...(includeToken?{token:t}:{}),room:{codigo:r.codigo,modo:r.modo,pista:r.pista,host:0,inicio:r.inicio,ahora:now,jugadores}};
}
const SELECT="SELECT * FROM salas WHERE codigo=?1 AND vence>?2";
async function route(req,db,path){
 if((path==="/"||path==="/salud")&&req.method==="GET")return {ok:true,version:1,jugadoresMax:2};
 if(!["/crear","/unir","/estado","/iniciar","/salir"].includes(path))fail(404,"Ruta desconocida.");
 if(req.method!=="POST")fail(405,"Método no permitido.");
 const b=await read(req), now=Date.now();
 if(path==="/crear"){
  const v=id(b.vehiculo), t=crypto.randomUUID();
  if(b.modo!=="carrera"||b.pista!=="urbano")fail(400,"Modo o pista en línea inválidos.");
  await db.prepare("DELETE FROM salas WHERE codigo IN (SELECT codigo FROM salas WHERE vence<=?1 LIMIT 32)").bind(now).run();
  for(let i=0;i<5;i++){
   const r=await query(db,"INSERT OR IGNORE INTO salas(codigo,modo,pista,t0,v0,vence) VALUES(?1,?2,?3,?4,?5,?6) RETURNING *",randomCode(),b.modo,b.pista,t,v,now+LOBBY);
   if(r)return result(r,t,now,true);
  }
  fail(503,"No se pudo generar el código. Intenta otra vez.");
 }
 const c=codigo(b.codigo);
 if(path==="/unir"){
  const v=id(b.vehiculo),t=crypto.randomUUID();
  const r=await query(db,"UPDATE salas SET t1=?3,v1=?4,p1=NULL,vence=?5 WHERE codigo=?1 AND vence>?2 AND t1 IS NULL AND inicio IS NULL RETURNING *",c,now,t,v,now+LOBBY);
  if(r)return result(r,t,now,true);
  if(!await query(db,SELECT,c,now))fail(404,"Sala no encontrada o vencida.");
  fail(409,"La sala está llena o la carrera ya empezó.");
 }
 const t=token(b.token);
 const base=await query(db,SELECT,c,now);
 if(!base)fail(404,"Sala no encontrada o vencida.");
 if(base.t0!==t&&base.t1!==t)fail(403,"No perteneces a esta sala.");
 const slot=base.t0===t?0:1, member=slot===0?"t0":"t1", left=slot===0?"l0":"l1";
 if(path==="/salir"){
  if(base.inicio!==null)await db.prepare("UPDATE salas SET "+left+"=1 WHERE codigo=?1 AND "+member+"=?2").bind(c,t).run();
  else if(slot===0)await db.prepare("DELETE FROM salas WHERE codigo=?1 AND t0=?2 AND inicio IS NULL").bind(c,t).run();
  else await db.prepare("UPDATE salas SET t1=NULL,v1=NULL,p1=NULL WHERE codigo=?1 AND t1=?2 AND inicio IS NULL").bind(c,t).run();
  return {ok:true};
 }
 if(base[left])fail(410,"Ya saliste de esta sala.");
 if(path==="/iniciar"){
  if(slot!==0)fail(403,"Solo el anfitrión puede iniciar.");
  if(base.inicio!==null)return result(base,t,now);
  const r=await query(db,"UPDATE salas SET inicio=?4,vence=?5 WHERE codigo=?1 AND vence>?2 AND t0=?3 AND t1 IS NOT NULL AND inicio IS NULL RETURNING *",c,now,t,now+START,now+START+RACE);
  if(!r){const s=await query(db,SELECT,c,now);if(s?.t0===t&&s.inicio!==null)return result(s,t,now);fail(409,"Hace falta otro piloto.");}
  return result(r,t,now);
 }
 const p=poseOf(b.pose);
 if(p?.fin)p.fin=now;
 const col=slot===0?"p0":"p1";
 const r=await query(db,"UPDATE salas SET vence=CASE WHEN inicio IS NULL THEN ?4 ELSE vence END, "+col+"=CASE WHEN ?5 IS NOT NULL AND inicio IS NOT NULL AND inicio<=?2 AND ("+col+" IS NULL OR (json_extract("+col+",'$.fin') IS NULL AND json_extract("+col+",'$.seq')<?6 AND json_extract("+col+",'$.lap')<=?7)) THEN ?5 ELSE "+col+" END WHERE codigo=?1 AND vence>?2 AND "+member+"=?3 AND "+left+"=0 RETURNING *",c,now,t,now+LOBBY,p?JSON.stringify(p):null,p?.seq??-1,p?.lap??0);
 if(!r)fail(404,"La sala se cerró.");return result(r,t,now);
}
export default {async fetch(req,env){
 const o=req.headers.get("origin"), allow=!o||ORIGINS.has(o)||LOCAL.test(o);
 const h=new Headers({"cache-control":"no-store","content-type":"application/json; charset=utf-8","vary":"Origin","x-content-type-options":"nosniff"});
 if(o&&allow)h.set("access-control-allow-origin",o);
 const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:h});
 if(!allow)return respond({error:"Origen no permitido."},403);
 if(req.method==="OPTIONS"){
  h.set("access-control-allow-methods","GET, POST, OPTIONS");h.set("access-control-allow-headers","Content-Type");h.set("access-control-max-age","600");
  return new Response(null,{status:204,headers:h});
 }
 try{return respond(await route(req,env.DB,new URL(req.url).pathname.replace(/\/$/,"")||"/"));}
 catch(e){if(e instanceof Fault)return respond({error:e.message},e.status);console.error("Servidor Apex Rush:",e);return respond({error:"Servidor de carreras no disponible."},503);}
}};
