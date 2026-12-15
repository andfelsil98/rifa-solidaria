// Utilidades compartidas: dinero, fechas y texto. Sin DOM (salvo dentro de download) ni Firebase.
export const money=v=>'$'+v.toLocaleString('es-CO');
export const signedMoney=v=>v<0?'−'+money(-v):money(v);
export const parseMoney=s=>Number(String(s).replace(/\D/g,''))||0;
// Campos de plata: lo escrito se muestra como pesos mientras se escribe ("10000" → "$10.000"); vacío si no hay dígitos.
export const plataEscrita=s=>/\d/.test(String(s))?money(parseMoney(s)):'';
// Posición en "texto" justo después de su dígito número n (para dejar el cursor en su sitio al reformatear).
export function cursorTrasDigitos(texto,n){
  if(n<=0){const i=texto.search(/\d/);return i<0?texto.length:i}
  let vistos=0;for(let i=0;i<texto.length;i++)if(/\d/.test(texto[i])&&++vistos===n)return i+1;
  return texto.length;
}
// Un premio que es solo una cifra ("500000", "$500.000") se muestra como pesos; uno con palabras queda igual.
// Los <input data-plata> se reformatean como pesos mientras se escribe, sin mover el cursor de su dígito.
export function activarCamposPlata(root=document){
  root.addEventListener('input',e=>{const el=e.target;if(!el.matches?.('input[data-plata]'))return;
    const antes=(el.value.slice(0,el.selectionStart??el.value.length).match(/\d/g)||[]).length,nuevo=plataEscrita(el.value);
    if(nuevo!==el.value){el.value=nuevo;const c=cursorTrasDigitos(nuevo,antes);el.setSelectionRange?.(c,c)}});
}
export const premioTexto=p=>{const t=String(p??'').trim();return /^\$?\s*\d[\d.,\s]*$/.test(t)?money(parseMoney(t)):t};
export const plural=(n,one,many)=>`${n} ${n===1?one:many}`;
export const when=iso=>iso?new Date(iso).toLocaleString('es-CO',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'America/Bogota'}):'sin fecha';
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
// "2026-11-14" → "14 de noviembre de 2026" (sin pasar por Date, para que la zona horaria no mueva el día).
export function fechaLarga(iso){const [y,m,d]=String(iso).split('-').map(Number);return y&&m&&d?`${d} de ${MESES[m-1]} de ${y}`:''}
export const fold=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
// Nombres con la primera letra de cada palabra en mayúscula: "michael OCHOA" → "Michael Ochoa".
export const titleCase=s=>String(s).trim().replace(/\s+/g,' ').toLocaleLowerCase('es-CO').replace(/(^|[\s-])(\p{L})/gu,(m,a,b)=>a+b.toLocaleUpperCase('es-CO'));
// Los números de una misma persona se reconocen por su celular.
export const phoneKey=p=>String(p).replace(/\D/g,'');
export function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
export const attr=esc;
// Enlace de la rifa a partir del nombre: "Rifa de Navidad ¡2026!" → "rifa-de-navidad-2026".
export function slugify(nombre){return fold(nombre).replace(/[^a-z0-9]+/g,'-').replace(/^-+/,'').slice(0,40).replace(/-+$/,'')}
export const slugValido=id=>/^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$/.test(String(id));
export function download(name,content,type){const a=document.createElement('a');a.href=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
