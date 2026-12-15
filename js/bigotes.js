// La rifa de Bigotes, que antes estaba escrita en el código de la página, pasa a ser la primera rifa del generador.
// Sus números ya están en rifas/bigotes/numeros: aquí solo se crea su ficha y su foto (lo hace el dueño, una vez).
import {crearRifa,actualizarRifa,guardarFoto,leerRifa,leerFoto} from './rifas.js';
import {achicarFoto} from './foto.js';

export const BIGOTES={
  nombre:'Por los ojitos de Bigotes',precio:15000,premio:'$500.000',fechaSorteo:'2026-11-14',loteria:'Lotería de Boyacá',
  pagos:[{etiqueta:'Nequi',valor:'322 319 1629'},{etiqueta:'Llave',valor:'@nequiand361'}],
  flyer:{etiqueta:'RIFA SOLIDARIA',frase:'Por los ojitos de',titulo:'Bigotes',lema:'Cada número cuenta',
    descripcion:'Bigotes es un compañero fiel, cariñoso y lleno de vida. Tiene 7 años y, poco a poco, ha ido perdiendo la visión debido a unas cataratas que han aparecido en sus ojos desde hace 2 años. Además, sus ojitos se mantienen irritados. Por todo esto, estamos llevando un tratamiento que es un poco costoso, y necesitamos de tu apoyo.',
    destacado:'Esta rifa es una forma de ayudarlo a tener los exámenes que necesita para cuidar su vista. ¡Tu apoyo hace la diferencia!',
    pie1:'¡Gracias por ser parte de esta causa!',pie2:'Bigotes te lo agradece con todo su corazón'},
  tema:'sol',acento:null,estiloFoto:'circulo',tipo:'mascotas',admins:[],
};

// Bigotes viene recortado (fondo transparente) en la imagen original, con adornos alrededor que se dejan fuera
// (el mismo recorte que usaba el flyer de antes). Se pone sobre un fondo amarillo del tema Sol.
const DOG={w:576,h:614,hide:[[125,25,36,58],[86,66,47,37],[64,120,53,28],[24,216,42,60],[444,22,63,69],[524,34,52,121],[548,188,28,75]]};
async function fotoBigotes(){
  const img=new Image();img.src=new URL('../Rifa solidaria por los ojitos de Bigotes.png',import.meta.url).href;await img.decode();
  const c=document.createElement('canvas');c.width=DOG.w;c.height=DOG.h;const ctx=c.getContext('2d');
  ctx.fillStyle='#fbc964';ctx.fillRect(0,0,DOG.w,DOG.h);
  const area=new Path2D();area.rect(0,0,DOG.w,DOG.h);DOG.hide.forEach(([x,y,w,h])=>area.rect(x,y,w,h));
  ctx.save();ctx.clip(area,'evenodd');ctx.drawImage(img,0,0,DOG.w,DOG.h,0,0,DOG.w,DOG.h);ctx.restore();
  return new Promise(r=>c.toBlob(r,'image/png'));
}
// Qué falta de la importación: 'toda' (no hay ficha), 'parte' (quedó a medias: sin bloquear, sin foto o sin tipo,
// si se importó antes de que existieran los tipos de rifa) o 'nada'.
export async function faltaDeBigotes(){
  const r=await leerRifa('bigotes');if(!r)return 'toda';
  return r.bloqueada&&r.tipo&&await leerFoto('bigotes')?'nada':'parte';
}
// Se puede repetir: hace solo los pasos que faltan, así una importación que se cortó se termina con otro clic.
export async function importarBigotes(){
  const r=await leerRifa('bigotes');
  if(!r)await crearRifa('bigotes',BIGOTES);
  if(r&&!r.tipo)await actualizarRifa('bigotes',{tipo:'mascotas'});
  if(!r?.bloqueada)await actualizarRifa('bigotes',{bloqueada:true});
  if(!await leerFoto('bigotes'))await guardarFoto('bigotes',await achicarFoto(await fotoBigotes()));
}
