// Tipos de rifa: según el premio, el flyer usa unos dibujos u otros. "principal" va donde la rifa de Bigotes
// tenía huellas, "detalle" donde tenía corazones, "vendido" en los números vendidos y "pie" (si está) en el pie.
// Los dibujos son trazos en un cuadro de 100×100 (los de la muestra aprobada); el flyer los dibuja con Path2D,
// en los colores del tema. Huella y corazón los dibuja el flyer con sus funciones de siempre (paw y heart).
export const TIPOS=[
  {id:'vehiculos',nombre:'Vehículos',principal:'carro',detalle:'estrella',vendido:'chulito'},
  {id:'electro',nombre:'Electrodomésticos y tecnología',principal:'tv',detalle:'estrella',vendido:'chulito'},
  {id:'belleza',nombre:'Belleza y cosméticos',principal:'labial',detalle:'estrella',vendido:'chulito'},
  {id:'dinero',nombre:'Dinero en efectivo',principal:'billete',detalle:'moneda',vendido:'chulito'},
  {id:'licores',nombre:'Licores',principal:'botella',detalle:'copa',vendido:'chulito',pie:'burbujas'},
  {id:'mascotas',nombre:'Mascotas',principal:'huella',detalle:'corazon',vendido:'corazon'},
  {id:'solidaria',nombre:'Causa solidaria',principal:'lazo',detalle:'corazon',vendido:'corazon'},
  {id:'otro',nombre:'Otro premio',principal:'regalo',detalle:'estrella',vendido:'chulito'},
];
const OTRO=TIPOS.at(-1);
// Sin tipo (rifas de antes) o con uno que esta versión no conoce: Otro premio.
export const tipo=id=>TIPOS.find(t=>t.id===id)||OTRO;

const elipse=(cx,cy,rx,ry,rot)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${rot?` transform="rotate(${rot} ${cx} ${cy})"`:''}/>`;
export const ICONOS={
  carro:{d:'M8,62 Q8,52 18,50 L30,48 L41,33 Q44,29 50,29 L70,29 Q76,29 80,35 L89,48 Q96,50 96,58 L96,66 Q96,71 91,71 L85,71 A12,12 0 0 0 61,71 L39,71 A12,12 0 0 0 15,71 L12,71 Q8,71 8,66 Z M46,46 L53,35 L63,35 L63,46 Z M68,46 L68,35 L73,35 Q76,35 78,38 L83,46 Z M17,72 A10,10 0 1 0 37,72 A10,10 0 1 0 17,72 Z M63,72 A10,10 0 1 0 83,72 A10,10 0 1 0 63,72 Z'},
  tv:{d:'M14,20 H86 Q94,20 94,28 V70 Q94,78 86,78 H14 Q6,78 6,70 V28 Q6,20 14,20 Z M14,28 V70 H76 V28 Z M81,34 A4,4 0 1 0 89,34 A4,4 0 1 0 81,34 Z M81,46 A4,4 0 1 0 89,46 A4,4 0 1 0 81,46 Z M36,78 H64 L70,92 H30 Z M30,6 L48,20 H44 L28,9 Z M70,6 L56,20 H52 L68,4 Z'},
  labial:{d:'M34,94 H66 V58 H34 Z M38,56 H62 V44 H38 Z M41,42 V22 Q41,10 52,6 L60,16 V42 Z M40,70 H60 V73 H40 Z'},
  // El medallón del billete es un aro: el $ va en el hueco (si el círculo fuera lleno, el $ no se vería).
  billete:{d:'M10,26 H90 Q96,26 96,32 V68 Q96,74 90,74 H10 Q4,74 4,68 V32 Q4,26 10,26 Z M13,33 V67 H87 V33 Z M50,37 A13,13 0 1 0 50,63 A13,13 0 1 0 50,37 Z M50,40 A10,10 0 1 0 50,60 A10,10 0 1 0 50,40 Z M20,44 A6,6 0 1 0 20,56 A6,6 0 1 0 20,44 Z M80,44 A6,6 0 1 0 80,56 A6,6 0 1 0 80,44 Z',texto:{t:'$',x:50,y:55.5,size:15}},
  botella:{d:'M42,4 H58 V10 H56 V26 Q72,34 72,52 V90 Q72,96 66,96 H34 Q28,96 28,90 V52 Q28,34 44,26 V10 H42 Z M33,56 H67 V78 H33 Z'},
  lazo:{d:'M50,6 C34,6 28,22 35,37 L16,84 L31,92 L50,52 L69,92 L84,84 L65,37 C72,22 66,6 50,6 Z M50,17 C43,17 41,26 44,33 L50,45 L56,33 C59,26 57,17 50,17 Z'},
  regalo:{d:'M10,40 H90 V56 H10 Z M16,56 H84 V94 H16 Z M45,40 H55 V94 H45 Z M50,40 C40,18 16,22 26,38 Z M50,40 C60,18 84,22 74,38 Z'},
  estrella:{d:'M50,2 Q55,45 98,50 Q55,55 50,98 Q45,55 2,50 Q45,45 50,2 Z'},
  moneda:{d:'M50,6 A44,44 0 1 0 50,94 A44,44 0 1 0 50,6 Z M50,16 A34,34 0 1 1 50,84 A34,34 0 1 1 50,16 Z',texto:{t:'$',x:50,y:66,size:46}},
  burbujas:{d:'M14,70 A16,16 0 1 0 46,70 A16,16 0 1 0 14,70 Z M50,44 A12,12 0 1 0 74,44 A12,12 0 1 0 50,44 Z M70,16 A8,8 0 1 0 86,16 A8,8 0 1 0 70,16 Z'},
  copa:{d:'M26,6 H74 Q76,40 54,50 V82 H68 V92 H32 V82 H46 V50 Q24,40 26,6 Z'},
  chulito:{d:'M10,52 L24,38 L42,56 L78,18 L92,32 L42,84 Z'},
  // Estos dos los dibuja el flyer con paw() y heart(), como en la rifa de Bigotes; el svg es para el formulario.
  huella:{svg:elipse(50,66,26,21)+elipse(20,41,10,12,-28)+elipse(39,22,10,12,-9)+elipse(61,22,10,12,9)+elipse(80,41,10,12,28)},
  corazon:{d:'M50,88 C10,62 4,38 18,24 C30,12 46,18 50,30 C54,18 70,12 82,24 C96,38 90,62 50,88 Z'},
};
// El dibujo como contenido de un <svg viewBox="0 0 100 100"> (para el formulario). '' si no existe.
export function iconoSvg(nombre){
  const i=ICONOS[nombre];if(!i)return '';if(i.svg)return i.svg;
  return `<path fill-rule="evenodd" d="${i.d}"/>`+(i.texto?`<text x="${i.texto.x}" y="${i.texto.y}" text-anchor="middle" font-size="${i.texto.size}" font-weight="900" font-family="system-ui,sans-serif">${i.texto.t}</text>`:'');
}
