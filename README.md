# Rutas de estudio

Plataforma local de estudio con lecciones, práctica, quizzes, proyectos y repaso espaciado. Sin cuentas, sin dependencias y sin internet (salvo los enlaces a recursos externos). Incluye dos cursos para empezar desde cero: **Ciberruta** (ciberseguridad) y **Ruta de inglés** (inglés para hispanohablantes), de 11 fases cada uno.

La plataforma aloja varios cursos independientes (cada uno con su propio progreso, ajustes y copia de seguridad): se eligen en la pantalla de inicio, «Rutas de estudio», y se vuelve a ella con el enlace «Cursos».

## A qué apunta

A que una persona hispanohablante **sin conocimientos previos** pueda formarse en ciberseguridad hasta tener bases prácticas para buscar su primer puesto (por ejemplo, analista SOC o pruebas de penetración de nivel inicial), estudiando en su propio equipo, a su ritmo y sin pagar una plataforma. La Ruta de inglés lo complementa: gran parte de la documentación del sector está en inglés.

Los principios que guían el proyecto:

- **Aprender haciendo:** cada curso combina lecciones con práctica, quizzes, proyectos y repaso espaciado. En Ciberruta las prácticas se hacen en máquinas virtuales propias.
- **Ética y legalidad:** las técnicas ofensivas se practican solo en un laboratorio aislado o en sistemas con autorización.
- **Privacidad y sencillez:** sin cuentas, sin servidor y sin dependencias; el progreso no sale del equipo.

## Alcance

**Incluye**

- **Ciberruta:** 11 fases, 43 módulos y 129 lecciones (unas 105 horas de lección según sus tiempos estimados), de la informática básica a redes, Linux, programación, fundamentos de seguridad, seguridad web, defensa (SOC), pruebas de penetración, Active Directory y nube, y empleo.
- Una infografía por cada módulo y lección de Ciberruta (172).
- **Ruta de inglés:** 11 fases, desde cero hasta un nivel intermedio (A1 a B1-B2 del MCER).
- Quizzes por módulo y por fase, progreso y copia de seguridad por curso.

**No incluye**

- Cuentas, sincronización entre equipos ni seguimiento de varios alumnos.
- Certificaciones oficiales ni garantía de empleo.
- Laboratorios alojados: las máquinas virtuales las monta cada persona.
- Infografías en la Ruta de inglés.

**Estado y límites**

- El contenido y las imágenes se elaboraron con ayuda de IA. Las revisiones ([evaluación académica](docs/EVALUACION-CIBERRUTA.md)) no sustituyen la de un docente.
- Las prácticas corregidas no se han ejecutado todavía en las máquinas virtuales.

## Abrir

Haz doble clic en `index.html`. Si ves «Falta generar el contenido», ejecuta `node scripts/construir.mjs`.

## Acceso en el escritorio (Windows)

Haz doble clic en «Ciberruta», en el escritorio. Se abre en una ventana propia y guarda el progreso en la carpeta `perfil-estudio` de este proyecto, así que borrar los datos de tu navegador de siempre no lo afecta. **No borres esa carpeta.** Si mueves el proyecto, vuelve a crear el acceso:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\crear-acceso.ps1
```

## Cronómetro y ventana flotante

Al pulsar «Iniciar cronómetro» en una lección se abre una ventana flotante con el contenido de la lección, incluido el código y los pasos de la práctica. Se queda siempre encima de las demás ventanas, y se puede mover y cambiar de tamaño arrastrando sus bordes.

Muestra el reloj y permite pausar, copiar el código y marcar pasos; los pasos marcados se reflejan en la ventana principal.

Se cierra sola al guardar o descartar el tiempo. Si se cierra a mano o se recarga la página, el cronómetro sigue y se vuelve a abrir con «Ventana flotante», en la barra del cronómetro.

Necesita Edge o Chrome de escritorio (versión 116 o posterior). En otros navegadores el cronómetro funciona igual, sin ventana flotante.

El navegador solo permite abrirla tras un clic, por eso aparece al iniciar el cronómetro y no al cambiar de ventana.

## Dónde se guardan los datos

En el almacenamiento local (`localStorage`) de tu navegador. Cada curso usa su propia clave (`ciberruta.v1` para Ciberruta, `ingles.v1` para la Ruta de inglés), así que sus progresos son independientes. No salen de tu equipo.

- Cada navegador guarda lo suyo, y abrir con doble clic o por `http://127.0.0.1:4173` cuenta como dos sitios distintos.
- Borrar los datos de navegación también borra tu progreso. Mover la carpeta puede hacer que algunos navegadores no lo encuentren.

## Copia de seguridad

En **Ajustes**, «Exportar copia» descarga un archivo JSON. Para recuperarlo (o pasarlo a otro navegador), usa «Importar una copia»: reemplaza lo que haya, con confirmación previa.

## Quizzes

Cada módulo tiene su quiz de 5 preguntas. Al final de cada fase hay otro de 10 que mezcla hasta 4 preguntas de fases anteriores ya empezadas. Se aprueba con el 80 %. Las preguntas salen de los quizzes de los módulos: no hay que escribirlas aparte.

## Editar contenido y reconstruir

Necesitas Node.js.

1. Edita el contenido del curso: Ciberruta en `contenido/fase-NN.json` y `contenido/recursos.json` (formato en `docs/PLAN.md`); Ruta de inglés en `contenido/ingles/fase-NN.json` y `contenido/ingles/recursos.json` (formato en `docs/PLAN-INGLES.md`). Los cursos se registran en `contenido/cursos.json`.
2. `npm run validar` comprueba el formato.
3. `npm run construir` genera `js/datos.js`. Si hay errores no escribe nada.
4. Recarga la página.

## Infografías

Cada tema y subtema puede llevar una imagen en `img/<curso>/<id>.jpg`. Para generarlas con Antigravity (usa tu cuenta y necesita internet):

```powershell
node scripts/generar-imagenes.mjs
```

Las que no tengan `.jpg` se pueden dibujar en SVG a partir de fichas de texto en `infografias/cyber/*.json`, sin cuota de imágenes:

```powershell
node scripts/dibujar-infografias.mjs
```

Si existen las dos, la plataforma usa el `.jpg`. El script de Antigravity salta las que ya tienen `.jpg`, así que si se agota la cuota se puede repetir más tarde. Para rehacer una, bórrala. Después ejecuta `npm run construir`. Las genera una IA: revisa que el texto y los datos coincidan con la lección.

No cambies los ids de lecciones o módulos existentes: tu progreso depende de ellos.

## Desarrollo

- `npm test` ejecuta las pruebas de la lógica.
- `node scripts/servir.mjs` sirve la aplicación en `http://127.0.0.1:4173` (solo en tu equipo).

## Licencia

[MIT](LICENSE).
