import {test} from 'node:test';
import assert from 'node:assert/strict';
import {paidAmount,payState,repartirPago,paymentsOf,withPayments} from '../js/pagos.js';

const P=15000;
test('registro viejo marcado como pagado cuenta como pago completo',()=>{
  assert.equal(paidAmount({paid:true},P),15000);
  assert.deepEqual(paymentsOf({paid:true,paidAt:'2026-10-01'},P),[{monto:15000,fecha:'2026-10-01'}]);
});
test('lo pagado se topa en el precio',()=>assert.equal(paidAmount({pagos:[{monto:20000}]},P),15000));
test('estados de pago',()=>{
  assert.equal(payState({pagos:[{monto:5000}]},P),'partial');
  assert.equal(payState({pagos:[]},P),'pending');
  assert.equal(payState({pagos:[{monto:15000}]},P),'paid');
});
test('el precio es un parámetro: con otro precio cambia el estado',()=>{
  assert.equal(payState({pagos:[{monto:10000}]},10000),'paid');
  assert.equal(payState({pagos:[{monto:10000}]},15000),'partial');
});
test('repartirPago completa un número antes de pasar al siguiente y no muta',()=>{
  const data={'03':{pagos:[]},'07':{pagos:[]}};
  const copia=JSON.parse(JSON.stringify(data));
  const r=repartirPago(data,['03','07'],20000,P,'2026-12-14T00:00:00Z');
  assert.equal(paidAmount(r['03'],P),15000);assert.equal(r['03'].paid,true);
  assert.equal(paidAmount(r['07'],P),5000);assert.equal(r['07'].paid,false);
  assert.deepEqual(data,copia);
});
test('withPayments pone paidAt con la fecha del último pago al completar',()=>{
  const r=withPayments({},[{monto:5000,fecha:'a'},{monto:10000,fecha:'b'}],P);
  assert.equal(r.paid,true);assert.equal(r.paidAt,'b');
  assert.equal('paidAt' in withPayments({paid:true,paidAt:'x'},[{monto:1,fecha:'c'}],P),false);
});
