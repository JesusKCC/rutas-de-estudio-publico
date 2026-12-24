# Arquitectura multicurso (spec para adaptar la plataforma)

La plataforma pasa de un solo curso a **varios cursos independientes** en la misma app.
Hoy existe Ciberruta; se añade "Ruta de inglés". Deben poder estudiarse por separado, con
**progreso guardado aparte** por curso. No se puede romper Ciberruta ni perder su progreso.

## Datos (ya hechos por Opus — no tocar los scripts)
- `scripts/validar.mjs` y `scripts/construir.mjs` ya son multicurso y leen `contenido/cursos.json`.
- `node scripts/construir.mjs` genera `js/datos.js` con:
  ```js
  window.CURSOS = [
    { id, titulo, subtitulo, descripcion, icono, clave, fases:[…], recursos:{…} },
    …
  ];
  ```
  (Ya **no** existe `window.PLAN`.) Cada curso trae sus `fases` y sus `recursos`.
- `clave` es la clave de localStorage de ese curso. **cyber usa `ciberruta.v1`** (no cambiar:
  conserva el progreso existente); inglés usa `ingles.v1`.
- Los ids internos (`fNN-mK-lJ`) se repiten entre cursos; no colisionan porque cada curso
  guarda su estado bajo su propia clave.

## Qué cambiar en la app (js/app.js, js/vistas.js, index.html, css/app.css, tests/)

### 1. Curso activo y almacenamiento por curso
- Deriva el curso activo de la ruta (ver router). `A.plan` pasa a ser el objeto del curso activo
  (con `.fases` y `.recursos`), y `A.curso` su metadato. `CLAVE`/`CLAVE_DANADA` salen de
  `curso.clave`. Al cambiar de curso se recargan `A.lista`, `A.porId`, `A.ids` y el estado.
- `estadoInicial`, `limpiarEstado`, `idsDelPlan`, etc. de `logica.js` ya son agnósticos: pásales
  las fases del curso activo. No hace falta cambiar `logica.js` (si acaso, mínimos).
- Export/import y "borrar todo" y recuperación de datos dañados siguen igual, pero **sobre la
  clave del curso activo**. Nombre de exportación: `<cursoId>-<fecha>.json`.
- El `storage` listener y el aviso de datos dañados usan la clave del curso activo.

### 2. Router con segmento de curso
Hash: `#/<curso>/<vista>/<arg>?<consulta>`.
- `#/` → **pantalla de inicio** (selector de cursos, vista nueva `inicio`).
- `#/<curso>` → Hoy de ese curso. `#/<curso>/ruta`, `/ruta/<faseId>`, `/leccion/<id>`,
  `/quiz/<modId>`, `/proyecto/<faseId>`, `/repaso`, `/progreso`, `/buscar`, `/ajustes`.
- Curso o vista desconocidos → `noencontrada`. Si el curso no existe, ofrecer volver a `#/`.
- **Todos** los `href` de las vistas deben incluir el curso: `#/${curso}/leccion/${id}`, etc.
  (hay muchos en vistas.js: ruta, lección, quiz, proyecto, repaso, progreso, buscar, lateral, crono).

### 3. Pantalla de inicio (selector de cursos) — vista `inicio`
- Título de la plataforma: **"Rutas de estudio"**. Una tarjeta por curso con: `icono`
  (texto/emoji o un símbolo; mapea "escudo"/"charla" a un emoji o SVG inline), `titulo`,
  `subtitulo`, `descripcion`, el progreso de ESE curso (p. ej. "0 de 129 lecciones" leyendo su
  propia clave con `limpiarEstado(…, idsDeEseCurso)`), y un enlace "Entrar" → `#/<curso>`.
- Accesible, responsive (una columna en móvil), coherente con el estilo actual.

### 4. Menú superior dependiente del curso
- Dentro de un curso, el menú muestra Hoy/Ruta/Repaso/Progreso/Buscar/Ajustes con hrefs
  `#/<curso>/…`, marca `aria-current="page"` el activo, y añade un enlace **"Cursos"** (o el
  logo) que vuelve a `#/`. Muestra en algún sitio el nombre del curso activo.
- En `#/` (inicio) el menú de curso no aplica: muestra solo la marca "Rutas de estudio".
- Como el menú ahora cambia con el curso, conviene que lo **pinte app.js** (hoy es estático en
  index.html). Mantén el enlace "Saltar al contenido" y la accesibilidad.
- `document.title`: en un curso `"<h1> · <titulo del curso>"`; en inicio `"Rutas de estudio"`.

### 5. Bloque nuevo `ejemplos` (en la función `bloque()` de vistas.js)
- Forma: `{"t":"ejemplos","x":[{"en":"I am a student.","es":"Soy estudiante."}, …]}`.
- Renderiza una lista donde el **inglés destaca** (más peso/tamaño) y la **traducción al
  español** va secundaria debajo o al lado (atenuada). Accesible y legible en móvil. Añade CSS.
- La búsqueda (`buscar()` en vistas.js) debe indexar el texto `en` + `es` de estos bloques
  (hoy aplana `b.x, b.cab, b.filas`; añade el caso `ejemplos`).

### 6. Tests y compatibilidad
- Mantén `node --test` en verde. Actualiza la prueba de humo con DOM simulado para que
  recorra **todos los cursos** de `window.CURSOS` (no `window.PLAN`) y pinte lecciones, quiz,
  proyecto y el bloque `ejemplos`.
- Debe seguir funcionando con `file://` (doble clic en index.html): scripts clásicos, sin
  `fetch`/módulos/`import`. Respeta la CSP actual.
- Prueba a 360 px de ancho (menú en una fila, tablas y ejemplos sin desbordes) y en tema claro y
  oscuro. El tema vive en el `config` de cada curso (como ahora).

### 7. Detalles a conservar
- Cronómetro, Leitner (repaso), plan semanal, fechas, racha, notas, búsqueda, atajos de teclado
  del repaso, sincronización entre pestañas, y todos los textos y accesibilidad actuales.
- `README.md`: añade una línea sobre que la plataforma ya aloja varios cursos y cómo se eligen.
