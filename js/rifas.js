// Acceso a los datos en Firestore: rifas, su foto, sus números y la lista de creadores.
import {iniciar,OWNER} from './firebase.js';
import {cloudChanges,canon} from './sync.js';

const ms=t=>t?.toMillis?.()??0;
const conId=s=>({id:s.id,...s.data()});

// Rifas que la persona creó o administra (el dueño ve todas), las más recientes primero.
export async function misRifas(email){
  const {db,F}=await iniciar(),col=F.collection(db,'rifas');
  const grupos=email===OWNER?[await F.getDocs(col)]:await Promise.all([F.getDocs(F.query(col,F.where('creador','==',email))),F.getDocs(F.query(col,F.where('admins','array-contains',email)))]);
  const porId=new Map();grupos.forEach(g=>g.forEach(s=>porId.set(s.id,conId(s))));
  return [...porId.values()].sort((a,b)=>ms(b.actualizada)-ms(a.actualizada));
}
// La rifa tal como está en el servidor (no en el caché); null si no existe. Lanza permission-denied si no hay acceso.
export async function leerRifa(id){const {db,F}=await iniciar(),s=await F.getDocFromServer(F.doc(db,'rifas',id));return s.exists()?conId(s):null}
export async function existeRifa(id){const {db,F}=await iniciar();return (await F.getDoc(F.doc(db,'rifas',id))).exists()}
// cb(rifa|null): null si no existe. onError recibe el error de Firestore (p. ej. permission-denied).
export async function escucharRifa(id,cb,onError){
  const {db,F}=await iniciar();
  // includeMetadataChanges: un «no existe» que sale solo del caché llega marcado fromCache y luego llega el del servidor.
  return F.onSnapshot(F.doc(db,'rifas',id),{includeMetadataChanges:true},s=>cb(s.exists()?conId(s):null,s.metadata),onError);
}
// Crea la rifa si el enlace (id) está libre; si no, lanza Error('existe').
export async function crearRifa(id,datos){
  const {db,F,auth}=await iniciar(),ref=F.doc(db,'rifas',id),creador=(auth.currentUser?.email||'').toLowerCase();
  await F.runTransaction(db,async tx=>{
    let s;try{s=await tx.get(ref)}catch(e){if(e.code==='permission-denied')throw new Error('existe');throw e}
    if(s.exists())throw new Error('existe');
    tx.set(ref,{admins:[],...datos,creador,bloqueada:false,creada:F.serverTimestamp(),actualizada:F.serverTimestamp()});
  });
}
export async function actualizarRifa(id,cambios){const {db,F}=await iniciar();await F.updateDoc(F.doc(db,'rifas',id),{...cambios,actualizada:F.serverTimestamp()})}

export async function leerFoto(id){const {db,F}=await iniciar(),s=await F.getDoc(F.doc(db,'rifas',id,'foto','actual'));return s.exists()?s.data().dataUrl:null}
// cb(dataUrl|null) cada vez que cambia la foto: así la página de la rifa muestra la nueva sin recargar.
export async function escucharFoto(id,cb,onError){const {db,F}=await iniciar();return F.onSnapshot(F.doc(db,'rifas',id,'foto','actual'),s=>cb(s.exists()?s.data().dataUrl:null),onError)}
export async function guardarFoto(id,dataUrl){const {db,F}=await iniciar();await F.setDoc(F.doc(db,'rifas',id,'foto','actual'),{dataUrl})}

// cb(numeros, metadata): todos los números vendidos de la rifa, al día.
export async function escucharNumeros(id,cb,onError){
  const {db,F}=await iniciar();
  return F.onSnapshot(F.collection(db,'rifas',id,'numeros'),{includeMetadataChanges:true},snap=>{const m={};snap.forEach(d=>{m[d.id]=d.data()});cb(m,snap.metadata)},onError);
}
// Escribe y borra en la nube lo necesario para que quede igual a "local". "synced" (número → canon) se actualiza aquí.
// Con bloquear:true, en el mismo batch marca la rifa como bloqueada (solo ese campo: así también lo puede hacer un administrador).
// Devuelve null si no había nada que subir, o la promesa del batch.
export async function subirCambios(id,local,synced,{bloquear=false}={}){
  const {set,del}=cloudChanges(local,synced);if(!set.length&&!del.length)return null;
  const {db,F}=await iniciar(),b=F.writeBatch(db),col=F.collection(db,'rifas',id,'numeros');
  set.forEach(n=>b.set(F.doc(col,n),local[n]));del.forEach(n=>b.delete(F.doc(col,n)));
  if(bloquear&&set.length)b.update(F.doc(db,'rifas',id),{bloqueada:true});
  set.forEach(n=>synced[n]=canon(local[n]));del.forEach(n=>delete synced[n]);
  return b.commit();
}
// Borra la rifa con sus números y su foto (solo el dueño, lo exigen las reglas). Son ≤ 102 escrituras: un batch.
// Primero la marca (eliminando:true): desde ahí las reglas no dejan registrar números, así que la lista que se
// lee después tiene todos y no queda ninguno suelto bajo el enlace borrado.
export async function eliminarRifa(id){
  const {db,F}=await iniciar();await F.updateDoc(F.doc(db,'rifas',id),{eliminando:true});
  const nums=await F.getDocs(F.collection(db,'rifas',id,'numeros')),b=F.writeBatch(db);
  nums.forEach(s=>b.delete(s.ref));b.delete(F.doc(db,'rifas',id,'foto','actual'));b.delete(F.doc(db,'rifas',id));
  await b.commit();
}
export async function leerCreadores(){const {db,F}=await iniciar(),s=await F.getDoc(F.doc(db,'config','creadores'));return s.exists()?s.data().emails||[]:[]}
export async function guardarCreadores(emails){const {db,F}=await iniciar();await F.setDoc(F.doc(db,'config','creadores'),{emails})}
