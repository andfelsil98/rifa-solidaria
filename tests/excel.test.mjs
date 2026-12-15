import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crc32,zip,libroExcel} from '../js/excel.js';
import {filasCompradores,filasPorNumero,filasResumen,informeExcel} from '../js/informe.js';

const txt=s=>new TextEncoder().encode(s);
const dec=b=>new TextDecoder().decode(b);

// Lector mínimo de zip sin compresión (solo para las pruebas): nombre → bytes, y revisa el CRC de cada archivo.
function leerZip(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),out={};let i=0;
  while(v.getUint32(i,true)===0x04034b50){
    const crc=v.getUint32(i+14,true),tam=v.getUint32(i+18,true),nl=v.getUint16(i+26,true),el=v.getUint16(i+28,true);
    const nombre=dec(bytes.subarray(i+30,i+30+nl)),datos=bytes.subarray(i+30+nl+el,i+30+nl+el+tam);
    assert.equal(crc32(datos),crc,`CRC de ${nombre}`);out[nombre]=datos;i+=30+nl+el+tam;
  }
  assert.equal(v.getUint32(i,true),0x02014b50,'sigue el directorio central');
  const fin=bytes.length-22;assert.equal(v.getUint32(fin,true),0x06054b50,'cierra con el fin de directorio');
  assert.equal(v.getUint16(fin+10,true),Object.keys(out).length);
  return out;
}

test('crc32 conocido',()=>{
  assert.equal(crc32(txt('hello')),0x3610a686);
  assert.equal(crc32(txt('')),0);
});

test('zip sin compresión se puede leer de vuelta, con nombres en UTF-8',()=>{
  const z=leerZip(zip([{nombre:'a.txt',datos:'hola'},{nombre:'carpeta/ñ.xml',datos:txt('<x/>')}]));
  assert.deepEqual(Object.keys(z),['a.txt','carpeta/ñ.xml']);
  assert.equal(dec(z['a.txt']),'hola');
});

test('libro de Excel: partes, hojas, estilos de plata y negrita, textos escapados',()=>{
  const z=leerZip(libroExcel([
    {nombre:'Compradores',filas:[['Número','Valor'],['07',5000],['A & <B>',{v:10000,s:'negritaPlata'}],[],['x\u0001y',null]],plata:[1],anchos:[10,14]},
    {nombre:'Resumen: [ok]',filas:[['Rifa','Bigotes']]},
  ]));
  for(const p of ['[Content_Types].xml','_rels/.rels','xl/workbook.xml','xl/_rels/workbook.xml.rels','xl/styles.xml','xl/worksheets/sheet1.xml','xl/worksheets/sheet2.xml'])assert.ok(z[p],p);
  const s1=dec(z['xl/worksheets/sheet1.xml']),wb=dec(z['xl/workbook.xml']);
  assert.ok(s1.includes('<c r="A1" s="1" t="inlineStr"><is><t>Número</t></is></c>'),'encabezado en negrita');
  assert.ok(s1.includes('<c r="A2" t="inlineStr"><is><t>07</t></is></c>'),'el 07 queda como texto');
  assert.ok(s1.includes('<c r="B2" s="2"><v>5000</v></c>'),'columna de plata');
  assert.ok(s1.includes('<c r="B3" s="3"><v>10000</v></c>'),'celda negrita y plata');
  assert.ok(s1.includes('<t>A &amp; &lt;B&gt;</t>'),'texto escapado');
  assert.ok(s1.includes('<t>xy</t>'),'quita caracteres de control');
  assert.ok(s1.includes('<row r="4"/>')||!s1.includes('r="4"'),'fila vacía');
  assert.ok(s1.includes('state="frozen"'),'encabezado fijo');
  assert.ok(s1.includes('<col min="2" max="2" width="14" customWidth="1"/>'));
  assert.ok(wb.includes('<sheet name="Compradores" sheetId="1" r:id="rId1"/>'));
  assert.ok(wb.includes('<sheet name="Resumen ok" sheetId="2" r:id="rId2"/>'),'nombre de hoja sin caracteres prohibidos');
  assert.ok(dec(z['xl/styles.xml']).includes('formatCode="&quot;$&quot;#,##0"'));
});

const P=10000;
const rifa={nombre:'Botella old parr',premio:'500000',precio:P,loteria:'Lotería de Medellín',fechaSorteo:'2026-12-19'};
const numeros={
  '21':{name:'Ana Gómez',phone:'3001234567',createdAt:'2026-12-10T15:00:00.000Z',pagos:[{monto:5000,fecha:'2026-12-11T15:00:00.000Z'}],paid:false,note:'paga el viernes'},
  '07':{name:'Beto',phone:'3110000000',createdAt:'2026-12-10T15:00:00.000Z',pagos:[{monto:10000,fecha:'2026-12-12T15:00:00.000Z'}],paid:true,paidAt:'2026-12-12T15:00:00.000Z'},
};

test('compradores: una fila por persona con sus números, si debe, cuánto y su comentario',()=>{
  const nums={...numeros,
    '33':{name:'Ana Gómez',phone:'300 123 4567',createdAt:'2026-12-10T15:00:00.000Z',pagos:[],paid:false,note:'paga el viernes'},
    '50':{name:'Ana Gómez',phone:'3001234567',createdAt:'2026-12-10T15:00:00.000Z',pagos:[],paid:false,note:'quiere el 51 si se libera'},
  };
  const f=filasCompradores(rifa,nums);
  assert.deepEqual(f[0],['Nombre','Celular','Números','Cantidad','Total','Pagado','¿Debe?','Cuánto debe','Comentario']);
  assert.deepEqual(f[1],['Ana Gómez','3001234567','21, 33, 50',3,30000,5000,'Sí',25000,'paga el viernes · quiere el 51 si se libera']);
  assert.deepEqual(f[2],['Beto','3110000000','07',1,10000,10000,'No',0,'']);
  assert.deepEqual(f.at(-1),[{v:'Totales',s:'negrita'},'','',{v:4,s:'negrita'},{v:40000,s:'negritaPlata'},{v:15000,s:'negritaPlata'},'',{v:25000,s:'negritaPlata'},'']);
});

test('detalle por número: ordenado por número, plata como número',()=>{
  const f=filasPorNumero(rifa,numeros);
  assert.deepEqual(f[0],['Número','Nombre','Celular','Estado de pago','Valor pagado','Saldo','Pagos','Registrado','Pago completo','Comentario']);
  assert.deepEqual(f[1].slice(0,6),['07','Beto','3110000000','Pagado',10000,0]);
  assert.deepEqual(f[2].slice(0,6),['21','Ana Gómez','3001234567','Abono parcial',5000,5000]);
  assert.equal(f[2][6],'2026-12-11 $5.000');
  assert.equal(f[2][8],'');
  assert.equal(f[2][9],'paga el viernes');
});

test('hoja de resumen de la rifa',()=>{
  const f=filasResumen(rifa,numeros,new Date('2026-12-14T20:00:00.000Z'));
  const m=Object.fromEntries(f.map(([k,v])=>[k,v]));
  assert.equal(m['Rifa'],'Botella old parr');
  assert.equal(m['Premio'],'$500.000');
  assert.deepEqual(m['Valor por número'],{v:10000,s:'plata'});
  assert.equal(m['Sorteo'],'sábado 19 de diciembre · Lotería de Medellín');
  assert.equal(m['Números vendidos'],2);
  assert.equal(m['Números libres'],98);
  assert.deepEqual(m['Recaudado'],{v:15000,s:'plata'});
  assert.deepEqual(m['Por cobrar'],{v:5000,s:'plata'});
  assert.deepEqual(m['Si se venden los 100'],{v:1000000,s:'plata'});
});

test('el informe es un libro con las hojas Compradores, Por número y Resumen',()=>{
  const z=leerZip(informeExcel(rifa,numeros));
  const wb=dec(z['xl/workbook.xml']);
  assert.ok(/name="Compradores".*name="Por número".*name="Resumen"/.test(wb),wb);
  assert.ok(dec(z['xl/worksheets/sheet1.xml']).includes('<t>Ana Gómez</t>'));
});
