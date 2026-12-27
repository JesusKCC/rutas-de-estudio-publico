# Seguridad de Apps: plan y contrato de contenido

Tercer curso de la plataforma. Lleva de cero a experto en seguridad de **aplicaciones web**, con una meta intermedia: poder vender revisiones de seguridad al terminar el nivel 3.
Parte del plan original «Plan de estudios: seguridad de apps, de cero a experto» (25 dic 2026), revisado con Antigravity y con los datos comprobados en sus fuentes el 26 dic 2026.

- Contenido: `contenido/appsec/fase-NN.json` (00 a 05; la fase N es el nivel N). Recursos: `contenido/appsec/recursos.json`.
- Progreso en la clave `appsec.v1`. Validación: `node scripts/validar.mjs appsec [fases]`.
- El formato y las reglas de `docs/PLAN.md` se aplican igual, salvo lo que se indica aquí.

## Qué cambia respecto al plan original

| Cambio | Motivo |
| --- | --- |
| Plazo hasta vender: de 18 a 21-24 meses con 1 hora diaria | El nivel 1 desde cero y las tres revisiones reales del nivel 3 no caben en las horas previstas |
| El método de revisión abre el nivel 3 | No se prueba nada antes de fijar autorización, alcance y lista de revisión |
| Docker pasa al nivel 1 | Hace falta para la app propia y para Strix, que lo exige |
| Se añade Node.js y npm | El original pedía `npm audit`, Supabase y Firebase sin enseñar ese ecosistema |
| La cadena de suministro tiene lección propia | Es la categoría A03 del OWASP Top 10:2025 |
| Las apps con IA pasan de un tema a dos módulos: LLM con RAG, y agentes | OWASP tiene ahora dos listas: LLM Top 10 (edición 2026) y aplicaciones agénticas (2026) |
| Se fijan versiones: ASVS 5.0 y WSTG 4.2 | Son las estables; WSTG 5.0 está en desarrollo |
| Se añaden custodia de evidencias y comprobación posterior (re-test) | Son parte del servicio que se vende |
| Regla para herramientas con IA | Strix envía contexto al proveedor del modelo: nunca con código de clientes sin su permiso escrito |
| Pruebas de salida medibles | Sustituyen a criterios difíciles de comprobar |

## Niveles, plazos y prueba de salida

Estimaciones con unas 28 horas útiles al mes. Se avanza al aprobar la prueba, no por calendario. Las horas incluyen práctica externa, así que superan la duración de las lecciones.

| Nivel | Horas | Meses | Prueba de salida |
| --- | --- | --- | --- |
| 0. Equipo, redes y terminal | 75-90 | 3 | Diagnosticas tres fallos provocados (DNS, puerto cerrado, firewall); encuentras un acceso en los registros; rehaces el laboratorio con tu propia guía |
| 1. Cómo se construye una app web | 180-210 | 6-7 | App con inicio de sesión, dos roles y dos tablas relacionadas; explicas seis peticiones en las herramientas del navegador |
| 2. Cómo se rompe una app web | 160-180 | 6 | 40 laboratorios Apprentice sin ver soluciones; hallas 8 de 10 fallas en una app de práctica; corriges tu app con pruebas que lo demuestren |
| 3. Revisar apps reales y vender | 180-210 | 6-8 | Tres informes de apps autorizadas validados por un profesional, sin falsos positivos; un re-test cerrado; alguien no técnico resume los riesgos |
| 4. Especialista en apps y apps con IA | 300-360 | 10-12 | Selección de laboratorios Practitioner y examen de práctica de BSCP; tres fallos de lógica o autorización hallados leyendo código; tres artículos |
| 5. Experto | 800 o más | 30 o más | Hallazgos aceptados en programas reales; una regla o herramienta pública; te consultan otros profesionales |

**Ritmo:** de lunes a viernes, 20 minutos de teoría y 40 de práctica; sábado, laboratorio; domingo, repaso. En semanas de exámenes, 20 minutos al día.
**Regla de IA:** en los niveles 0 a 2 la IA solo explica y da pistas; no resuelve ejercicios.
**Con Ciberruta:** no lleves los dos cursos en paralelo con la misma hora diaria. Lo que ya terminaste allí aparece terminado aquí.

## Certificaciones (opcionales, una a la vez)

| Certificación | Cuándo | Datos comprobados |
| --- | --- | --- |
| eJPT (INE) | Nivel 3, si te interesa el pentest general | Poco centrada en web. Confirma el precio en INE |
| BSCP (PortSwigger) | Nivel 4 | Examen de 4 horas; vale 5 años; exige una suscripción activa de Burp Suite Professional. Examen de práctica de 2 horas con repeticiones gratuitas |
| OSWE (OffSec) | Nivel 5 | Curso y examen: US$1,749 con 90 días de acceso; Learn One incluye dos intentos. Examen de 48 horas. No caduca |

## Temas compartidos con otros cursos

Una lección o un módulo entero puede remitir a otro curso con `igual`. No se copia el texto: `cargar()` lo resuelve al validar y construir.

```json
{ "id": "f00-m2", "igual": "cyber:f00-m2" }
{ "id": "f00-m1-l2", "igual": "cyber:f00-m1-l3" }
```

- **Regla:** un tema compartido terminado en un curso está terminado en todos. Al desmarcarlo, se desmarca en todos.
- Los minutos de estudio solo cuentan en el curso donde se estudió.
- En un módulo compartido entero también se comparten el quiz y las tarjetas de repaso.
- Notas, pasos marcados, proyectos y ajustes siguen siendo de cada curso.
- Al crear un tema nuevo, busca antes si ya existe en otro curso y enlázalo.
- La Ruta de inglés no tiene temas en común con los otros dos.

## Temario

Módulos por fase: [7, 7, 7, 8, 9, 5]. 43 módulos y 129 lecciones.
`[C …]` = compartida con Ciberruta (usa `igual`). `[N]` = nueva. Títulos obligatorios.

### f00 Equipo, redes y terminal
- m1 Punto de partida: [N] Qué es la seguridad de aplicaciones y cómo usar esta ruta / [C f00-m1-l3] / [C f00-m3-l1]
- m2 [C f00-m2] Tu laboratorio (módulo entero)
- m3 [C f03-m1] Moverse por la terminal (módulo entero)
- m4 Permisos, procesos y registros: [C f03-m2-l2] / [C f03-m3-l3] / [C f03-m4-l3]
- m5 [C f02-m2] Protocolos esenciales (módulo entero)
- m6 Direcciones, firewall y diagnóstico: [C f02-m1-l2] / [C f02-m3-l2] / [C f02-m4-l1]
- m7 Git: [N] Confirmar cambios y leer el historial / [N] Ramas, remotos y pull requests / [C f04-m4-l3]
- Proyecto: laboratorio de dos máquinas en red, reproducible con tu propia guía en Git

### f01 Cómo se construye una app web
- m1 HTTP y el navegador: [C f06-m1-l1] / [C f06-m1-l2] / [N] Las herramientas de desarrollo del navegador
- m2 HTML y JavaScript: [N] HTML y formularios / [N] JavaScript esencial / [N] DOM, eventos y llamadas a una API con fetch
- m3 [C f04-m2] Python básico (módulo entero)
- m4 APIs y servidor: [C f04-m3-l2] / [N] Un servidor con Flask y una API REST / [N] Node.js, npm y apps de una sola página
- m5 Bases de datos: [C f01-m3-l3] / [N] Relaciones, claves y JOIN / [N] Permisos, transacciones y conexión desde la app
- m6 Autenticación: [C f05-m3-l1] / [C f05-m2-l2] / [N] Sesiones, JWT y roles
- m7 Tu app completa: [N] Estructura, entorno y configuración / [N] Inicio de sesión con dos roles y pruebas / [C f09-m3-l1]
- Proyecto: gestor de tareas en Flask y SQLite con registro, inicio de sesión, roles usuario y administrador, y API

### f02 Cómo se rompe una app web
- m1 Método y proxy: [N] El OWASP Top 10:2025 como mapa / [C f06-m1-l3] / [N] Juice Shop, ZAP y tu cuaderno de hallazgos
- m2 [C f06-m2] Fallos de inyección (módulo entero)
- m3 Control de acceso: [C f05-m3-l2] / [C f06-m3-l1] / [C f06-m3-l2]
- m4 Identidad y sesiones: [C f05-m3-l3] / [N] Fallos de inicio de sesión y recuperación / [N] Fallos de sesión y JWT
- m5 Configuración, criptografía y suministro: [C f06-m3-l3] / [N] Fallos criptográficos / [N] Cadena de suministro e integridad
- m6 Diseño, registros y errores: [N] Diseño inseguro / [C f07-m1-l1] / [N] Condiciones excepcionales mal gestionadas
- m7 [C f06-m4] Construir seguro (módulo entero)
- Proyecto: auditar y corregir tu app del nivel 1, con pruebas que demuestren cada corrección

### f03 Revisar apps reales y vender
- m1 Método de revisión: [C f08-m1-l1] / [N] Lista de revisión con ASVS 5.0 y WSTG 4.2 / [N] Mapear la app y revisar en caja gris
- m2 Secretos y dependencias: [N] Secretos en el código y en el historial / [N] Dependencias, SBOM y auditoría / [C f08-m2-l1]
- m3 Seguridad de APIs: [N] Autorización por objeto y por función / [N] Exposición de datos y asignación masiva / [N] Límites de uso y GraphQL
- m4 Supabase y Firebase: [N] Backend como servicio y claves públicas / [N] Seguridad por filas (RLS) en Supabase / [N] Reglas de Firebase y cómo probarlas
- m5 Configuración en producción: [N] HTTPS, TLS y HSTS / [N] CORS bien configurado / [N] Cookies, caché y archivos expuestos
- m6 Herramientas: [N] Análisis estático con Semgrep / [N] Agentes de IA para pruebas: Strix, aislamiento y confidencialidad / [N] Validar hallazgos y descartar falsos positivos
- m7 [C f08-m4] Comunicar (módulo entero)
- m8 Vender el servicio: [N] Definir el servicio y su precio / [N] Propuesta, custodia de evidencias y re-test / [N] Primeros clientes y revisión por un profesional
- Proyecto: tres revisiones autorizadas en caja gris, con informe y un re-test

### f04 Especialista en apps y apps con IA
- m1 Fallos del lado del servidor: [N] SSRF a fondo / [N] XXE: entidades externas en XML / [N] Deserialización insegura
- m2 Navegador, identidad y protocolo: [N] DOM, postMessage y contaminación de prototipos / [N] OAuth y OpenID Connect / [N] Caché web y desincronización de peticiones
- m3 Lógica, archivos y plantillas: [N] Lógica de negocio y condiciones de carrera / [N] Rutas y subida de archivos / [N] Inyección de plantillas y NoSQL
- m4 Revisión de código: [N] Fuentes, sumideros y flujo de datos / [N] Revisar la autorización en el código / [N] Revisar un cambio (pull request)
- m5 Modelado de amenazas: [C f05-m1-l2] / [N] Diagramas de flujo de datos y STRIDE / [N] Casos de abuso y requisitos verificables
- m6 [C f05-m5] Seguridad de la inteligencia artificial (módulo entero)
- m7 Apps con LLM y RAG: [N] El OWASP Top 10 para LLM (2026) en una app real / [N] Inyección de instrucciones y salida insegura / [N] RAG: permisos, embeddings y fuga de datos
- m8 Agentes de IA: [N] Agentes, herramientas y MCP: permisos mínimos / [N] Ejecución de código, memoria y aislamiento / [N] Probar y proteger una app con agentes
- m9 Nube y despliegue: [C f09-m2-l2] / [N] Contenedores e infraestructura como código / [C f09-m3-l2]
- Proyecto: revisión completa de una app con LLM: modelo de amenazas, código, pruebas y artículo

### f05 Experto
- m1 Caja blanca: [N] Orientarse en un código grande / [N] Encadenar fallas / [N] Pruebas de concepto mínimas y seguras
- m2 Automatización: [N] Reglas propias de Semgrep / [N] Consultas de flujo de datos con CodeQL / [N] Fuzzing y herramientas propias
- m3 Investigación: [N] Programas de recompensas y sus reglas / [N] Buscar variantes a partir de un CVE / [N] Divulgación responsable
- m4 Especialidad: [N] Elegir un nicho / [N] Tu laboratorio de investigación / [N] Contribuir a código abierto
- m5 Reconocimiento: [C f10-m2-l2] / [N] Charlas, mentoría y reputación / [N] Asesorar equipos y elegir certificaciones avanzadas
- Proyecto: investigación propia en código abierto con una regla de detección publicada

## Reglas para redactar

- Todo lo de «Voz y calidad» y «Reglas» de `docs/PLAN.md`: español neutro, tuteo, siglas explicadas, sin URLs en el texto (sí `127.0.0.1`, `localhost`, `*.example.com`, `*.lab`), recursos solo por id.
- Cada lección nueva: de 8 a 14 bloques, de 350 a 650 palabras, con un ejemplo concreto (código, petición o tabla) y su explicación. Objetivo con la forma «Al terminar podrás …».
- El quiz (5 preguntas) y las tarjetas (6) de un módulo mixto cubren sus tres lecciones, también las compartidas: léelas antes en `contenido/fase-NN.json`.
- Varía la posición de `c` y no hagas de la correcta la opción más larga.
- Muestra juntos el código vulnerable y el corregido. Cada técnica ofensiva lleva causa, detección y corrección, y se practica en la app propia, DVWA, Juice Shop o Web Security Academy. Nada de cargas listas para usar contra terceros, malware ni evasión.
- El código debe funcionar tal cual: Python 3.12 con Flask y SQLite (`sqlite3`), JavaScript moderno, Node.js 22. La app del curso se llama `tareas` y corre en `127.0.0.1:5000`, en la VM `ubuntu` o `kali`.
- No inventes opciones de comandos, versiones, precios ni cifras. Si dudas, omítelo.
- Consejos comerciales y legales: orientativos, sin asegurar ingresos; recomienda consultar a un profesional en contratos.

## Reparto

| Quién | Qué |
| --- | --- |
| Opus | Plan, contrato, orquestación y validación |
| Antigravity | Mejora del plan; niveles 2 y 4 |
| Sonnet | Niveles 3 y 5; aplicación, sincronización entre cursos y pruebas |
| Haiku | Niveles 0 y 1 |
