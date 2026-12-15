# Generador de rifas — diseño

Fecha: 2026-12-14 · Estado: borrador para aprobación

## Por qué

Hoy la página (`index.html`) sirve para una sola rifa: la de Bigotes. Todo lo propio de esa rifa está escrito en el código: textos, precio, premio, fecha, lotería, datos de Nequi, el flyer hecho a mano alrededor de la foto recortada de Bigotes, la ruta en Firebase (`rifas/bigotes/numeros`) y el único correo autorizado.

La idea es convertirla en un **generador de rifas**. Las personas que el dueño invite crean sus propias rifas, las personalizan y las administran con todo lo que hoy tiene la página de Bigotes. Debe costar poco esfuerzo, no exigir pagar Firebase y no perder lo que ya existe.

## Roles

| Rol | Quién es | Qué puede hacer |
|---|---|---|
| **Dueño** | `andfelsil98@gmail.com`, escrito en el código y en las reglas | Maneja la lista de creadores. Ve y cambia **todas** las rifas. Es el **único que puede eliminar** rifas. |
| **Creador** | Un correo de la lista de creadores | Crea rifas. En las suyas cambia todos los datos y agrega o quita administradores. Hace todo lo que hace un administrador. **No puede eliminar** su rifa. |
| **Administrador** | Un correo que el creador agregó a una rifa | Solo maneja las ventas de esa rifa (ver "Lo que ya existe"). No cambia los datos de la rifa. |

- Todos entran con Google, como hoy.
- Cada persona solo ve las rifas en las que tiene un rol.
- Quien administra la rifa A no puede ver a los compradores de la rifa B.
- **Estas reglas las hace cumplir Firestore con sus reglas de seguridad, no solo la página.**

## Objetivos

1. Un **panel "Mis rifas"**: al entrar con Google se listan las rifas que la persona creó o administra (el dueño ve todas). Para quien está en la lista de creadores aparece "Crear rifa".
2. **Crear y editar una rifa**:
   - Datos de la rifa: nombre, precio, premio (plata o una cosa, en texto libre), fecha del sorteo, lotería y datos de pago.
   - Textos del flyer.
   - Foto.
   - Tema de color y color de acento.
   - Estilo de la foto.
   - Administradores.
3. **Página de cada rifa** con su propio enlace (por ejemplo `rifa.html?id=gatos-del-barrio`). Tiene exactamente todo lo que hoy tiene la de Bigotes, con los datos de esa rifa.
4. **Flyer en plantilla** que funciona con cualquier foto y cualquier tipo de rifa, no solo rifas solidarias.
5. **Bigotes pasa a ser la primera rifa**, con todos sus compradores, pagos, abonos, correcciones y comentarios intactos.
6. **Dueño**: sección para manejar la lista de creadores y opción de eliminar cualquier rifa.

## Lo que ya existe y se conserva tal cual (por cada rifa)

Todo esto ya funciona en `index.html` y debe seguir igual en la página de cada rifa:

- La cuadrícula 00–99 con sus estados: disponible, pagado, abono parcial, pendiente y con comentario.
- Registrar un número y registrar varios números para una persona.
- Pago al registrar (pendiente, una parte o todo), "Registrar pago" con el reparto entre números y "Corregir valores" (queda como corrección en el historial).
- Comentarios, editar comprador (con "aplicar a todos sus números"), desmarcar número y nombres normalizados con mayúscula inicial.
- El buscador por nombre, celular o número.
- Las cuentas: recaudado, por cobrar y total vendido, más la barra de progreso.
- El CSV y la descarga del flyer actualizado, con la vista previa en la página.
- La barra de estado de la nube: sin conexión, guardando, salir. También el soporte de emuladores con `?emulador` en localhost.

Toda la lógica que hoy usa la constante `PRICE` pasa a usar el precio de la rifa cargada.

## Fuera de alcance

- Rifas de más o menos de 100 números. Siempre son 00–99, con las dos últimas cifras de una lotería.
- Una página pública para compradores. A ellos les llega el flyer por WhatsApp; la página es para quienes manejan la rifa, como hoy.
- Registro abierto: solo crean rifas los correos que el dueño agrega.
- Que el creador elimine sus rifas.
- Cobros en línea, notificaciones, varios sorteos por rifa.
- Firebase Storage o cualquier servicio que exija el plan de pago.
- Frameworks o herramientas de compilación.

## Lo que haría fracasar el proyecto aunque funcione

- Perder o alterar datos de Bigotes.
- Que alguien vea o cambie compradores de una rifa que no le corresponde, aunque sea cambiando el enlace o llamando a Firestore a mano.
- Flyers donde el texto no se lee por la combinación de colores.
- Necesitar el plan de pago de Firebase.
- Que las cuentas de pagos de una rifa se dañen porque se cambió el precio con ventas ya registradas.

## Restricciones

- **Se mantiene HTML, CSS y JavaScript simples, sin compilar.** Firebase sigue cargando desde `gstatic` (SDK 13) como hoy y usa el mismo proyecto `rifa-bigotes`.
- **Sin Firebase Storage.** El proyecto es nuevo (bucket `*.firebasestorage.app`), y en esos proyectos Storage exige el plan Blaze. La foto se achica en el navegador (lado mayor de unos 800 px, JPEG con calidad de 0,8 aproximadamente; con eso queda alrededor de 100–150 KB) y se guarda como data URL en un documento de Firestore (límite de 1 MiB por documento).
- **Las reglas de seguridad de Firestore pasan a estar en el repositorio** (`firestore.rules`, más `firebase.json` para los emuladores). Hoy viven solo en la consola de Firebase.
- **Siempre 100 números.** La cantidad no se puede configurar.

## Enfoques considerados

1. **Todo en el mismo `index.html`.** No cambia cómo se publica, pero el archivo pasaría de unas 440 a unas 1.000 líneas, muchas de ellas ya muy largas. Cada cambio futuro sería frágil.
2. **Separar en unos pocos archivos, sin compilar (elegido).** Sigue siendo HTML y JavaScript simples, repartidos en páginas y módulos ES. Cuesta un poco más al inicio, pero cada parte queda fácil de ubicar y cambiar, y se publica igual que hoy, solo que como carpeta.
3. **Migrar a un framework (React o similar).** Obliga a reescribir casi todo y a instalar herramientas de compilación. Va en contra de "poco esfuerzo", así que se descartó.

El dueño eligió el 2.

## Decisiones tomadas con el dueño

### Qué se puede cambiar y cuándo

- El creador cambia todos los datos de su rifa, **excepto el precio una vez vendido el primer número**. Desde ese momento el precio queda fijo para todos, incluido el creador. El dueño tampoco lo cambia desde la página. Motivo: los abonos y saldos se calculan contra el precio.
- El administrador no cambia ningún dato de la rifa. Solo maneja las ventas.
- Si el dueño saca a alguien de la lista de creadores, esa persona **conserva sus rifas**: las sigue viendo y editando, y maneja sus administradores, pero no puede crear rifas nuevas. La lista de creadores solo se revisa al crear una rifa. Si el dueño quiere quitarle una rifa, la elimina.
- Solo el dueño elimina rifas. Al eliminar:
  1. Hay que **escribir el nombre de la rifa** para confirmar.
  2. Se **descarga automáticamente el CSV** antes de borrar.
  3. Se borran el documento de la rifa, sus números y su foto.

### Flyer

- Mantiene la estructura del flyer actual de 1024×1820 (9:16), en este orden:
  1. Bloque de arriba con la foto, la etiqueta, la frase, el nombre grande, el lema y la descripción.
  2. Franja oscura con el precio, la fecha y el ticket del premio.
  3. Datos de pago.
  4. Mensaje destacado.
  5. "Números de la rifa" con "Juega con las dos últimas cifras de la *<lotería>*".
  6. Cuadrícula 10×10 con los vendidos marcados y el contador.
  7. Pie de dos líneas con la fecha de actualización.
- **Textos que escribe el creador:**
  - **Etiqueta** (por ejemplo "RIFA SOLIDARIA" o "GRAN RIFA").
  - **Frase de arriba** (por ejemplo "Por los ojitos de" o "Gánate una").
  - **Nombre grande**.
  - **Lema**, opcional (por ejemplo "Cada número cuenta").
  - **Descripción**.
  - **Mensaje destacado**, opcional; el recuadro se oculta si está vacío.
  - **Pie, línea 1**, y **pie, línea 2** (esta es opcional).
- **Datos de pago:** hasta dos entradas de *etiqueta + valor*, por ejemplo "Nequi / 322 319 1629" y "Llave / @nequiand361". Con una sola entrada, se muestra una sola.
- **Estilo de la foto**, a escoger por el creador:
  - **Círculo:** foto recortada al centro, en un círculo con borde.
  - **Polaroid:** marco blanco inclinado con cinta.
  - **Portada:** la foto ocupa todo el ancho de arriba y el título va debajo.
- **Color**, con el modelo intermedio: el creador escoge uno de 6 a 8 **temas ya armados** (por ejemplo Sol, que son los colores de hoy, Menta, Coral y otros). Cada tema define el fondo, los rayos, el color oscuro, el color de resaltado y el papel. Además puede **cambiar solo el color de acento**, que se usa en la etiqueta, el ticket del premio, los números vendidos y los detalles. El resto lo fija el tema para que el texto siempre se lea.
- **El tema también se aplica a la página de la rifa** mediante variables CSS.
- **Referencia visual:** las maquetas aprobadas en la conversación (`.superpowers/brainstorm/…/flyer-opciones.html` y `flyer-temas.html`, que no están en git).

### Bigotes

- Pasa a ser la rifa con id `bigotes`. Su documento se crea con los datos que hoy están en el código, y el creador es el dueño.
- Sus números ya están en `rifas/bigotes/numeros` y no se mueven.
- Su precio queda bloqueado porque ya tiene ventas.
- Su flyer pasa a la plantilla común, porque el sorteo ya fue el 14 de noviembre de 2026. Se pierde el diseño hecho a mano; ver "Lo que decide quien construye" sobre la foto.

## Modelo de datos (Firestore)

```
config/creadores
  emails: string[]                 // en minúsculas; solo el dueño la escribe

rifas/{id}                         // id = slug que se propone desde el nombre; se puede editar solo al crear (después es fijo: es el enlace que ya se compartió). Único
  nombre: string
  creador: string                  // correo en minúsculas; no cambia después de crear
  admins: string[]                 // correos en minúsculas
  precio: number                   // en pesos
  bloqueada: boolean               // true desde el primer número vendido; no vuelve a false
  premio: string                   // texto libre: "$500.000", "Una moto"
  fechaSorteo: string              // ISO yyyy-mm-dd; el flyer la muestra en español
  loteria: string                  // "Lotería de Boyacá"
  pagos: [{etiqueta, valor}]       // 1 o 2
  flyer: {etiqueta, frase, titulo, lema?, descripcion, destacado?, pie1, pie2?}
  tema: string                     // id del tema
  acento: string|null              // #rrggbb o null para usar el del tema
  estiloFoto: 'circulo'|'polaroid'|'portada'
  creada, actualizada: timestamps

rifas/{id}/foto/actual
  dataUrl: string                  // JPEG achicado; va aparte para que la lista de rifas no cargue fotos

rifas/{id}/numeros/{00..99}        // igual que hoy (name, phone, pagos[], paid, paidAt, note, createdAt, updatedAt…)
```

## Reglas de seguridad (resumen de lo que deben exigir)

Definiciones:

- `email` = `request.auth.token.email` en minúsculas, con `email_verified`.
- **Dueño** = el correo fijo.
- **Creador de la plataforma** = el correo está en `config/creadores.emails`.

**`config/creadores`**
- Leer: cualquier usuario con sesión iniciada (la página lo necesita para mostrar "Crear rifa").
- Escribir: solo el dueño.

**`rifas/{id}`**
- **Leer:** el dueño, `creador` o quien esté en `admins`. Las consultas del panel deben ajustarse a esto:
  - `creador == email`;
  - `admins array-contains email`;
  - el dueño lee todo.
- **Crear:** el dueño o un creador de la plataforma, con estas condiciones:
  - `creador == email`;
  - el documento no existía;
  - `bloqueada == false`.
- **Actualizar:** el dueño o el `creador`, con estas condiciones:
  - No pueden cambiar `creador`.
  - `bloqueada` no puede pasar de true a false.
  - Si `bloqueada` ya era true, `precio` no cambia.
- **Los administradores no actualizan la rifa**, con una excepción: pueden pasar `bloqueada` de false a true. Esto hace falta para que puedan registrar el primer número.
- **Eliminar:** solo el dueño.

**`rifas/{id}/foto/actual`**
- Leer: igual que la rifa.
- Escribir: el dueño o el creador.
- Eliminar: solo el dueño.

**`rifas/{id}/numeros/{n}`**
- Leer y escribir: el dueño, el creador o un administrador de esa rifa.
- `n` debe cumplir `^\d{2}$`.
- **Crear un número exige que la rifa quede bloqueada** después de la escritura (`getAfter(...).data.bloqueada == true`). Por eso la página registra el primer número en el **mismo batch** que pone `bloqueada: true`.
- Eliminar (desmarcar): el dueño, el creador o un administrador.

**Eliminar la rifa completa**
- La hace el dueño con batches que borran los números, la foto y el documento.
- Son como mucho 102 escrituras, así que cabe en un solo batch.

## Estructura de archivos (decidida a grandes rasgos)

- `index.html`: entrada y panel.
  - Sin sesión: botón para entrar con Google.
  - Con sesión: "Mis rifas", "Crear rifa" (para creadores) y "Creadores" (solo el dueño).
  - Hoy `index.html` es la página de Bigotes. Quien tenga guardado ese enlace llegará al panel, y desde ahí Bigotes aparece en la lista.
- `rifa.html?id=…`: la página de una rifa, que es la página actual ya generalizada.
  - Arriba, para el creador o el dueño, lleva "Editar rifa"; solo el dueño ve además "Eliminar rifa".
- Un formulario de crear y editar, con vista previa del flyer en vivo mientras se llena.
- Módulos JS:
  - conexión e inicio de sesión con Firebase;
  - lógica del tablero (lo que hoy está en el primer `<script>`);
  - flyer (`createFlyer(rifa, numeros, foto)`);
  - temas;
  - utilidades (dinero, fechas, `esc`, `titleCase`…).
- CSS compartido. Las fuentes siguen en `fonts/`.
- `firestore.rules` y `firebase.json`.

## Lo que decide quien construye

- La división exacta en archivos y módulos, y si crear y editar es una página o un panel dentro de `index.html`.
- La paleta exacta de los 6 a 8 temas. Uno debe ser "Sol", con los colores actuales. Se debe evitar el violeta degradado como tema destacado. El control de legibilidad del acento: si el blanco sobre el acento no llega a un contraste de 3:1, se avisa o se oscurece el acento automáticamente.
- El ajuste automático del texto del flyer: reducir el tamaño de títulos largos, cortar o reducir descripciones largas y manejar pagos con valores largos. El flyer nunca debe desbordarse.
- La foto de Bigotes para la plantilla. La imagen actual trae adornos alrededor y el flyer los tapa con recortes. Se puede usar el recorte que ya existe (`DOG`) sobre un fondo, o dejar que el dueño suba una foto nueva desde "Editar rifa".
- Cómo se propone y valida el `id` (slug) de la rifa y qué mensaje se muestra si ya existe.
- Qué pasa con la oferta de "subir datos guardados en este dispositivo" (`offerLocal`). Viene de una versión anterior que guardaba sin iniciar sesión. Puede quedar solo para Bigotes, con la clave de localStorage actual `rifa-bigotes-v2`. Las rifas nuevas no la necesitan.
- El nombre del archivo PNG y del CSV descargados, que deben incluir el id de la rifa.
- Cómo probar las reglas: con los emuladores, como ya permite `?emulador`.
