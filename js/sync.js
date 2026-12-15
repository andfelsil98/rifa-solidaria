// Comparar y sincronizar los números con la nube. Sin DOM ni Firebase.
const sortDeep=v=>Array.isArray(v)?v.map(sortDeep):v&&typeof v==='object'?Object.keys(v).sort().reduce((o,k)=>(o[k]=sortDeep(v[k]),o),{}):v;
// Compara registros sin importar el orden de sus campos.
export const canon=x=>JSON.stringify(sortDeep(x));
export const canonAll=m=>JSON.stringify(Object.keys(m).sort().map(n=>[n,canon(m[n])]));
// Qué hay que escribir y borrar en la nube para que quede igual a "local" ("synced" tiene cada número como está en la nube).
export function cloudChanges(local,synced){const set=[],del=[];for(const n of new Set([...Object.keys(local),...Object.keys(synced)])){if(!local[n])del.push(n);else if(canon(local[n])!==synced[n])set.push(n)}return {set,del}}
// Última vez que se tocó un número: al subir datos del navegador, gana la versión más reciente.
export const lastChange=x=>[x.createdAt,x.updatedAt,x.paidAt,...(x.pagos||[]).map(p=>p.fecha)].filter(Boolean).sort().pop()||'';
// Números guardados solo en este dispositivo, o con cambios más recientes que los de la nube.
export function localOnly(local,cloud){return Object.keys(local).filter(n=>!cloud[n]||(canon(local[n])!==canon(cloud[n])&&lastChange(local[n])>lastChange(cloud[n]))).sort()}
// Limpia los datos que quedaron guardados en el navegador antes de subirlos a la nube.
const BACKUP_FIELDS=['name','phone','paid','paidAt','createdAt','updatedAt','note'];
export function cleanBackup(raw){const out={};if(raw&&typeof raw==='object'&&!Array.isArray(raw))for(const [n,x] of Object.entries(raw)){if(!/^\d{2}$/.test(n)||!x||typeof x.name!=='string'||typeof x.phone!=='string')continue;const r={};BACKUP_FIELDS.forEach(f=>{if(x[f]!==undefined&&x[f]!==null&&x[f]!=='')r[f]=f==='paid'?Boolean(x[f]):String(x[f])});out[n]=r}return out}
// De los números guardados en el dispositivo, cuáles se pueden subir sin pisar a otro comprador: los que no están
// en la nube o que tienen la misma fecha de registro (las reglas rechazan cambiar createdAt). El resto es conflicto.
export function separarSubida(nums,local,cloud){
  const subir=[],conflictos=[];
  for(const n of nums)(!cloud[n]||(local[n].createdAt??null)===(cloud[n].createdAt??null)?subir:conflictos).push(n);
  return {subir,conflictos};
}
