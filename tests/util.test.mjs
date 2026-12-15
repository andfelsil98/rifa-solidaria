import {test} from 'node:test';
import assert from 'node:assert/strict';
import {money,signedMoney,parseMoney,fechaLarga,titleCase,slugify,slugValido,phoneKey,fold,esc} from '../js/util.js';

test('dinero en pesos colombianos',()=>{
  assert.equal(money(15000),'$15.000');
  assert.equal(signedMoney(-5000),'−$5.000');
  assert.equal(parseMoney('$ 12.500'),12500);
});
test('fecha larga en español',()=>assert.equal(fechaLarga('2026-11-14'),'14 de noviembre de 2026'));
test('nombres con mayúscula inicial',()=>assert.equal(titleCase('  michael   OCHOA '),'Michael Ochoa'));
test('slugify',()=>{
  assert.equal(slugify('Rifa de Navidad ¡2026!'),'rifa-de-navidad-2026');
  assert.equal(slugify('Ñandú  Árbol'),'nandu-arbol');
  const largo=slugify('una rifa con un nombre larguísimo que no cabe en cuarenta');
  assert.ok(largo.length<=40);assert.ok(!largo.endsWith('-'));
});
test('slugValido',()=>{
  assert.equal(slugValido('ab'),false);
  assert.equal(slugValido('rifa-1'),true);
  assert.equal(slugValido('-x-'),false);
  assert.equal(slugValido('bigotes'),true);
  assert.equal(slugValido('Mayus'),false);
  assert.equal(slugValido('a'.repeat(41)),false);
});
test('utilidades de texto',()=>{
  assert.equal(phoneKey('322 319-1629'),'3223191629');
  assert.equal(fold('Árbol'),'arbol');
  assert.equal(esc('<a href="x">'),'&lt;a href=&quot;x&quot;&gt;');
});
