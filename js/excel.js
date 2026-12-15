// Libro de Excel (.xlsx) armado a mano, sin librerías: un zip sin compresión con las partes XML mínimas.
// Una celda es un número, un texto, o {v, s} con s = 'negrita' | 'plata' | 'negritaPlata'.
const enc=new TextEncoder();

const TABLA_CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
export function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=TABLA_CRC[(c^b)&0xff]^(c>>>8);return (c^0xffffffff)>>>0}

// Zip "store" (sin compresión). archivos: [{nombre, datos: texto | Uint8Array}].
export function zip(archivos){
  const partes=[],central=[];let pos=0;
  for(const a of archivos){
    const nombre=enc.encode(a.nombre),datos=typeof a.datos==='string'?enc.encode(a.datos):a.datos,crc=crc32(datos);
    const h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);
    h.setUint16(10,0,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,datos.length,true);h.setUint32(22,datos.length,true);
    h.setUint16(26,nombre.length,true);h.setUint16(28,0,true);
    const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);
    c.setUint16(12,0,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,datos.length,true);c.setUint32(24,datos.length,true);
    c.setUint16(28,nombre.length,true);c.setUint32(42,pos,true);
    partes.push(new Uint8Array(h.buffer),nombre,datos);central.push(new Uint8Array(c.buffer),nombre);
    pos+=30+nombre.length+datos.length;
  }
  const tamCentral=central.reduce((s,b)=>s+b.length,0),fin=new DataView(new ArrayBuffer(22));
  fin.setUint32(0,0x06054b50,true);fin.setUint16(8,archivos.length,true);fin.setUint16(10,archivos.length,true);
  fin.setUint32(12,tamCentral,true);fin.setUint32(16,pos,true);
  const todo=[...partes,...central,new Uint8Array(fin.buffer)],out=new Uint8Array(todo.reduce((s,b)=>s+b.length,0));
  let i=0;for(const b of todo){out.set(b,i);i+=b.length}
  return out;
}

const xml=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const columna=i=>{let s='';for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
const ESTILO={negrita:1,plata:2,negritaPlata:3};
const CAB='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';

function celda(valor,ref,estiloColumna,encabezado){
  let v=valor,s=null;
  if(v&&typeof v==='object'){s=v.s;v=v.v}
  if(v===null||v===undefined||v==='')return '';
  const num=typeof v==='number'&&Number.isFinite(v);
  if(!s)s=encabezado?'negrita':num&&estiloColumna?'plata':null;
  const st=s?` s="${ESTILO[s]}"`:'';
  return num?`<c r="${ref}"${st}><v>${v}</v></c>`:`<c r="${ref}"${st} t="inlineStr"><is><t${/^\s|\s$/.test(String(v))?' xml:space="preserve"':''}>${xml(v)}</t></is></c>`;
}

function hojaXml({filas,plata=[],anchos=[]}){
  const cols=anchos.length?'<cols>'+anchos.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')+'</cols>':'';
  const datos=filas.map((fila,r)=>{
    const celdas=(fila||[]).map((v,c)=>celda(v,columna(c)+(r+1),plata.includes(c),r===0)).join('');
    return celdas?`<row r="${r+1}">${celdas}</row>`:`<row r="${r+1}"/>`;
  }).join('');
  return `${CAB}<worksheet ${NS}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${datos}</sheetData></worksheet>`;
}

const ESTILOS=`${CAB}<styleSheet ${NS}><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0"/></numFmts>`+
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'+
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'+
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'+
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
  '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>'+
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/></cellXfs>'+
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

// hojas: [{nombre, filas, plata: índices de columnas con pesos, anchos: ancho de cada columna}]. La fila 0 es el encabezado.
export function libroExcel(hojas){
  const nombres=hojas.map(h=>String(h.nombre).replace(/[\[\]:*?\/\\]/g,'').replace(/\s+/g,' ').trim().slice(0,31)||'Hoja');
  const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return zip([
    {nombre:'[Content_Types].xml',datos:`${CAB}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`+
      hojas.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>'},
    {nombre:'_rels/.rels',datos:`${CAB}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {nombre:'xl/workbook.xml',datos:`${CAB}<workbook ${NS} xmlns:r="${R}"><sheets>`+nombres.map((n,i)=>`<sheet name="${xml(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>'},
    {nombre:'xl/_rels/workbook.xml.rels',datos:`${CAB}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`+
      hojas.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${R}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+
      `<Relationship Id="rId${hojas.length+1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`},
    {nombre:'xl/styles.xml',datos:ESTILOS},
    ...hojas.map((h,i)=>({nombre:`xl/worksheets/sheet${i+1}.xml`,datos:hojaXml(h)})),
  ]);
}
