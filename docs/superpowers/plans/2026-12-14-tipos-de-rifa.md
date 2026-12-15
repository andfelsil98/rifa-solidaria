# Tipo de rifa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La rifa tiene un tipo (vehículos, electrodomésticos, belleza, dinero, licores, mascotas, causa solidaria u otro) y el flyer usa los dibujos de ese tipo.

**Architecture:** Un módulo puro `js/tipos.js` con los 8 tipos y los trazos SVG de sus dibujos (probado en Node). `js/flyer.js` dibuja con `Path2D` el dibujo que toca en cada lugar donde hoy van huellas y corazones; huella y corazón siguen con `paw`/`heart`. El formulario de `editar.html` agrega el campo, como los temas.

**Tech Stack:** HTML/CSS/JS sin compilar, módulos ES, Canvas 2D, `node --test`.

**Spec:** docs/superpowers/specs/2026-12-14-tipos-de-rifa-design.md

## Global Constraints
- Sin paso de compilación ni dependencias nuevas de producción.
- Ids de tipo exactos: `vehiculos`, `electro`, `belleza`, `dinero`, `licores`, `mascotas`, `solidaria`, `otro`. Sin tipo o desconocido = `otro`.
- Los trazos son los de la muestra aprobada `.superpowers/brainstorm/39230-1797303407/content/tipos-de-rifa.html` (viewBox 0 0 100 100, `fill-rule` evenodd).
- El flyer de Bigotes (tipo `mascotas`) queda igual píxel por píxel.
- Textos de la interfaz en español, como el resto de la app.

## Review Focus
1. Rifas existentes sin `tipo`: deben verse como Otro premio, y editarlas no debe fallar.
2. Bigotes importada con el código nuevo: flyer idéntico al de antes (mismos píxeles).
3. Temas con acento personalizado: los dibujos toman el color del tema, no un color fijo.
4. Estilo portada y polaroid sin foto: el dibujo de la foto vacía es el del tipo y cabe en el recuadro.
5. Un `tipo` desconocido guardado en la base (otra versión, error manual): la página no se rompe.

---

### Task 1: Módulo de tipos

**Files:** Create `js/tipos.js`; Test `tests/tipos.test.mjs`

**Interfaces:**
- Produces: `TIPOS: {id,nombre,principal,detalle,vendido,pie?}[]` (los últimos son nombres de dibujo);
  `ICONOS: {[nombre]: {d?:string, texto?:{t,x,y,size}, svg?:string}}`; `tipo(id) → TIPOS[i]` (desconocido → `otro`);
  `iconoSvg(nombre) → string` (contenido interno de un `<svg viewBox="0 0 100 100">`).

- [ ] Step 1: pruebas que fallan: los 8 ids exactos en orden; `tipo()`, `tipo('x')` → `otro`; cada tipo tiene nombre y sus dibujos existen en ICONOS; mascotas = huella/corazón/corazón; solidaria vendido = corazón; los demás vendido = chulito; licores pie = burbujas; `iconoSvg('carro')` contiene el trazo; `iconoSvg('billete')` contiene `$`.
- [ ] Step 2: `npm test` → FAIL (no existe el módulo).
- [ ] Step 3: implementar con los trazos de la muestra.
- [ ] Step 4: `npm test` → PASS.
- [ ] Step 5: commit.

### Task 2: El flyer usa el tipo

**Files:** Modify `js/flyer.js`, `js/bigotes.js` (`tipo:'mascotas'`), `tests/manual/flyer.html` (un caso por tipo)

**Interfaces:** Consumes `tipo`, `ICONOS` de Task 1.

- [ ] Step 1: antes de tocar el flyer, guardar en el navegador la imagen del flyer de Bigotes (círculo, polaroid y portada, con y sin foto) con el código actual.
- [ ] Step 2: verificación que falla: el flyer de una rifa `vehiculos` es idéntico al de `mascotas` (hoy el tipo se ignora).
- [ ] Step 3: `icono(nombre,x,y,s,color,deg)`: `huella`→`paw`, `corazon`→`heart`, otros → `Path2D(d)` escalado a `s*1.3` centrado, relleno evenodd, y `texto` si lo tiene. Reemplazar huellas (valor, abajo a la derecha, foto vacía) por `principal`, corazones por `detalle` (pie: `pie||detalle`) y el de vendidos por `vendido`.
- [ ] Step 4: verificar: Bigotes `mascotas` idéntico píxel por píxel a lo guardado en Step 1; `vehiculos` distinto; banco de pruebas sin errores y revisado a ojo.
- [ ] Step 5: commit.

### Task 3: Tipo de rifa en el formulario

**Files:** Modify `editar.html`, `js/editar.js`

- [ ] Step 1: verificación que falla: en `editar.html` no hay `input[name="tipo"]`.
- [ ] Step 2: fieldset **Tipo de rifa** con las 8 opciones (dibujo con `iconoSvg` + nombre), como los temas; `leer()` incluye `tipo`; `llenar()` marca `r.tipo||'otro'`; rifa nueva = `otro`; la vista previa cambia al elegir.
- [ ] Step 3: verificar en el navegador con el emulador: crear una rifa de Licores la guarda con `tipo:'licores'` y su flyer lleva botella; editar una rifa sin tipo muestra Otro premio y guarda.
- [ ] Step 4: `npm test` y `npm run test:reglas` en verde; commit.
