// Resumen para quien maneja una rifa (parte de arriba de rifa.html): días que faltan, quién debe,
// mensaje para promocionar por WhatsApp, recordatorio de pago y el pie. Sin DOM, para poder probarlo.
import {money,premioTexto,fold,phoneKey,when} from './util.js';
import {paidAmount} from './pagos.js';
import {tipo} from './tipos.js';

const EMOJI={vehiculos:'🚗',electro:'📺',belleza:'💄',dinero:'💵',licores:'🍾',mascotas:'🐾',solidaria:'🎗️',otro:'🎁'};
export const emojiTipo=id=>EMOJI[tipo(id).id];

const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const partes=iso=>{const [y,m,d]=String(iso||'').split('-').map(Number);return y&&m&&d?[y,m,d]:null};

// Días entre hoy y el día del sorteo, por fecha del calendario (no por horas): 0 = hoy, negativo = ya pasó.
export function diasParaSorteo(iso,hoy=new Date()){
  const p=partes(iso);if(!p)return NaN;
  return Math.round((Date.UTC(p[0],p[1]-1,p[2])-Date.UTC(hoy.getFullYear(),hoy.getMonth(),hoy.getDate()))/864e5);
}
export function textoFaltan(d){
  if(Number.isNaN(d))return '';
  return d>1?`Faltan ${d} días`:d===1?'Es mañana':d===0?'Es hoy':'Ya se jugó';
}
export function fechaConDia(iso){
  const p=partes(iso);if(!p)return '';
  return `${DIAS[new Date(p[0],p[1]-1,p[2]).getDay()]} ${p[2]} de ${MESES[p[1]-1]}`;
}

// Compradores agrupados por celular (o por nombre si no hay celular), con sus números, lo pagado, lo que deben
// y sus comentarios; de quien más debe a quien menos, y en empate por nombre.
export function compradores(numeros,precio){
  const grupos=new Map();
  Object.keys(numeros).sort().forEach(n=>{
    const x=numeros[n],k=phoneKey(x.phone)||'nombre:'+fold(String(x.name||'').trim());
    if(!grupos.has(k))grupos.set(k,{name:x.name,phone:x.phone,numeros:[],pagado:0,debe:0,notas:[]});
    const g=grupos.get(k),v=paidAmount(x,precio),nota=String(x.note||'').trim();
    g.numeros.push(n);g.pagado+=v;g.debe+=precio-v;if(nota&&!g.notas.includes(nota))g.notas.push(nota);
  });
  return [...grupos.values()].sort((a,b)=>b.debe-a.debe||fold(a.name).localeCompare(fold(b.name)));
}
// Solo quienes tienen plata pendiente.
export const deudores=(numeros,precio)=>compradores(numeros,precio).filter(g=>g.debe>0);

// Enlace para abrir un chat de WhatsApp. Un celular colombiano de 10 cifras (3xx…) recibe el indicativo 57.
export function enlaceWhatsApp(phone,texto=''){
  let d=phoneKey(phone);
  if(d.length===10&&d[0]==='3')d='57'+d;
  if(d.length<11)return '';
  return `https://wa.me/${d}`+(texto?`?text=${encodeURIComponent(texto)}`:'');
}

const lista=xs=>xs.length<2?xs.join(''):xs.slice(0,-1).join(', ')+' y '+xs[xs.length-1];
const titulo=r=>{const F=r.flyer||{};return [F.frase,F.titulo?`*${F.titulo}*`:''].filter(Boolean).join(' ')||`*${r.nombre}*`};

// Mensaje listo para pegar en un grupo o un estado de WhatsApp.
export function mensajeWhatsApp(rifa,numeros){
  const F=rifa.flyer||{},P=rifa.precio||0,premio=premioTexto(rifa.premio),libres=[];
  for(let i=0;i<100;i++){const n=String(i).padStart(2,'0');if(!numeros[n])libres.push(n)}
  const nombrePremio=fold([F.titulo,rifa.nombre].join(' '));
  const out=[`${emojiTipo(rifa.tipo)} *${F.etiqueta||'RIFA'}*`,titulo(rifa)];
  if(premio&&!nombrePremio.includes(fold(premio)))out.push(`🏆 Premio: *${premio}*`);
  out.push('',`🎟 Cada número: *${money(P)}*`);
  const fecha=fechaConDia(rifa.fechaSorteo);
  if(fecha)out.push(`🗓 Juega el ${fecha}`+(rifa.loteria?` con la ${rifa.loteria}`:''));
  out.push('',libres.length?`✅ Queda${libres.length===1?'':'n'} *${libres.length} número${libres.length===1?'':'s'}*:\n${libres.join(', ')}`:'✅ ¡Ya se vendieron todos los números!');
  const pagos=(rifa.pagos||[]).filter(p=>p.valor);
  if(pagos.length)out.push('','💳 Paga '+pagos.map(p=>`${p.etiqueta?'por '+p.etiqueta+' ':''}al ${p.valor}`).join(' o '));
  if(libres.length)out.push('','¡Escríbeme y te aparto el tuyo!');
  return out.join('\n');
}

// Mensaje para recordarle a una persona lo que debe.
export function recordatorio(rifa,d){
  const nombre=String(d.name||'').trim().split(/\s+/)[0];
  const nums=d.numeros.length===1?`el número ${d.numeros[0]}`:`los números ${lista(d.numeros)}`;
  return `Hola ${nombre}, te escribo por la rifa «${rifa.nombre}». Tienes ${nums} y quedan pendientes ${money(d.debe)}. ¡Gracias!`;
}

// Fecha (ISO) de la venta o el pago más reciente; '' si no hay nada.
export function ultimoMovimiento(numeros){
  let max='';
  for(const x of Object.values(numeros))for(const f of [x.createdAt,x.paidAt,...(x.pagos||[]).map(p=>p.fecha)])if(f&&f>max)max=f;
  return max;
}

export function pieAdmin(rifa,ultimo){
  const out=[`Creada por ${rifa.creador||'—'}`];
  if(rifa.admins?.length)out.push('La manejan también: '+rifa.admins.join(', '));
  if(ultimo)out.push('Último movimiento: '+when(ultimo));
  return out.join(' · ');
}
