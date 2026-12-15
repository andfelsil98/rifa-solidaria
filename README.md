# Generador de rifas

Página para crear y manejar rifas de 100 números (00–99, con las dos últimas cifras de una lotería). Por cada número registra quién lo compró, quién ya pagó y quién debe, y genera el flyer al día para mandarlo por WhatsApp.

- `index.html`: el panel **Mis rifas**. Es la entrada con Google, la lista de rifas, el botón para crear una, la lista de creadores (solo el dueño) y la importación de la rifa de Bigotes.
- `rifa.html?id=…`: la página de una rifa, con la cuadrícula, los compradores, los pagos y abonos, el buscador, las cuentas, el informe en Excel y el flyer.
- `editar.html` y `editar.html?id=…`: crear y editar una rifa, con la vista previa del flyer.

Todo es HTML y JavaScript, sin compilar. Los datos viven en Firebase (proyecto `rifa-bigotes`). Quién ve y cambia qué lo deciden las reglas de `firestore.rules`.

## Roles

- **Dueño** (`andfelsil98@gmail.com`): ve todas las rifas, maneja la lista de creadores y es el único que elimina rifas.
- **Creador:** un correo de la lista de creadores. Crea rifas y edita las suyas. Si sale de la lista, conserva sus rifas.
- **Administrador:** lo agrega el creador en una rifa. Solo registra compradores y pagos.

El precio de una rifa queda fijo desde el primer número vendido.

## Probar en este equipo

Hace falta Node 22 y Java 21 (`brew install openjdk@21`). Una sola vez, instala las herramientas de prueba:

```bash
npm install
```

- **Pruebas de la lógica** (pagos, temas, utilidades): `npm test`
- **Pruebas de las reglas de seguridad** contra el emulador: `npm run test:reglas`
- **Probar la app con datos de mentira:**
  1. Arranca el emulador con `npm run emulador`.
  2. En otra terminal, sirve la carpeta con `python3 -m http.server 5500`.
  3. Abre `http://localhost:5500/index.html?emulador`.

  Con `?emulador`, la página usa el emulador y nunca toca los datos reales.
- **Banco de pruebas del flyer:** abre `http://localhost:5500/tests/manual/flyer.html`. Muestra todos los estilos y temas, con textos extremos.

## Publicar

Hazlo todo seguido, en este orden. Entre el paso 1 y el paso 3 la rifa de Bigotes no deja registrar números nuevos: las reglas nuevas piden la ficha de la rifa, y esa ficha se crea al importarla. Lo que ya está guardado no se pierde, y tú, como dueño, sí puedes seguir cambiando pagos.

1. **Reglas de seguridad.** Publícalas antes que la página, porque la página nueva las necesita:
   ```bash
   npx firebase login
   npx firebase deploy --only firestore:rules --project rifa-bigotes
   ```
2. **Página.** Sube la carpeta a donde se publica hoy, sin `node_modules/`, `tests/`, `docs/` ni `.superpowers/`. Hazlo apenas termine el paso 1: la página vieja no funciona con las reglas nuevas.
3. **Importar Bigotes.** Entra como dueño en `index.html` y usa **Importar la rifa de Bigotes**. Sus compradores y pagos ya están guardados; esto crea su ficha, la bloquea y le pone su foto. Si se corta a la mitad, el panel muestra **Terminar de importar Bigotes** y hace solo lo que falta.
4. **Creadores.** Agrégalos en la sección **Creadores**, después de importar Bigotes.
5. **Foto desde un celular.** Crea una rifa de prueba subiendo la foto desde un iPhone de verdad y luego elimínala.
