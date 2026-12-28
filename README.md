# Rutas de estudio

Plataforma local de estudio con lecciones, práctica, quizzes, proyectos y repaso espaciado. Sin cuentas, sin dependencias y sin internet (salvo los enlaces a recursos externos). Incluye tres cursos para empezar desde cero: **Ciberruta** (ciberseguridad) y **Ruta de inglés** (inglés para hispanohablantes), de 11 fases cada uno, y **Seguridad de Apps** (seguridad de aplicaciones web), de 6 niveles.

La plataforma aloja varios cursos independientes (cada uno con su propio progreso, ajustes y copia de seguridad): se eligen en la pantalla de inicio, «Rutas de estudio», y se vuelve a ella con el enlace «Cursos».

## A qué apunta

A que una persona hispanohablante **sin conocimientos previos** pueda formarse en ciberseguridad hasta tener bases prácticas para buscar su primer puesto (por ejemplo, analista SOC o pruebas de penetración de nivel inicial), estudiando en su propio equipo, a su ritmo y sin pagar una plataforma. La Ruta de inglés lo complementa: gran parte de la documentación del sector está en inglés.

Los principios que guían el proyecto:

- **Aprender haciendo:** cada curso combina lecciones con práctica, quizzes, proyectos y repaso espaciado. En Ciberruta las prácticas se hacen en máquinas virtuales propias.
- **Ética y legalidad:** las técnicas ofensivas se practican solo en un laboratorio aislado o en sistemas con autorización.
- **Privacidad y sencillez:** sin cuentas, sin servidor y sin dependencias; el progreso no sale del equipo, salvo que actives la sincronización con tu propio GitHub.

## Alcance

**Incluye**

- **Ciberruta:** 11 fases, 43 módulos y 129 lecciones (unas 105 horas de lección según sus tiempos estimados), de la informática básica a redes, Linux, programación, fundamentos de seguridad, seguridad web, defensa (SOC), pruebas de penetración, Active Directory y nube, y empleo.
- Una infografía por cada módulo y lección de Ciberruta (172).
- **Ruta de inglés:** 11 fases, desde cero hasta un nivel intermedio (A1 a B1-B2 del MCER).
- **Seguridad de Apps:** 6 niveles, de cómo se construye una app web a revisar apps reales, vender el servicio y especializarse en apps con IA. De sus 129 lecciones (43 módulos), 53 se comparten con Ciberruta y 76 son nuevas. La app de prácticas está en [laboratorio/tareas](laboratorio/tareas/README.md).
- Una infografía por cada módulo y lección de Seguridad de Apps: 111 propias y, en los temas compartidos, las de Ciberruta.
- Quizzes por módulo y por fase, progreso y copia de seguridad por curso.

**No incluye**

- Cuentas ni seguimiento de varios alumnos.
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

## En el celular

La plataforma se puede instalar en el celular como una aplicación, con su icono, y funciona sin conexión. Para eso tiene que estar publicada en una dirección **https** (por ejemplo, GitHub Pages sirviendo la rama `main`).

- **Android (Chrome):** abre la dirección y pulsa «Instalar en este dispositivo».
- **iPhone o iPad (Safari):** pulsa Compartir y «Añadir a pantalla de inicio».

La primera vez descarga todo el contenido (unos 7 MB). Cuando se publica una versión nueva, se descarga al abrir la aplicación y se ve la siguiente vez que se abre.

El progreso del celular y el del equipo son independientes, salvo que los [sincronices](#sincronizar-dispositivos). Sin sincronizar, se puede llevar de uno a otro con «Exportar copia» e «Importar una copia», en los Ajustes de cada curso.

Si cambias cualquier archivo de la aplicación, ejecuta `npm run construir` antes de publicar: así el celular detecta la versión nueva. `npm test` avisa si falta.

## Sincronizar dispositivos

Opcional. En **Ajustes**, «Sincronizar dispositivos» guarda el progreso de todos los cursos en `progreso.json`, dentro de un repositorio **privado** de tu cuenta de GitHub. Se conecta una vez en cada dispositivo:

1. Crea un repositorio privado vacío, por ejemplo `progreso-estudio`.
2. Crea una clave (*fine-grained personal access token*) con acceso solo a ese repositorio y el permiso «Contents: Read and write». Cuando caduque habrá que crear otra.
3. Pega los dos datos en Ajustes y pulsa «Conectar».

- Sincroniza al abrir, al volver a la aplicación y unos segundos después de cada cambio. Sin conexión se sigue estudiando y se sube después.
- Une lo hecho en ambos lados. Si la misma nota cambió en los dos, conserva los dos textos.
- El tema y el cronómetro en marcha son de cada dispositivo.
- «Borrar todos mis datos» e importar una copia también se aplican en los demás dispositivos. Las versiones anteriores quedan en el historial del repositorio.
- La clave se guarda sin cifrar en el navegador de cada dispositivo y no se incluye en las copias. Si pierdes uno, revócala en GitHub.

## Cronómetro y ventana flotante

Al pulsar «Iniciar cronómetro» en una lección se abre una ventana flotante con el contenido de la lección, incluido el código y los pasos de la práctica. Se queda siempre encima de las demás ventanas, y se puede mover y cambiar de tamaño arrastrando sus bordes.

Muestra el reloj y permite pausar, copiar el código y marcar pasos; los pasos marcados se reflejan en la ventana principal.

Se cierra sola al guardar o descartar el tiempo. Si se cierra a mano o se recarga la página, el cronómetro sigue y se vuelve a abrir con «Ventana flotante», en la barra del cronómetro.

Necesita Edge o Chrome de escritorio (versión 116 o posterior). En otros navegadores el cronómetro funciona igual, sin ventana flotante.

El navegador solo permite abrirla tras un clic, por eso aparece al iniciar el cronómetro y no al cambiar de ventana.

## Dónde se guardan los datos

En el almacenamiento local (`localStorage`) de tu navegador. Cada curso usa su propia clave (`ciberruta.v1` para Ciberruta, `ingles.v1` para la Ruta de inglés y `appsec.v1` para Seguridad de Apps), así que sus progresos se guardan por separado (salvo los [temas compartidos](#temas-compartidos-entre-cursos), que se completan en todos). No salen de tu equipo, salvo que actives la [sincronización](#sincronizar-dispositivos).

- Cada navegador guarda lo suyo, y abrir con doble clic o por `http://127.0.0.1:4173` cuenta como dos sitios distintos.
- Borrar los datos de navegación también borra tu progreso. Mover la carpeta puede hacer que algunos navegadores no lo encuentren.

## Copia de seguridad

En **Ajustes**, «Exportar copia» descarga un archivo JSON. Para recuperarlo (o pasarlo a otro navegador), usa «Importar una copia»: reemplaza lo que haya, con confirmación previa.

## Cajas de Leitner

La vista **Cajas** muestra, fase por fase, en qué caja está cada tarjeta; un selector cambia de fase, y «Todas» reúne el curso entero. Hay cinco cajas que se repasan cada 1, 3, 7, 14 y 30 días. Las tarjetas de un módulo entran en la caja 1 al terminar su primera lección. Un acierto en **Repaso** sube la tarjeta de caja y un fallo la devuelve a la 1. Desde Cajas puedes repasar o practicar solo una fase, repasar solo un módulo o practicar solo una caja, sin mezclar temas; para repasarlo todo junto, usa «Repasar todo» en «Todas» o **Repaso**, en el menú. La práctica libre no cambia cajas ni fechas.

## Quizzes

Cada módulo tiene su quiz de 5 preguntas. Al final de cada fase hay otro de 10 que mezcla hasta 4 preguntas de fases anteriores ya empezadas. Se aprueba con el 80 %. Las preguntas salen de los quizzes de los módulos: no hay que escribirlas aparte.

## Temas compartidos entre cursos

Un módulo o una lección puede remitir a otro curso con `"igual": "cyber:f00-m2"` (o `"cyber:f00-m1-l3"`): su texto se escribe una sola vez, en el curso de origen.

- Completarlo en un curso lo completa en los demás, y desmarcarlo lo desmarca en todos.
- Los minutos de estudio cuentan solo donde se estudió.
- Un módulo compartido entero comparte también su quiz y sus tarjetas de repaso. Notas, pasos marcados, proyectos y ajustes son de cada curso.

Para añadir uno, en la fase del curso nuevo escribe solo `id` e `igual`, apuntando a un tema de otro curso. Un origen no puede ser a su vez `igual` ni estar en el mismo curso, y solo puede usarse una vez por curso; luego valida.

## Editar contenido y reconstruir

Necesitas Node.js.

1. Edita el contenido del curso: Ciberruta en `contenido/fase-NN.json` y `contenido/recursos.json` (formato en `docs/PLAN.md`); Ruta de inglés en `contenido/ingles/fase-NN.json` y `contenido/ingles/recursos.json` (formato en `docs/PLAN-INGLES.md`); Seguridad de Apps en `contenido/appsec/fase-NN.json` y `contenido/appsec/recursos.json` (formato en `docs/PLAN-APPSEC.md`). Los cursos se registran en `contenido/cursos.json`.
2. `npm run validar` comprueba el formato. Para un solo curso: `node scripts/validar.mjs appsec`.
3. `npm run construir` genera `js/datos.js` y `js/precarga.js`. Si hay errores no escribe nada.
4. Recarga la página.

## Infografías

Cada tema y subtema puede llevar una imagen en `img/<curso>/<id>.jpg`. Para generarlas con Antigravity (usa tu cuenta y necesita internet):

```powershell
node scripts/generar-imagenes.mjs --curso appsec
```

Las que no tengan `.jpg` se pueden dibujar en SVG a partir de fichas de texto en `infografias/<curso>/*.json`, sin cuota de imágenes:

```powershell
node scripts/dibujar-infografias.mjs
```

Los temas compartidos usan la imagen de su curso de origen. Sin `--curso`, se generan las de Ciberruta.

Si existen las dos, la plataforma usa el `.jpg`. El script de Antigravity salta las que ya tienen `.jpg`, así que si se agota la cuota se puede repetir más tarde. Para rehacer una, bórrala. Después ejecuta `npm run construir`. Las genera una IA: revisa que el texto y los datos coincidan con la lección.

No cambies los ids de lecciones o módulos existentes: tu progreso depende de ellos.

## Desarrollo

- `npm test` ejecuta las pruebas de la lógica.
- `node scripts/servir.mjs` sirve la aplicación en `http://127.0.0.1:4173` (solo en tu equipo).

## Licencia

[MIT](LICENSE).
