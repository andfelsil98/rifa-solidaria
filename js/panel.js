// Panel "Mis rifas" (index.html): las rifas que la persona creó o administra, crear rifa (creadores),
// y para el dueño la lista de creadores y la importación de la rifa de Bigotes.
import {esc,fechaLarga} from './util.js';
import {coloresDe} from './temas.js';
import {OWNER,correo,entrar,salir,alCambiarSesion,barraNube,enEmulador} from './firebase.js';
import {misRifas,leerCreadores,guardarCreadores} from './rifas.js';
import {importarBigotes,faltaDeBigotes} from './bigotes.js';

const $=id=>document.getElementById(id);
const conEmu=url=>enEmulador?url+(url.includes('?')?'&':'?')+'emulador':url;
const status=(e,i)=>barraNube($('cloudBar'),e,i);
const valido=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
let me='',creadores=[];

function tarjeta(r){
  const c=coloresDe(r),a=document.createElement('a');a.className='card rifa-card';a.href=conEmu(`rifa.html?id=${encodeURIComponent(r.id)}`);
  a.style.cssText=`--c-cielo:${c.cielo};--c-tinta:${c.tinta};--c-acento:${c.acento}`;
  const rol=r.creador===me?'Creador':(r.admins||[]).includes(me)?'Administrador':'Dueño';
  a.innerHTML=`<div class="franja"><small>${esc(r.flyer?.etiqueta||'Rifa')}</small><b>${esc(r.nombre||r.id)}</b></div><div class="info"><span class="rol">${rol}</span><span>Sorteo: ${esc(fechaLarga(r.fechaSorteo||'')||'sin fecha')}</span></div>`;
  return a;
}
async function cargar(){
  const puedeCrear=me===OWNER||creadores.includes(me);
  const rifas=await misRifas(me);
  $('lista').replaceChildren(...rifas.map(tarjeta));
  $('resumen').textContent=rifas.length?`${rifas.length} ${rifas.length===1?'rifa':'rifas'}`:'';
  $('vacio').hidden=rifas.length>0;
  $('vacioTexto').textContent=puedeCrear?'Crea la primera con el botón «Crear rifa».':'Cuando alguien te agregue como administrador de una rifa, va a aparecer aquí. Si quieres crear tus propias rifas, pídele acceso a quien maneja esta herramienta.';
  $('crear').hidden=!puedeCrear;$('crear').href=conEmu('editar.html');
  const falta=me===OWNER?await faltaDeBigotes().catch(()=>'nada'):'nada';
  $('importar').hidden=falta==='nada';
  $('importarTexto').textContent=falta==='parte'?'La importación de la rifa de Bigotes quedó a medias (le falta quedar bloqueada, su foto o su tipo de rifa). Termínala aquí; sus compradores y pagos no se tocan.':'La rifa de Bigotes todavía no aparece en la lista. Sus compradores y pagos ya están guardados; al importarla se crea su ficha (textos, precio, premio y foto) y vuelve a aparecer aquí.';
  $('importarBtn').textContent=falta==='parte'?'Terminar de importar Bigotes':'Importar la rifa de Bigotes';
}
function pintarCreadores(){
  $('creadores').hidden=me!==OWNER;if(me!==OWNER)return;
  $('creadoresLista').replaceChildren(...(creadores.length?creadores:[null]).map(e=>{const li=document.createElement('li');
    if(!e){li.innerHTML='<span class="small">Todavía no hay creadores.</span>';return li}
    li.innerHTML=`<span>${esc(e)}</span>`;const b=document.createElement('button');b.className='btn danger';b.textContent='Quitar';
    b.onclick=async()=>{if(!confirm(`¿Quitar a ${e} de los creadores? Conserva sus rifas, pero no podrá crear nuevas.`))return;await guardar(creadores.filter(x=>x!==e))};
    li.append(b);return li}));
}
async function guardar(lista){try{await guardarCreadores(lista);creadores=lista;pintarCreadores()}catch(e){alert('No se pudo guardar la lista de creadores ('+(e.code||e.message)+').')}}
$('creadorForm').onsubmit=async ev=>{
  ev.preventDefault();const e=$('creadorEmail').value.trim().toLowerCase();
  if(!valido(e)){alert('Escribe un correo válido.');return}
  if(creadores.includes(e)){alert('Ese correo ya está en la lista.');return}
  await guardar([...creadores,e].sort());$('creadorEmail').value='';
};
$('importarBtn').onclick=async()=>{
  const b=$('importarBtn');b.disabled=true;b.textContent='Importando…';
  try{await importarBigotes()}catch(e){alert('No se pudo importar la rifa de Bigotes ('+(e.code||e.message)+'). Puedes intentarlo de nuevo: se hace solo lo que falta.')}
  await cargar().catch(()=>{});b.disabled=false;
};
const login=()=>entrar().catch(e=>status('error',e.code||e.message));
$('entrar').onclick=login;
$('cloudBar').querySelector('.cloud-btn').onclick=()=>me?salir(['rifa-bigotes-v2']):login();
status('loading');
try{
  await alCambiarSesion(async user=>{
    if(!user){me='';status('out');$('fuera').hidden=false;$('panel').hidden=true;return}
    me=correo(user);status('connecting',me);$('fuera').hidden=true;
    try{creadores=await leerCreadores();await cargar();pintarCreadores();$('panel').hidden=false;status('ok',me)}
    catch(e){status('error',e.code||e.message)}
  });
}catch(e){status('unavailable')}
