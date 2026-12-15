import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TIPOS,ICONOS,tipo,iconoSvg} from '../js/tipos.js';

test('son los 8 tipos, en este orden',()=>{
  assert.deepEqual(TIPOS.map(t=>t.id),['vehiculos','electro','belleza','dinero','licores','mascotas','solidaria','otro']);
});
test('sin tipo o con uno desconocido es Otro premio',()=>{
  assert.equal(tipo().id,'otro');
  assert.equal(tipo(null).id,'otro');
  assert.equal(tipo('cohetes').id,'otro');
  assert.equal(tipo('licores').id,'licores');
});
for(const t of TIPOS)test(`el tipo ${t.id} tiene nombre y sus dibujos existen`,()=>{
  assert.ok(t.nombre.length>2);
  for(const k of ['principal','detalle','vendido','pie'])if(t[k]!==undefined)assert.ok(ICONOS[t[k]],`${k}: ${t[k]}`);
});
test('mascotas se ve como Bigotes: huella, corazón y corazón en vendidos',()=>{
  const m=tipo('mascotas');assert.deepEqual([m.principal,m.detalle,m.vendido],['huella','corazon','corazon']);
});
test('solo mascotas y causa solidaria marcan los vendidos con corazón; los demás con chulito',()=>{
  for(const t of TIPOS)assert.equal(t.vendido,['mascotas','solidaria'].includes(t.id)?'corazon':'chulito',t.id);
});
test('los dibujos aprobados de cada tipo',()=>{
  assert.deepEqual(Object.fromEntries(TIPOS.map(t=>[t.id,[t.principal,t.detalle]])),{
    vehiculos:['carro','estrella'],electro:['tv','estrella'],belleza:['labial','estrella'],dinero:['billete','moneda'],
    licores:['botella','copa'],mascotas:['huella','corazon'],solidaria:['lazo','corazon'],otro:['regalo','estrella']});
  assert.equal(tipo('licores').pie,'burbujas');
});
test('iconoSvg da el dibujo para mostrarlo en el formulario',()=>{
  assert.match(iconoSvg('carro'),/<path[^>]+d="M8,62/);
  assert.match(iconoSvg('billete'),/>\$</);
  assert.match(iconoSvg('huella'),/<ellipse/);
  assert.equal(iconoSvg('no-existe'),'');
});
