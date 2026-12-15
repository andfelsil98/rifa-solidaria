// Pruebas de las reglas de seguridad de Firestore. Corren contra el emulador: npm run test:reglas
import {test,before,beforeEach,after} from 'node:test';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,collection,query,where,getDocs,writeBatch} from 'firebase/firestore';

let env;
const OWNER='andfelsil98@gmail.com';
const como=(email,verificado=true)=>env.authenticatedContext(email.replace(/\W/g,'_'),{email,email_verified:verificado}).firestore();
const owner=()=>como(OWNER),cre=()=>como('cre@x.com'),ex=()=>como('ex@x.com'),adm=()=>como('adm@x.com'),otro=()=>como('otro@x.com');
const NUM={name:'Ana',phone:'300',createdAt:'2026-12-01T00:00:00Z',pagos:[]};

before(async()=>{env=await initializeTestEnvironment({projectId:'demo-rifas',firestore:{rules:readFileSync('firestore.rules','utf8')}})});
after(async()=>{await env?.cleanup()});
beforeEach(async()=>{
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c=>{
    const db=c.firestore();
    await setDoc(doc(db,'config/creadores'),{emails:['cre@x.com']});
    await setDoc(doc(db,'rifas/r1'),{creador:'cre@x.com',admins:['adm@x.com'],precio:10000,bloqueada:false,premio:'$1'});
    await setDoc(doc(db,'rifas/vieja'),{creador:'ex@x.com',admins:[],precio:5000,bloqueada:true,premio:'$2'});
    await setDoc(doc(db,'rifas/bloq'),{creador:'cre@x.com',admins:['adm@x.com'],precio:10000,bloqueada:true,premio:'$3'});
    await setDoc(doc(db,'rifas/bloq/numeros/05'),NUM);
  });
});
const nueva=(email,extra={})=>({nombre:'N',creador:email,admins:[],precio:1000,bloqueada:false,premio:'x',...extra});

// config/creadores
test('creadores: cualquiera con sesión lee',()=>assertSucceeds(getDoc(doc(otro(),'config/creadores'))));
test('creadores: cre no escribe la lista',()=>assertFails(setDoc(doc(cre(),'config/creadores'),{emails:['cre@x.com','yo@x.com']})));
test('creadores: el dueño escribe la lista',()=>assertSucceeds(setDoc(doc(owner(),'config/creadores'),{emails:['cre@x.com','nuevo@x.com']})));
test('creadores: sin sesión no lee',()=>assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),'config/creadores'))));

// Crear rifas
test('crear: creador de la lista con creador==él y bloqueada:false',()=>assertSucceeds(setDoc(doc(cre(),'rifas/nueva'),nueva('cre@x.com'))));
test('crear: el dueño crea',()=>assertSucceeds(setDoc(doc(owner(),'rifas/nueva'),nueva(OWNER))));
test('crear: otro (no está en la lista)',()=>assertFails(setDoc(doc(otro(),'rifas/nueva'),nueva('otro@x.com'))));
test('crear: con creador distinto de su correo',()=>assertFails(setDoc(doc(cre(),'rifas/nueva'),nueva('otro@x.com'))));
test('crear: con bloqueada:true',()=>assertFails(setDoc(doc(cre(),'rifas/nueva'),nueva('cre@x.com',{bloqueada:true}))));
test('crear: ex (ya no está en la lista)',()=>assertFails(setDoc(doc(ex(),'rifas/nueva'),nueva('ex@x.com'))));
test('crear: sobre un id existente',()=>assertFails(setDoc(doc(cre(),'rifas/vieja'),nueva('cre@x.com'))));

// Leer
test('leer: dueño, creador y admin leen r1',async()=>{
  await assertSucceeds(getDoc(doc(owner(),'rifas/r1')));
  await assertSucceeds(getDoc(doc(cre(),'rifas/r1')));
  await assertSucceeds(getDoc(doc(adm(),'rifas/r1')));
});
test('leer: otro no lee r1 ni sus números',async()=>{
  await assertFails(getDoc(doc(otro(),'rifas/r1')));
  await assertFails(getDoc(doc(otro(),'rifas/bloq/numeros/05')));
  await assertFails(getDocs(collection(otro(),'rifas/bloq/numeros')));
});
test('consulta: where creador==cre@x.com y where admins array-contains adm@x.com',async()=>{
  await assertSucceeds(getDocs(query(collection(cre(),'rifas'),where('creador','==','cre@x.com'))));
  await assertSucceeds(getDocs(query(collection(adm(),'rifas'),where('admins','array-contains','adm@x.com'))));
  await assertFails(getDocs(collection(cre(),'rifas')));
});
test('consulta: el dueño lista todas',()=>assertSucceeds(getDocs(collection(owner(),'rifas'))));
test('correo con mayúsculas: token Adm@X.com lee r1',()=>assertSucceeds(getDoc(doc(como('Adm@X.com'),'rifas/r1'))));
test('email_verified:false no lee r1',()=>assertFails(getDoc(doc(como('adm@x.com',false),'rifas/r1'))));

// Editar
test('editar: creador cambia premio',()=>assertSucceeds(updateDoc(doc(cre(),'rifas/r1'),{premio:'Una moto'})));
test('editar: creador cambia precio con bloqueada:false',()=>assertSucceeds(updateDoc(doc(cre(),'rifas/r1'),{precio:12000})));
test('editar: ex-creador edita su rifa vieja',()=>assertSucceeds(updateDoc(doc(ex(),'rifas/vieja'),{premio:'$3'})));
test('editar: admin solo pasa bloqueada false→true',()=>assertSucceeds(updateDoc(doc(adm(),'rifas/r1'),{bloqueada:true})));
test('editar: creador cambia creador',()=>assertFails(updateDoc(doc(cre(),'rifas/r1'),{creador:'otro@x.com'})));
test('editar: bloqueada true→false',()=>assertFails(updateDoc(doc(cre(),'rifas/bloq'),{bloqueada:false})));
test('editar: precio con bloqueada:true',()=>assertFails(updateDoc(doc(cre(),'rifas/bloq'),{precio:20000})));
test('editar: el dueño tampoco cambia el precio bloqueado',()=>assertFails(updateDoc(doc(owner(),'rifas/bloq'),{precio:20000})));
test('editar: admin cambia premio',()=>assertFails(updateDoc(doc(adm(),'rifas/r1'),{premio:'nada'})));
test('editar: admin no se agrega otros admins',()=>assertFails(updateDoc(doc(adm(),'rifas/r1'),{admins:['adm@x.com','yo@x.com']})));
test('editar: otro no edita',()=>assertFails(updateDoc(doc(otro(),'rifas/r1'),{bloqueada:true})));

// Eliminar
test('eliminar: dueño elimina r1',()=>assertSucceeds(deleteDoc(doc(owner(),'rifas/r1'))));
test('eliminar: creador no elimina r1',()=>assertFails(deleteDoc(doc(cre(),'rifas/r1'))));

// Números
test('numero: admin crea 05 en batch con bloqueada:true sobre r1',async()=>{
  const db=adm(),b=writeBatch(db);
  b.set(doc(db,'rifas/r1/numeros/05'),NUM);b.update(doc(db,'rifas/r1'),{bloqueada:true});
  await assertSucceeds(b.commit());
});
test('numero: crear sin bloquear la rifa',()=>assertFails(setDoc(doc(adm(),'rifas/r1/numeros/05'),NUM)));
test('numero: crear en rifa ya bloqueada',()=>assertSucceeds(setDoc(doc(adm(),'rifas/bloq/numeros/06'),NUM)));
test("numero: ids '5' y '100'",async()=>{
  await assertFails(setDoc(doc(adm(),'rifas/bloq/numeros/5'),NUM));
  await assertFails(setDoc(doc(adm(),'rifas/bloq/numeros/100'),NUM));
});
test('numero: admin actualiza pagos de 05 manteniendo createdAt',()=>assertSucceeds(setDoc(doc(adm(),'rifas/bloq/numeros/05'),{...NUM,pagos:[{monto:5000,fecha:'x'}]})));
test('numero: sobrescribir 05 con otro createdAt',()=>assertFails(setDoc(doc(adm(),'rifas/bloq/numeros/05'),{...NUM,name:'Otra',createdAt:'2026-12-02T00:00:00Z'})));
test('numero: admin elimina 05',()=>assertSucceeds(deleteDoc(doc(adm(),'rifas/bloq/numeros/05'))));
test('numero: otro no crea',()=>assertFails(setDoc(doc(otro(),'rifas/bloq/numeros/07'),NUM)));
test('numero: el dueño lee números aunque la rifa no tenga documento',async()=>{
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'rifas/bigotes/numeros/01'),NUM));
  await assertSucceeds(getDocs(collection(owner(),'rifas/bigotes/numeros')));
});

// Foto
test('foto: creador escribe y admin lee',async()=>{
  await assertSucceeds(setDoc(doc(cre(),'rifas/r1/foto/actual'),{dataUrl:'data:image/jpeg;base64,AA'}));
  await assertSucceeds(getDoc(doc(adm(),'rifas/r1/foto/actual')));
});
test('foto: admin no escribe',()=>assertFails(setDoc(doc(adm(),'rifas/r1/foto/actual'),{dataUrl:'x'})));
test('foto: otro no lee',()=>assertFails(getDoc(doc(otro(),'rifas/r1/foto/actual'))));
test('foto: solo el dueño la elimina',async()=>{
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'rifas/r1/foto/actual'),{dataUrl:'x'}));
  await assertFails(deleteDoc(doc(cre(),'rifas/r1/foto/actual')));
  await assertSucceeds(deleteDoc(doc(owner(),'rifas/r1/foto/actual')));
});

// Casos agregados al escribir las reglas
test('leer: una rifa que no existe se puede consultar (para saber si el enlace está libre)',()=>assertSucceeds(getDoc(doc(cre(),'rifas/libre'))));
test('numero: un número viejo sin createdAt se puede actualizar',async()=>{
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'rifas/bloq/numeros/09'),{name:'Viejo',phone:'1',paid:true}));
  await assertSucceeds(setDoc(doc(adm(),'rifas/bloq/numeros/09'),{name:'Viejo',phone:'1',paid:true,note:'ok'}));
});

// Revisión final: nadie fuera del dueño puede tomar el enlace "bigotes" (sus números ya existen antes de importarla).
test('crear: un creador no puede crear rifas/bigotes aunque no exista todavía',async()=>{
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'rifas/bigotes/numeros/01'),NUM));
  await assertFails(setDoc(doc(cre(),'rifas/bigotes'),nueva('cre@x.com')));
});
test('crear: el dueño sí puede crear rifas/bigotes',()=>assertSucceeds(setDoc(doc(owner(),'rifas/bigotes'),nueva(OWNER))));

// Color de acento: solo un color #rrggbb (o ninguno), porque se usa dentro del CSS de la página.
test('acento: crear con un color #rrggbb o sin acento',async()=>{
  await assertSucceeds(setDoc(doc(cre(),'rifas/nueva'),nueva('cre@x.com',{acento:'#aabbcc'})));
  await assertSucceeds(setDoc(doc(cre(),'rifas/otra'),nueva('cre@x.com',{acento:null})));
});
test('acento: crear con algo que no es un color',()=>assertFails(setDoc(doc(cre(),'rifas/nueva'),nueva('cre@x.com',{acento:'red;background:url(x)'}))));
test('acento: editar con algo que no es un color',()=>assertFails(updateDoc(doc(cre(),'rifas/r1'),{acento:'#fff}body{display:none'})));
test('acento: editar con un color válido',()=>assertSucceeds(updateDoc(doc(cre(),'rifas/r1'),{acento:'#123abc'})));

// Eliminar en dos pasos: el dueño marca la rifa (eliminando:true) y desde ahí nadie registra ni cambia números.
test('eliminando: el dueño marca la rifa',()=>assertSucceeds(updateDoc(doc(owner(),'rifas/bloq'),{eliminando:true})));
test('eliminando: el creador no la marca',()=>assertFails(updateDoc(doc(cre(),'rifas/bloq'),{eliminando:true})));
test('eliminando: no se registra ni se cambia un número de una rifa marcada',async()=>{
  await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'rifas/bloq'),{eliminando:true}));
  await assertFails(setDoc(doc(adm(),'rifas/bloq/numeros/06'),NUM));
  await assertFails(setDoc(doc(adm(),'rifas/bloq/numeros/05'),{...NUM,pagos:[{monto:1000,fecha:'2026-12-02'}]}));
});

// Huecos que faltaban
test('editar: admin no cambia el precio aunque la rifa no esté bloqueada',()=>assertFails(updateDoc(doc(adm(),'rifas/r1'),{precio:1})));
test('editar: admin no cambia el precio junto con el bloqueo',()=>assertFails(updateDoc(doc(adm(),'rifas/r1'),{bloqueada:true,precio:1})));
test('foto: el creador no escribe otra foto que no sea "actual"',()=>assertFails(setDoc(doc(cre(),'rifas/r1/foto/otra'),{dataUrl:'x'})));
test('foto: el creador no la elimina',async()=>{
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'rifas/r1/foto/actual'),{dataUrl:'x'}));
  await assertFails(deleteDoc(doc(cre(),'rifas/r1/foto/actual')));
});
test('numero: el creador registra en su rifa bloqueada',()=>assertSucceeds(setDoc(doc(cre(),'rifas/bloq/numeros/09'),NUM)));
test('numero: el creador de otra rifa no registra aquí',()=>assertFails(setDoc(doc(ex(),'rifas/bloq/numeros/09'),NUM)));
test('numero: el dueño actualiza un número de una rifa sin documento (Bigotes antes de importarla)',async()=>{
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'rifas/sinficha/numeros/03'),NUM));
  await assertSucceeds(setDoc(doc(owner(),'rifas/sinficha/numeros/03'),{...NUM,pagos:[{monto:1000,fecha:'2026-12-02'}]}));
});
