# Ruta de inglés — Plan y contrato de contenido

Curso **independiente** dentro de la misma plataforma que Ciberruta. Mismo motor, mismo
contrato de datos (fases → módulos → lecciones, quiz, tarjetas, proyecto), progreso guardado
por separado (clave `ingles.v1`). Para un **hispanohablante que empieza de cero**. Las
explicaciones van **en español**; los ejemplos van en **inglés con su traducción**.

- Carpeta de contenido: `contenido/ingles/fase-NN.json` (NN = 00..10).
- Recursos externos: `contenido/ingles/recursos.json` (ya creado; úsalo, no inventes ids).
- Validación: `node scripts/validar.mjs ingles` (o `ingles 0 1 3` para fases sueltas). 0 errores obligatorio.
- Niveles de referencia: fases 0–1 ≈ A1, 2–4 ≈ A2, 5–8 ≈ B1, 9–10 ≈ B1→B2 (MCER).

## Estructura (idéntica forma que Ciberruta: módulos por fase = [3,3,4,4,4,6,4,5,4,3,3])

Cada módulo tiene **3 lecciones**. Los títulos de abajo son obligatorios (respeta el orden y el id).

### Fase 0 — Primeros pasos: el inglés y sus sonidos
- m1 El alfabeto y los sonidos del inglés — l1 El alfabeto y deletrear tu nombre · l2 Sonidos del inglés que no existen en español (th, h, sh, r, v/b) · l3 Vocales largas y cortas, y la vocal débil (schwa)
- m2 Saludos y primeras frases — l1 Saludar y despedirse · l2 Presentarte: nombre y "nice to meet you" · l3 Países, nacionalidades e idiomas (I'm from…)
- m3 Pronombres y el verbo to be — l1 Los pronombres personales (I, you, he, she, it, we, they) · l2 El verbo to be: am, is, are · l3 Contracciones y frases con to be (I'm, you're, he's)

### Fase 1 — Lo básico cada día: personas y cosas
- m1 Artículos y sustantivos — l1 Los artículos a, an y the · l2 El plural de los sustantivos · l3 Esto y aquello: this, that, these, those
- m2 Números, hora y fechas — l1 Los números y cuánto cuesta · l2 Decir la hora · l3 Días, meses, fechas y la edad
- m3 Preguntas y negaciones con to be — l1 El negativo de to be · l2 Preguntas sí/no y respuestas cortas · l3 Palabras interrogativas (what, where, who, how, why)

### Fase 2 — Mi vida: presente simple
- m1 Presente simple afirmativo — l1 Rutinas y hechos (I work, I live) · l2 La -s de la tercera persona · l3 Cambios de ortografía: -es, -ies (goes, studies)
- m2 Negativo y preguntas con do/does — l1 El negativo: don't y doesn't · l2 Preguntas: do you…? does he…? · l3 Preguntas con wh- en presente
- m3 Adverbios de frecuencia y rutina — l1 always, usually, sometimes, never: dónde van · l2 Contar tu día: la rutina diaria · l3 How often? (every day, twice a week)
- m4 Gustos y preferencias — l1 like, love, hate + -ing · l2 would like / want · l3 Pronombres de objeto (me, him, us, them)

### Fase 3 — Describir el mundo
- m1 Hay: there is / there are — l1 there is / there are · l2 some y any; a lot of · l3 Preposiciones de lugar (in, on, under, next to, between)
- m2 Adjetivos y descripciones — l1 Adjetivos: dónde van y que no cambian · l2 Describir personas (aspecto y carácter) · l3 Intensificadores: very, quite, really, too
- m3 Can: poder y saber — l1 can / can't para habilidad · l2 can para permiso y peticiones · l3 Vocabulario: el tiempo (weather) y las estaciones
- m4 Posesión — l1 Adjetivos posesivos (my, your, his, her…) · l2 El genitivo sajón: 's · l3 Pronombres posesivos y whose

### Fase 4 — Ahora mismo: presente continuo
- m1 Presente continuo — l1 am/is/are + -ing: acciones de ahora · l2 Ortografía del -ing · l3 Negativo y preguntas en presente continuo
- m2 Simple vs continuo — l1 Presente simple vs continuo · l2 Verbos de estado (know, want, like) · l3 Expresiones de tiempo (now, today, these days)
- m3 Moverte por la ciudad — l1 Pedir y dar direcciones · l2 Transporte y de compras · l3 En el restaurante: pedir comida
- m4 Planes con presente continuo — l1 Presente continuo para el futuro cercano · l2 Hacer planes y citas (let's, how about) · l3 Preposiciones de tiempo (at, in, on)

### Fase 5 — El pasado: past simple (6 módulos)
- m1 was / were — l1 El pasado de to be · l2 Negativo y preguntas (wasn't, were you…?) · l3 there was / there were
- m2 Pasado simple regular — l1 El pasado regular: -ed · l2 Ortografía del -ed (stopped, studied) · l3 Pronunciación del -ed: /t/, /d/, /ɪd/
- m3 Verbos irregulares (1) — l1 Los más comunes (go→went, have→had) · l2 Más irregulares (get, make, take, see) · l3 Contar lo que hiciste ayer
- m4 Negativo y preguntas en pasado — l1 didn't · l2 did…? y respuestas cortas · l3 Preguntas con wh- en pasado
- m5 Verbos irregulares (2) y narrar — l1 Más irregulares (say, think, find, buy, give) · l2 Conectar una historia (first, then, finally) · l3 because, so, but, and
- m6 Expresiones de tiempo pasado — l1 ago, last, yesterday · l2 when y while con el pasado · l3 Fechas y años; tu biografía

### Fase 6 — Comparar y medir
- m1 Comparativos — l1 Comparativos cortos: -er than · l2 Comparativos largos: more … than · l3 as … as y comparativos irregulares (better, worse)
- m2 Superlativos — l1 Superlativos cortos: the -est · l2 Superlativos largos: the most · l3 Superlativos irregulares (the best, the worst)
- m3 Contables e incontables — l1 Contables e incontables · l2 much, many, a lot of · l3 a little, a few; how much / how many
- m4 Cantidades y comida — l1 some, any, no y compuestos (something, anybody) · l2 Envases y cantidades (a bottle of) · l3 En el supermercado y pedir en un café

### Fase 7 — Experiencias: present perfect (5 módulos)
- m1 Present perfect: formación — l1 have/has + participio · l2 Participios regulares e irregulares · l3 Negativo y preguntas
- m2 Experiencias de vida — l1 ever y never · l2 been vs gone · l3 Hablar de tus experiencias
- m3 for, since, just, already, yet — l1 for y since · l2 just, already, yet · l3 How long…? y respuestas
- m4 Present perfect vs past simple — l1 El gran contraste · l2 Marcadores que te avisan · l3 Noticias y cambios (recently, lately)
- m5 Phrasal verbs — l1 Qué es un phrasal verb · l2 Del día a día (get up, turn on, look for) · l3 Separables e inseparables

### Fase 8 — Posibilidades y consejos: modales y condicionales
- m1 El futuro — l1 will: predicciones, decisiones, promesas · l2 going to: planes e intenciones · l3 will vs going to; won't
- m2 Modales de obligación y consejo — l1 must y have to; mustn't vs don't have to · l2 should y shouldn't · l3 can, could, may (permiso y posibilidad)
- m3 Primer condicional — l1 if + presente, will · l2 when, as soon as, unless · l3 Para planes y advertencias
- m4 Segundo condicional — l1 if + pasado, would · l2 If I were you… (consejos) · l3 I wish / would like: deseos (intro)

### Fase 9 — Inglés más fino: estructuras intermedias
- m1 La voz pasiva — l1 La pasiva en presente (is made) · l2 La pasiva en pasado (was built) · l3 Cuándo y por qué usarla (by)
- m2 Oraciones de relativo — l1 who, which, that · l2 where, when, whose · l3 Omitir el relativo y unir frases
- m3 Estilo indirecto (reported speech) — l1 say y tell · l2 Reportar afirmaciones y el cambio de tiempo · l3 Reportar preguntas y peticiones

### Fase 10 — Inglés para la vida real: fluidez y empleo
- m1 Entender inglés real — l1 Estrategias para escuchar · l2 Inglés rápido: gonna, wanna, gotta · l3 Acentos: británico vs americano
- m2 Conversar con soltura — l1 Small talk y muletillas · l2 Pedir que repitan y ganar tiempo · l3 Expresiones y modismos frecuentes
- m3 Inglés para el trabajo — l1 Escribir un correo profesional · l2 El CV y la carta de presentación · l3 La entrevista de trabajo

## Proyectos (uno por fase; producción escrita u oral, con 4–7 criterios)
- f0 **Preséntate en inglés**: 6–8 frases presentándote (saludo, nombre, país, nacionalidad).
- f1 **Mi mundo en números**: describe tu habitación con there is/are, números, this/that; di la hora y tu edad.
- f2 **Un día en mi vida**: tu rutina diaria (10–12 frases) con presente simple, frecuencia y gustos.
- f3 **Las personas y mi ciudad**: describe a tu familia y tu ciudad (adjetivos, can, posesivos).
- f4 **¿Qué está pasando?**: describe una foto (presente continuo) y tus planes de la semana.
- f5 **Una historia de mi pasado**: narra una anécdota real (12–15 frases) en pasado con conectores.
- f6 **Comparaciones**: compara dos ciudades, dos teléfonos y dos personas (comparativos y superlativos).
- f7 **Lo que he hecho**: tus experiencias de vida (ever/never, for/since) y una noticia reciente.
- f8 **Planes y consejos**: tus propósitos (will/going to), consejos (should) y condiciones (if).
- f9 **Reescribe con estilo**: reescribe un texto corto con pasiva, relativas y estilo indirecto.
- f10 **Listo para trabajar**: un email profesional, un mini-CV y respuestas a 5 preguntas de entrevista.

## Contrato de datos (JSON de cada fase)

Igual que Ciberruta, con un **tipo de bloque nuevo `ejemplos`** para las frases inglés/español.
Esquema de `fase-NN.json`:

```
{
  "id": "fNN", "numero": NN, "titulo": "...", "resumen": "1–2 frases de qué se logra en la fase",
  "modulos": [
    {
      "id": "fNN-mK", "titulo": "...",
      "lecciones": [
        {
          "id": "fNN-mK-lJ", "titulo": "...",
          "minutos": 30,                      // entero 25–90 (usa 30–45)
          "objetivo": "Al terminar podrás + infinitivo…",   // empieza así siempre
          "contenido": [ ...6 a 16 bloques... ],            // ≥220 palabras en total
          "practica": { "titulo": "...", "pasos": ["…","…","…"], "comprobacion": "…" }, // 3–8 pasos
          "recursos": ["wordreference", "britishcouncil-grammar"]   // 1–3 ids de recursos.json
        }, …3 lecciones
      ],
      "quiz": [ {"p":"…","o":["…","…","…","…"],"c":0,"e":"…"}, …5 preguntas ],
      "tarjetas": [ {"f":"…","r":"…"}, …5 a 8 ]
    }, …módulos según [3,3,4,4,4,6,4,5,4,3,3]
  ],
  "proyecto": { "titulo":"…", "descripcion":"…", "criterios":["…"], }  // 4–7 criterios
}
```

### Tipos de bloque de `contenido`
- `{"t":"p","x":"texto"}` — párrafo (explicación en español). Permite `**negrita**` y `` `código` ``.
- `{"t":"h","x":"texto"}` — subtítulo.
- `{"t":"ul","x":["…","…"]}` / `{"t":"ol",...}` — lista (con/sin orden).
- `{"t":"ejemplos","x":[{"en":"I'm from Spain.","es":"Soy de España."}, …]}` — **frases de ejemplo**:
  cada objeto lleva `en` (inglés) y `es` (traducción). Úsalo mucho: es el corazón de la lección.
- `{"t":"tabla","cab":["Pronombre","to be","Ejemplo"],"filas":[["I","am","I am"],…]}` — tablas
  (conjugaciones, formas, contrastes). Todas las celdas son texto.
- `{"t":"nota","x":"consejo útil"}` — consejo.
- `{"t":"aviso","x":"error típico que evitar"}` — advertencia (ideal para falsos amigos y errores comunes).
- `{"t":"code","x":"...","lang":"texto"}` — monoespaciado; en inglés casi nunca hace falta.

### Reglas de voz y calidad (OBLIGATORIAS)
1. **Explica en español, ejemplifica en inglés.** Todo ejemplo en inglés lleva traducción (en un bloque `ejemplos` o en una tabla con columna en español).
2. **Objetivo** empieza siempre por "Al terminar podrás " + infinitivo (p. ej. "…podrás presentarte y decir de dónde eres").
3. **Rigor del inglés**: gramática y ortografía impecables; traducciones naturales (no literales palabra por palabra). Marca el inglés **británico/americano** solo cuando difiera y sea relevante.
4. **Pronunciación**: cuando ayude, da una aproximación sencilla en español dentro de un `p` o `nota` (p. ej. *the* ≈ "de" con la lengua entre los dientes). No uses AFI complejo con principiantes.
5. **Falsos amigos y errores típicos** van en un bloque `aviso` (p. ej. *actually* = "en realidad", no "actualmente"; "I have 20 years" ✗ → "I'm 20" ✓).
6. **Práctica** = ejercicios que el estudiante hace sin ordenador (escribe 5 frases, dilas en voz alta, traduce, escucha y repite). `comprobacion` debe dar la **respuesta o un criterio claro** para autocorregirse (incluye las soluciones esperadas cuando el paso tenga una respuesta correcta).
7. **Quiz**: 5 preguntas de opción múltiple, 4 opciones distintas, `c` = índice (0–3) de la correcta, `e` = explicación en español. Las opciones no pueden depender del orden (nada de "todas las anteriores"). Varía la posición de la correcta (que NO sea casi siempre la más larga ni casi siempre la misma letra). Buen tipo: "Elige la forma correcta: She ___ coffee. → drink / drinks / drinking / drank".
8. **Tarjetas** (5–8): vocabulario o reglas. `f` (frente) y `r` (reverso). Mezcla sentidos (a veces inglés→español, a veces español→inglés, a veces "pasado de *go*" → "went"). No repitas literalmente una pregunta del quiz.
9. **Nada de URLs en el texto**: los enlaces van solo en `recursos` (ids de `recursos.json`).
10. **Codificación UTF-8 correcta**: ni signos raros ni mojibake (`Ã©`, `�`). Apóstrofos ingleses con `'` normal (I'm, don't).
11. ≥ 220 palabras por lección contando el texto en inglés y español. Mantén 6–16 bloques.

### Ejemplo de lección válida (fíjate en el formato exacto)
```json
{
  "id": "f00-m3-l2", "titulo": "El verbo to be: am, is, are", "minutos": 35,
  "objetivo": "Al terminar podrás usar am, is y are para decir quién eres, cómo estás y de dónde eres.",
  "contenido": [
    {"t":"p","x":"El verbo **to be** significa a la vez **ser** y **estar**. Es el verbo más importante del inglés y cambia de forma según el pronombre. No se traduce palabra por palabra: en inglés casi siempre hay que decir el pronombre."},
    {"t":"tabla","cab":["Pronombre","Forma","Ejemplo"],"filas":[["I","am","I am tired"],["you / we / they","are","You are right"],["he / she / it","is","She is here"]]},
    {"t":"h","x":"Para qué se usa"},
    {"t":"p","x":"Con **to be** dices tu nombre, tu edad, tu nacionalidad, cómo estás y dónde estás. Fíjate en que el español muchas veces no usa ningún verbo donde el inglés sí."},
    {"t":"ejemplos","x":[
      {"en":"I am a student.","es":"Soy estudiante."},
      {"en":"She is from Mexico.","es":"Ella es de México."},
      {"en":"We are tired.","es":"Estamos cansados."},
      {"en":"They are at home.","es":"Están en casa."}
    ]},
    {"t":"aviso","x":"Error típico: no olvides el verbo. «I student» ✗ → «I am a student» ✓. Y para la edad se usa to be, no «have»: «I am 20» ✓, no «I have 20 years» ✗."},
    {"t":"nota","x":"En inglés hablado casi siempre se usan las contracciones: I'm, you're, she's. Lo verás en la siguiente lección."}
  ],
  "practica": {
    "titulo": "Completa con am, is o are",
    "pasos": [
      "Copia estas frases y rellena el hueco: 1) I ___ from Spain. 2) He ___ my brother. 3) You ___ right. 4) They ___ students.",
      "Di cada frase completa en voz alta dos veces.",
      "Escribe 3 frases nuevas sobre ti con to be (tu nombre, tu país y cómo estás hoy)."
    ],
    "comprobacion": "Las respuestas son: 1) am, 2) is, 3) are, 4) are. Tus 3 frases deben tener un pronombre + am/is/are (p. ej. «I am Ana», «I am from Peru», «I am happy»)."
  },
  "recursos": ["britishcouncil-grammar","wordreference"]
}
```

## Reparto de trabajo (modelos)
- **Opus**: este plan, la arquitectura multicurso, el validador/constructor y la **verificación final** (revisar que el inglés sea correcto).
- **Haiku** y **Antigravity**: escriben las fases de inglés (fNN.json) siguiendo este contrato.
- **Sonnet**: adapta la plataforma a multicurso (ver `docs/ARQUITECTURA-MULTICURSO.md`).
