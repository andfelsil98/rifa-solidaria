# Generador de rifas — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir la página de la rifa de Bigotes en un generador de rifas. Los creadores invitados crean y personalizan rifas de 100 números, y sus administradores las manejan con todo lo que hoy tiene la página.

**Architecture:**
- HTML, CSS y JavaScript con módulos ES, sin compilar.
- Tres páginas: `index.html` (panel), `rifa.html` (tablero) y `editar.html` (crear y editar).
- Las páginas comparten módulos en `js/`. La lógica pura (pagos, dinero, sincronización, temas, slug) no toca el DOM ni Firebase, para poder probarla con `node --test`.
- Firestore guarda la ficha de cada rifa, su foto en un documento aparte y sus números, como hoy.
- Las reglas de seguridad quedan en el repositorio y se prueban contra el emulador.

**Tech Stack:**
- Firebase JS SDK 13.0.0 cargado desde `https://www.gstatic.com/firebasejs/13.0.0/`, como hoy.
- Firestore y Auth con Google.
- Canvas 2D para el flyer.
- Pruebas: Node 22 (`node --test`) y, solo en desarrollo, `firebase-tools` con `@firebase/rules-unit-testing`.

**Spec:** `docs/superpowers/specs/2026-12-14-generador-de-rifas-design.md`. Léelo completo antes de empezar. La referencia del comportamiento actual es `index.html` en el commit `ca933ee`.

## Global Constraints

- **Sin compilación.** La app la sirve cualquier servidor estático. `package.json` existe solo para las herramientas de prueba (`devDependencies`) y lleva `"type": "module"`.
- **Firebase:**
  - Proyecto `rifa-bigotes`. La configuración `FIREBASE` es la misma de `index.html`.
  - SDK `13.0.0` desde gstatic.
  - Sin Firebase Storage.
- **Dueño:** `andfelsil98@gmail.com`. Va en la constante `OWNER` de `js/firebase.js` y en `isOwner()` de `firestore.rules`.
- **Correos:** se guardan y comparan siempre en minúsculas. Las reglas exigen `request.auth.token.email_verified == true`.
- **Números:** siempre 100, con ids `^\d{2}$` (`00`–`99`).
- **Foto:** JPEG con el lado mayor ≤ 800 px y calidad 0,8, guardado como data URL en `rifas/{id}/foto/actual`. Si el data URL resultante supera 900.000 caracteres, se reintenta con calidad 0,6 y luego 0,45. Si aún no cabe, se muestra un error.
- **Flyer:** 1024×1820. Fuentes `fonts/bricolage-grotesque.woff2` y `fonts/shantell-sans.woff2`.
- **Textos de la interfaz:** en español de Colombia, con el mismo tono de la página actual. Dinero con `toLocaleString('es-CO')` y prefijo `$`. Zona horaria `America/Bogota`.
- **Sin pérdida de datos:** nada en este plan escribe sobre `rifas/bigotes/numeros` salvo el tablero normal. El formato de cada número (`name`, `phone`, `pagos[]`, `paid`, `paidAt`, `note`, `createdAt`, `updatedAt`) no cambia.
- **Comentarios del código:** en español, como hoy. Commits en español.

## Review Focus

1. **Dos administradores registran el mismo número casi a la vez.** El segundo debe ver "ya está vendido", no sobrescribir al primero. Lo cubre la regla "update no cambia `createdAt`" (Task 3) y el manejo del error en el tablero (Task 6).
2. **Correos con mayúsculas** (`Ana@Gmail.com` en la cuenta, `ana@gmail.com` guardado). Debe tener acceso igual. Lo cubre la prueba de reglas `correo con mayúsculas` (Task 3) y la normalización al guardar administradores (Task 8).
3. **Abrir `rifa.html` con un id que no existe o sin permiso.** Se espera un mensaje claro con un enlace a "Mis rifas", no una página en blanco ni un error en consola. Lo cubre el paso de verificación en Task 6.
4. **Textos largos o campos opcionales vacíos en el flyer** (título de 30 caracteres, descripción de 400, premio "Una moto Yamaha NMAX 2027", sin lema, sin destacado, un solo medio de pago). Nada se desborda ni se encima. Lo cubre la matriz de capturas en Task 5.
5. **Fotos difíciles:** vertical de 4000×3000, PNG con transparencia, HEIC o archivo que no es imagen. Las primeras se achican y quedan bien encuadradas; HEIC y "no es imagen" muestran "No se pudo leer la foto, prueba con JPG o PNG". Lo cubre Task 8.

---

## Mapa de archivos

| Archivo | Responsabilidad |
|---|---|
| `package.json` | `"type":"module"`, scripts `test` y `test:reglas`, `devDependencies` |
| `firebase.json` | Ruta de las reglas y puertos de emulador: auth 9099, firestore 8080, ui desactivada |
| `firestore.rules` | Reglas de seguridad del spec |
| `css/base.css` | Estilos compartidos, movidos de `<style>` de `index.html`. Colores vía variables `--t-*` del tema |
| `js/util.js` | Puro: dinero, fechas, texto, slug, `esc` |
| `js/pagos.js` | Puro: pagos y abonos con precio como parámetro |
| `js/sync.js` | Puro: `canon`, `cloudChanges`, `localOnly`, `lastChange`, `cleanBackup` |
| `js/temas.js` | Puro: temas, contraste, acento legible y variables CSS |
| `js/firebase.js` | Carga el SDK, `auth`, `db`, emulador, `OWNER`, entrar y salir, barra de estado de la nube |
| `js/rifas.js` | Acceso a Firestore: rifas, foto, números, creadores, eliminar |
| `js/flyer.js` | `createFlyer()` con plantilla, temas y tres estilos de foto |
| `js/foto.js` | `achicarFoto(file)` |
| `js/tablero.js` | Lógica de la página de una rifa (lo que hoy es el primer `<script>`) |
| `js/panel.js` | Lógica de `index.html` |
| `js/editar.js` | Lógica de `editar.html` |
| `js/bigotes.js` | Datos fijos de Bigotes e `importarBigotes()` |
| `index.html`, `rifa.html`, `editar.html` | Marcado de cada página |
| `tests/*.test.mjs` | Pruebas |

---

### Task 1: Arnés de pruebas y lógica pura (util, pagos, sync)

**Files:**
- Create: `package.json`, `js/util.js`, `js/pagos.js`, `js/sync.js`, `tests/util.test.mjs`, `tests/pagos.test.mjs`, `tests/sync.test.mjs`
- Fuente de la lógica: `index.html` (funciones con los mismos nombres)

**Interfaces:**
- Produces, `js/util.js`:
  - `money(v:number):string` → `"$15.000"`
  - `signedMoney(v)`, `parseMoney(s):number`, `plural(n,one,many)`
  - `when(iso):string`
  - `fechaLarga(isoDate:'yyyy-mm-dd'):string` → `"14 de noviembre de 2026"`
  - `esc(s)`, `fold(s)`, `titleCase(s)`, `phoneKey(p)`
  - `slugify(nombre):string`, `slugValido(id):boolean`
  - `download(name,content,type)`: el único con DOM, y solo dentro de la función
- Produces, `js/pagos.js`, todas con `precio:number`:
  - `paymentsOf(x,precio)`, `paidAmount(x,precio)`
  - `payState(x,precio):'paid'|'partial'|'pending'`
  - `withPayments(x,pagos,precio)`
  - `repartirPago(data,nums,monto,precio,fecha):data` (devuelve un objeto nuevo y no muta)
- Produces, `js/sync.js`:
  - `canon(x)`, `canonAll(m)`
  - `cloudChanges(local,synced):{set,del}`
  - `localOnly(local,cloud):string[]`
  - `lastChange(x)`, `cleanBackup(raw)`

- [ ] **Step 1:** Crear `package.json`:
  - `"type":"module"`;
  - `"scripts":{"test":"node --test tests/","test:reglas":"firebase emulators:exec --only firestore --project demo-rifas \"node --test tests/reglas.test.mjs\""}`;
  - `devDependencies` vacías por ahora.
- [ ] **Step 2: Escribir las pruebas que fallan.**
  - `tests/pagos.test.mjs` (`precio=15000`):
    - `paidAmount({paid:true},15000)===15000`, por compatibilidad con los registros viejos.
    - `paidAmount({pagos:[{monto:20000}]},15000)===15000`, porque se topa en el precio.
    - `payState({pagos:[{monto:5000}]},15000)==='partial'`.
    - `repartirPago({'03':{pagos:[]},'07':{pagos:[]}},['03','07'],20000,15000,'2026-12-14T00:00:00Z')` deja `03` en 15000 y `paid:true`, y `07` en 5000 y `paid:false`. Además, el objeto original queda sin cambios.
  - `tests/util.test.mjs`:
    - `money(15000)==='$15.000'`.
    - `fechaLarga('2026-11-14')==='14 de noviembre de 2026'`.
    - `titleCase('  michael   OCHOA ')==='Michael Ochoa'`.
    - `slugify('Rifa de Navidad ¡2026!')==='rifa-de-navidad-2026'`.
    - `slugify('Ñandú  Árbol')==='nandu-arbol'`.
    - `slugify` corta a 40 caracteres sin guion final.
    - `slugValido('ab')===false`, `slugValido('rifa-1')===true`, `slugValido('-x-')===false`, `slugValido('bigotes')===true`.
  - `tests/sync.test.mjs`:
    - `cloudChanges({'01':a},{'02':canon(b)})` da `{set:['01'],del:['02']}`.
    - `canon` no depende del orden de las claves.
    - `cleanBackup` descarta las claves `'5'` y `'100'` y los registros sin `name`.
- [ ] **Step 3:** Correr `npm test`. Debe dar FAIL porque los módulos no existen.
- [ ] **Step 4:** Implementar los tres módulos llevando la lógica de `index.html`. En todos los lugares, `PRICE` pasa a ser el parámetro `precio`.
  - La regla de `slugValido` es `^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$`.
  - `slugify` quita diacríticos, pasa a minúsculas, cambia lo que no sea `[a-z0-9]` por `-`, colapsa los guiones repetidos y recorta los guiones de los extremos.
- [ ] **Step 5:** Correr `npm test`. Debe dar PASS en todo.
- [ ] **Step 6:** Commit: `Extrae la lógica de pagos, sincronización y utilidades a módulos con pruebas`.

---

### Task 2: Temas de color

**Files:**
- Create: `js/temas.js`, `tests/temas.test.mjs`

**Interfaces:**
- Produces:
  - `TEMAS: Array<{id,nombre,cielo,rayos,tinta,resalte,papel,hoja,crema,suave,acento}>` (todos `#rrggbb`).
  - `tema(id):Tema`: si el id no existe, devuelve `'sol'`.
  - `contraste(a,b):number` (WCAG 2.x).
  - `acentoLegible(hex):string`: oscurece el color hasta que el blanco tenga un contraste ≥ 3 sobre él.
  - `coloresDe(rifa):Tema`: el tema de la rifa con `acento` reemplazado por `acentoLegible(rifa.acento)` si la rifa trae acento.
  - `aplicarTema(el:HTMLElement, rifa)`: pone las variables `--t-cielo`, `--t-rayos`, `--t-tinta`, `--t-resalte`, `--t-papel`, `--t-hoja`, `--t-crema`, `--t-suave`, `--t-acento`.

- [ ] **Step 1: Escribir las pruebas que fallan.**
  - `TEMAS.length` está entre 6 y 8.
  - `tema('sol')` tiene exactamente los colores del flyer actual: `cielo:'#f7b538'`, `rayos:'#fbc964'`, `tinta:'#1f2a5c'`, `acento:'#e0436a'`, `resalte:'#fbc964'`, `papel:'#fff3dc'`, `hoja:'#fffcf5'`, `crema:'#fff8ea'`, `suave:'#fcdfe4'`.
  - Para cada tema se cumple:
    - `contraste(tinta,papel)>=7`;
    - `contraste(tinta,cielo)>=4.5`;
    - `contraste(crema,tinta)>=7`;
    - `contraste(resalte,tinta)>=4.5`;
    - `contraste('#ffffff',acento)>=3`.
  - `contraste('#ffffff',acentoLegible('#ffee00'))>=3`.
  - `acentoLegible('#e0436a')==='#e0436a'` (si ya es legible, no cambia).
  - `tema('no-existe').id==='sol'`.
- [ ] **Step 2:** Correr `npm test`. Debe dar FAIL.
- [ ] **Step 3:** Implementar.
  - Los temas son Sol más 5 a 7 más, con nombres en español. Por ejemplo: Menta, Coral, Cielo, Bosque, Durazno, Lavanda. Ninguno usa un degradado violeta como color principal.
  - `acentoLegible` baja la luminosidad en HSL en pasos de 4 % hasta lograr el contraste.
- [ ] **Step 4:** Correr `npm test`. Debe dar PASS.
- [ ] **Step 5:** Commit: `Agrega los temas de color con control de legibilidad`.

---

### Task 3: Reglas de seguridad de Firestore

**Prerrequisito (lo hace el dueño, una sola vez):** instalar Java 21, por ejemplo con `brew install openjdk@21`, y luego `npm i -D firebase-tools @firebase/rules-unit-testing firebase`. Si falta Java, detente y avisa. No escribas las reglas sin poder probarlas.

**Files:**
- Create: `firestore.rules`, `firebase.json`, `tests/reglas.test.mjs`
- Modify: `package.json` (devDependencies), `.gitignore` (agregar `node_modules/`)

**Interfaces:**
- Produces: las reglas del spec (sección "Reglas de seguridad") más la protección contra sobrescritura de un número.

- [ ] **Step 1: Escribir `tests/reglas.test.mjs`.** Usa `initializeTestEnvironment({projectId:'demo-rifas', firestore:{rules}})`.
  - **Usuarios de prueba:** `authenticatedContext(uid, {email, email_verified:true})`:
    - `owner`: andfelsil98@gmail.com;
    - `cre`: cre@x.com, que está en `config/creadores`;
    - `ex`: ex@x.com, que no está en la lista y es `creador` de `rifas/vieja`;
    - `adm`: adm@x.com, en `admins` de `rifas/r1`;
    - `otro`: otro@x.com.
  - **Datos sembrados con `withSecurityRulesDisabled`:**
    - `config/creadores {emails:['cre@x.com']}`;
    - `rifas/r1 {creador:'cre@x.com', admins:['adm@x.com'], precio:10000, bloqueada:false, premio:'$1'}`;
    - `rifas/vieja {creador:'ex@x.com', admins:[], precio:5000, bloqueada:true}`.
  - **Pruebas con `assertSucceeds`:**
    - `creadores: cualquiera con sesión lee`.
    - `crear: creador de la lista con creador==él y bloqueada:false`.
    - `leer: dueño, creador y admin leen r1`.
    - `consulta: where creador==cre@x.com y where admins array-contains adm@x.com`.
    - `consulta: el dueño lista todas`.
    - `editar: creador cambia premio`.
    - `editar: creador cambia precio con bloqueada:false`.
    - `editar: ex-creador edita su rifa vieja`.
    - `editar: admin solo pasa bloqueada false→true`.
    - `eliminar: dueño elimina r1`.
    - `numero: admin crea 05 en batch con bloqueada:true sobre r1`.
    - `numero: admin actualiza pagos de 05 manteniendo createdAt`.
    - `numero: admin elimina 05`.
    - `foto: creador escribe y admin lee`.
    - `correo con mayúsculas: token Adm@X.com lee r1`.
  - **Pruebas con `assertFails`:**
    - `creadores: cre no escribe la lista`.
    - `crear: otro (no está en la lista)`.
    - `crear: con creador distinto de su correo`.
    - `crear: con bloqueada:true`.
    - `crear: ex (ya no está en la lista)`.
    - `crear: sobre un id existente` (es una actualización de alguien que no es su creador).
    - `leer: otro no lee r1 ni sus números`.
    - `editar: creador cambia creador`.
    - `editar: bloqueada true→false`.
    - `editar: precio con bloqueada:true`.
    - `editar: admin cambia premio`.
    - `eliminar: creador no elimina r1`.
    - `numero: crear sin bloquear la rifa`.
    - `numero: ids '5' y '100'`.
    - `numero: sobrescribir 05 con otro createdAt`.
    - `foto: admin no escribe`.
    - `email_verified:false no lee r1`.
- [ ] **Step 2:** Correr `npm run test:reglas` con un `firestore.rules` que niegue todo. Las pruebas `assertSucceeds` deben fallar.
- [ ] **Step 3: Escribir `firestore.rules`.**
  - Funciones auxiliares:
    - `email()` = `request.auth.token.email.lower()`;
    - `isOwner()`;
    - `esCreadorPlataforma()` = `email() in get(/databases/$(database)/documents/config/creadores).data.emails`;
    - `rifa(id)` y `rifaDespues(id)` con `get` y `getAfter`;
    - `puedeVer(r)` = dueño, `r.creador == email()` o `email() in r.admins`.
  - En las actualizaciones de `rifas/{id}`, usa `request.resource.data.diff(resource.data).affectedKeys()`:
    - Para el administrador, `hasOnly(['bloqueada'])` con `request.resource.data.bloqueada == true`.
    - Para el creador, `creador` no está en `affectedKeys`. Si `resource.data.bloqueada`, tampoco `precio`, y `bloqueada` sigue en true.
  - En los números:
    - Al crear, `rifaDespues(id).bloqueada == true`.
    - Al actualizar, `request.resource.data.createdAt == resource.data.createdAt`.
    - `n.matches('^[0-9]{2}$')`.
- [ ] **Step 4:** Correr `npm run test:reglas`. Debe dar PASS en todo.
- [ ] **Step 5:** Commit: `Agrega las reglas de seguridad de Firestore con pruebas en el emulador`.

---

### Task 4: Conexión con Firebase y acceso a datos

**Files:**
- Create: `js/firebase.js`, `js/rifas.js`, `js/foto.js`
- Fuente: el `<script type="module">` de `index.html`

**Interfaces:**
- Produces, `js/firebase.js`:
  - `OWNER`, `FIREBASE`.
  - `iniciar():Promise<{auth,db,A,F}>`: carga el SDK una sola vez, con caché persistente y emulador si es `localhost` con `?emulador`, igual que hoy.
  - `entrar()`, con el mismo manejo de popup y redirect de hoy.
  - `salir()`: igual a `leave()` de hoy (borra la caché local y recarga).
  - `alCambiarSesion(cb:(user|null)=>void)`.
  - `correo(user):string`, en minúsculas.
  - `barraNube(el, estado, info)`: los mismos estados y textos de `setStatus` de hoy, salvo `denied`, que ahora es "Esta cuenta no tiene acceso a esta rifa".
- Produces, `js/rifas.js`, todas con `async` cuando aplica:
  - `misRifas(email):Rifa[]`: une las consultas `creador==email` y `admins array-contains email`; para el dueño, todas. Ordenadas por `actualizada` descendente.
  - `escucharRifa(id, cb, onError):unsubscribe`.
  - `crearRifa(id, datos):void`: falla con `'existe'` si el id ya está tomado. Pone `creador`, `bloqueada:false`, `creada` y `actualizada`.
  - `actualizarRifa(id, cambios)`: pone `actualizada`.
  - `leerFoto(id):string|null` y `guardarFoto(id, dataUrl)`.
  - `escucharNumeros(id, cb, onError)`: el callback recibe `(numeros, metadata)`.
  - `subirCambios(id, local, synced, {bloquear:boolean})`: el batch de hoy (`cloudPush`). Si `bloquear` es true, agrega en el mismo batch `batch.update(rifa,{bloqueada:true})` **solo con ese campo**, sin `actualizada`, porque la regla del administrador exige `hasOnly(['bloqueada'])`.
  - `eliminarRifa(id)`: un batch con los números, la foto y la rifa.
  - `leerCreadores():string[]` y `guardarCreadores(emails)`.
- Produces, `js/foto.js`: `achicarFoto(file:File|Blob):Promise<string>`, que devuelve un data URL o lanza `'foto-invalida'` o `'foto-grande'`.
  - Decodifica con `createImageBitmap(file, {imageOrientation:'from-image'})`.
  - Escala para que el lado mayor quede ≤ 800 px y rellena de blanco antes de exportar (por las transparencias).
  - Exporta en JPEG con calidad 0,8, luego 0,6 y luego 0,45, según la constante global.
  - Si no puede decodificar, lanza `'foto-invalida'`.

- [ ] **Step 1:** Implementar los tres módulos. `js/rifas.js` recibe `db` y `F` de `iniciar()`; no importa el SDK por su cuenta.
- [ ] **Step 2: Verificación en navegador con emulador.**
  - Levantar `npx firebase emulators:start --only auth,firestore --project rifa-bigotes` y `python3 -m http.server 5500`.
  - Abrir una página temporal `tests/manual/datos.html?emulador`, sin hacer commit de ella. Desde la consola: entrar como el dueño, `crearRifa('prueba',{…})`, `misRifas`, `subirCambios` con `bloquear:true` y `eliminarRifa`.
  - Se espera que cada llamada se refleje en la UI del emulador o en una lectura posterior, sin errores de permisos.
- [ ] **Step 3:** Commit: `Agrega el acceso a Firebase y a los datos de las rifas`.

---

### Task 5: Flyer en plantilla

**Files:**
- Create: `js/flyer.js`, `tests/manual/flyer.html` (banco de pruebas visual, sí va en el commit)
- Fuente: `createFlyer` de `index.html`. Se conservan `txt`, `width`, `fit`, `rich`, `turn`, `paw`, `heart`, `sparkle` y `wavyBand`, el orden de las secciones y las medidas generales.

**Interfaces:**
- Consumes: `coloresDe` (Task 2), `money` y `fechaLarga` (Task 1).
- Produces: `createFlyer({rifa, numeros, foto}):Promise<HTMLCanvasElement>`.
  - `foto` es un `HTMLImageElement` o `null`. Si es `null`, se dibuja un marco con una huella.
  - `numeros` es el objeto de números; solo importa qué claves existen.

- [ ] **Step 1: Crear `tests/manual/flyer.html`.** Dibuja una cuadrícula de flyers con datos fijos.
  - Los 3 estilos (`circulo`, `polaroid`, `portada`) × 2 temas (`sol` y otro).
  - Un caso extremo por estilo, con:
    - título de 30 caracteres;
    - descripción de 400 caracteres;
    - premio `'Una moto Yamaha NMAX 2027'`;
    - sin `lema` ni `destacado`, y sin `pie2`;
    - un solo medio de pago con valor `'Daviplata 300 123 4567 (a nombre de Ana María)'`;
    - acento `'#ffee00'`.
  - Fotos de prueba:
    - una horizontal, una vertical y una cuadrada (genéralas en canvas con un patrón y un texto "ARRIBA" para ver el encuadre);
    - `null`.
- [ ] **Step 2: Implementar `createFlyer`.**
  - Los textos fijos de hoy salen de `rifa.flyer`, de `rifa.pagos` y de los campos de la rifa (`precio`, `premio`, `fechaSorteo`, `loteria`).
  - Los colores salen de `coloresDe(rifa)`.
  - Bloque superior según `estiloFoto`:
    - `circulo`: foto con `cover` en un círculo de unos 480 px con borde crema, a la izquierda.
    - `polaroid`: marco blanco girado −5°, con cinta y el `titulo` escrito a mano debajo de la foto, a la izquierda.
    - `portada`: foto a todo el ancho, de unos 560 px de alto. Debajo, una franja del cielo con la etiqueta, la frase, el título y el lema. En este estilo la descripción se mueve a la nota destacada: si hay `destacado`, se muestra la descripción encima.
  - Ajuste del texto:
    - El título usa `fit` hasta un mínimo de 56 px y pasa a dos líneas si hace falta.
    - La descripción se recorta con "…" para que no pase del borde inferior del bloque.
    - El premio usa `fit` dentro del ticket.
    - Los pagos: con dos entradas se usa el formato de hoy ("o" entre las dos). Con una, se usa una sola columna con `fit`.
  - Fecha: `fechaLarga(rifa.fechaSorteo)` partida en dos líneas como hoy ("14 de noviembre" / "de 2026").
- [ ] **Step 3: Verificar.** Abrir `tests/manual/flyer.html` y tomar captura con Playwright (`browser_take_screenshot`).
  - Se espera que en ninguna variante haya texto encima de otro texto ni fuera del lienzo.
  - En las fotos verticales debe verse "ARRIBA".
  - El acento `#ffee00` debe salir oscurecido.
  - El caso `sol` + `circulo` debe tener la paleta y la composición del flyer actual.
- [ ] **Step 4:** Commit: `Convierte el flyer en una plantilla con temas y estilos de foto`.

---

### Task 6: Página de una rifa (`rifa.html`)

**Files:**
- Create: `rifa.html`, `css/base.css`, `js/tablero.js`
- Fuente: el marcado, el `<style>` y el primer `<script>` de `index.html`

**Interfaces:**
- Consumes: Tasks 1, 2, 4 y 5.
- Produces: `rifa.html?id=<id>`.

- [ ] **Step 1: Llevar el marcado de `index.html` a `rifa.html`.**
  - Se conservan los mismos `id` de los elementos.
  - El bloque superior se llena desde la rifa: la etiqueta en `.eyebrow`, `flyer.frase + flyer.titulo` en el `<h1>`, la descripción, "Juega con las dos últimas cifras de la …", los pagos y los tres datos (precio, premio, fecha).
  - El `<title>` es `rifa.nombre`.
  - Arriba va "← Mis rifas" (enlace a `index.html`).
  - "✏️ Editar rifa" solo aparece para el dueño y el creador, y lleva a `editar.html?id=…`.
  - "🗑 Eliminar rifa" solo aparece para el dueño (se completa en Task 9).
- [ ] **Step 2: Llevar los estilos a `css/base.css`.** Los colores de marca (`--primary`, `--accent`, `--soft`, `--line` y los degradados de `.bar` y `body`) pasan a depender de `--t-*`, que se aplican con `aplicarTema(document.documentElement, rifa)`.
- [ ] **Step 3: Llevar la lógica a `js/tablero.js`, sin cambiar el comportamiento.**
  - El precio sale de `rifa.precio`.
  - La clave de `localStorage` es `'rifa-'+id+'-v2'`, salvo para `bigotes`, que conserva `'rifa-bigotes-v2'`. `offerLocal` solo corre si esa clave tiene datos.
  - `save()` llama a `subirCambios(..., {bloquear: !rifa.bloqueada})`.
  - Nombres de descarga: `rifa-<id>-numeros-actualizados.png` y `rifa-<id>-compradores.csv`.
  - Acceso: se puede editar si el correo es el dueño, `rifa.creador` o está en `rifa.admins`.
- [ ] **Step 4: Estados de error.**
  - Sin `?id`, o si la rifa no existe: "No encontramos esta rifa" con enlace a Mis rifas.
  - Con `permission-denied`: "Esta cuenta no tiene acceso a esta rifa" con los botones Entrar con otra cuenta y Mis rifas.
  - Si un registro nuevo choca con un número que ya existía (el error de permisos que provoca la regla de `createdAt`): se recargan los datos y se muestra el modal "Ese número lo acaba de registrar otra persona".
- [ ] **Step 5: Verificación con emulador y Playwright.** Sembrar una rifa con `bloqueada:false` y entrar como administrador. Comprobar:
  - Registrar un número cambia la rifa a `bloqueada:true`.
  - Registrar varios, hacer un abono, corregir valores, agregar un comentario, buscar, desmarcar, descargar el CSV y descargar el PNG funcionan como en `index.html`.
  - `rifa.html?id=no-existe&emulador` muestra el mensaje.
  - Una cuenta que no es administradora ve el mensaje de acceso.
  - Dos pestañas como administradores distintos registran el `07` casi a la vez: la segunda ve el modal y no se pierde el primer comprador.
- [ ] **Step 6:** Commit: `Agrega la página de cada rifa a partir de la de Bigotes`.

---

### Task 7: Panel "Mis rifas" (`index.html`) e importación de Bigotes

**Files:**
- Create: `js/panel.js`, `js/bigotes.js`
- Modify: `index.html` (se reemplaza completo por el panel; su versión anterior ya vive en `rifa.html`)
- Usa (sin moverla): `Rifa solidaria por los ojitos de Bigotes.png`

**Interfaces:**
- Produces, `js/bigotes.js`:
  - `BIGOTES`: la ficha con los valores de hoy:
    - `nombre:'Por los ojitos de Bigotes'`, `precio:15000`, `premio:'$500.000'`, `fechaSorteo:'2026-11-14'`, `loteria:'Lotería de Boyacá'`;
    - `pagos:[{etiqueta:'Nequi',valor:'322 319 1629'},{etiqueta:'Llave',valor:'@nequiand361'}]`;
    - `flyer:{etiqueta:'RIFA SOLIDARIA', frase:'Por los ojitos de', titulo:'Bigotes', lema:'Cada número cuenta', descripcion:<texto actual del flyer>, destacado:<nota actual>, pie1:'¡Gracias por ser parte de esta causa!', pie2:'Bigotes te lo agradece con todo su corazón'}`;
    - `tema:'sol'`, `acento:null`, `estiloFoto:'circulo'`, `admins:[]`.
  - `importarBigotes()`: hace `crearRifa('bigotes', BIGOTES)`, luego `actualizarRifa('bigotes',{bloqueada:true})`, y después `guardarFoto` con el recorte `DOG` de hoy sobre un fondo crema, convertido en Blob y pasado por `achicarFoto` (Task 4).

- [ ] **Step 1: Panel.**
  - Sin sesión: un cuadro con "Entrar con Google" y una línea que explica qué es.
  - Con sesión, "Mis rifas" muestra tarjetas con:
    - la miniatura del color del tema;
    - el nombre;
    - "Creador" o "Administrador";
    - la fecha del sorteo;
    - un enlace a `rifa.html?id=…`.
  - Si la persona no tiene rifas: "Todavía no tienes rifas" y, si es creador, el botón "Crear rifa".
  - "Crear rifa" lleva a `editar.html`, y solo aparece para el dueño y los creadores.
  - Solo el dueño ve la sección "Creadores": una lista de correos con quitar y un campo para agregar, en minúsculas, validados y sin duplicados.
  - Solo el dueño ve "Importar la rifa de Bigotes", y solo si `rifas/bigotes` no existe.
- [ ] **Step 2: Verificación con emulador.**
  - Sembrar `rifas/bigotes/numeros` con 3 números del formato viejo (`paid:true` sin `pagos`) y 2 del formato nuevo.
  - Como dueño, importar Bigotes. Se espera:
    - aparece en la lista;
    - al abrirla, la cuenta muestra los mismos totales que mostraba `index.html` con esos datos;
    - el flyer usa la plantilla `sol` + `circulo`.
  - Como `cre@x.com` (en la lista) ve "Crear rifa". Como `otro@x.com` no lo ve y ve "Todavía no tienes rifas".
- [ ] **Step 3:** Commit: `Convierte la página de inicio en el panel de rifas e importa la de Bigotes`.

---

### Task 8: Crear y editar una rifa (`editar.html`)

**Files:**
- Create: `editar.html`, `js/editar.js`

**Interfaces:**
- Consumes: `slugify`, `slugValido`, `TEMAS`, `coloresDe`, `createFlyer`, `crearRifa`, `actualizarRifa`, `guardarFoto`, `leerFoto` y `achicarFoto` (Task 4).
- Produces: `editar.html` (crear) y `editar.html?id=…` (editar).

- [ ] **Step 1: Formulario por secciones**, con vista previa del flyer en vivo (`createFlyer` con un retraso de 300 ms).
  - **Datos:**
    - nombre;
    - enlace (`id`), propuesto con `slugify(nombre)` y editable solo al crear; se valida con `slugValido` y se muestra "Este enlace ya está en uso" si `crearRifa` falla con `'existe'`;
    - precio, que se muestra deshabilitado con la nota "El precio quedó fijo porque ya hay números vendidos" si `bloqueada`;
    - premio, fecha del sorteo (`<input type=date>`) y lotería.
  - **Pagos:** 1 o 2 filas de etiqueta + valor.
  - **Flyer:** etiqueta, frase, título, lema (opcional), descripción (máximo 400), destacado (opcional), pie 1 y pie 2 (opcional).
  - **Foto:** subir, cambiar y elegir el estilo con 3 botones visuales.
  - **Color:** muestras de los temas y "Cambiar color de acento" (`<input type=color>` + "Usar el del tema"). Si `acentoLegible` cambió el color, se avisa con una línea.
  - **Administradores:** lista de correos para agregar y quitar, en minúsculas, validados y sin incluir al propio creador.
  - Los campos obligatorios son nombre, id, precio (> 0), premio, fecha, lotería, un medio de pago, etiqueta, título, descripción, pie 1 y la foto. Si falta alguno, se marca y no se guarda.
- [ ] **Step 2: Guardar.**
  - Al crear: `crearRifa`, luego `guardarFoto` y después ir a `rifa.html?id=…`.
  - Al editar: `actualizarRifa` solo con los campos que cambiaron (así un precio bloqueado nunca viaja) y `guardarFoto` solo si cambió la foto.
  - Un administrador que abra `editar.html?id=…` ve "Solo quien creó la rifa puede editarla".
- [ ] **Step 3: Verificación con emulador y Playwright.**
  - Crear una rifa completa como `cre@x.com` con una foto vertical de 4000×3000: la foto se guarda con menos de 900.000 caracteres y el flyer queda encuadrado.
  - Un archivo `.heic` o `.txt` muestra "No se pudo leer la foto, prueba con JPG o PNG".
  - Al editar el premio, el cambio se ve en el flyer y en `rifa.html`.
  - Con un número vendido, el precio aparece deshabilitado.
  - Si se agrega `Adm2@X.com` como administrador, se guarda `adm2@x.com` y esa cuenta ve la rifa.
- [ ] **Step 4:** Commit: `Agrega el formulario para crear y editar rifas con vista previa del flyer`.

---

### Task 9: Eliminar una rifa (solo el dueño)

**Files:**
- Modify: `js/tablero.js`, `rifa.html`

**Interfaces:**
- Consumes: `eliminarRifa` (Task 4) y la generación del CSV de `js/tablero.js`, extraída a `csvDe(rifa, numeros):string` en este task.

- [ ] **Step 1:** Implementar el botón "🗑 Eliminar rifa" (visible solo para el dueño).
  - Abre un modal con "Esto borra la rifa, sus N compradores y su foto. Escribe **<nombre>** para confirmar".
  - El botón de confirmar se habilita solo si el texto escrito coincide exactamente, sin importar mayúsculas ni espacios en los extremos.
  - Al confirmar, primero descarga `rifa-<id>-compradores.csv`, luego llama a `eliminarRifa(id)` y después lleva a `index.html`.
- [ ] **Step 2: Verificación con emulador.**
  - Como dueño se elimina una rifa con 5 números: se descarga el CSV con 5 filas y en el emulador no quedan la rifa, ni sus números, ni su foto.
  - Como creador el botón no aparece.
- [ ] **Step 3:** Commit: `Permite al dueño eliminar una rifa con confirmación y copia en CSV`.

---

### Task 10: Revisión final y puesta en producción

- [ ] **Step 1:** Correr `npm test` y `npm run test:reglas`. Deben dar PASS en todo.
- [ ] **Step 2:** Recorrido completo en el emulador como dueño, creador, administrador y otra cuenta, con los 5 puntos de Review Focus.
- [ ] **Step 3:** Escribir en `README.md` (corto): cómo correr las pruebas y el emulador, cómo publicar las reglas (`npx firebase deploy --only firestore:rules --project rifa-bigotes`) y que la app se publica copiando la carpeta (sin `node_modules`, `tests` ni `.superpowers`).
- [ ] **Step 4:** Commit: `Documenta cómo probar y publicar el generador de rifas`.
- [ ] **Step 5: Pasos de producción. Los hace el dueño, con su confirmación; el agente no los ejecuta.**
  1. Publicar las reglas.
  2. Publicar los archivos donde hoy está la página.
  3. Entrar como dueño e importar Bigotes.
  4. Agregar los primeros creadores.
