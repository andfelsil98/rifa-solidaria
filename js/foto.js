// Achica la foto en el navegador para guardarla en Firestore (sin Storage, que exige el plan de pago).
const LADO=800,MAX=900000,CALIDADES=[.8,.6,.45];
async function conImg(file){const url=URL.createObjectURL(file);try{const i=new Image();i.src=url;await i.decode();return i}finally{URL.revokeObjectURL(url)}}
// Devuelve un data URL JPEG; lanza Error('foto-invalida') si no se puede leer o Error('foto-grande') si no cabe.
export async function achicarFoto(file){
  let img;
  // Algunos navegadores no aceptan la opción de orientación: se intenta sin ella y, si no, con <img>.
  try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch(e){try{img=await createImageBitmap(file)}catch(e2){img=await conImg(file).catch(()=>null)}}
  if(!img)throw new Error('foto-invalida');
  const k=Math.min(1,LADO/Math.max(img.width,img.height)),w=Math.round(img.width*k),h=Math.round(img.height*k);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);img.close?.();
  for(const q of CALIDADES){const url=c.toDataURL('image/jpeg',q);if(url.length<=MAX)return url}
  throw new Error('foto-grande');
}
