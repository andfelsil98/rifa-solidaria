// Pagos: cada número guarda la lista de pagos que se le han hecho ({monto, fecha}). Vale "precio"; con menos queda "abonado".
// Los registros de antes, sin lista de pagos, cuentan como pagados del todo si estaban marcados como pagados.
export const paymentsOf=(x,precio)=>x.pagos||(x.paid?[{monto:precio,fecha:x.paidAt||x.createdAt||''}]:[]);
export const paidAmount=(x,precio)=>Math.max(0,Math.min(precio,paymentsOf(x,precio).reduce((s,p)=>s+p.monto,0)));
export const payState=(x,precio)=>{const v=paidAmount(x,precio);return v>=precio?'paid':v>0?'partial':'pending'};
export function withPayments(x,pagos,precio){const r={...x,pagos,paid:paidAmount({pagos},precio)>=precio};if(r.paid)r.paidAt=x.paid&&x.paidAt?x.paidAt:pagos[pagos.length-1].fecha;else delete r.paidAt;return r}
// Reparte un pago entre los números dados, en orden: completa uno antes de pasar al siguiente. Devuelve datos nuevos.
export function repartirPago(data,nums,monto,precio,fecha){const out={...data};for(const n of nums){if(monto<=0)break;const owe=precio-paidAmount(out[n],precio);if(owe<=0)continue;const m=Math.min(owe,monto);out[n]=withPayments(out[n],[...paymentsOf(out[n],precio),{monto:m,fecha}],precio);monto-=m}return out}
