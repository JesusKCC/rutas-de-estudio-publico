# Plataforma de estudio de ciberseguridad: plan y contrato

Aplicación web local, en español, para una sola persona que empieza **sin conocimientos previos**.
Se abre con doble clic en `index.html` (protocolo `file://`), sin servidor, sin cuentas, sin dependencias y sin internet.

## Archivos

```
index.html                 carcasa; carga CSS y scripts clásicos (NO módulos ES: fallan en file://)
css/app.css
js/datos.js                GENERADO por scripts/construir.mjs -> window.PLAN = {fases, recursos}
js/logica.js               lógica pura, sin DOM (progreso, calendario, repaso, racha, importación)
js/app.js                  vistas y router por hash (se puede dividir en más archivos)
contenido/recursos.json    catálogo único de enlaces externos
contenido/fase-00.json ... fase-10.json
scripts/validar.mjs        valida el contenido contra este contrato
scripts/construir.mjs      valida y genera js/datos.js
tests/logica.test.mjs      node --test
```

## Contrato de una fase (`contenido/fase-NN.json`, JSON puro en UTF-8)

```json
{
  "id": "f02",
  "numero": 2,
  "titulo": "Redes",
  "resumen": "Una o dos frases: qué sabrás hacer al terminar.",
  "modulos": [
    {
      "id": "f02-m1",
      "titulo": "...",
      "lecciones": [
        {
          "id": "f02-m1-l1",
          "titulo": "...",
          "minutos": 45,
          "objetivo": "Al terminar podrás ... (una capacidad comprobable)",
          "contenido": [
            {"t": "p", "x": "Párrafo. Admite **negrita** y `código` en línea, nada más."},
            {"t": "h", "x": "Subtítulo"},
            {"t": "ul", "x": ["punto", "punto"]},
            {"t": "ol", "x": ["paso", "paso"]},
            {"t": "code", "lang": "bash", "x": "ip addr show\nip route"},
            {"t": "tabla", "cab": ["Puerto", "Servicio"], "filas": [["22", "SSH"]]},
            {"t": "nota", "x": "Aclaración útil"},
            {"t": "aviso", "x": "Riesgo legal, de seguridad o error frecuente"}
          ],
          "practica": {
            "titulo": "...",
            "pasos": ["paso concreto y ejecutable", "..."],
            "comprobacion": "Cómo sabe el estudiante que le salió bien"
          },
          "recursos": ["id-de-recursos.json"]
        }
      ],
      "quiz": [
        {"p": "¿Pregunta?", "o": ["opción", "opción", "opción", "opción"], "c": 0, "e": "Por qué es correcta."}
      ],
      "tarjetas": [
        {"f": "Término o pregunta corta", "r": "Respuesta en una o dos frases"}
      ]
    }
  ],
  "proyecto": {
    "titulo": "...",
    "descripcion": "Entregable de la fase, útil para un portafolio",
    "criterios": ["criterio comprobable", "..."]
  }
}
```

Reglas (las comprueba `scripts/validar.mjs`):
- Ids exactamente con el patrón mostrado, numeración correlativa desde 1.
- Cada lección: `minutos` entre 25 y 90; de 6 a 16 bloques de contenido; al menos 220 palabras; práctica con 3 a 8 pasos; 1 a 3 recursos.
- Cada módulo: 5 preguntas de quiz con 4 opciones distintas, `c` = índice 0-3; 5 a 8 tarjetas.
- La app baraja las opciones: ni `o` ni `e` pueden decir "todas las anteriores" ni "opción A".
- Proyecto con 4 a 7 criterios.
- Nada de URLs en el texto. Solo ids del catálogo.

## Voz y calidad
- Español neutro, tuteo ("abre", "comprueba"). Frases claras. Cada sigla se explica la primera vez que aparece en la fase.
- El texto **enseña**: explica el porqué con un ejemplo concreto; no es un índice de temas ni publicidad.
- No des por sabido nada que no haya salido en una fase anterior.
- Precisión técnica ante todo. Si dudas de un dato (versión, precio, cifra), omítelo.
- Las respuestas correctas del quiz no deben ser siempre la opción más larga. Los distractores son errores verosímiles.
- Toda práctica ofensiva se hace SOLO en máquinas propias dentro del laboratorio aislado (Kali + Metasploitable 2 / DVWA / Juice Shop) o en plataformas que lo autorizan (TryHackMe, Hack The Box, PortSwigger, OverTheWire). Dilo cuando toque.
- Enfoque ofensivo a nivel de curso introductorio: metodología y herramientas estándar contra objetivos de laboratorio, siempre con cómo se detecta y cómo se corrige. Nada de malware, evasión de defensas ni objetivos reales.
- El laboratorio es: anfitrión Windows, VirtualBox, VM Kali (`kali`), VM Ubuntu Server (`ubuntu`), VM Metasploitable 2 en red **solo anfitrión** 192.168.56.0/24.

## Temario (títulos de módulos y lecciones obligatorios; ajusta solo la redacción)

**f00 Punto de partida**
- m1 Qué es la ciberseguridad: qué protege y de quién / áreas y roles de trabajo / ética, ley y autorización por escrito
- m2 Tu laboratorio: virtualización e instalar VirtualBox / instalar Kali y Ubuntu / red aislada, Metasploitable 2 e instantáneas
- m3 Aprender bien: método de estudio y repaso espaciado / tomar notas y documentar / pedir ayuda y buscar información fiable

**f01 Fundamentos de informática**
- m1 Cómo funciona un ordenador: componentes / binario, hexadecimal y unidades / procesos, memoria y almacenamiento
- m2 Sistemas operativos y Windows: qué hace un SO / archivos, permisos NTFS y usuarios / servicios, registro y visor de eventos
- m3 Datos y aplicaciones: archivos, extensiones y codificaciones / cómo funciona una web a grandes rasgos / bases de datos y SQL básico

**f02 Redes**
- m1 Modelos y direcciones: modelos OSI y TCP/IP / direcciones IP, MAC y ARP / subredes y CIDR
- m2 Protocolos esenciales: TCP, UDP y puertos / DNS y DHCP / HTTP, HTTPS y TLS
- m3 Equipos de red y seguridad: switches, routers, NAT y VLAN / firewalls, VPN y segmentación / wifi y su seguridad
- m4 Observar el tráfico: herramientas de diagnóstico / capturar con Wireshark / escanear tu laboratorio con Nmap

**f03 Linux**
- m1 Moverse por la terminal: distribuciones, shell y ayuda / sistema de archivos y navegación / crear, copiar, buscar y ver archivos
- m2 Usuarios y permisos: usuarios, grupos y sudo / permisos rwx y propietarios / SUID, SGID y sticky bit
- m3 Texto y procesos: tuberías, redirecciones y grep / cut, sort, uniq, sed y awk / procesos, servicios y systemd
- m4 Administrar un servidor: paquetes y actualizaciones / SSH con claves / registros, cron y firewall ufw

**f04 Programación y automatización**
- m1 Bash: variables, argumentos y condicionales / bucles y funciones / script de revisión del sistema
- m2 Python básico: tipos, condicionales y bucles / funciones, listas y diccionarios / archivos, errores y módulos
- m3 Python para seguridad: analizar registros con expresiones regulares / peticiones HTTP y JSON / sockets y escáner de puertos para tu laboratorio
- m4 PowerShell y Git: comandos y objetos en PowerShell / consultar eventos y procesos / Git y GitHub sin filtrar secretos

**f05 Fundamentos de seguridad**
- m1 Conceptos centrales: confidencialidad, integridad y disponibilidad / amenaza, vulnerabilidad y riesgo / defensa en profundidad y confianza cero
- m2 Criptografía aplicada: cifrado simétrico y asimétrico / hashes, sal y almacenamiento de contraseñas / firmas, certificados e infraestructura de clave pública
- m3 Identidad y acceso: autenticación y MFA / autorización y mínimo privilegio / gestores de contraseñas y ataques a credenciales
- m4 Amenazas y gobierno: ingeniería social y phishing / familias de malware y cómo se frenan / marcos y normas: NIST CSF, ISO 27001 y CIS
- m5 Seguridad de la inteligencia artificial: cómo funciona un modelo de lenguaje y dónde falla / ataques contra sistemas de IA / usar y gobernar la IA con seguridad
- m6 Riesgo, gobierno y cumplimiento: registro y cálculo de riesgos / políticas, proveedores y privacidad / cumplimiento, auditorías y concienciación

**f06 Seguridad web**
- m1 La web por dentro: peticiones, respuestas y cookies / sesiones y política del mismo origen / interceptar tráfico con Burp Suite
- m2 Fallos de inyección: inyección SQL / cross-site scripting (XSS) / inyección de comandos
- m3 Acceso y configuración: control de acceso roto e IDOR / CSRF y SSRF / configuraciones inseguras y componentes vulnerables
- m4 Construir seguro: validación, codificación y consultas preparadas / cabeceras de seguridad y CSP / escribir un informe de vulnerabilidad

**f07 Defensa y operaciones (SOC)**
- m1 Registros y SIEM: qué registrar y por qué / eventos de Windows y Sysmon / qué hace un SIEM y consultas básicas
- m2 Detección: MITRE ATT&CK / reglas de detección con Sigma / triaje de alertas y falsos positivos
- m3 Respuesta a incidentes: fases de la respuesta / contener y recuperar / línea temporal e informe
- m4 Forense e inteligencia: preservar evidencia y cadena de custodia / análisis de disco y memoria a nivel introductorio / indicadores e inteligencia de amenazas
- m5 Activos, resiliencia y cambios: inventario y ciclo de vida / copias de seguridad y continuidad / gestión de cambios

**f08 Pruebas de penetración**
- m1 Metodología: alcance, reglas y contrato / reconocimiento pasivo / enumeración activa en el laboratorio
- m2 Explotación en laboratorio: buscar y valorar vulnerabilidades (CVE, CVSS) / Metasploit contra Metasploitable 2 / contraseñas: auditoría de hashes propios
- m3 Después del acceso: escalada de privilegios en Linux / escalada de privilegios en Windows / limpieza, evidencias y detección
- m4 Comunicar: redactar el informe / priorizar y proponer correcciones / presentar resultados y volver a probar

**f09 Infraestructura: Active Directory y nube**
- m1 Active Directory: dominios, usuarios y políticas de grupo / Kerberos y NTLM / errores frecuentes y cómo proteger el dominio
- m2 Nube: modelos de servicio y responsabilidad compartida / identidad y permisos en la nube / almacenamiento, redes y registros
- m3 Contenedores y automatización: Docker y sus riesgos / seguridad en el ciclo de desarrollo / gestión de vulnerabilidades y parches

**f10 Especialización y empleo**
- m1 Elegir camino: defensa, ofensiva, nube o gobierno / certificaciones y cómo elegirlas / plan de los próximos seis meses
- m2 Portafolio: qué publicar y qué no / redactar writeups / laboratorio propio documentado
- m3 Conseguir trabajo: currículum y perfil / entrevista técnica / primeros meses y aprendizaje continuo

## Reparto
| Quién | Qué |
|---|---|
| Opus | Este plan, validador, verificación final |
| Haiku | f00, f01, f03, f04, f10 |
| Antigravity | f02, f05, f06, f07, f08, f09 |
| Sonnet | Aplicación, lógica, pruebas, integración y correcciones |

## Aplicación

### Vistas (rutas por hash)
- `#/` **Hoy**: la siguiente lección con un botón para abrirla, tarjetas pendientes de repaso, minutos estudiados esta semana frente a la meta, racha y fecha estimada de fin. En el primer uso, configuración breve: horas por semana, días de estudio y fecha de inicio (con valores por defecto; se puede omitir).
- `#/ruta` **Ruta**: las 11 fases con módulos y lecciones, estado y fechas previstas. Nada bloqueado: se recomienda un orden, no se impone.
- `#/leccion/:id`: contenido, práctica con pasos marcables, recursos, notas personales con autoguardado, cronómetro, marcar como terminada, anterior/siguiente.
- `#/quiz/:moduloId`: una pregunta a la vez con explicación, resultado, aprobado con 4/5, repetir.
- `#/proyecto/:faseId`: descripción, criterios marcables, enlace y notas del entregable.
- `#/repaso`: tarjetas con repaso espaciado (Leitner, 5 cajas: 1, 3, 7, 14, 30 días). Las tarjetas de un módulo entran al terminar su primera lección.
- `#/progreso`: avance por fase, minutos por semana, resultados de quizzes, actividad reciente.
- `#/buscar?q=`: lecciones, tarjetas y notas propias; sin distinguir tildes.
- `#/ajustes`: plan semanal, tema (sistema/claro/oscuro), exportar e importar copia JSON, borrar todo con confirmación.

### Reglas
- Estado en `localStorage`, clave `ciberruta.v1`, con número de versión. Si está corrupto, no se pisa: se guarda aparte y se avisa. Si falla el guardado, se avisa.
- Importar valida la estructura y descarta ids desconocidos antes de reemplazar; pide confirmación.
- Fechas en hora local (nunca `toISOString()` para obtener el día).
- Todo texto con `textContent` o escapado. Nunca `innerHTML` con contenido, notas o búsqueda sin escapar. CSP restrictiva en `<meta>`.
- El enlace del entregable solo acepta `http:`/`https:`.
- El cronómetro calcula por marcas de tiempo, sobrevive a recargar y suma a la fecha en que se detiene.
- Accesible: teclado completo, foco visible y foco al `h1` al navegar, `aria-live` en resultados, contraste AA, `prefers-reduced-motion`.
- De 360 px a escritorio ancho, sin desplazamiento horizontal de la página.

### Dirección visual
Un cuaderno de ruta: tranquilo, para leer durante horas. **Sin** estética hacker (nada de verde sobre negro, matrix, candados, neón), sin degradados, sin emojis, sin tarjetas dentro de tarjetas, sin rótulos en mayúsculas sobre cada título.
- Elemento propio: la **línea de ruta**, un trazo vertical continuo con estaciones (fases) y paradas (lecciones); lo recorrido va relleno, lo pendiente en contorno, y la posición actual es la única marca ámbar de la pantalla. Aparece completa en Ruta y reducida en la barra lateral.
- Claro: fondo `#F3F5F4`, superficie `#FFFFFF`, tinta `#15211F`, secundario `#52615E`, línea `#D3DAD8`, principal `#0B5D5E`, posición actual `#E3A008`.
- Oscuro: fondo `#121A19`, superficie `#1A2423`, tinta `#E6ECEA`, secundario `#9DADA9`, línea `#2F3D3B`, principal `#6CC5C1`, posición actual `#F0B429`.
- Tipos: `"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif`; código `"Cascadia Mono",Consolas,monospace`. Lectura a 17px/1.65, máximo 68 caracteres.
- Textos de interfaz breves y literales: el botón dice lo que hace ("Marcar como terminada", "Empezar lección").
