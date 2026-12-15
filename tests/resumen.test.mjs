import {test} from 'node:test';
import assert from 'node:assert/strict';
import {diasParaSorteo,textoFaltan,fechaConDia,deudores,mensajeWhatsApp,enlaceWhatsApp,recordatorio,ultimoMovimiento,pieAdmin,emojiTipo} from '../js/resumen.js';
import {when} from '../js/util.js';

const P=10000;
const vendido=(name,phone,pagos=[],extra={})=>({name,phone,createdAt:'2026-12-10T15:00:00.000Z',pagos,paid:pagos.reduce((s,p)=>s+p.monto,0)>=P,...extra});

test('días que faltan para el sorteo, contados por fecha y no por horas',()=>{
  const hoy=new Date(2026,11,14,23,30);
  assert.equal(diasParaSorteo('2026-12-20',hoy),6);
  assert.equal(diasParaSorteo('2026-12-15',hoy),1);
  assert.equal(diasParaSorteo('2026-12-14',hoy),0);
  assert.equal(diasParaSorteo('2026-12-01',hoy),-13);
  assert.equal(diasParaSorteo('2027-01-02',hoy),19);
  assert.ok(Number.isNaN(diasParaSorteo('',hoy)));
});

test('texto de los días que faltan',()=>{
  assert.equal(textoFaltan(6),'Faltan 6 días');
  assert.equal(textoFaltan(1),'Es mañana');
  assert.equal(textoFaltan(0),'Es hoy');
  assert.equal(textoFaltan(-2),'Ya se jugó');
  assert.equal(textoFaltan(NaN),'');
});

test('fecha con el día de la semana',()=>{
  assert.equal(fechaConDia('2026-12-20'),'domingo 20 de diciembre');
  assert.equal(fechaConDia('2026-12-19'),'sábado 19 de diciembre');
  assert.equal(fechaConDia('nada'),'');
});

test('quién debe: agrupa por celular, suma lo que falta y ordena de mayor a menor',()=>{
  const numeros={
    '21':vendido('Ana Gómez','300 123 4567',[{monto:5000,fecha:'2026-12-11'}]),
    '07':vendido('Ana Gómez','3001234567'),
    '44':vendido('Carlos Ruiz','3110000000'),
    '50':vendido('Beto','3220000000',[{monto:10000,fecha:'2026-12-11'}]),
  };
  const d=deudores(numeros,P);
  assert.deepEqual(d.map(x=>[x.name,x.numeros,x.pagado,x.debe]),[
    ['Ana Gómez',['07','21'],5000,15000],
    ['Carlos Ruiz',['44'],0,10000],
  ]);
  assert.equal(d[0].phone,'3001234567');
});

test('quién debe: sin celular agrupa por nombre; empate en deuda se ordena por nombre',()=>{
  const d=deudores({'01':vendido('Zoe',''),'02':vendido('zoé',''),'03':vendido('Ana','')},P);
  assert.deepEqual(d.map(x=>[x.name,x.numeros,x.debe]),[['Zoe',['01','02'],20000],['Ana',['03'],10000]]);
});

test('enlace de WhatsApp: celular colombiano de 10 cifras lleva el 57',()=>{
  assert.equal(enlaceWhatsApp('300 123 4567'),'https://wa.me/573001234567');
  assert.equal(enlaceWhatsApp('+57 300 123 4567','Hola ñ'),'https://wa.me/573001234567?text=Hola%20%C3%B1');
  assert.equal(enlaceWhatsApp('1 555 123 4567'),'https://wa.me/15551234567');
  assert.equal(enlaceWhatsApp(''),'');
  assert.equal(enlaceWhatsApp('123'),'');
});

const rifa={nombre:'Botella old parr',premio:'500000',precio:P,tipo:'licores',loteria:'Lotería de Medellín',fechaSorteo:'2026-12-19',
  pagos:[{etiqueta:'Nequi',valor:'300 123 4567'},{etiqueta:'',valor:'Bancolombia 123'}],flyer:{etiqueta:'RIFA DECEMBRINA',frase:'Gánate una',titulo:'Botella old parr'}};

test('mensaje para WhatsApp con precio, fecha, números libres y cómo pagar',()=>{
  const numeros={};for(let i=2;i<100;i++)numeros[String(i).padStart(2,'0')]=vendido('X','3000000000');
  delete numeros['50'];
  assert.equal(mensajeWhatsApp(rifa,numeros),
`🍾 *RIFA DECEMBRINA*
Gánate una *Botella old parr*
🏆 Premio: *$500.000*

🎟 Cada número: *$10.000*
🗓 Juega el sábado 19 de diciembre con la Lotería de Medellín

✅ Quedan *3 números*:
00, 01, 50

💳 Paga por Nequi al 300 123 4567 o al Bancolombia 123

¡Escríbeme y te aparto el tuyo!`);
});

test('mensaje: sin premio repetido, sin pagos y con un solo número libre',()=>{
  const r={...rifa,premio:'Botella old parr',pagos:[],flyer:{titulo:'Botella old parr'}};
  const numeros={};for(let i=0;i<99;i++)numeros[String(i).padStart(2,'0')]=vendido('X','3000000000');
  const m=mensajeWhatsApp(r,numeros);
  assert.ok(m.startsWith('🍾 *RIFA*\n*Botella old parr*\n\n'),m);
  assert.ok(!m.includes('Premio'),m);
  assert.ok(m.includes('✅ Queda *1 número*:\n99'),m);
  assert.ok(!m.includes('💳'),m);
});

test('mensaje: todos vendidos',()=>{
  const numeros={};for(let i=0;i<100;i++)numeros[String(i).padStart(2,'0')]=vendido('X','3000000000');
  assert.ok(mensajeWhatsApp(rifa,numeros).includes('✅ ¡Ya se vendieron todos los números!'));
});

test('recordatorio de pago para quien debe',()=>{
  assert.equal(recordatorio(rifa,{name:'Ana Gómez',numeros:['07','21'],debe:15000}),
    'Hola Ana, te escribo por la rifa «Botella old parr». Tienes los números 07 y 21 y quedan pendientes $15.000. ¡Gracias!');
  assert.equal(recordatorio(rifa,{name:'Carlos',numeros:['44'],debe:10000}),
    'Hola Carlos, te escribo por la rifa «Botella old parr». Tienes el número 44 y quedan pendientes $10.000. ¡Gracias!');
  assert.equal(recordatorio(rifa,{name:'Luz',numeros:['01','02','03'],debe:30000}).includes('los números 01, 02 y 03'),true);
});

test('último movimiento: la venta o el pago más reciente',()=>{
  const numeros={
    '01':vendido('A','1',[{monto:5000,fecha:'2026-12-12T10:00:00.000Z'}]),
    '02':vendido('B','2',[],{createdAt:'2026-12-13T09:00:00.000Z'}),
  };
  assert.equal(ultimoMovimiento(numeros),'2026-12-13T09:00:00.000Z');
  assert.equal(ultimoMovimiento({}),'');
});

test('pie para quien maneja la rifa',()=>{
  assert.equal(pieAdmin({creador:'felipe@x.com',admins:['ana@x.com','juan@x.com']},''),'Creada por felipe@x.com · La manejan también: ana@x.com, juan@x.com');
  assert.equal(pieAdmin({creador:'felipe@x.com',admins:[]},'2026-12-14T20:42:00.000Z'),'Creada por felipe@x.com · Último movimiento: '+when('2026-12-14T20:42:00.000Z'));
});

test('emoji de cada tipo de rifa',()=>{
  assert.equal(emojiTipo('licores'),'🍾');
  assert.equal(emojiTipo('mascotas'),'🐾');
  assert.equal(emojiTipo('raro'),'🎁');
});
