// Temas de color para la página y el flyer. Cada tema es una combinación probada para que el texto siempre se lea;
// el creador solo puede cambiar el color de acento, que se oscurece si hace falta (acentoLegible).
// cielo/rayos: fondo de arriba · tinta: texto y franja oscura · resalte: cifras sobre la franja · acento: etiqueta,
// premio y números vendidos · papel/hoja: fondos claros · crema: texto sobre la franja · suave: recuadro destacado.
export const TEMAS=[
  {id:'sol',nombre:'Sol',cielo:'#f7b538',rayos:'#fbc964',tinta:'#1f2a5c',resalte:'#fbc964',acento:'#e0436a',papel:'#fff3dc',hoja:'#fffcf5',crema:'#fff8ea',suave:'#fcdfe4'},
  {id:'menta',nombre:'Menta',cielo:'#7fd1ae',rayos:'#a6e3c8',tinta:'#11433a',resalte:'#ffd166',acento:'#d9480f',papel:'#effaf4',hoja:'#fbfffd',crema:'#f4fff9',suave:'#d5f2e4'},
  {id:'coral',nombre:'Coral',cielo:'#ff9f80',rayos:'#ffb89e',tinta:'#3b1f2b',resalte:'#ffd6a5',acento:'#1f7a6f',papel:'#fff1ea',hoja:'#fffaf7',crema:'#fff6f0',suave:'#ffe0d4'},
  {id:'cielo',nombre:'Cielo',cielo:'#8ec9f0',rayos:'#b3dbf6',tinta:'#12304f',resalte:'#ffd166',acento:'#d6452c',papel:'#eef7fd',hoja:'#fafdff',crema:'#f3f9ff',suave:'#d7ebfa'},
  {id:'bosque',nombre:'Bosque',cielo:'#a8c97f',rayos:'#c2dba1',tinta:'#1e3a1f',resalte:'#f2d06b',acento:'#b83227',papel:'#f5f9ee',hoja:'#fcfdf8',crema:'#f8fbf2',suave:'#e3efd2'},
  {id:'durazno',nombre:'Durazno',cielo:'#f9c98b',rayos:'#fbd9ab',tinta:'#4a2c1a',resalte:'#ffd08a',acento:'#b93a0c',papel:'#fff6ea',hoja:'#fffcf7',crema:'#fff8ef',suave:'#fde3c8'},
  {id:'rosa',nombre:'Rosa',cielo:'#f6a6c1',rayos:'#f9c1d4',tinta:'#4a1530',resalte:'#ffd1e3',acento:'#1d6f80',papel:'#fff0f5',hoja:'#fffafc',crema:'#fff5f9',suave:'#fbdbe7'},
];
export const tema=id=>TEMAS.find(t=>t.id===id)||TEMAS[0];

const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const lum=h=>{const [r,g,b]=rgb(h).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
// Contraste WCAG 2.x entre dos colores #rrggbb.
export function contraste(a,b){const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}

function aHsl(h){const [r,g,b]=rgb(h),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let s=0,hu=0;
  if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);hu=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;hu/=6}return [hu,s,l]}
function aHex([h,s,l]){const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return l-a*Math.max(-1,Math.min(k-3,9-k,1))};
  return '#'+[0,8,4].map(n=>Math.round(f(n)*255).toString(16).padStart(2,'0')).join('')}
// Oscurece el acento (en pasos de 4 % de luminosidad) hasta que el texto blanco tenga contraste ≥ 3 sobre él.
export function acentoLegible(hex){hex=String(hex).toLowerCase();if(contraste('#ffffff',hex)>=3)return hex;
  let [h,s,l]=aHsl(hex),out=hex;while(contraste('#ffffff',out)<3&&l>0){l=Math.max(0,l-.04);out=aHex([h,s,l])}return out}
// Colores de una rifa: los de su tema, con su acento propio si lo eligió.
export function coloresDe(rifa){const t=tema(rifa?.tema);return rifa?.acento?{...t,acento:acentoLegible(rifa.acento)}:{...t}}
// Pone los colores como variables CSS (--t-cielo, --t-tinta, …) en el elemento dado.
export function aplicarTema(el,rifa){const c=coloresDe(rifa);for(const k of ['cielo','rayos','tinta','resalte','papel','hoja','crema','suave','acento'])el.style.setProperty('--t-'+k,c[k])}
