import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canon,cloudChanges,cleanBackup,localOnly,lastChange} from '../js/sync.js';

test('canon no depende del orden de las claves',()=>assert.equal(canon({a:1,b:{c:2,d:3}}),canon({b:{d:3,c:2},a:1})));
test('cloudChanges: qué escribir y qué borrar',()=>{
  const a={name:'A',phone:'1'},b={name:'B',phone:'2'};
  assert.deepEqual(cloudChanges({'01':a},{'02':canon(b)}),{set:['01'],del:['02']});
  assert.deepEqual(cloudChanges({'01':a},{'01':canon(a)}),{set:[],del:[]});
});
test('cleanBackup descarta claves inválidas y registros sin nombre',()=>{
  const r=cleanBackup({'5':{name:'x',phone:'1'},'100':{name:'x',phone:'1'},'07':{phone:'1'},'08':{name:'Ana',phone:'3',extra:1}});
  assert.deepEqual(r,{'08':{name:'Ana',phone:'3'}});
});
test('localOnly: gana la versión más reciente',()=>{
  const viejo={name:'A',phone:'1',createdAt:'2026-01-01'},nuevo={name:'A2',phone:'1',createdAt:'2026-01-01',updatedAt:'2026-02-01'};
  assert.deepEqual(localOnly({'01':nuevo,'02':viejo},{'01':viejo}),['01','02']);
  assert.deepEqual(localOnly({'01':viejo},{'01':nuevo}),[]);
  assert.equal(lastChange(nuevo),'2026-02-01');
});

import {separarSubida} from '../js/sync.js';
test('separarSubida: sube lo que no está en la nube o tiene la misma fecha de registro; el resto es conflicto',()=>{
  const nube={'01':{name:'A',createdAt:'x'},'02':{name:'B',createdAt:'y'},'03':{name:'C',createdAt:'z'}};
  const local={'01':{name:'A2',createdAt:'x'},'02':{name:'Otro',createdAt:'otra'},'03':{name:'Sin fecha'},'04':{name:'Nuevo'}};
  assert.deepEqual(separarSubida(['01','02','03','04'],local,nube),{subir:['01','04'],conflictos:['02','03']});
});
