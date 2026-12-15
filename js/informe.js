// Informe de la rifa en Excel: hoja Compradores (una fila por persona), Por número (el detalle) y Resumen.
import {signedMoney,premioTexto,when} from './util.js';
import {paymentsOf,paidAmount,payState} from './pagos.js';
import {compradores,fechaConDia} from './resumen.js';
import {libroExcel} from './excel.js';

const negrita=v=>({v,s:'negrita'}),negritaPlata=v=>({v,s:'negritaPlata'}),plata=v=>({v,s:'plata'});
const fecha=iso=>iso?when(iso):'';

export function filasCompradores(rifa,numeros){
  const P=rifa.precio||0,gente=compradores(numeros,P),filas=[['Nombre','Celular','Números','Cantidad','Total','Pagado','¿Debe?','Cuánto debe','Comentario']];
  gente.forEach(g=>filas.push([g.name,g.phone,g.numeros.join(', '),g.numeros.length,g.numeros.length*P,g.pagado,g.debe>0?'Sí':'No',g.debe,g.notas.join(' · ')]));
  const n=Object.keys(numeros).length,pagado=gente.reduce((s,g)=>s+g.pagado,0);
  filas.push([],[negrita('Totales'),'','',negrita(n),negritaPlata(n*P),negritaPlata(pagado),'',negritaPlata(n*P-pagado),'']);
  return filas;
}

export function filasPorNumero(rifa,numeros){
  const P=rifa.precio||0,filas=[['Número','Nombre','Celular','Estado de pago','Valor pagado','Saldo','Pagos','Registrado','Pago completo','Comentario']];
  Object.entries(numeros).sort().forEach(([n,x])=>{
    const v=paidAmount(x,P);
    filas.push([n,x.name,x.phone,{paid:'Pagado',partial:'Abono parcial',pending:'Pendiente'}[payState(x,P)],v,P-v,
      paymentsOf(x,P).map(p=>`${(p.fecha||'').slice(0,10)} ${signedMoney(p.monto)}${p.ajuste?' (corrección)':''}`).join('; '),fecha(x.createdAt),fecha(x.paidAt),x.note||'']);
  });
  return filas;
}

export function filasResumen(rifa,numeros,ahora=new Date()){
  const P=rifa.precio||0,todos=Object.values(numeros),n=todos.length,pagado=todos.reduce((s,x)=>s+paidAmount(x,P),0);
  return [
    ['Dato','Valor'],
    ['Rifa',rifa.nombre||''],
    ['Premio',premioTexto(rifa.premio)],
    ['Valor por número',plata(P)],
    ['Sorteo',[fechaConDia(rifa.fechaSorteo),rifa.loteria].filter(Boolean).join(' · ')],
    ['Números vendidos',n],
    ['Números libres',100-n],
    ['Recaudado',plata(pagado)],
    ['Por cobrar',plata(n*P-pagado)],
    ['Si se venden los 100',plata(100*P)],
    ['Informe generado',when(ahora.toISOString())],
  ];
}

export function informeExcel(rifa,numeros){
  return libroExcel([
    {nombre:'Compradores',filas:filasCompradores(rifa,numeros),plata:[4,5,7],anchos:[28,16,22,10,12,12,9,13,40]},
    {nombre:'Por número',filas:filasPorNumero(rifa,numeros),plata:[4,5],anchos:[9,28,16,15,13,12,34,22,22,40]},
    {nombre:'Resumen',filas:filasResumen(rifa,numeros),anchos:[22,44]},
  ]);
}
