import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TEMAS,tema,contraste,acentoLegible,coloresDe} from '../js/temas.js';

test('hay entre 6 y 8 temas con ids únicos',()=>{
  assert.ok(TEMAS.length>=6&&TEMAS.length<=8);
  assert.equal(new Set(TEMAS.map(t=>t.id)).size,TEMAS.length);
});
test('el tema Sol tiene exactamente los colores del flyer actual',()=>{
  const s=tema('sol');
  assert.deepEqual({cielo:s.cielo,rayos:s.rayos,tinta:s.tinta,acento:s.acento,resalte:s.resalte,papel:s.papel,hoja:s.hoja,crema:s.crema,suave:s.suave},
    {cielo:'#f7b538',rayos:'#fbc964',tinta:'#1f2a5c',acento:'#e0436a',resalte:'#fbc964',papel:'#fff3dc',hoja:'#fffcf5',crema:'#fff8ea',suave:'#fcdfe4'});
});
for(const t of TEMAS)test(`el texto se lee en el tema ${t.id}`,()=>{
  assert.ok(contraste(t.tinta,t.papel)>=7,'tinta/papel');
  assert.ok(contraste(t.tinta,t.cielo)>=4.5,'tinta/cielo');
  assert.ok(contraste(t.crema,t.tinta)>=7,'crema/tinta');
  assert.ok(contraste(t.resalte,t.tinta)>=4.5,'resalte/tinta');
  assert.ok(contraste('#ffffff',t.acento)>=3,'blanco/acento');
  assert.ok(contraste(t.tinta,t.suave)>=4.5,'tinta/suave');
});
test('contraste conocido: negro sobre blanco es 21',()=>assert.equal(Math.round(contraste('#000000','#ffffff')),21));
test('acentoLegible oscurece un amarillo hasta que el blanco se lea',()=>assert.ok(contraste('#ffffff',acentoLegible('#ffee00'))>=3));
test('acentoLegible no cambia un acento que ya es legible',()=>assert.equal(acentoLegible('#e0436a'),'#e0436a'));
test('tema desconocido cae en Sol',()=>assert.equal(tema('no-existe').id,'sol'));
test('coloresDe aplica el acento de la rifa, ya legible',()=>{
  assert.equal(coloresDe({tema:'sol',acento:null}).acento,'#e0436a');
  assert.ok(contraste('#ffffff',coloresDe({tema:'sol',acento:'#ffee00'}).acento)>=3);
});
