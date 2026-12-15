// Crear (editar.html) y editar (editar.html?id=…) una rifa, con la vista previa del flyer al día.
// Crean rifas el dueño y los correos de la lista de creadores; editan el dueño y quien la creó. El resto lo
// impiden las reglas de Firestore (por ejemplo, cambiar el precio cuando ya hay números vendidos).
import {money,parseMoney,slugify,slugValido,esc,premioTexto,activarCamposPlata} from './util.js';
import {TEMAS,coloresDe,acentoLegible,aplicarTema} from './temas.js';
import {TIPOS,tipo,iconoSvg} from './tipos.js';
import {createFlyer,imagenDe} from './flyer.js';
import {achicarFoto} from './foto.js';
import {OWNER,correo,entrar,salir,alCambiarSesion,barraNube,enEmulador,iniciar} from './firebase.js';
import {crearRifa,actualizarRifa,guardarFoto,leerFoto,leerCreadores} from './rifas.js';

const $=id=>document.getElementById(id);
const conEmu=url=>enEmulador?url+(url.includes('?')?'&':'?')+'emulador':url;
const status=(e,i)=>barraNube($('cloudBar'),e,i);
const valido=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const idEditar=new URLSearchParams(location.search).get('id');

let me='',creadaId=null,original=null,admins=[],fotoUrl=null,fotoImg=null,fotoCambiada=false,enlaceTocado=false;

function estado(titulo,texto){document.title=titulo;$('editor').hidden=true;$('estado').hidden=false;$('estadoTitulo').textContent=titulo;$('estadoTexto').innerHTML=texto;$('estadoVolver').href=conEmu('index.html')}

// ——— Temas ———
$('temas').innerHTML=TEMAS.map(t=>`<label class="opcion"><input type="radio" name="tema" value="${t.id}"><span class="muestra"><i style="background:${t.cielo}"></i><i style="background:${t.tinta}"></i><i style="background:${t.acento}"></i></span>${esc(t.nombre)}</label>`).join('');

// ——— Tipos de rifa ———
$('tipos').innerHTML=TIPOS.map(t=>`<label class="opcion opcion-tipo"><input type="radio" name="tipo" value="${t.id}"><span class="tipo-ico"><svg viewBox="0 0 100 100" aria-hidden="true">${iconoSvg(t.principal)}</svg></span>${esc(t.nombre)}</label>`).join('');

// ——— Leer y llenar el formulario ———
const v=id=>$(id).value.trim();
const radio=name=>document.querySelector(`input[name="${name}"]:checked`)?.value;
function leer(){
  const pagos=[[v('pago1Etiqueta'),v('pago1Valor')],[v('pago2Etiqueta'),v('pago2Valor')]].filter(([,valor])=>valor).map(([etiqueta,valor])=>({etiqueta,valor}));
  const flyer={etiqueta:v('etiqueta'),frase:v('frase'),titulo:v('tituloF'),descripcion:v('descripcion'),pie1:v('pie1')};
  for(const [k,id] of [['lema','lema'],['destacado','destacado'],['pie2','pie2']])if(v(id))flyer[k]=v(id);
  return {nombre:v('nombre'),precio:parseMoney($('precio').value),premio:v('premio'),fechaSorteo:$('fecha').value,loteria:v('loteria'),pagos,flyer,
    tipo:radio('tipo')||'otro',tema:radio('tema')||'sol',acento:$('acentoOn').checked?$('acento').value.toLowerCase():null,estiloFoto:radio('estiloFoto')||'circulo',admins:[...admins]};
}
function llenar(r){
  $('nombre').value=r.nombre||'';$('precio').value=r.precio?money(r.precio):'';$('premio').value=r.premio||'';$('fecha').value=r.fechaSorteo||'';$('loteria').value=r.loteria||'';
  const [p1={},p2={}]=r.pagos||[];$('pago1Etiqueta').value=p1.etiqueta||'';$('pago1Valor').value=p1.valor||'';$('pago2Etiqueta').value=p2.etiqueta||'';$('pago2Valor').value=p2.valor||'';
  const F=r.flyer||{};for(const [id,k] of [['etiqueta','etiqueta'],['frase','frase'],['tituloF','titulo'],['lema','lema'],['descripcion','descripcion'],['destacado','destacado'],['pie1','pie1'],['pie2','pie2']])$(id).value=F[k]||'';
  // Sin tipo (rifas de antes) o con uno desconocido: Otro premio.
  document.querySelector(`input[name="tipo"][value="${tipo(r.tipo).id}"]`).checked=true;
  (document.querySelector(`input[name="tema"][value="${r.tema||'sol'}"]`)||document.querySelector('input[name="tema"]')).checked=true;
  document.querySelector(`input[name="estiloFoto"][value="${r.estiloFoto||'circulo'}"]`).checked=true;
  $('acentoOn').checked=!!r.acento;$('acento').value=r.acento||coloresDe({tema:r.tema}).acento;
  admins=[...(r.admins||[])];
}

// ——— Vista previa en vivo ———
let espera=0,corrida=0;
function actualizar(){
  const r=leer();aplicarTema(document.documentElement,r);
  $('acentoFila').hidden=!$('acentoOn').checked;
  if(!$('acentoOn').checked)$('acento').value=coloresDe({tema:r.tema}).acento;
  $('acentoAyuda').textContent=r.acento&&acentoLegible(r.acento)!==r.acento?'Oscurecimos un poco este color para que el texto blanco se lea bien encima.':'';
  $('descCuenta').textContent=$('descripcion').value.length;
  if(!idEditar&&!enlaceTocado&&$('enlace').value!==slugify(r.nombre)){$('enlace').value=slugify(r.nombre);$('enlace').classList.remove('invalido')}
  $('enlaceAyuda').textContent=idEditar?'El enlace no cambia después de crear la rifa.':`Quedará: rifa.html?id=${$('enlace').value||'…'}`;
  clearTimeout(espera);espera=setTimeout(async()=>{const run=++corrida,c=await createFlyer({rifa:r,numeros:{},foto:fotoImg});if(run===corrida)$('flyerPreview').replaceChildren(c)},300);
}
$('form').addEventListener('input',e=>{if(e.target.id==='enlace')enlaceTocado=true;e.target.classList.remove('invalido');actualizar()});
$('form').addEventListener('change',actualizar);
activarCamposPlata($('form'));
// Un premio que es solo una cifra queda escrito como pesos al salir del campo ("500000" → "$500.000").
$('premio').addEventListener('blur',()=>{const p=premioTexto($('premio').value);if(p!==$('premio').value){$('premio').value=p;actualizar()}});

// ——— Foto ———
$('foto').onchange=async()=>{
  const file=$('foto').files[0];if(!file)return;$('fotoEstado').textContent='Procesando la foto…';
  try{fotoUrl=await achicarFoto(file);fotoImg=await imagenDe(fotoUrl);fotoCambiada=true;$('fotoEstado').textContent='✓ Foto lista';$('fotoBoton').textContent='Cambiar foto';$('foto').closest('fieldset').classList.remove('invalido')}
  catch(e){$('fotoEstado').textContent=e.message==='foto-grande'?'La foto es muy pesada incluso achicada. Prueba con otra.':'No se pudo leer la foto, prueba con JPG o PNG.'}
  finally{$('foto').value='';actualizar()}
};

// ——— Administradores ———
function pintarAdmins(){
  $('adminsLista').replaceChildren(...(admins.length?admins:[null]).map(e=>{const li=document.createElement('li');
    if(!e){li.innerHTML='<span class="small">Todavía no hay administradores. Tú puedes manejar las ventas.</span>';return li}
    li.innerHTML=`<span>${esc(e)}</span>`;const b=document.createElement('button');b.type='button';b.className='btn danger';b.textContent='Quitar';b.onclick=()=>{admins=admins.filter(x=>x!==e);pintarAdmins()};li.append(b);return li}));
}
function agregarAdmin(){
  const e=$('adminEmail').value.trim().toLowerCase(),creador=original?.creador||me;
  if(!valido(e)){alert('Escribe un correo válido.');return}
  if(e===creador){alert('Quien creó la rifa ya puede manejarla; no hace falta agregarlo.');return}
  if(admins.includes(e)){alert('Ese correo ya está en la lista.');return}
  admins=[...admins,e];$('adminEmail').value='';pintarAdmins();
}
$('adminAgregar').onclick=agregarAdmin;
$('adminEmail').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();agregarAdmin()}};

// ——— Validar y guardar ———
function validar(r,id){
  const faltan=[];const marcar=(ok,el)=>{if(!ok){el=typeof el==='string'?$(el):el;el.classList.add('invalido');faltan.push(el)}};
  marcar(r.nombre,'nombre');marcar(slugValido(id),'enlace');marcar(r.precio>0,'precio');marcar(r.premio,'premio');marcar(r.fechaSorteo,'fecha');marcar(r.loteria,'loteria');
  marcar(r.pagos.length,'pago1Valor');marcar(r.flyer.etiqueta,'etiqueta');marcar(r.flyer.titulo,'tituloF');marcar(r.flyer.descripcion,'descripcion');marcar(r.flyer.pie1,'pie1');
  marcar(fotoUrl,$('foto').closest('fieldset'));
  if(!slugValido(id))$('enlaceAyuda').textContent='Usa de 3 a 40 letras minúsculas, números o guiones, sin guion al principio ni al final.';
  return faltan;
}
function avisar(texto,ok=false){const a=$('aviso');a.hidden=!texto;a.className='aviso'+(ok?' ok':'');a.textContent=texto;if(texto)a.scrollIntoView({behavior:'smooth',block:'center'})}
$('form').onsubmit=async ev=>{
  ev.preventDefault();avisar('');
  const r=leer(),id=idEditar||v('enlace'),faltan=validar(r,id);
  if(faltan.length){avisar('Revisa los campos marcados en rojo.');const f=faltan[0];(f.matches('input,textarea')?f:f.querySelector('input'))?.focus();return}
  const b=$('guardar');b.disabled=true;b.textContent='Guardando…';
  try{
    if(!idEditar){
      // Si ya se creó en un intento anterior (y falló la foto), no se crea otra vez: se actualiza y se reintenta la foto.
      if(creadaId===id)await actualizarRifa(id,r);
      else{await crearRifa(id,r);creadaId=id;$('enlace').disabled=true}
      try{await guardarFoto(id,fotoUrl)}catch(e){e.fotoDeRifaCreada=true;throw e}
    }else{
      // Solo viajan los campos que cambiaron: así un precio bloqueado nunca se intenta cambiar.
      const cambios={};for(const [k,val] of Object.entries(r))if(JSON.stringify(val)!==JSON.stringify(original[k]??null))cambios[k]=val;
      if(original.bloqueada)delete cambios.precio;
      if(Object.keys(cambios).length)await actualizarRifa(id,cambios);
      if(fotoCambiada)await guardarFoto(id,fotoUrl);
    }
    location.href=conEmu(`rifa.html?id=${encodeURIComponent(id)}`);
  }catch(e){
    if(e.message==='existe'){$('enlace').classList.add('invalido');$('enlaceAyuda').textContent='Este enlace ya está en uso. Escribe otro.';avisar('Este enlace ya está en uso. Escribe otro.')}
    else if(e.fotoDeRifaCreada)avisar('La rifa quedó creada, pero su foto no se pudo guardar ('+(e.code||e.message)+'). Toca «Crear rifa» otra vez para reintentar la foto.');
    else avisar('No se pudo guardar ('+(e.code||e.message)+'). Revisa tu conexión e inténtalo de nuevo.');
    b.disabled=false;b.textContent=idEditar?'Guardar cambios':'Crear rifa';
  }
};

// ——— Arranque ———
async function empezar(user){
  me=correo(user);status('connecting',me);$('cancelar').href=$('volver').href=conEmu(idEditar?`rifa.html?id=${encodeURIComponent(idEditar)}`:'index.html');
  try{
    if(idEditar&&!slugValido(idEditar)){estado('No encontramos esta rifa','Puede que el enlace esté mal escrito o que la rifa ya no exista.');status('ok',me);return}
    if(idEditar){
      const {db,F}=await iniciar();let s;
      try{s=await F.getDoc(F.doc(db,'rifas',idEditar))}catch(e){if(e.code==='permission-denied'){estado('Solo quien creó la rifa puede editarla','Si necesitas cambiar algo, pídeselo a quien la creó.');status('ok',me);return}throw e}
      if(!s.exists()){estado('No encontramos esta rifa','Puede que el enlace esté mal escrito o que la rifa ya no exista.');status('ok',me);return}
      original={id:s.id,...s.data()};
      if(me!==OWNER&&me!==original.creador){estado('Solo quien creó la rifa puede editarla','Como administrador puedes registrar compradores y pagos, pero los datos de la rifa los cambia quien la creó.');status('ok',me);return}
      document.title='Editar '+(original.nombre||'rifa');$('encabezado').textContent='Editar rifa';$('guardar').textContent='Guardar cambios';
      llenar(original);$('enlace').value=idEditar;$('enlace').disabled=true;
      if(original.bloqueada){$('precio').disabled=true;$('precioAyuda').hidden=false}
      fotoUrl=await leerFoto(idEditar);fotoImg=await imagenDe(fotoUrl);if(fotoUrl){$('fotoEstado').textContent='✓ Foto guardada';$('fotoBoton').textContent='Cambiar foto'}
    }else{
      const creadores=await leerCreadores();
      if(me!==OWNER&&!creadores.includes(me)){estado('No tienes permiso para crear rifas','Pídele acceso a quien maneja esta herramienta. Si alguien te agregó como administrador de una rifa, la encuentras en Mis rifas.');status('ok',me);return}
      llenar({tema:'sol',estiloFoto:'circulo',flyer:{etiqueta:'RIFA',pie1:'¡Gracias por participar!'},pagos:[{etiqueta:'Nequi'}]});
    }
    pintarAdmins();$('estado').hidden=true;$('editor').hidden=false;status('ok',me);actualizar();
  }catch(e){status('error',e.code||e.message)}
}
const login=()=>entrar().catch(e=>status('error',e.code||e.message));
$('cloudBar').querySelector('.cloud-btn').onclick=()=>me?salir([]):login();
status('loading');
try{
  await alCambiarSesion(user=>{
    if(!user){me='';status('out');estado('Entra para crear o editar rifas','Entra con tu cuenta de Google.');return}
    empezar(user);
  });
}catch(e){status('unavailable')}
