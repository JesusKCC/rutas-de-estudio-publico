# Evaluación académica de Ciberruta (25-12-2026)

Evalúa solo el contenido y la ruta de aprendizaje.

**Estado (26-12-2026).** Aplicados los 20 hallazgos de prioridad 1 y 2 y todos los matices de prioridad 3. De los cambios en la ruta, aplicados el 5 (tiempos), el 6 (plan final) y el 7 (quiz por fase). El 3 (escalada guiada) no se ha escrito: solo se ajustó el proyecto de f08. El resto sigue pendiente. Las prácticas corregidas no se han ejecutado en las máquinas virtuales.

Decisiones al aplicarlos:
- **Hallazgo 3:** se usa `ufw prepend` en lugar de `insert 1`: coloca la regla la primera sin depender de números.
- **Hallazgo 6:** cada módulo admite solo 3 lecciones, así que la instalación va dentro de f07-m1-l2 y f07-m1-l3, con una vía completa (Sysmon y Wazuh) y otra ligera, válida para Windows 10.
- **Hallazgos 7 y 8:** DVWA y Juice Shop se instalan con los paquetes de Kali, sin Docker. Por eso ya no hace falta adelantar Docker a f06.
- **Hallazgo 9:** también se corrigió f02-m1-l3, que usaba `eth0`.
- **Además:** f08-m4-l3 tenía el mismo problema de cortafuegos con el puerto 8080 y también se corrigió.

**Cómo se hizo.** Antigravity (Gemini Neon) y Opus evaluaron por separado las 11 fases (129 lecciones), con el mismo encargo y sin ver el informe del otro. Después se comprobaron contra el texto del curso las citas de los hallazgos principales, se abrieron las fuentes más importantes y se revisó la clave de las 215 preguntas de quiz.

**Límites**
- Las prácticas no se ejecutaron en las máquinas virtuales. Los fallos de laboratorio se deducen del texto y de la documentación oficial.
- Antigravity escribió las fases 2, 5, 6, 7, 8 y 9 (ver `PLAN.md`), así que en ellas se evalúa a sí mismo.
- La cobertura se comparó por áreas, no objetivo por objetivo.

## Veredicto

La ruta es buena y no hay que rehacerla. Sí necesita correcciones: dos respuestas de quiz marcadas al revés, prácticas de cortafuegos que no hacen lo que dicen, un proyecto que pide herramientas que nadie enseña a instalar y varias normas desactualizadas.

| Criterio | Antigravity | Opus |
|---|---|---|
| Ruta | 6 | 7 |
| Cobertura | 8 | 7 |
| Exactitud | 6 | 6 |
| Pedagogía | 8 | 7 |
| Ética y legalidad | 9 | 8 |

## Lo que conviene no tocar

- El repaso espaciado y los quizzes. La práctica distribuida y la práctica de recuperación son las dos únicas técnicas, de diez revisadas, con utilidad alta [1].
- El laboratorio aislado, las instantáneas y el permiso por escrito desde la fase 0.
- Que cada ataque vaya con su detección y su corrección.
- Los módulos de IA, riesgo y copias de seguridad.
- La idea de que la gravedad CVSS no equivale a prioridad: FIRST dice lo mismo [2].

## Mejoras necesarias

«Ambos» significa que los dos evaluadores lo encontraron por separado.

### Prioridad 1: enseña algo falso o la práctica no funciona

| # | Lección | Problema | Corrección | Quién | Base |
|---|---|---|---|---|---|
| 1 | f03-m4, quiz 5 | Da por correcta «Las cuentas que están bloqueadas ahora mismo…». Contradice su propia explicación | Marcar «Los intentos fallidos de contraseña…» | Ambos | Texto del curso |
| 2 | f10-m2, quiz 4 | Da por correcto usar Git para copiar los discos de las máquinas virtuales. Contradice su propia explicación | Marcar «Para registrar cada cambio con fecha…» | Ambos | Texto del curso |
| 3 | f07-m3-l2 | `ufw deny from IP` se añade detrás del `allow` de SSH de lecciones anteriores. En ufw decide la primera regla que coincide, así que Kali no queda bloqueada | `sudo ufw insert 1 deny from IP`, cerrar la sesión abierta y probar una conexión nueva | Opus | [3] |
| 4 | f05-m1-l3 | Promete «una única regla» para Kali, pero sigue activa `allow OpenSSH` de f03-m4-l3: SSH queda abierto a todos | Añadir `sudo ufw delete allow OpenSSH` | Opus | [3] |
| 5 | f04-m1-l3 | El script comprueba ufw con `systemctl is-active`, que puede dar «activo» con el cortafuegos apagado | Usar `sudo ufw status` | Antigravity | [4] |
| 6 | f07, proyecto | Exige Sysmon y un SIEM, y ninguna lección los instala. Sysmon pide ahora Windows 11 o posterior. Wazuh pide unos 8 GB de RAM y 4 vCPU | Añadir una lección de instalación con requisitos, y una vía ligera con registros locales | Ambos | [5], [6] |
| 7 | f06 | Usa Juice Shop y Nginx sin haberlos instalado | Añadir la instalación o usar PortSwigger | Ambos | Texto del curso |
| 8 | f06-m2-l1 | Pide ver la consulta parametrizada en DVWA. Esa versión llegó con DVWA 1.9 (2015), y la de Metasploitable 2 es, casi con seguridad, anterior | Usar una DVWA actual en contenedor | Opus | [7] |
| 9 | f02-m4-l2 | Indica capturar en `eth0`, pero f00-m2-l3 pone la red del laboratorio en el adaptador 2 | Identificar la interfaz por su IP 192.168.56.x con `ip -br addr` | Ambos | Texto del curso |

### Prioridad 2: desactualizado o impreciso

| # | Lección | Problema | Corrección | Quién | Base |
|---|---|---|---|---|---|
| 10 | f07-m3-l1 | Presenta las cuatro fases de NIST como modelo actual. La revisión 3 (abril de 2025) sustituyó a la 2 y se organiza según el CSF 2.0 | Mantenerlas como modelo clásico y explicar la revisión 3 | Ambos | [8] |
| 11 | f06-m3 | No recoge OWASP Top 10:2025: SSRF pasa a control de acceso roto, y entran cadena de suministro y manejo de excepciones | Actualizar y añadir ambas categorías | Antigravity | [9] |
| 12 | f05-m3-l3 | Faltan los criterios vigentes: 15 caracteres si la contraseña es el único factor, 8 con MFA, sin cambios periódicos ni reglas de composición. No menciona las passkeys | Añadir una tabla y un apartado de passkeys | Ambos | [10] |
| 13 | f08-m2-l1, f09-m3-l3 | No dice qué versión de CVSS usa ni menciona KEV o EPSS | Añadir CVSS 4.0, KEV y EPSS a la práctica | Ambos | [2], [11] |
| 14 | f05-m4-l1 | Dice que DMARC actúa «si fallan SPF o DKIM». Basta con que uno pase y esté alineado con el dominio del remitente | Corregir y explicar la alineación. Norma vigente: RFC 9989 (mayo de 2026) | Opus | [12] |
| 15 | f07-m2-l2 | La regla Sigma usa `parent_exe`, un campo que no existe en su taxonomía | Usar `process_creation`, `Image` y `ParentImage` | Ambos | [13] |
| 16 | f09-m3 | Protege contenedores con ufw, pero los puertos que publica Docker lo eluden | Publicar en una IP concreta y verificar desde Kali | Opus | [14] |
| 17 | f01-m3-l3 | «Casi todos los ataques… acaban en una consulta SQL mal construida» es falso | «Es una causa clásica» | Opus | [9] |
| 18 | f05-m6, quiz 5 | «El encargado los trata por su cuenta» dice lo contrario que el RGPD | «Por cuenta del responsable» | Antigravity | [15] |
| 19 | f10-m1-l2 | No avisa de versiones: Security+ SY0-801 salió el 17-11-2026 y el temario de ISC2 CC cambió el 1-9-2026 | Indicar código y fecha, y enseñar a comprobarlos | Opus | [16], [17] |
| 20 | f09-m3-l2 | El flujo ejecuta `pip-audit` sin instalar ni señalar las dependencias del proyecto | `pip-audit -r requirements.txt` | Opus | [18] |

### Prioridad 3: matices (aplicados)

- f08-m2-l3: donde dice «SHA-512», escribir «sha512crypt». El ejemplo de la lección ya usa el correcto, así que es menos grave de lo que indicó Antigravity.
- f07-m1-l2: avisar de que el evento 4688 requiere activar la auditoría, y de que el evento 3 de Sysmon viene desactivado [5].
- f09-m1-l2: «TGS» es el servicio que emite el tique, no el tique.
- f05-m2: mencionar el cifrado autenticado y la criptografía poscuántica, que no aparecen.
- f00-m1-l3: enlazar la ley del país, el Convenio de Budapest y un código ético, y explicar la divulgación coordinada.

## Cambios en la ruta

1. **Terminal antes que redes.** f02 usa `ip`, `ss` y `sudo`, que se enseñan en f03. Conviene que f03-m1 se estudie antes de f02. Coinciden ambos evaluadores.
2. **Docker básico antes de f06**, para disponer de Juice Shop y una DVWA actual. Coinciden ambos. (Ya no es necesario: se resolvió con los paquetes de Kali.)
3. **Escalada de privilegios guiada en f08-m3.** El proyecto exige una «exitosa», pero las prácticas solo revisan permisos. Lo que se evalúa debe haberse practicado [19]. (Parcial: no hay práctica guiada; el proyecto pide ahora identificar y corregir una vía de escalada, que es lo que preparan las lecciones.)
4. **Contenido que falta:** modelado de amenazas, IPv6 práctico y nociones de hardware, IoT y seguridad física. «Component Security» es una de las ocho áreas de CSEC2017 [20], y el nuevo temario de ISC2 CC incluye modelado de amenazas [17].
5. **Tiempo realista (aplicado).** Las lecciones suman unas 100 horas, sin contar los 11 proyectos ni los repasos. Hay que decirlo al inicio. f00-m3-l1 recomienda además «cuatro o cinco días» y luego pide elegir tres.
6. **Rehacer el plan de f10-m1-l3 (aplicado).** Los primeros cuatro meses repiten sobre todo el curso; deberían profundizar en la especialidad elegida.
7. **Quiz acumulativo por fase**, con preguntas de fases anteriores. (Aplicado en los dos cursos.)

Los ids de lecciones y módulos no deben cambiar, porque el progreso guardado depende de ellos. Para reordenar, conviene cambiar el orden recomendado y no renumerar.

## Fuentes

**Abiertas y confirmadas en la comprobación final**

- [2] FIRST, *CVSS v4.0 User Guide*. https://www.first.org/cvss/v4.0/user-guide
- [3] Ubuntu Wiki, *UFW*. https://wiki.ubuntu.com/UFW
- [5] Microsoft, *Sysmon*. https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon
- [7] DVWA, *Changelog*. https://raw.githubusercontent.com/digininja/DVWA/master/CHANGELOG.md
- [12] IETF (2026), *RFC 9989*. https://datatracker.ietf.org/doc/html/rfc9989
- [13] SigmaHQ, *Taxonomy*. https://raw.githubusercontent.com/SigmaHQ/sigma-specification/main/specification/sigma-appendix-taxonomy.md
- [14] Docker, *Packet filtering and firewalls*. https://docs.docker.com/engine/network/packet-filtering-firewalls/
- [16] CompTIA, *Security+ V8 (SY0-801)*. https://www.comptia.org/en/certifications/security/v8/
- [17] ISC2 (2026), *Inside the updated CC exam*. https://www.isc2.org/Insights/2026/08/inside-the-updated-isc2-cc-exam

- Kali, paquetes *dvwa* y *juice-shop* (usados al aplicar los cambios). https://www.kali.org/tools/dvwa/ y https://www.kali.org/tools/juice-shop/

- Usadas en los matices: NIST, *FIPS 203* (https://csrc.nist.gov/pubs/fips/203/final), *FIPS 204* (https://csrc.nist.gov/pubs/fips/204/final) y *SP 800-38D* (https://csrc.nist.gov/pubs/sp/800/38/d/final); IETF, *RFC 8446*, sección 1.2 (https://datatracker.ietf.org/doc/html/rfc8446; la sustituye la RFC 9846, no consultada), *RFC 4120* (https://datatracker.ietf.org/doc/html/rfc4120) y *RFC 9116* (https://datatracker.ietf.org/doc/html/rfc9116); Ubuntu, *crypt(5)* (https://manpages.ubuntu.com/manpages/noble/en/man5/crypt.5.html).

**Confirmadas en resultados de búsqueda, sin leer el documento completo**

- [1] Dunlosky et al. (2013), *Psychological Science in the Public Interest*, 14(1), 4-58. https://doi.org/10.1177/1529100612453266
- [4] Launchpad, informes de ufw: el servicio es de tipo *oneshot* y aparece «active (exited)». https://bugs.launchpad.net/ubuntu/+source/ufw/+bug/1817527
- [8] NIST (2025), *SP 800-61r3*. https://csrc.nist.gov/pubs/sp/800/61/r3/final
- [9] OWASP, *Top 10:2025*. https://owasp.org/Top10/2025/
- [10] NIST (2025), *SP 800-63B-4*. https://pages.nist.gov/800-63-4/sp800-63b.html
- [20] ACM/IEEE-CS/AIS/IFIP (2017), *CSEC2017*. https://doi.org/10.1145/3184594

- Consejo de Europa (2001), *Convenio de Budapest*, art. 2 (https://www.coe.int/en/web/cybercrime/the-budapest-convention) y ACM (2018), *Code of Ethics*, principio 2.8 (https://www.acm.org/code-of-ethics). Ambas webs rechazaron la lectura automática.

**Aportadas por los evaluadores, sin segunda comprobación**

- [6] Wazuh, *Quickstart* (las cifras proceden de un resumen automático de la página). https://documentation.wazuh.com/current/quickstart.html
- [11] CISA, *KEV*: https://www.cisa.gov/known-exploited-vulnerabilities-catalog y FIRST, *EPSS*: https://www.first.org/epss/
- [15] Reglamento (UE) 2016/679, art. 4. https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX%3A32016R0679
- [18] PyPA, *pip-audit*. https://github.com/pypa/pip-audit
- [19] Biggs (1996), *Higher Education*, 32, 347-364. https://doi.org/10.1007/BF00138871

**Por confirmar antes de aplicar:** la versión exacta de DVWA en Metasploitable 2; si ufw corta sesiones ya abiertas; y el riesgo de escalada que Opus atribuye a la regla sudo de f05-m3-l2 (CVE-2023-26604), porque la página de NVD no cargó.
