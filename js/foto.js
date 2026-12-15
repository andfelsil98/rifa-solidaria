// Achica la foto en el navegador para guardarla en Firestore (sin Storage, que exige el plan de pago).
const LADO=800,MAX=900000,CALIDADES=[.8,.6,.45];
// Devuelve un data URL JPEG; lanza Error('foto-invalida') si no se puede leer o Error('foto-grande') si no cabe.
export async function achicarFoto(file){
  let img;try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){throw new Error('foto-invalida')}
  const k=Math.min(1,LADO/Math.max(img.width,img.height)),w=Math.round(img.width*k),h=Math.round(img.height*k);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);img.close?.();
  for(const q of CALIDADES){const url=c.toDataURL('image/jpeg',q);if(url.length<=MAX)return url}
  throw new Error('foto-grande');
}
