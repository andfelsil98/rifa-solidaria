# Tipo de rifa: dibujos del flyer según el premio (diseño corto)

## Por qué
El flyer salió del de Bigotes y sus adornos quedaron fijos: huellas y corazones. Una rifa de una moto, de un
mercado o de dinero en efectivo se ve como una rifa de mascotas. El dueño quiere que quien crea la rifa elija
de qué tipo es y que el flyer se vea acorde.

## Qué se construye
- Campo nuevo de la rifa: `tipo`, uno de `vehiculos`, `electro`, `belleza`, `dinero`, `licores`, `mascotas`,
  `solidaria`, `otro`. Sin tipo (rifas que ya existen) = `otro`.
- Cada tipo tiene un **dibujo principal**, un **detalle** y una **marca de vendido**, aprobados en la muestra
  (`.superpowers/brainstorm/…/tipos-de-rifa.html`):

  | Tipo | Principal | Detalle | Vendido |
  |---|---|---|---|
  | Vehículos | carro | estrella | chulito |
  | Electrodomésticos y tecnología | televisor | estrella | chulito |
  | Belleza y cosméticos | labial | estrella | chulito |
  | Dinero en efectivo | billete | moneda | chulito |
  | Licores | botella | copa (en el pie: burbujas) | chulito |
  | Mascotas | huella | corazón | corazón |
  | Causa solidaria | lazo | corazón | corazón |
  | Otro premio | regalo | estrella | chulito |

- En el flyer, el principal reemplaza las huellas (junto a "Valor por número", abajo a la derecha y en la foto
  vacía); el detalle reemplaza los corazones (título, premio, nota destacada, adorno del bloque de arriba, pie);
  la marca de vendido va en los números vendidos.
- En el formulario de crear/editar: **Tipo de rifa**, con las 8 opciones y su dibujo, como los temas. Una rifa
  nueva empieza en Otro premio.
- Bigotes se importa como Mascotas y su flyer queda **igual píxel por píxel** al de hoy.

## No se hace
- No se llenan textos sugeridos al elegir el tipo (el dueño no lo pidió).
- No se validan los tipos en las reglas: el tipo solo se usa para buscar dibujos en el código y uno desconocido
  se ve como Otro premio.

## Enfoques considerados
1. **Dibujos como trazos (SVG path) dibujados con Path2D, en los colores del tema** — elegido: se ven iguales en
   todos los teléfonos, toman los colores del tema y la muestra aprobada usa exactamente esos trazos.
2. Emojis dibujados como texto — descartado: cambian de un teléfono a otro y no toman los colores del tema.
3. Imágenes PNG por tipo — descartado: hay que diseñarlas aparte y no cambian de color con el tema.

## Decisiones del constructor (mías)
- Huella y corazón se siguen dibujando con las funciones de hoy (paw, heart) para que Bigotes no cambie.
- El tamaño de los dibujos nuevos sale del de la huella o el corazón al que reemplazan.
