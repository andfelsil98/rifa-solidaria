// Flyer de la rifa (1024×1820, 9:16, cómodo para chats y estados de WhatsApp), siempre al día con los números vendidos.
// Es una plantilla: los textos, colores y la foto salen de la rifa; el creador elige el estilo de la foto
// (círculo, polaroid o portada). El texto se ajusta solo para que nada se desborde.
import {coloresDe} from './temas.js';
import {money,fechaLarga,premioTexto} from './util.js';
import {tipo as tipoDe,ICONOS} from './tipos.js';

const W=1024,H=1820,TAU=Math.PI*2;
const TITLE='"Bricolage Grotesque","Arial Rounded MT Bold",Arial,sans-serif',HAND='"Shantell Sans","Trebuchet MS",sans-serif';
// Las fuentes vienen en la carpeta fonts/ para que funcionen aunque no haya internet.
let fuentes=null;
function cargarFuentes(){
  return fuentes||=Promise.all([['Bricolage Grotesque','bricolage-grotesque'],['Shantell Sans','shantell-sans']].map(async([fam,file])=>{
    try{const f=new FontFace(fam,`url(${new URL(`../fonts/${file}.woff2`,import.meta.url)})`,{weight:'200 800'});document.fonts.add(await f.load())}catch(e){}
  }));
}
// Carga una imagen (data URL o ruta); null si no se pudo.
export async function imagenDe(src){if(!src)return null;const img=new Image();img.src=src;try{await img.decode();return img}catch(e){return null}}

const rgba=(hex,a)=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return `rgba(${r},${g},${b},${a})`};
// "14 de noviembre de 2026" → ["14 de noviembre", "de 2026"].
const partirFecha=f=>{const i=f.lastIndexOf(' de ');return i>0?[f.slice(0,i),f.slice(i+1)]:[f,'']};

export async function createFlyer({rifa,numeros={},foto=null}){
  await cargarFuentes();
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=W;canvas.height=H;
  const T=coloresDe(rifa),F=rifa.flyer||{},estilo=rifa.estiloFoto||'circulo',K=tipoDe(rifa.tipo);
  const C={cielo:T.cielo,rayos:T.rayos,tinta:T.tinta,tintaSuave:rgba(T.tinta,.75),acento:T.acento,resalte:T.resalte,papel:T.papel,hoja:T.hoja,crema:T.crema,suave:T.suave};

  function txt(t,x,y,{size=24,weight=500,family=TITLE,color=C.tinta,align='left',spacing=0}={}){
    ctx.font=`${weight} ${size}px ${family}`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';
    if('letterSpacing' in ctx)ctx.letterSpacing=spacing+'px';
    ctx.fillText(t,x,y);
    if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  }
  function width(t,size,weight,family=TITLE){ctx.font=`${weight} ${size}px ${family}`;return ctx.measureText(t).width}
  function fit(t,max,size,weight,family=TITLE){const w=width(t,size,weight,family);return w>max?Math.floor(size*max/w):size}
  // Párrafo con tramos de distinto peso o color. Con "bottom", corta con "…" la última línea que cabe.
  // Devuelve dónde terminó la última palabra.
  function rich(parts,x,y,max,size,line,{draw=true,bottom=Infinity}={}){
    const words=parts.flatMap(p=>p.text.split(' ').filter(Boolean).map(w=>({...p,w})));
    const lines=[[]];let cx=x;
    for(const p of words){const w=width(p.w,size,p.weight,p.family);if(cx>x&&cx+w>x+max){lines.push([]);cx=x}lines.at(-1).push(p);cx+=w+width(' ',size,p.weight,p.family)}
    // Si ya no queda espacio (bottom está arriba de y), no dibuja nada.
    if(bottom<y)return {x,y};
    const maxLines=Math.floor((bottom-y)/line)+1;
    if(lines.length>maxLines){lines.length=maxLines;const last=lines.at(-1);
      const fits=()=>last.reduce((s,p)=>s+width(p.w+' ',size,p.weight,p.family),0)+width('…',size,500,TITLE)<=max;
      while(last.length>1&&!fits())last.pop();last[last.length-1]={...last.at(-1),w:last.at(-1).w.replace(/[,.;:]?$/,'…')}}
    let yy=y;cx=x;
    lines.forEach((l,i)=>{cx=x;if(i)yy+=line;for(const p of l){if(draw)txt(p.w,cx,yy,{size,weight:p.weight,family:p.family,color:p.color});cx+=width(p.w,size,p.weight,p.family)+width(' ',size,p.weight,p.family)}});
    return {x:cx,y:yy};
  }
  function turn(x,y,deg,draw){ctx.save();ctx.translate(x,y);ctx.rotate(deg*Math.PI/180);draw();ctx.restore()}
  function paw(x,y,s,color,deg=0){turn(x,y,deg,()=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(0,s*.32,s*.4,s*.32,0,0,TAU);ctx.fill();
    [[-.46,-.14,-.5],[-.17,-.44,-.15],[.17,-.44,.15],[.46,-.14,.5]].forEach(([a,b,r])=>{ctx.beginPath();ctx.ellipse(a*s,b*s,s*.15,s*.19,r,0,TAU);ctx.fill()});
  })}
  function heart(x,y,s,color,deg=0){turn(x,y,deg,()=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,s*.42);
    ctx.bezierCurveTo(-s*1.05,-s*.2,-s*.5,-s*.95,0,-s*.42);ctx.bezierCurveTo(s*.5,-s*.95,s*1.05,-s*.2,0,s*.42);ctx.fill();
  })}
  // Dibujo del tipo de rifa (js/tipos.js) centrado en x,y. "s" es el tamaño que tendría la huella o el corazón al
  // que reemplaza; huella y corazón se dibujan con paw y heart, para que una rifa de mascotas se vea como siempre.
  function icono(nombre,x,y,s,color,deg=0){
    if(nombre==='huella')return paw(x,y,s,color,deg);
    if(nombre==='corazon')return heart(x,y,s,color,deg);
    const i=ICONOS[nombre],b=s*1.3;if(!i?.d)return;
    turn(x,y,deg,()=>{ctx.translate(-b/2,-b/2);ctx.scale(b/100,b/100);ctx.fillStyle=color;ctx.fill(new Path2D(i.d),'evenodd');
      if(i.texto){ctx.font=`900 ${i.texto.size}px ${TITLE}`;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillText(i.texto.t,i.texto.x,i.texto.y)}});
  }
  function sparkle(x,y,s,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-s);
    ctx.quadraticCurveTo(x,y,x+s,y);ctx.quadraticCurveTo(x,y,x,y+s);ctx.quadraticCurveTo(x,y,x-s,y);ctx.quadraticCurveTo(x,y,x,y-s);ctx.fill();
  }
  function wavyBand(top,bottom,amp,len,phase,color,waveOn){
    ctx.fillStyle=color;ctx.beginPath();
    if(waveOn==='top'){ctx.moveTo(0,bottom);for(let x=0;x<=W;x+=8)ctx.lineTo(x,top+Math.sin(x/len*TAU+phase)*amp);ctx.lineTo(W,bottom)}
    else{ctx.moveTo(0,top);ctx.lineTo(W,top);for(let x=W;x>=0;x-=8)ctx.lineTo(x,bottom+Math.sin(x/len*TAU+phase)*amp)}
    ctx.closePath();ctx.fill();
  }
  // Dibuja la foto llenando el rectángulo. Recorta lo que sobra: centrada a lo ancho y algo arriba
  // a lo alto (al 30 %), porque en las fotos verticales las caras suelen estar en la parte de arriba.
  function cover(img,x,y,w,h){const k=Math.max(w/img.width,h/img.height),sw=w/k,sh=h/k;ctx.drawImage(img,(img.width-sw)/2,(img.height-sh)*.3,sw,sh,x,y,w,h)}
  // Sin foto: un fondo suave con el dibujo del tipo de rifa.
  function sinFoto(x,y,w,h){ctx.fillStyle=C.crema;ctx.fillRect(x,y,w,h);icono(K.principal,x+w/2,y+h/2,Math.min(w,h)*.35,rgba(T.tinta,.15))}
  function rayos(cx,cy,bottom){
    ctx.fillStyle=C.cielo;ctx.fillRect(0,0,W,bottom);
    for(let i=0;i<32;i+=2){ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,1600,i/32*TAU,(i+1)/32*TAU);ctx.closePath();ctx.fillStyle=C.rayos;ctx.fill()}
    const fade=ctx.createRadialGradient(cx,cy,180,cx,cy,760);
    fade.addColorStop(0,rgba(T.cielo,0));fade.addColorStop(1,rgba(T.cielo,.92));
    ctx.fillStyle=fade;ctx.fillRect(0,0,W,bottom);
  }
  function etiqueta(x,y,max){
    const label=(F.etiqueta||'RIFA').toUpperCase(),s=fit(label,max-56-label.length*2,23,800),w=Math.max(256,width(label,s,800)+label.length*2+56);
    turn(x+w/2,y,-4,()=>{
      ctx.fillStyle=C.acento;ctx.beginPath();ctx.roundRect(-w/2,-26,w,52,26);ctx.fill();
      txt(label,0,9,{size:s,weight:800,color:'#ffffff',align:'center',spacing:2});
    });
  }
  // Título grande con su subrayado; pasa a dos líneas si no cabe. Devuelve dónde termina (y).
  function titulo(x,y,max,maxSize){
    const t=F.titulo||rifa.nombre||'',one=fit(t,max-44,maxSize,800);
    let lines=[t],size=one;
    if(one<56){const ws=t.split(' ');let best=null;
      for(let i=1;i<ws.length;i++){const a=ws.slice(0,i).join(' '),b=ws.slice(i).join(' '),s=Math.min(fit(a,max-44,maxSize*.78,800),fit(b,max-44,maxSize*.78,800));if(!best||s>best.s)best={s,l:[a,b]}}
      if(best&&best.s>one){lines=best.l;size=best.s}}
    const lh=size*.98;
    lines.forEach((l,i)=>{const yy=y+i*lh;
      turn(x+Math.min(max,width(l,size,800)+40)/2-8,yy-10,-2,()=>{ctx.fillStyle=C.crema;ctx.beginPath();ctx.roundRect(-Math.min(max,width(l,size,800)+40)/2,-size*.1,Math.min(max,width(l,size,800)+40)-6,size*.26,size*.13);ctx.fill()});
      txt(l,x-4,yy,{size,weight:800});
    });
    const last=lines.at(-1),hx=x+width(last,size,800)+16;
    if(hx<x+max+10)icono(K.detalle,hx,y+(lines.length-1)*lh-size*.56,30,C.acento,12);
    finTitulo=hx+30;
    return y+(lines.length-1)*lh;
  }
  let finTitulo=0;
  function lema(x,y,max=W-x-40){
    if(!F.lema)return y;
    const s=fit(F.lema,max,28,600,HAND),w=width(F.lema,s,600,HAND);
    txt(F.lema,x,y,{size:s,weight:600,family:HAND});
    ctx.strokeStyle=C.acento;ctx.lineWidth=5;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x+w*.35,y+16);ctx.quadraticCurveTo(x+w*.7,y+8,x+w+6,y+10);ctx.stroke();
    return y;
  }
  // Descripción: si empieza con el título, ese pedazo va en negrilla (como "Bigotes es un compañero…").
  function descripcion(x,y,max,bottom,size=21,line=30){
    const d=(F.descripcion||'').trim(),t=(F.titulo||'').trim();
    const parts=t&&d.toLowerCase().startsWith(t.toLowerCase())?[{text:d.slice(0,t.length),weight:800,family:TITLE,color:C.tinta},{text:d.slice(t.length),weight:500,family:TITLE,color:C.tinta}]:[{text:d,weight:500,family:TITLE,color:C.tinta}];
    if(d)rich(parts,x,y,max,size,line,{bottom});
  }

  // 1. Bloque de arriba: foto, etiqueta, título y descripción, según el estilo.
  const TOP=640;
  if(estilo==='portada'){
    const PH=330;
    rayos(W/2,PH+140,TOP);
    if(foto)cover(foto,0,0,W,PH+30);else sinFoto(0,0,W,PH+30);
    wavyBand(PH,PH+40,10,280,1.2,C.cielo,'top');
    etiqueta(36,60,560);
    sparkle(960,PH+70,18,C.crema);icono(K.detalle,980,PH+130,26,C.acento,14);
    const X=40,MAX=W-80;
    txt(F.frase||'',X,PH+86,{size:fit(F.frase||'',MAX,40,600,HAND),weight:600,family:HAND});
    let y=titulo(X,PH+180,MAX,104);
    // El lema va al lado del título si cabe (deja más espacio para la descripción); si no, debajo.
    const lx=finTitulo+24;
    if(F.lema&&fit(F.lema,X+MAX-lx,28,600,HAND)>=22)lema(lx,y,X+MAX-lx);
    else if(F.lema)y=lema(X,y+46);
    descripcion(X,y+46,MAX,TOP-22,21,29);
  }else{
    const cx=290,cy=330;
    rayos(cx,cy-130,TOP);
    sparkle(64,74,20,C.crema);sparkle(108,142,11,C.crema);sparkle(40,560,13,C.crema);
    icono(K.detalle,42,250,30,C.acento,-14);
    if(estilo==='polaroid'){
      turn(cx,cy+6,-5,()=>{
        const fw=430,fh=520;
        ctx.save();ctx.shadowColor='rgba(0,0,0,.28)';ctx.shadowBlur=26;ctx.shadowOffsetY=12;
        ctx.fillStyle='#ffffff';ctx.fillRect(-fw/2,-fh/2,fw,fh);ctx.restore();
        if(foto)cover(foto,-fw/2+20,-fh/2+20,fw-40,fw-40);else sinFoto(-fw/2+20,-fh/2+20,fw-40,fw-40);
        const cap=F.titulo||'';txt(cap,0,fh/2-34,{size:fit(cap,fw-60,40,700,HAND),weight:700,family:HAND,align:'center'});
        ctx.fillStyle=rgba(T.rayos,.85);turn(0,-fh/2,4,()=>ctx.fillRect(-70,-18,140,36));
      });
    }else{
      const r=236;
      ctx.save();ctx.shadowColor='rgba(0,0,0,.25)';ctx.shadowBlur=26;ctx.shadowOffsetY=10;
      ctx.fillStyle=C.crema;ctx.beginPath();ctx.arc(cx,cy,r+14,0,TAU);ctx.fill();ctx.restore();
      ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.clip();
      if(foto)cover(foto,cx-r,cy-r,2*r,2*r);else sinFoto(cx-r,cy-r,2*r,2*r);
      ctx.restore();
    }
    const X=588,COL=W-X-30;
    etiqueta(X,62,COL);
    txt(F.frase||'',X,150,{size:fit(F.frase||'',COL,40,600,HAND),weight:600,family:HAND});
    let y=titulo(X,256,COL,132);
    y=F.lema?lema(X,y+54):y;
    descripcion(X,y+56,COL,TOP-24);
  }

  // 2. Cinta con los datos de la rifa.
  ctx.fillStyle=C.papel;ctx.fillRect(0,TOP,W,H-TOP);
  wavyBand(TOP,902,9,260,.6,C.tinta,'bottom');
  txt('Valor por número',38,690,{size:21,weight:500,family:HAND,color:C.crema});
  const precio=money(rifa.precio||0);
  txt(precio,36,752,{size:fit(precio,250,54,800),weight:800,color:C.resalte});
  icono(K.principal,298,724,26,C.cielo,-12);
  const [f1,f2]=partirFecha(fechaLarga(rifa.fechaSorteo||'')),dateSize=Math.min(fit(f1,292,38,800),fit(f2,292,38,800));
  txt('Fecha del sorteo',338,690,{size:21,weight:500,family:HAND,color:C.crema});
  txt(f1,336,736,{size:dateSize,weight:800,color:C.crema});
  txt(f2,336,778,{size:dateSize,weight:800,color:C.crema});
  turn(824,716,-3,()=>{
    const w=330,h=158,premio=premioTexto(rifa.premio);
    ctx.save();ctx.shadowColor='rgba(20,24,60,.35)';ctx.shadowBlur=18;ctx.shadowOffsetY=8;
    ctx.fillStyle=C.acento;ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,16);ctx.fill();ctx.restore();
    ctx.fillStyle=C.tinta;[-w/2,w/2].forEach(x=>{ctx.beginPath();ctx.arc(x,0,15,0,TAU);ctx.fill()});
    ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=3;ctx.setLineDash([8,8]);
    ctx.beginPath();ctx.moveTo(-w/2+78,-h/2+16);ctx.lineTo(-w/2+78,h/2-16);ctx.stroke();ctx.setLineDash([]);
    icono(K.detalle,-w/2+40,0,32,'#ffffff',-8);
    txt('Premio',-w/2+100,-18,{size:24,weight:600,family:HAND,color:'#ffffff'});
    // En una línea si cabe grande; si no, en dos líneas con la letra más grande que quepa.
    const ps=fit(premio,w-120,62,800),parte=[{text:premio,weight:800,family:TITLE,color:'#ffffff'}];
    if(ps>=34)txt(premio,-w/2+97,42,{size:ps,weight:800,color:'#ffffff'});
    else{const s2=[32,28,25,22].find(z=>rich(parte,0,0,w-120,z,z+2,{draw:false}).y<=z+2)||22;rich(parte,-w/2+97,16,w-120,s2,s2+2,{bottom:16+s2+2})}
  });

  // Dónde pagar: en la misma cinta, debajo del precio. Una o dos formas de pago.
  ctx.strokeStyle=rgba(T.crema,.3);ctx.lineWidth=2;ctx.setLineDash([6,8]);
  ctx.beginPath();ctx.moveTo(38,802);ctx.lineTo(628,802);ctx.stroke();ctx.setLineDash([]);
  txt('Para comprar,',38,840,{size:21,weight:500,family:HAND,color:C.crema});
  txt('consigna a:',38,866,{size:21,weight:500,family:HAND,color:C.crema});
  const pagos=(rifa.pagos||[]).filter(p=>p&&p.valor).slice(0,2),PX=230,PMAX=W-PX-36;
  if(pagos.length===2){
    const gap=58,w0=width(pagos[0].valor,38,800),w1=width(pagos[1].valor,38,800),s=Math.min(38,Math.floor(38*(PMAX-gap)/(w0+w1)));
    const x1=PX+width(pagos[0].valor,s,800)+gap;
    txt(pagos[0].etiqueta||'',PX+2,834,{size:21,weight:500,family:HAND,color:C.crema});
    txt(pagos[0].valor,PX,872,{size:s,weight:800,color:C.resalte});
    txt('o',x1-36,868,{size:22,weight:600,family:HAND,color:C.crema});
    txt(pagos[1].etiqueta||'',x1+2,834,{size:21,weight:500,family:HAND,color:C.crema});
    txt(pagos[1].valor,x1,872,{size:s,weight:800,color:C.resalte});
  }else if(pagos.length===1){
    txt(pagos[0].etiqueta||'',PX+2,834,{size:21,weight:500,family:HAND,color:C.crema});
    txt(pagos[0].valor,PX,872,{size:fit(pagos[0].valor,PMAX,38,800),weight:800,color:C.resalte});
  }

  // 3. Mensaje destacado (opcional): una nota escrita a mano.
  const FOOT=H-122,SH=491;
  let NY=924,NH=0;
  if(F.destacado){
    const NX=36,NW=W-72,padL=84,size=24,line=35,text=[{text:F.destacado,weight:600,family:HAND,color:C.tinta}];
    const maxH=FOOT-NY-(SH+72+62+24),lines=Math.min(Math.floor((maxH-44)/line),rich(text,0,0,NW-padL-34,size,line,{draw:false}).y/line+1);
    NH=lines*line+44;
    turn(NX+NW/2,NY+NH/2,-1,()=>{
      ctx.fillStyle=C.suave;ctx.beginPath();ctx.roundRect(-NW/2,-NH/2,NW,NH,26);ctx.fill();
      icono(K.detalle,-NW/2+44,-NH/2+44,34,C.acento,-10);
      const end=rich(text,-NW/2+padL,-NH/2+48,NW-padL-34,size,line,{bottom:-NH/2+48+(lines-1)*line});
      if(end.x+30<NW/2)icono(K.detalle,end.x+8,end.y-9,20,C.acento,10);
    });
  }

  // 4. Números: una hoja pegada con cinta, centrada en el espacio que queda.
  const sold=Array.from({length:100},(_,i)=>String(i).padStart(2,'0')).filter(n=>numeros[n]).length;
  const libre=FOOT-(NY+NH)-(72+SH),Tn=NY+NH+Math.max(62,Math.round(libre/2)+28);
  txt('Números de la rifa',36,Tn,{size:52,weight:800});
  txt(`${sold} de 100 vendidos`,988,Tn-16,{size:24,weight:700,align:'right'});
  ctx.fillStyle=C.crema;ctx.strokeStyle=C.tinta;ctx.lineWidth=2;
  ctx.beginPath();ctx.roundRect(748,Tn-2,240,16,8);ctx.fill();ctx.stroke();
  if(sold){ctx.fillStyle=C.acento;ctx.beginPath();ctx.roundRect(750,Tn,Math.max(12,236*sold/100),12,6);ctx.fill()}
  const legendW=label=>42+width(label,19,500,HAND);
  const legend=(x,isSold,label)=>{
    ctx.beginPath();ctx.roundRect(x,Tn+24,34,18,9);
    if(isSold){ctx.fillStyle=C.acento;ctx.fill()}else{ctx.fillStyle='#ffffff';ctx.fill();ctx.strokeStyle=rgba(T.tinta,.45);ctx.lineWidth=2;ctx.stroke()}
    txt(label,x+42,Tn+40,{size:19,weight:500,family:HAND,color:C.tintaSuave});
  };
  const legendX=988-legendW('Disponible')-18-legendW('Vendido');
  legend(legendX,false,'Disponible');legend(legendX+legendW('Disponible')+18,true,'Vendido');
  // Con qué juega la rifa, en una sola línea bajo el título.
  const lotto=[{text:'Juega con las dos últimas cifras de la',weight:600,family:HAND,color:C.tinta},{text:rifa.loteria||'lotería',weight:700,family:HAND,color:C.acento}];
  const lottoW=rich(lotto,0,0,1e4,22,30,{draw:false}).x-width(' ',22,700,HAND),lottoSize=Math.min(22,22*(legendX-24-38)/lottoW);
  rich(lotto,38,Tn+42,1e4,lottoSize,30);
  const SX=28,SY=Tn+72,SW=968;
  turn(SX+SW/2,SY+SH/2,-.7,()=>{
    ctx.save();ctx.shadowColor='rgba(60,40,10,.22)';ctx.shadowBlur=26;ctx.shadowOffsetY=10;
    ctx.fillStyle=C.hoja;ctx.beginPath();ctx.roundRect(-SW/2,-SH/2,SW,SH,10);ctx.fill();ctx.restore();
    const gx=-SW/2+(SW-(9*94+80))/2,gy=-SH/2+14;
    for(let i=0;i<100;i++){
      const n=String(i).padStart(2,'0'),x=gx+(i%10)*94,y=gy+Math.floor(i/10)*47,isSold=Boolean(numeros[n]);
      ctx.beginPath();ctx.roundRect(x,y,80,40,20);
      if(isSold){ctx.fillStyle=C.acento;ctx.fill()}
      else{ctx.fillStyle='#ffffff';ctx.fill();ctx.strokeStyle=rgba(T.tinta,.3);ctx.lineWidth=2;ctx.stroke()}
      txt(n,x+(isSold?34:40),y+29,{size:25,weight:700,color:isSold?'#ffffff':C.tinta,align:'center'});
      if(isSold)icono(K.vendido,x+62,y+20,15,'#ffffff');
    }
    ctx.fillStyle=rgba(T.rayos,.8);
    turn(-SW/2+30,-SH/2-2,-14,()=>ctx.fillRect(-44,-13,88,26));
    turn(SW/2-30,-SH/2-2,12,()=>ctx.fillRect(-44,-13,88,26));
  });

  // 5. Cierre.
  wavyBand(FOOT,H,10,300,2.1,C.tinta,'top');
  const pie1=F.pie1||'',pie2=F.pie2||'',s1=fit(pie1,820,34,700,HAND),y1=pie2?H-62:H-44;
  txt(pie1,36,y1,{size:s1,weight:700,family:HAND,color:C.crema});
  icono(K.pie||K.detalle,36+width(pie1,s1,700,HAND)+22,y1-11,24,C.acento,10);
  if(pie2){const s2=fit(pie2,820,22,500,HAND);txt(pie2,36,H-24,{size:s2,weight:500,family:HAND,color:C.resalte});icono(K.pie||K.detalle,36+width(pie2,s2,500,HAND)+17,H-32,16,C.resalte,-8)}
  icono(K.principal,956,H-70,44,C.cielo,16);
  txt(`Actualizado: ${new Date().toLocaleDateString('es-CO',{timeZone:'America/Bogota'})}`,988,H-10,{size:14,weight:500,color:rgba(T.crema,.7),align:'right'});
  return canvas;
}
