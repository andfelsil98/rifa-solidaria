import {test} from 'node:test';
import assert from 'node:assert/strict';
import {plataEscrita,cursorTrasDigitos,premioTexto,money,signedMoney,parseMoney,fechaLarga,titleCase,slugify,slugValido,phoneKey,fold,esc} from '../js/util.js';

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

test('plataEscrita: lo que se escribe en un campo de plata se ve como pesos',()=>{
  assert.equal(plataEscrita('10000'),'$10.000');
  assert.equal(plataEscrita('$10.0005'),'$100.005');
  assert.equal(plataEscrita('$ 1.500.000'),'$1.500.000');
  assert.equal(plataEscrita(''),'');
  assert.equal(plataEscrita('$'),'');
  assert.equal(plataEscrita('abc'),'');
});
test('cursorTrasDigitos: el cursor queda después del mismo dígito al reformatear',()=>{
  assert.equal(cursorTrasDigitos('$10.000',2),3);   // después de "10"
  assert.equal(cursorTrasDigitos('$10.000',3),5);   // después de "10.0"
  assert.equal(cursorTrasDigitos('$10.000',5),7);   // al final
  assert.equal(cursorTrasDigitos('$10.000',0),1);   // antes del primer dígito
  assert.equal(cursorTrasDigitos('',0),0);
});
test('premioTexto: un premio que es solo plata se muestra como pesos; si no, igual',()=>{
  assert.equal(premioTexto('500000'),'$500.000');
  assert.equal(premioTexto('$500.000'),'$500.000');
  assert.equal(premioTexto(' 1.000.000 '),'$1.000.000');
  assert.equal(premioTexto('Una moto'),'Una moto');
  assert.equal(premioTexto('$500.000 en efectivo'),'$500.000 en efectivo');
  assert.equal(premioTexto(''),'');
  assert.equal(premioTexto(undefined),'');
});
