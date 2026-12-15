// Página de una rifa (rifa.html?id=…): la cuadrícula de 100 números, compradores, pagos y abonos, buscador,
// cuentas, informe CSV y el flyer actualizado. Es la página de Bigotes generalizada: el precio, los textos y los
// colores salen de la rifa. Quien manda sobre qué puede hacer cada persona son las reglas de Firestore.
import {premioTexto,activarCamposPlata,money,signedMoney,parseMoney,plural,when,fold,titleCase,phoneKey,esc,attr,download,slugValido} from './util.js';
import {paymentsOf,paidAmount,payState,withPayments,repartirPago} from './pagos.js';
import {canon,canonAll,localOnly,cleanBackup,separarSubida} from './sync.js';
import {aplicarTema} from './temas.js';
import {createFlyer,imagenDe} from './flyer.js';
import {tipo} from './tipos.js';
import {emojiTipo,diasParaSorteo,textoFaltan,fechaConDia,deudores,mensajeWhatsApp,enlaceWhatsApp,recordatorio,ultimoMovimiento,pieAdmin} from './resumen.js';
import {OWNER,correo,entrar,salir,alCambiarSesion,barraNube,enEmulador} from './firebase.js';
import {escucharRifa,escucharNumeros,escucharFoto,subirCambios,eliminarRifa,existeRifa,leerRifa} from './rifas.js';

const $=id=>document.getElementById(id);
const id=new URLSearchParams(location.search).get('id')||'';
// Clave de los datos que versiones viejas guardaban en el navegador (solo existe para Bigotes).
const KEY=id==='bigotes'?'rifa-bigotes-v2':`rifa-${id}-v2`;
activarCamposPlata();

let rifa=null,data={},synced={},foto=null,me='',checkedLocal=false,stopRifa=null,stopNums=null,stopFoto=null;
const precio=()=>rifa?.precio||0;

// ——— Estados de la página ———
const cloudBar=$('cloudBar');
let status=(estado,info)=>barraNube(cloudBar,estado,info);
function estado(titulo,texto,acciones=[]){
  $('contenido').hidden=true;$('estado').hidden=false;$('estadoTitulo').textContent=titulo;$('estadoTexto').innerHTML=texto;
  const a=$('estadoAcciones');a.innerHTML='';
  acciones.forEach(x=>{const b=document.createElement(x.href?'a':'button');b.className='btn '+(x.kind||'secondary');b.textContent=x.label;if(x.href)b.href=x.href;else b.onclick=x.fn;a.appendChild(b)});
}
const irPanel={label:'Ir a Mis rifas',href:'index.html',kind:'primary'};
function noEncontrada(){document.title='Rifa no encontrada';estado('No encontramos esta rifa','Puede que el enlace esté mal escrito o que la rifa ya no exista.',[irPanel])}
function sinAcceso(){document.title='Sin acceso';status('denied');estado('Esta cuenta no tiene acceso a esta rifa',`Entraste como <b>${esc(me)}</b>. Pídele a quien creó la rifa que te agregue como administrador, o entra con otra cuenta.`,[irPanel,{label:'Entrar con otra cuenta',fn:()=>salir([KEY])}])}

// ——— Datos de la rifa en la página ———
function pintarRifa(){
  const F=rifa.flyer||{};
  document.title=rifa.nombre||'Rifa';aplicarTema(document.documentElement,rifa);
  $('chipTipo').textContent=`${emojiTipo(rifa.tipo)} ${tipo(rifa.tipo).nombre}`;
  $('titulo').textContent=rifa.nombre||[F.frase,F.titulo].filter(Boolean).join(' ');
  const fecha=fechaConDia(rifa.fechaSorteo);
  $('sorteo').innerHTML=fecha?`Juega el <b>${esc(fecha)}</b> con las dos últimas cifras de la ${esc(rifa.loteria||'lotería')}.`:'';
  const faltan=textoFaltan(diasParaSorteo(rifa.fechaSorteo));$('chipFaltan').hidden=!faltan;$('chipFaltan').textContent='⏳ '+faltan;
  const premio=premioTexto(rifa.premio);$('chipPremio').hidden=!premio;$('chipPremio').textContent='🏆 '+premio;
  $('chipPrecio').textContent=`🎟 ${money(precio())} por número`;
  const manda=me===OWNER||me===rifa.creador;
  $('editar').hidden=!manda;$('editar').href=`editar.html?id=${encodeURIComponent(id)}`+(location.search.includes('emulador')?'&emulador':'');
  $('eliminar').hidden=me!==OWNER;if(enEmulador)$('volver').href='index.html?emulador';
}

// ——— Cuadrícula, cuentas y buscador ———
const grid=$('grid'),backdrop=$('backdrop'),searchInput=$('search'),results=$('results'),multiToggle=$('multiToggle'),multiBar=$('multiBar'),multiInfo=$('multiInfo'),multiGo=$('multiGo');
// Modo "varios números": se tocan los disponibles y se registra un solo comprador para todos.
let picking=false,query='';const picked=new Set();
function render(){renderGrid();refreshPreview()}
function renderGrid(){
  const P=precio(),q=!picking?query.trim():'',hits=q?new Set(Object.keys(data).filter(n=>matchesBuyer(n,q))):null;
  for(const n of picked)if(data[n])picked.delete(n);grid.innerHTML='';
  const vals=Object.values(data),sold=vals.length,states=vals.map(x=>payState(x,P)),nPaid=states.filter(s=>s==='paid').length,nPart=states.filter(s=>s==='partial').length,collected=vals.reduce((s,x)=>s+paidAmount(x,P),0);
  $('count').textContent=sold;$('libres').textContent=plural(100-sold,'libre','libres');$('payCount').textContent=`${plural(nPaid,'pagado','pagados')} · ${nPart} con abono · ${plural(sold-nPaid-nPart,'pendiente','pendientes')} de pago`;
  $('moneyIn').textContent=money(collected);$('moneyOwed').textContent=money(sold*P-collected);$('moneyTotal').textContent=money(100*P);$('bar').style.width=sold+'%';
  for(let i=0;i<100;i++){
    const n=String(i).padStart(2,'0'),b=document.createElement('button'),x=data[n],st=x&&payState(x,P);
    b.className='num'+(st?{paid:' sold',partial:' sold partial',pending:' sold pending'}[st]:'')+(x?.note?' has-note':'')+(picked.has(n)?' selected':'')+(picking&&x?' locked':'')+(hits?(hits.has(n)?' match':' dim'):'');
    b.textContent=n;b.title=x?{paid:'Vendido · pagado',partial:`Vendido · abonó ${money(paidAmount(x,P))}`,pending:'Vendido · pendiente de pago'}[st]+(x.note?' · '+x.note:''):'Disponible';
    b.onclick=()=>picking?(data[n]||togglePick(n)):(data[n]?soldModal(n):buyModal([n]));grid.appendChild(b);
  }
  grid.classList.toggle('picking',picking);multiToggle.textContent=picking?'✖ Cancelar selección':'➕ Varios números para una persona';multiBar.hidden=!picking;
  multiInfo.textContent=picked.size?`${picked.size} ${picked.size===1?'número':'números'}: ${[...picked].sort().join(', ')} · Total ${money(picked.size*P)}`:'Toca los números disponibles que quiere la persona.';multiGo.disabled=!picked.size;renderResults(q,hits);renderDeben();
  $('pie').textContent=pieAdmin(rifa,ultimoMovimiento(data));
}
// Lista «Te deben»: las 3 personas que más deben; «Ver los N» muestra a todas.
let debenTodos=false;
function renderDeben(){
  const P=precio(),lista=deudores(data,P),ul=$('debenLista'),ver=$('debenTodos');
  $('deben').hidden=!lista.length;ul.innerHTML='';
  ver.hidden=lista.length<=3;ver.textContent=debenTodos?'Ver menos':`Ver los ${lista.length} →`;
  (debenTodos?lista:lista.slice(0,3)).forEach(d=>{
    const li=document.createElement('li'),wa=enlaceWhatsApp(d.phone,recordatorio(rifa,d));
    li.innerHTML=`<button type="button" class="deben-quien"><b>${esc(d.name)}</b><small>${d.numeros.length===1?'Número':'Números'} ${d.numeros.join(', ')} · ${d.pagado?'abonó '+money(d.pagado):'sin pagar'}</small></button><span class="deben-monto">${money(d.debe)}</span>`+
      (wa?`<a class="btn wa" href="${attr(wa)}" target="_blank" rel="noopener" aria-label="Escribirle a ${attr(d.name)} por WhatsApp">💬<span>Escribirle</span></a>`:'');
    li.querySelector('.deben-quien').onclick=()=>soldModal(d.numeros[0]);ul.appendChild(li);
  });
}
$('debenTodos').onclick=()=>{debenTodos=!debenTodos;renderDeben()};
$('copiarMensaje').onclick=async()=>{
  const b=$('copiarMensaje'),texto=mensajeWhatsApp(rifa,data);
  try{await navigator.clipboard.writeText(texto);b.textContent='✅ Mensaje copiado';setTimeout(()=>{b.textContent='💬 Copiar mensaje para WhatsApp'},2500)}
  catch{show('Mensaje para WhatsApp','Copia este texto y pégalo en un grupo o en un estado.',`<textarea class="mensaje-wa" readonly rows="14">${esc(texto)}</textarea>`,[{label:'Cerrar',kind:'secondary',fn:close}]);const t=document.querySelector('.mensaje-wa');t.focus();t.select()}
};
// En escritorio el flyer se ve siempre; en celular va plegado para que los números queden cerca.
const anchoEscritorio=matchMedia('(min-width:900px)');
const flyerAbierto=()=>{if(anchoEscritorio.matches)$('flyerBox').open=true};
flyerAbierto();anchoEscritorio.addEventListener('change',flyerAbierto);

// Buscador de compradores por nombre o celular (con 1 o 2 cifras busca el número mismo).
function matchesBuyer(n,q){const x=data[n],digits=q.replace(/\D/g,'');if(/^\d{1,2}$/.test(q))return n===q.padStart(2,'0');if(digits.length>=3&&phoneKey(x.phone).includes(digits))return true;return fold(x.name).includes(fold(q))}
function renderResults(q,hits){
  results.hidden=!q;if(!q)return;const P=precio(),people=new Map();
  [...hits].sort().forEach(n=>{const k=phoneKey(data[n].phone)||'nombre:'+fold(data[n].name);if(!people.has(k))people.set(k,n)});
  results.innerHTML=people.size?'':`<p class="small">No hay compradores que coincidan con «${esc(q)}».</p>`;
  people.forEach(n=>{const x=data[n],mine=buyerNumbers(n),total=mine.length*P,paid=mine.reduce((s,m)=>s+paidAmount(data[m],P),0),b=document.createElement('button');b.className='result';
    b.innerHTML=`<span><b>${esc(x.name)}</b><small>${esc(x.phone)} · ${mine.length===1?'Número':'Números'} ${mine.join(', ')}</small></span><span class="result-pay ${paid>=total?'ok':'due'}">${paid>=total?'✅ Pagó todo':'Debe '+money(total-paid)}</span>`;
    b.onclick=()=>payModal(n);results.appendChild(b)});
}
searchInput.oninput=()=>{query=searchInput.value;renderGrid()};
function togglePick(n){picked.has(n)?picked.delete(n):picked.add(n);renderGrid()}
function setPicking(on){picking=on;picked.clear();renderGrid()}
multiToggle.onclick=()=>setPicking(!picking);
multiGo.onclick=()=>buyModal([...picked].sort());

// ——— Guardar en la nube ———
// Al registrar el primer número la rifa queda bloqueada (el precio ya no cambia), en el mismo envío.
function save(){
  render();
  const lock=!rifa.bloqueada;
  // Devuelve true si se guardó en la nube (o no había nada que guardar) y false si se rechazó.
  return subirCambios(id,data,synced,{bloquear:lock}).then(async p=>{if(!p)return true;status(navigator.onLine?'saving':'offline',me);await p;return true}).catch(async e=>{
    if(e.code!=='permission-denied'){status('error',e.code||e.message);return false}
    // Las reglas rechazan por tres motivos: la cuenta perdió el acceso, la rifa se eliminó (o se está eliminando)
    // o alguien acaba de registrar ese número (cambiaría su fecha de registro). Se pregunta al servidor cuál fue.
    let r;try{r=await leerRifa(id)}catch(x){if(x.code==='permission-denied'){detener();sinAcceso();return false}}
    if(r===null||r?.eliminando){detener();noEncontrada();return false}
    show('Ese número lo acaba de registrar otra persona','Mientras llenabas el formulario, alguien más registró uno de esos números desde otro dispositivo. Los datos ya se actualizaron: revisa la cuadrícula e inténtalo con otro número.','',[{label:'Entendido',kind:'primary',fn:close}]);
    return false;
  });
}

// ——— Ventanas ———
function show(title,text,body='',actions=[]){$('modalTitle').textContent=title;$('modalText').innerHTML=text;$('modalBody').innerHTML=body;const a=$('modalActions');a.innerHTML='';actions.forEach(x=>{const b=document.createElement('button');b.className='btn '+(x.kind||'secondary');b.textContent=x.label;b.onclick=()=>x.fn();a.appendChild(b)});backdrop.classList.add('show')}
function close(){backdrop.classList.remove('show')}
backdrop.onclick=e=>{if(e.target===backdrop)close()};document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});

// Pago al registrar: nada, una parte (abono) o todo.
function payField(total){return `<div class="field"><label>Pago</label><div class="pay-options"><label class="pay-option"><input type="radio" name="payStatus" value="pending" checked> ⏳ Pendiente</label><label class="pay-option"><input type="radio" name="payStatus" value="partial"> 💵 Pagó una parte</label><label class="pay-option"><input type="radio" name="payStatus" value="paid"> ✅ Pagó todo</label></div><div id="partialBox" class="partial-box" hidden><label for="payAmount">¿Cuánto pagó? <span class="optional">(de ${money(total)})</span></label><input id="payAmount" inputmode="numeric" data-plata placeholder="Ej.: $10.000"></div></div>`}
const readPayStatus=()=>document.querySelector('input[name="payStatus"]:checked')?.value;
function wirePayField(){document.querySelectorAll('input[name="payStatus"]').forEach(r=>r.onchange=()=>{const partial=readPayStatus()==='partial';$('partialBox').hidden=!partial;if(partial)$('payAmount').focus()})}
// Cuánto pagó al registrar; null si falta el valor del abono o se pasa del total.
function readPayAmount(total){const s=readPayStatus();if(s==='paid')return total;if(s!=='partial')return 0;const v=parseMoney($('payAmount').value);if(!v){alert('Escribe cuánto pagó.');return null}if(v>total){alert(`Es más que el total (${money(total)}).`);return null}return v}
function readNote(){return $('buyerNote').value.trim()}
function withNote(x,note){const r={...x};if(note)r.note=note;else delete r.note;return r}
// Campos del comprador. Al registrar también se pregunta el pago; al editar no (los pagos van por «Registrar pago»).
function buyerFields(x={},payTotal=0){return `<div class="field"><label>Nombre</label><input id="buyerName" maxlength="100" autocomplete="name" value="${attr(x.name||'')}"></div><div class="field"><label>Celular</label><input id="buyerPhone" maxlength="30" inputmode="tel" autocomplete="tel" value="${attr(x.phone||'')}"></div>${payTotal?payField(payTotal):''}<div class="field"><label for="buyerNote">Comentario <span class="optional">(opcional)</span></label><textarea id="buyerNote" maxlength="300" rows="2" placeholder="Ej.: paga el viernes">${esc(x.note||'')}</textarea></div>`}
// Corrige los nombres que ya estaban guardados de otra forma.
function normalizeNames(){let changed=false;for(const n of Object.keys(data)){const t=titleCase(data[n].name||'');if(t&&t!==data[n].name){data[n]={...data[n],name:t};changed=true}}if(changed)save()}
function readBuyer(){const name=titleCase($('buyerName').value),phone=$('buyerPhone').value.trim();if(!name||!phone){alert('Completa nombre y celular.');return null}return {name,phone,note:readNote()}}
// Los números de una misma persona se reconocen por su celular.
function buyerNumbers(n){const k=phoneKey(data[n].phone);return k?Object.keys(data).filter(m=>phoneKey(data[m].phone)===k).sort():[n]}
function buyModal(nums){
  nums=nums.filter(n=>!data[n]);if(!nums.length)return;const many=nums.length>1,total=nums.length*precio();
  show(many?`${nums.length} números`:'Número '+nums[0],many?`Registra los datos de quien compra los números <b>${nums.join(', ')}</b> (total ${money(total)}).`:'Está disponible. Registra los datos de quien compra este número.',buyerFields({},total),[{label:'Cancelar',fn:close},{label:many?`Reservar ${nums.length} números`:'Reservar número',kind:'primary',fn:()=>{
    const f=readBuyer();if(!f)return;const amount=readPayAmount(total);if(amount===null)return;
    const createdAt=new Date().toISOString(),taken=nums.filter(n=>data[n]),free=nums.filter(n=>!data[n]);
    free.forEach(n=>{data[n]=withNote(withPayments({name:f.name,phone:f.phone,createdAt},[],precio()),f.note)});
    data=repartirPago(data,free,amount,precio(),createdAt);picking=false;picked.clear();close();save();
    if(taken.length)alert(`Mientras llenabas el formulario, ${taken.length===1?'el número '+taken[0]+' fue registrado':'los números '+taken.join(', ')+' fueron registrados'} desde otro dispositivo, así que no se cambiaron.`);
  }}]);
  wirePayField();setTimeout(()=>$('buyerName')?.focus(),50);
}
function soldModal(n){
  const P=precio(),x=data[n],mine=buyerNumbers(n),v=paidAmount(x,P),st=payState(x,P),total=mine.length*P,paid=mine.reduce((s,m)=>s+paidAmount(data[m],P),0),owes=paid<total;
  const pay=st==='paid'?`✅ Pagado (${money(P)})`:st==='partial'?`💵 Abonó ${money(v)}, debe ${money(P-v)}`:`⏳ Pendiente (${money(P)})`;
  show('Número '+n,'Este número ya está vendido.',`<p style="margin:8px 0"><b>Comprador:</b> ${esc(x.name)}<br><b>Celular:</b> ${esc(x.phone)}<br><b>Pago de este número:</b> ${pay}${mine.length>1?`<br><b>Sus números (${mine.length}):</b> ${mine.join(', ')} · pagado ${money(paid)} de ${money(total)}`:''}${x.note?`<br><b>Comentario:</b> <span class="note-text">${esc(x.note)}</span>`:''}</p>`,[{label:'Cancelar',fn:close},{label:owes?'💵 Registrar pago':'💵 Ver pagos',kind:owes?'primary':'secondary',fn:()=>payModal(n)},{label:'Editar comprador',kind:owes?'secondary':'primary',fn:()=>editModal(n)},{label:'Desmarcar',kind:'danger',fn:()=>unsoldConfirm(n)}]);
}
// Pagos de la persona dueña del número n: desglose por número, historial y registrar un pago nuevo (completo o abono).
function payModal(n){
  const P=precio(),x=data[n],mine=buyerNumbers(n),order=[n,...mine.filter(m=>m!==n)],total=mine.length*P,paid=mine.reduce((s,m)=>s+paidAmount(data[m],P),0),owed=total-paid;
  const hist=mine.flatMap(m=>paymentsOf(data[m],P).map(p=>({...p,n:m}))).sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||''));
  const perNumber=mine.length>1?`<div class="pay-history"><b>Por número</b><ul>${mine.map(m=>{const v=paidAmount(data[m],P);return `<li><span>Número ${m}</span><b>${money(v)}</b><span class="small">${v>=P?'✅ completo':'debe '+money(P-v)}</span></li>`}).join('')}</ul></div>`:'';
  const list=hist.length?`<div class="pay-history"><b>Pagos registrados</b><ul>${hist.map(p=>`<li><span>${when(p.fecha)}${p.ajuste?' · corrección':''}</span><b>${signedMoney(p.monto)}</b><span class="small">número ${p.n}</span></li>`).join('')}</ul></div>`:'';
  const form=owed?`<div class="field"><label for="payAmount">¿Cuánto pagó ahora?</label><input id="payAmount" inputmode="numeric" data-plata value="${money(owed)}"><div class="small" style="margin-top:6px">Viene lleno con todo lo que debe. Si es un abono, cambia el valor.</div></div>`:'<p style="margin:8px 0">✅ Ya pagó todo.</p>';
  show(owed?'Registrar pago':'Pagos',`<b>${esc(x.name)}</b> · ${mine.length>1?'números '+mine.join(', '):'número '+n}<br>Total ${money(total)} · Pagado ${money(paid)} · <b>Debe ${money(owed)}</b>`,form+perNumber+list,[{label:'Cancelar',fn:close},{label:'✏️ Corregir valores',fn:()=>fixModal(n)},...(owed?[{label:'Guardar pago',kind:'primary',fn:()=>{const v=parseMoney($('payAmount').value);if(!v){alert('Escribe cuánto pagó.');return}if(v>owed){alert(`Es más de lo que debe (${money(owed)}).`);return}data=repartirPago(data,order,v,P,new Date().toISOString());close();save()}}]:[])]);
  setTimeout(()=>$('payAmount')?.select(),50);
}
// Corregir cuánto lleva pagado cada número. La diferencia queda en el historial como "corrección" para no perder la traza.
function fixModal(n){
  const P=precio(),x=data[n],mine=buyerNumbers(n);
  show('Corregir valores pagados',`<b>${esc(x.name)}</b> · escribe cuánto ha pagado en total por cada número (de ${money(P)}). La diferencia queda en el historial como corrección.`,`<div class="fix-list">${mine.map(m=>`<label class="fix-row"><span>Número ${m}</span><input data-n="${m}" inputmode="numeric" data-plata value="${money(paidAmount(data[m],P))}"></label>`).join('')}</div>`,[{label:'Volver',fn:()=>payModal(n)},{label:'Guardar correcciones',kind:'primary',fn:()=>{
    const rows=[...document.querySelectorAll('.fix-row input')].map(i=>[i.dataset.n,parseMoney(i.value)]);const bad=rows.find(([,v])=>v>P);if(bad){alert(`El número ${bad[0]} no puede tener más de ${money(P)}.`);return}
    const fecha=new Date().toISOString();rows.forEach(([m,v])=>{const delta=v-paidAmount(data[m],P);if(delta)data[m]=withPayments(data[m],[...paymentsOf(data[m],P),{monto:delta,fecha,ajuste:true}],P)});close();save();
  }}]);
  setTimeout(()=>document.querySelector('.fix-row input')?.focus(),50);
}
function editModal(n){const x=data[n],mine=buyerNumbers(n);show('Editar número '+n,'Actualiza los datos del comprador. Los pagos se registran con «💵 Registrar pago».',buyerFields(x)+(mine.length>1?`<label class="apply-all"><input type="checkbox" id="applyAll" checked> Aplicar los cambios a sus ${mine.length} números (${mine.join(', ')})</label>`:''),[{label:'Cancelar',fn:close},{label:'Guardar cambios',kind:'primary',fn:()=>{const f=readBuyer();if(!f)return;const all=$('applyAll')?.checked,updatedAt=new Date().toISOString();(all?mine:[n]).forEach(m=>data[m]=withNote({...data[m],name:f.name,phone:f.phone,updatedAt},f.note));close();save()}}])}
function unsoldConfirm(n){show('¿Desmarcar número '+n+'?','El número volverá a estar disponible y se borrarán los datos de su comprador.','',[{label:'No, conservar',fn:()=>soldModal(n)},{label:'Sí, desmarcar',kind:'danger',fn:()=>{delete data[n];close();save()}}])}

// ——— Informe CSV y flyer ———
export function csvDe(rifaActual,numeros){
  const P=rifaActual.precio||0,rows=[['Numero','Nombre','Celular','Estado de pago','Valor pagado','Saldo','Pagos','Fecha registro','Fecha pago completo','Comentario']];
  Object.entries(numeros).sort().forEach(([n,x])=>{const v=paidAmount(x,P);rows.push([n,x.name,x.phone,{paid:'Pagado',partial:'Abono parcial',pending:'Pendiente'}[payState(x,P)],v,P-v,paymentsOf(x,P).map(p=>`${(p.fecha||'').slice(0,10)} ${signedMoney(p.monto)}${p.ajuste?' (corrección)':''}`).join('; '),x.createdAt||'',x.paidAt||'',x.note||''])});
  const all=Object.values(numeros),got=all.reduce((s,x)=>s+paidAmount(x,P),0);
  rows.push([],['Total recaudado','','','',got],['Total por cobrar','','','','',all.length*P-got]);
  return rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');
}
export const nombreCsv=()=>`rifa-${id}-compradores.csv`;
$('csv').onclick=()=>download(nombreCsv(),csvDe(rifa,data),'text/csv;charset=utf-8');
// La página muestra el mismo flyer que se descarga, siempre al día con los números vendidos.
let previewRun=0;
function refreshPreview(){
  const run=++previewRun;
  createFlyer({rifa,numeros:data,foto}).then(canvas=>{if(run!==previewRun)return;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Vista previa del flyer de la rifa');$('flyerPreview').replaceChildren(canvas)}).catch(()=>{});
}
$('imageDownload').onclick=async()=>{
  const button=$('imageDownload');button.disabled=true;button.textContent='Generando imagen…';
  try{const canvas=await createFlyer({rifa,numeros:data,foto}),blob=await new Promise(r=>canvas.toBlob(r,'image/png'));if(!blob)throw new Error('png');download(`rifa-${id}-numeros-actualizados.png`,blob)}
  catch(e){alert('No se pudo generar el flyer. Recarga la página e inténtalo de nuevo.')}
  finally{button.disabled=false;button.textContent='📸 Descargar flyer actualizado'}
};

// ——— Eliminar la rifa (solo el dueño; lo exigen las reglas) ———
// Hay que escribir el nombre para confirmar, y antes de borrar se descarga el informe CSV como copia.
const mismoNombre=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();
$('eliminar').onclick=()=>{
  const nombre=rifa.nombre||id,n=Object.keys(data).length;
  show('¿Eliminar esta rifa?',`Esto borra la rifa, sus ${plural(n,'número vendido','números vendidos')} con sus compradores, y su foto. No se puede deshacer. Antes de borrar se descarga el informe CSV como copia.<br><br>Escribe <b>${esc(nombre)}</b> para confirmar.`,'<div class="field"><input id="confirmarNombre" autocomplete="off"></div>',[{label:'Cancelar',fn:close},{label:'Eliminar rifa',kind:'danger',fn:async()=>{
    if(!mismoNombre($('confirmarNombre').value,nombre))return;
    const b=[...$('modalActions').children].at(-1);b.disabled=true;b.textContent='Eliminando…';
    download(nombreCsv(),csvDe(rifa,data),'text/csv;charset=utf-8');
    try{detener();await eliminarRifa(id);location.href='index.html'+(enEmulador?'?emulador':'')}
    catch(e){b.disabled=false;b.textContent='Eliminar rifa';alert('No se pudo eliminar la rifa ('+(e.code||e.message)+').')}
  }}]);
  const input=$('confirmarNombre'),boton=[...$('modalActions').children].at(-1);
  boton.disabled=true;input.oninput=()=>{boton.disabled=!mismoNombre(input.value,nombre)};setTimeout(()=>input.focus(),50);
};

// ——— Datos guardados solo en este dispositivo (versiones viejas, sin sesión) ———
function offerLocal(cloud){
  let local={};try{local=cleanBackup(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
  const extra=localOnly(local,cloud);
  if(!extra.length){localStorage.removeItem(KEY);return}
  show('Datos guardados en este dispositivo',`Antes de conectarte, en este dispositivo quedaron <b>${extra.length}</b> ${extra.length===1?'número que no está':'números que no están'} en la nube o que tienen cambios más recientes: ${extra.join(', ')}.`,'<p class="small" style="line-height:1.5"><b>Subir a la nube</b> los agrega para verlos en todos tus dispositivos. <b>Descartar</b> los borra de este dispositivo y deja solo lo que hay en la nube.</p>',[{label:'Decidir después',fn:close},{label:'Descartar',kind:'danger',fn:()=>{localStorage.removeItem(KEY);close()}},{label:'Subir a la nube',kind:'primary',fn:async()=>{
    // Solo se suben los que no pisan a otro comprador; la copia del dispositivo se borra cuando la nube confirma.
    const {subir,conflictos}=separarSubida(extra,local,cloud);
    subir.forEach(n=>data[n]=local[n]);close();
    if(subir.length&&!(await save()))return;
    if(conflictos.length){localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(conflictos.map(n=>[n,local[n]]))));
      show('Algunos números no se subieron',`En la nube ya hay otro comprador registrado en ${conflictos.length===1?'el número':'los números'} <b>${conflictos.join(', ')}</b>, así que no se cambiaron. Siguen guardados en este dispositivo para que los revises.`,'',[{label:'Entendido',kind:'primary',fn:close}])}
    else localStorage.removeItem(KEY);
  }}]);
}

// ——— Arranque: sesión → rifa → números ———
function detener(){stopRifa?.();stopNums?.();stopFoto?.();stopRifa=stopNums=stopFoto=null}
async function empezar(user){
  detener();me=correo(user);
  // Un enlace mal copiado (con / o espacios, por ejemplo) no es un id válido: no se consulta Firestore.
  if(!slugValido(id)){noEncontrada();return}
  status('connecting',me);
  let fotoCargada=false;
  stopRifa=await escucharRifa(id,async(r,meta)=>{
    // Un «no existe» del caché local puede ser viejo: solo se cree el del servidor.
    if(!r){if(meta?.fromCache)return;detener();noEncontrada();return}
    const antes=rifa;rifa=r;pintarRifa();
    // La foto se escucha (no se lee una vez): si quien creó la rifa la cambia, el flyer se actualiza solo.
    // La primera vez se espera la foto, para que el flyer no aparezca un momento sin ella.
    if(!fotoCargada){fotoCargada=true;let lista;const primera=new Promise(r=>lista=r);
      stopFoto=await escucharFoto(id,async url=>{foto=await imagenDe(url);lista();if(stopNums)render()},()=>lista());await primera}
    if(!stopNums){
      stopNums=await escucharNumeros(id,(cloud,m)=>{
        synced=Object.fromEntries(Object.entries(cloud).map(([n,x])=>[n,canon(x)]));
        if(canonAll(cloud)!==canonAll(data))data=cloud;
        $('estado').hidden=true;$('contenido').hidden=false;render();
        status(!navigator.onLine?'offline':m.hasPendingWrites?'saving':m.fromCache?'connecting':'ok',me);
        if(!m.fromCache&&!checkedLocal){checkedLocal=true;offerLocal(cloud);normalizeNames()}
      },async e=>{if(e.code!=='permission-denied'){status('error',e.code||e.message);return}
        // Sin permiso para los números: o no tiene acceso, o la rifa se acaba de eliminar.
        detener();(await existeRifa(id).catch(()=>true))?sinAcceso():noEncontrada()});
    }else if(antes)render();
  },e=>{if(e.code==='permission-denied')sinAcceso();else status('error',e.code||e.message)});
}
cloudBar.querySelector('.cloud-btn').onclick=()=>{
  if(me)show('Salir','Al salir se borran los datos de este dispositivo. Siguen guardados en la nube y vuelven a aparecer cuando entres de nuevo.','',[{label:'Cancelar',fn:close},{label:'Salir',kind:'danger',fn:()=>salir([KEY])}]);
  else entrar().catch(e=>status('error',e.code||e.message));
};
status('loading');
try{
  await alCambiarSesion(user=>{
    if(!user){detener();me='';rifa=null;status('out');estado('Entra para ver esta rifa','Los compradores y pagos solo los pueden ver quienes manejan la rifa. Entra con tu cuenta de Google.',[{label:'Entrar con Google',kind:'primary',fn:()=>entrar().catch(e=>status('error',e.code||e.message))}]);return}
    empezar(user);
  });
}catch(e){status('unavailable')}
addEventListener('offline',()=>{if(me)status('offline',me)});
addEventListener('online',()=>{if(me)status('connecting',me)});
