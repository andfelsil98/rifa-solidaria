// Conexión con Firebase: carga el SDK una sola vez, la sesión con Google y la barra de estado de la nube.
// Las reglas de Firestore (firestore.rules) son las que deciden quién ve y cambia qué; aquí solo se conecta.
import {esc} from './util.js';

export const OWNER='andfelsil98@gmail.com';
export const FIREBASE={apiKey:'AIzaSyCsBT82hD_tWRXS6NPB5_qCoht-mz5DTuU',authDomain:'rifa-bigotes.firebaseapp.com',projectId:'rifa-bigotes',storageBucket:'rifa-bigotes.firebasestorage.app',messagingSenderId:'1023353825930',appId:'1:1023353825930:web:abc3e39b54d279a7cbdb73'};
const SDK='https://www.gstatic.com/firebasejs/13.0.0/';
// Pruebas locales con los emuladores de Firebase: abrir desde localhost con ?emulador.
export const enEmulador=['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).has('emulador');

let listo=null;
export function iniciar(){
  return listo||=(async()=>{
    const [{initializeApp},A,F]=await Promise.all(['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(f=>import(SDK+f)));
    const app=initializeApp(FIREBASE),auth=A.getAuth(app);
    const db=F.initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
    if(enEmulador){A.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});F.connectFirestoreEmulator(db,'127.0.0.1',8080)}
    return {app,auth,db,A,F};
  })();
}

export const correo=user=>(user?.email||'').toLowerCase();
export async function usuario(){const {auth}=await iniciar();await auth.authStateReady();return auth.currentUser}

export async function entrar(){
  const {auth,A}=await iniciar();
  const provider=new A.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});
  try{await A.signInWithPopup(auth,provider)}
  catch(e){
    if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment'].includes(e.code))await A.signInWithRedirect(auth,provider);
    else if(!['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(e.code))throw e;
  }
}
// Solo con el emulador: entra sin la ventana de Google con el correo dado (para pruebas).
export async function entrarEmulador(email){
  if(!enEmulador)throw new Error('Solo con el emulador');
  const {auth,A}=await iniciar();
  await A.signInWithCredential(auth,A.GoogleAuthProvider.credential(JSON.stringify({sub:email,email,email_verified:true})));
}
// Al salir se borran los datos guardados en este dispositivo (siguen en la nube).
export async function salir(clavesLocales=[]){
  const {auth,db,A,F}=await iniciar();
  await A.signOut(auth);
  try{await F.terminate(db);await F.clearIndexedDbPersistence(db)}catch(e){}
  clavesLocales.forEach(k=>localStorage.removeItem(k));location.reload();
}
export async function alCambiarSesion(cb){const {auth,A}=await iniciar();return A.onAuthStateChanged(auth,cb)}

// Barra de estado de la nube. "el" contiene un .cloud-status y un botón .cloud-btn; devuelve el botón.
export function barraNube(el,estado,info=''){
  const me=esc(info&&estado!=='error'&&estado!=='denied'?info:'');
  const [tone,text,button]={
    loading:['','☁️ Cargando la sincronización…',''],
    unavailable:['error','⚠️ No se pudo conectar con la nube (¿sin internet?). Recarga la página.',''],
    out:['warn','🔒 <b>Entra con Google</b> para ver y manejar tus rifas. Todo queda en la nube y lo ves desde cualquier celular o computador.','Entrar con Google'],
    denied:['error','⛔ Esta cuenta no tiene acceso a esta rifa.','Entrar con otra cuenta'],
    connecting:['',`☁️ <b>${me}</b> · Conectando con la nube…`,'Salir'],
    ok:['ok',`☁️ <b>${me}</b> · ✓ Todo guardado en la nube`,'Salir'],
    saving:['ok',`☁️ <b>${me}</b> · Guardando…`,'Salir'],
    offline:['warn',`☁️ <b>${me}</b> · Sin internet: los cambios se subirán solos cuando vuelva la conexión`,'Salir'],
    error:['error',`⚠️ No se pudo sincronizar (${esc(info)}). Recarga la página.`,'Salir'],
  }[estado];
  const btn=el.querySelector('.cloud-btn');
  el.className='cloud-bar '+tone;el.querySelector('.cloud-status').innerHTML=text;btn.hidden=!button;btn.textContent=button;
  return btn;
}
