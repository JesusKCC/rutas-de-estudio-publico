// Una función por vista. Cada una devuelve un nodo nuevo a partir del estado.
(function () {
  'use strict';

  const A = globalThis.App;
  const L = A.L;
  const { $, h, rico, anunciar, plural, fechaCorta, hoy, barra, mutar, diferir, dialogo } = A;
  const V = A.vistas;
  const deCurso = A.href; // todo enlace interno lleva el curso activo
  const ICONOS = { escudo: '\u{1F6E1}\uFE0F', charla: '\u{1F4AC}', lupa: '\u{1F50D}' };
  const EJEMPLO_BUSQUEDA = { cyber: 'puertos', ingles: 'saludos', appsec: 'inyección' };
  const DIAS = [[1, 'Lun'], [2, 'Mar'], [3, 'Mié'], [4, 'Jue'], [5, 'Vie'], [6, 'Sáb'], [0, 'Dom']];

  const vista = (clase, ...hijos) => h('div', { class: 'vista ' + clase }, hijos);
  const enlace = (href, texto, clase) => h('a', { href, class: clase }, texto);
  const boton = (texto, al, clase = 'secundario', extra = {}) =>
    h('button', { type: 'button', class: 'boton ' + clase, onclick: al, ...extra }, texto);
  const hechas = lecciones => lecciones.filter(l => L.hecha(A.estado(), l.id)).length;
  const fila = (nombre, valor, max, texto) => h('li', null, h('span', null, nombre), barra(valor, max, texto), h('span', { class: 'menor' }, texto));

  function previstas() {
    const e = A.estado();
    const pendientes = A.lista.filter(x => !L.hecha(e, x.id)).map(x => ({ id: x.id, minutos: x.leccion.minutos }));
    const desde = e.config.inicio > hoy() ? e.config.inicio : hoy();
    return { ...L.calendario(pendientes, e.config, desde), quedan: pendientes.length };
  }

  const pendientesRepaso = () => {
    const e = A.estado();
    return L.tarjetasActivas(A.plan.fases, e).filter(t => L.tocaRepasar(e.tarjetas[t.id], hoy()));
  };

  V.noencontrada = () => vista('',
    h('h1', null, A.curso || !A.ruta().curso ? 'Esa página no existe' : 'Ese curso no existe'),
    h('p', null, A.curso ? enlace(deCurso(), 'Volver a Hoy') : enlace('#/', 'Ver los cursos')));

  /* ---------- Inicio: selector de cursos ---------- */
  function instalar() {
    const modo = globalThis.Instalacion ? globalThis.Instalacion.modo() : '';
    if (modo === 'boton') return h('p', null, boton('Instalar en este dispositivo', () => globalThis.Instalacion.pedir()));
    if (modo === 'ios') return h('p', { class: 'nota' }, 'Para instalarla en tu iPhone o iPad, ábrela en Safari, pulsa ',
      h('strong', null, 'Compartir'), ' y elige ', h('strong', null, 'Añadir a pantalla de inicio'), '.');
    return null;
  }

  V.inicio = () => vista('inicio', h('h1', null, 'Rutas de estudio'),
    h('p', null, 'Elige un curso. Cada uno guarda sus notas, sus minutos y sus ajustes por separado; los temas compartidos que termines cuentan en todos.'),
    instalar(),
    h('ul', { class: 'cursos' }, A.cursos.map(c => {
      const r = A.resumenDe(c);
      const avance = `${r.hechas} de ${plural(r.total, 'lección', 'lecciones')}`;
      return h('li', { class: 'curso' },
        h('span', { class: 'curso-icono', 'aria-hidden': 'true' }, ICONOS[c.icono] || c.icono || ''),
        h('h2', null, c.titulo),
        h('p', { class: 'menor' }, c.subtitulo),
        h('p', null, c.descripcion),
        h('div', { class: 'curso-pie' },
          r.ilegible
            ? h('p', { class: 'error' }, 'No se pudo leer el progreso guardado.')
            : [barra(r.hechas, r.total, `Avance en ${c.titulo}: ${avance}`), h('p', { class: 'menor' }, avance + (r.crono ? ' · cronómetro activo' : ''))],
          h('a', { href: '#/' + c.id, class: 'boton principal', id: 'entrar-' + c.id, 'aria-label': 'Entrar en ' + c.titulo }, 'Entrar')));
    })));

  /* ---------- Plan semanal (Hoy y Ajustes) ---------- */
  function formPlan(alGuardar, botones) {
    const c = A.estado().config;
    const horas = h('input', { type: 'number', id: 'plan-horas', min: 0.5, max: 80, step: 0.5, value: Math.round(c.minutosSemana / 6) / 10 });
    const inicio = h('input', { type: 'date', id: 'plan-inicio', value: c.inicio });
    const dias = DIAS.map(([n, nombre]) =>
      h('label', { class: 'dia' }, h('input', { type: 'checkbox', id: 'plan-dia-' + n, value: n, checked: c.dias.includes(n) }), nombre));
    const error = h('p', { class: 'error', role: 'alert' });
    const enviar = () => {
      const horasNum = Number(horas.value);
      const elegidos = dias.map(d => d.firstChild).filter(x => x.checked).map(x => Number(x.value));
      if (!(horasNum >= 0.5 && horasNum <= 80)) { error.textContent = 'Indica entre 0,5 y 80 horas por semana.'; return horas.focus(); }
      if (!elegidos.length) { error.textContent = 'Elige al menos un día de estudio.'; return dias[0].firstChild.focus(); }
      if (!L.fechaValida(inicio.value)) { error.textContent = 'Indica una fecha de inicio.'; return inicio.focus(); }
      mutar(e => Object.assign(e.config, { minutosSemana: Math.round(horasNum * 60), dias: elegidos, inicio: inicio.value, configurado: true }));
      anunciar('Plan guardado');
      alGuardar();
    };
    return h('div', { class: 'formulario' },
      h('label', null, 'Horas por semana', horas),
      h('fieldset', null, h('legend', null, 'Días de estudio'), h('div', { class: 'dias' }, dias)),
      h('label', null, 'Fecha de inicio', inicio),
      error,
      h('div', { class: 'acciones' }, boton('Guardar plan', enviar, 'principal'), botones));
  }

  /* ---------- Hoy ---------- */
  V[''] = () => {
    const e = A.estado();
    const sig = L.siguienteLeccion(A.lista, e);
    const cal = previstas();
    const hero = [];
    if (sig) {
      const reg = e.lecciones[sig.id];
      const empezada = (reg && (reg.pasos.length || reg.nota)) || L.minutosCrono(e, sig.id) || (e.crono && e.crono.leccion === sig.id);
      hero.push(
        h('p', { class: 'migas' }, `Fase ${sig.fase.numero}: ${sig.fase.titulo} · ${sig.modulo.titulo}`),
        h('h2', { class: 'titulo-grande' }, sig.leccion.titulo),
        h('p', { class: 'objetivo' }, rico(sig.leccion.objetivo)),
        h('p', { class: 'menor' }, `${sig.leccion.minutos} minutos`),
        h('p', null, enlace(deCurso('leccion/' + sig.id), empezada ? 'Continuar lección' : 'Empezar lección', 'boton principal grande')));
    } else {
      hero.push(h('h2', { class: 'titulo-grande' }, `Terminaste las ${A.lista.length} lecciones`),
        h('p', null, 'Mantén lo aprendido con el repaso y completa los proyectos que te falten para tu portafolio.'),
        h('p', null, enlace(deCurso('ruta'), 'Ver la ruta', 'boton principal grande')));
    }

    const semana = L.minutosPorSemana(e.sesiones, hoy(), 1)[0].minutos;
    const nRepaso = pendientesRepaso().length;
    const racha = L.racha(L.diasEstudiados(e), hoy());
    const dato = (t, ...d) => h('div', null, h('dt', null, t), h('dd', null, d));
    const datos = h('dl', { class: 'datos' },
      dato('Repaso', nRepaso ? enlace(deCurso('repaso'), plural(nRepaso, 'tarjeta pendiente', 'tarjetas pendientes')) : 'Nada pendiente'),
      dato('Esta semana', `${semana} de ${e.config.minutosSemana} minutos`, barra(semana, e.config.minutosSemana, 'Minutos de esta semana frente a la meta')),
      dato('Racha', racha ? plural(racha, 'día seguido', 'días seguidos') : 'Empieza hoy: estudia un rato'),
      dato('Fin estimado', !cal.quedan ? 'Completado' : cal.fin ? fechaCorta(cal.fin) : enlace(deCurso('ajustes'), 'Elige tus días de estudio')));

    const inicial = !e.config.configurado && h('section', { class: 'configurar' },
      h('h2', null, 'Ajusta tu plan'),
      h('p', null, 'Sirve para calcular las fechas. Puedes cambiarlo en Ajustes.'),
      formPlan(() => A.repintar(), boton('Omitir', () => { mutar(x => { x.config.configurado = true; }); A.repintar(); })));

    return vista('hoy', h('h1', null, 'Hoy'), h('section', { class: 'siguiente' }, hero), inicial, h('section', null, h('h2', { class: 'solo-lector' }, 'Tu avance'), datos));
  };

  /* ---------- Ruta ---------- */
  // La infografía se abre en un visor dentro de la aplicación; otro clic la amplía para leer el detalle.
  function verInfografia(x, titulo) {
    const alternar = () => {
      const ampliada = lienzo.getAttribute('aria-pressed') !== 'true';
      lienzo.setAttribute('aria-pressed', ampliada);
      lienzo.setAttribute('title', ampliada ? 'Ajustar a la ventana' : 'Ampliar');
    };
    const lienzo = h('button', { type: 'button', class: 'lienzo', title: 'Ampliar', 'aria-pressed': 'false', 'aria-label': `Ampliar la infografía: ${titulo}`, onclick: alternar },
      h('img', { src: x.imagen, alt: `Infografía que resume: ${titulo}`, width: 1376, height: 768 }));
    dialogo(titulo, h('div', { class: 'visor-marco' }, lienzo), [{ texto: 'Cerrar' }], 'visor');
  }
  $('dialogo').addEventListener('click', ev => {
    const d = $('dialogo');
    if (ev.target !== d || d.getAttribute('class') !== 'visor') return;
    // El fondo oscuro también recibe el clic como si fuera el diálogo
    const r = d.getBoundingClientRect();
    if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) d.close();
  });
  const infografia = (x, titulo) => h('figure', { class: 'infografia' },
    h('button', { type: 'button', class: 'abrir-visor', title: 'Ver en grande', 'aria-haspopup': 'dialog', onclick: () => verInfografia(x, titulo) },
      h('img', { src: x.imagen, alt: `Infografía que resume: ${titulo}`, width: 1376, height: 768, loading: 'lazy' })));
  const resumenTema = m => m.imagen && h('details', { class: 'resumen-tema' },
    h('summary', null, 'Ver el resumen visual del tema'), infografia(m, m.titulo));

  V.ruta = () => {
    const e = A.estado();
    const cal = previstas();
    const actual = L.siguienteLeccion(A.lista, e);
    const nodos = [];
    const clases = (base, completo, recorrido, es) => `nodo ${base}${completo ? ' hecho' : ''}${recorrido ? ' recorrido' : ''}${es ? ' actual' : ''}`;

    for (const f of A.plan.fases) {
      const ls = f.modulos.flatMap(m => m.lecciones);
      const n = hechas(ls);
      const fechas = ls.map(l => cal.fechas[l.id]).filter(Boolean);
      nodos.push(h('li', { class: clases('estacion', n === ls.length, L.hecha(e, ls[0].id)), id: f.id },
        h('h2', null, `Fase ${f.numero}: ${f.titulo}`),
        h('p', null, rico(f.resumen)),
        h('p', { class: 'menor' }, `${n} de ${ls.length} lecciones` + (fechas.length ? ` · prevista del ${fechaCorta(fechas[0])} al ${fechaCorta(fechas[fechas.length - 1])}` : ''))));
      for (const m of f.modulos) {
        const intentos = e.quizzes[m.id] || [];
        const mejor = intentos.length ? Math.max(...intentos.map(q => q.aciertos)) : null;
        nodos.push(h('li', { class: clases('modulo', false, L.hecha(e, m.lecciones[0].id)) },
          h('h3', null, m.titulo),
          enlace(deCurso('quiz/' + m.id), mejor === null ? 'Hacer el quiz' : `Quiz: ${mejor} de 5`, 'menor'),
          resumenTema(m)));
        for (const l of m.lecciones) {
          const ok = L.hecha(e, l.id);
          const es = actual && actual.id === l.id;
          const marca = A.compartidoCon(l.id).length ? ' · compartida' : '';
          nodos.push(h('li', { class: clases('parada', ok, ok, es) },
            h('a', { href: deCurso('leccion/' + l.id), 'aria-current': es ? 'step' : null }, l.titulo),
            h('span', { class: 'menor' }, ok ? `Terminada el ${fechaCorta(e.lecciones[l.id].hecha)}${marca}`
              : [es ? 'Siguiente · ' : '', `${l.minutos} min`, marca, cal.fechas[l.id] ? ` · ${fechaCorta(cal.fechas[l.id])}` : ''])));
        }
      }
      const deFase = e.quizzesFase[f.id] || [];
      nodos.push(h('li', { class: clases('modulo', false, n === ls.length) },
        h('h3', null, enlace(deCurso('quizfase/' + f.id), 'Quiz de la fase')),
        h('span', { class: 'menor' }, deFase.length ? `Mejor resultado: ${Math.max(...deFase.map(q => q.aciertos))} de ${deFase[0].total}` : 'Repaso acumulativo')));
      const p = e.proyectos[f.id];
      const marcados = p ? p.criterios.filter(i => i < f.proyecto.criterios.length).length : 0;
      nodos.push(h('li', { class: clases('modulo', false, n === ls.length) },
        h('h3', null, enlace(deCurso('proyecto/' + f.id), `Proyecto: ${f.proyecto.titulo}`)),
        h('span', { class: 'menor' }, `${marcados} de ${f.proyecto.criterios.length} criterios`)));
    }
    return vista('', h('h1', null, 'Ruta'),
      h('p', null, 'Es el orden recomendado; puedes abrir cualquier lección.'),
      !cal.fin && cal.quedan ? h('p', null, enlace(deCurso('ajustes'), 'Elige tus días de estudio para ver fechas')) : null,
      actual ? boton('Ir a donde voy', () => {
        const el = document.querySelector('.ruta .actual a');
        el.scrollIntoView({ block: 'center' });
        el.focus({ preventScroll: true });
      }) : null,
      h('ol', { class: 'linea ruta' }, nodos));
  };

  /* ---------- Lección ---------- */
  // Se usa el documento del botón: desde la ventana flotante, el de la principal no tiene el foco
  function copiar(texto, doc) {
    const antiguo = () => {
      const t = h('textarea', { class: 'solo-lector', 'aria-hidden': 'true', value: texto });
      doc.body.append(t);
      t.select();
      const ok = doc.execCommand('copy');
      t.remove();
      return ok ? Promise.resolve() : Promise.reject(new Error('copia no disponible'));
    };
    const { clipboard } = doc.defaultView.navigator;
    const p = clipboard ? clipboard.writeText(texto).catch(antiguo) : antiguo();
    p.then(() => anunciar('Código copiado'), () => anunciar('No se pudo copiar. Selecciona el texto a mano.'));
    return p;
  }

  function bloque(b) {
    switch (b.t) {
      case 'h': return h('h2', null, rico(b.x));
      case 'ul': case 'ol': return h(b.t, null, b.x.map(x => h('li', null, rico(x))));
      case 'code': {
        const bt = boton('Copiar', () => copiar(b.x, bt.ownerDocument).then(() => {
          bt.textContent = 'Copiado';
          setTimeout(() => { bt.textContent = 'Copiar'; }, 2000);
        }, () => {}), 'secundario pequeno');
        return h('div', { class: 'codigo' }, h('div', { class: 'codigo-cab' }, h('span', null, b.lang || 'texto'), bt),
          h('pre', { tabindex: 0 }, h('code', null, b.x)));
      }
      case 'tabla': return h('div', { class: 'tabla', tabindex: 0, role: 'region', 'aria-label': 'Tabla: ' + b.cab.join(', ') }, h('table', { 'data-cols': Math.min(b.cab.length, 4) },
        h('thead', null, h('tr', null, b.cab.map(x => h('th', { scope: 'col' }, rico(x))))),
        h('tbody', null, b.filas.map(f => h('tr', null, f.map(x => h('td', null, rico(x))))))));
      case 'nota': return h('div', { class: 'nota' }, h('strong', null, 'Nota. '), rico(b.x));
      case 'aviso': return h('div', { class: 'aviso' }, h('strong', null, 'Cuidado. '), rico(b.x));
      case 'ejemplos': return h('ul', { class: 'ejemplos', 'aria-label': 'Ejemplos en inglés con su traducción' }, b.x.map(x => h('li', null,
        h('span', { class: 'en', lang: 'en' }, rico(x.en)), ' ', h('span', { class: 'es' }, rico(x.es)))));
      default: return h('p', null, rico(b.x));
    }
  }

  const casilla = (id, texto, marcada, al) =>
    h('label', { class: 'casilla' }, h('input', { type: 'checkbox', id, checked: marcada, onchange: ev => al(ev.target.checked) }), h('span', null, rico(texto)));
  const alternar = (lista, i, si) => { const s = new Set(lista); si ? s.add(i) : s.delete(i); return [...s]; };

  const practica = (id, p, hechos, alMarcar) => h('section', { class: 'practica' },
    h('h2', null, `Práctica: ${p.titulo}`),
    p.pasos.map((paso, n) => casilla(`paso-${n}`, paso, hechos.includes(n), si => {
      mutar(s => { const l = L.registro(s, id); l.pasos = alternar(l.pasos, n, si); });
      alMarcar();
    })),
    h('p', null, h('strong', null, 'Comprueba: '), rico(p.comprobacion)));

  // Lo que muestra la ventana flotante del cronómetro
  A.contenidoFlotante = id => {
    const x = A.porId.get(id);
    if (!x) return h('p', null, 'Esa lección ya no existe.');
    const { leccion } = x;
    const reg = A.estado().lecciones[id];
    return h('div', null,
      h('h1', null, leccion.titulo),
      h('div', { class: 'texto' }, leccion.contenido.map(bloque)),
      // Repintar otra vista borraría lo que se esté escribiendo en ella
      practica(id, leccion.practica, reg ? reg.pasos : [], () => { if (A.ruta().vista === 'leccion') A.repintar(); }));
  };

  function notas(id, texto, guardarEn) {
    const aviso = h('span', { class: 'menor', 'aria-live': 'polite' });
    const area = h('textarea', { id, rows: 6, value: texto, oninput: () => {
      aviso.textContent = '';
      diferir(id, () => { mutar(e => guardarEn(e, area.value)); aviso.textContent = 'Guardado'; });
    } });
    return [area, aviso];
  }

  V.leccion = r => {
    const x = A.porId.get(r.arg);
    if (!x) return V.noencontrada();
    const { fase, modulo, leccion, id, i } = x;
    const e = A.estado();
    const reg = e.lecciones[id] || { pasos: [], nota: '' };
    const terminada = Boolean(reg.hecha);
    const cal = previstas();
    const crono = L.minutosCrono(e, id);
    const otros = A.compartidoCon(id);
    const origen = otros.length && leccion.igual && A.cursos.find(c => c.id === leccion.igual.split(':')[0]);

    let controlCrono;
    if (!e.crono) controlCrono = boton('Iniciar cronómetro', () => { A.iniciarCrono(id); A.repintar(); }, 'secundario', { id: 'iniciar-crono' });
    else controlCrono = h('span', { class: 'menor' }, e.crono.leccion === id
      ? 'El cronómetro está contando esta lección. Contrólalo en la barra del cronómetro.'
      : 'Hay un cronómetro activo en otra lección. Guárdalo para iniciar uno aquí.');

    const minutos = h('input', { type: 'number', id: 'minutos', min: 0, max: 1440, step: 1, value: A.temporal.minutos ?? leccion.minutos,
      oninput: ev => { A.temporal.minutos = ev.target.value; } });
    const terminar = () => {
      A.volcar();
      const marcar = () => {
        const n = Number(minutos.value);
        mutar(s => L.marcarTerminada(s, id, n >= 0 ? n : leccion.minutos, hoy(), Date.now()));
        anunciar('Lección marcada como terminada');
        A.repintar();
        $('desmarcar')?.focus();
      };
      const k = A.estado().crono;
      if (k && k.leccion === id) A.detenerCrono(marcar); else marcar();
    };
    const cierre = h('section', { class: 'cierre' }, terminada
      ? [h('p', null, `Terminada el ${fechaCorta(reg.hecha)}.`),
         boton('Desmarcar', () => { mutar(s => L.desmarcar(s, id)); anunciar('Lección desmarcada'); A.repintar(); $('terminar')?.focus(); }, 'secundario', { id: 'desmarcar' })]
      : [crono ? h('p', null, `Ya registraste ${crono} min con el cronómetro.`)
          : e.crono && e.crono.leccion === id ? h('p', null, 'Al terminar se guardará el tiempo del cronómetro.')
          : h('label', { class: 'en-linea' }, 'Minutos a registrar', minutos),
         boton('Marcar como terminada', terminar, 'principal', { id: 'terminar' })]);

    const ant = A.lista[i - 1], post = A.lista[i + 1];
    return vista('lectura',
      h('p', { class: 'migas' }, enlace(deCurso('ruta/' + fase.id), `Fase ${fase.numero}: ${fase.titulo}`), ` · ${modulo.titulo}`),
      h('h1', null, leccion.titulo),
      h('p', { class: 'objetivo' }, rico(leccion.objetivo)),
      h('p', { class: 'menor' }, `${leccion.minutos} minutos` + (terminada ? ' · terminada' : cal.fechas[id] ? ` · prevista para el ${fechaCorta(cal.fechas[id])}` : '')),
      otros.length ? h('p', { class: 'menor' }, `Tema compartido con ${new Intl.ListFormat('es').format(otros)}: al terminarlo aquí también se marca allí.`,
        // El texto viene del otro curso y sus números de fase son los de allí
        origen ? ` Si el texto menciona un número de fase, es el de ${origen.titulo}.` : null) : null,
      h('div', { class: 'acciones' }, controlCrono),
      leccion.imagen && infografia(leccion, leccion.titulo),
      resumenTema(modulo),
      h('div', { class: 'texto' }, leccion.contenido.map(bloque)),
      practica(id, leccion.practica, reg.pasos, A.sincronizarFlotante),
      h('section', null, h('h2', null, 'Recursos'),
        h('p', { class: 'menor' }, 'Son páginas externas: necesitan internet.'),
        h('ul', { class: 'recursos' }, leccion.recursos.map(rid => {
          const rec = A.plan.recursos[rid], url = rec && L.urlSegura(rec.url);
          if (!url) return null;
          return h('li', null, h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, rec.nombre),
            h('span', { class: 'menor' }, ` ${rec.tipo}, en ${rec.idioma === 'es' ? 'español' : 'inglés'}. ${rec.nota}`));
        }))),
      h('section', null, h('h2', null, h('label', { for: 'nota' }, 'Tus notas')),
        notas('nota', reg.nota, (s, v) => { L.registro(s, id).nota = v; })),
      cierre,
      h('nav', { class: 'paginas', 'aria-label': 'Lecciones' },
        ant ? enlace(deCurso('leccion/' + ant.id), `Anterior: ${ant.leccion.titulo}`) : h('span'),
        post ? enlace(deCurso('leccion/' + post.id), `Siguiente: ${post.leccion.titulo}`) : h('span')),
      h('p', null, enlace(deCurso('quiz/' + modulo.id), 'Quiz del módulo'), ' · ', enlace(deCurso('quizfase/' + fase.id), 'Quiz de la fase'), ' · ', enlace(deCurso('proyecto/' + fase.id), 'Proyecto de la fase')));
  };

  /* ---------- Quiz ---------- */
  // elegir() da las preguntas [{q, modulo, fase}] de cada intento; guardarEn(estado) da la lista donde se anota
  function cuestionario({ elegir, guardarEn, volver, repaso, origen }) {
    const nueva = () => {
      const preguntas = elegir();
      return { n: 0, aciertos: 0, elegida: null, falladas: [], preguntas, ordenes: preguntas.map(({ q }) => L.barajar(q.o.map((_, i) => i))) };
    };
    const t = A.temporal.quiz || (A.temporal.quiz = nueva());
    const total = t.preguntas.length;
    const cuerpo = h('div', null);
    const pintarPregunta = () => {
      if (t.n >= total) {
        const aprobado = t.aciertos >= Math.ceil(total * 0.8);
        cuerpo.replaceChildren(
          h('h2', { id: 'foco', tabindex: -1 }, `${t.aciertos} de ${total}: ${aprobado ? 'aprobado' : 'todavía no'}`),
          h('p', null, aprobado ? 'Buen trabajo.' : `Necesitas ${Math.ceil(total * 0.8)} aciertos. Repasa las lecciones y repite.`),
          repaso && t.falladas.length ? h('div', null,
            h('h3', null, 'Qué repasar'),
            h('ul', null, [...new Set(t.falladas)].map(m =>
              h('li', null, enlace(deCurso('leccion/' + m.lecciones[0].id), m.titulo), ` · ${plural(t.falladas.filter(x => x === m).length, 'fallo', 'fallos')}`)))) : '',
          h('div', { class: 'acciones' },
            boton('Repetir quiz', () => { Object.assign(t, nueva()); pintarPregunta(); $('foco').focus(); }, 'principal'),
            enlace(volver, 'Volver a las lecciones', 'boton secundario')));
        return;
      }
      const { q, modulo, fase } = t.preguntas[t.n];
      const respondida = t.elegida !== null;
      const opciones = t.ordenes[t.n].map(i => {
        const marca = !respondida ? '' : i === q.c ? ' correcta' : i === t.elegida ? ' incorrecta' : '';
        return h('li', null, h('button', { type: 'button', class: 'opcion' + marca, disabled: respondida, onclick: () => {
          t.elegida = i;
          if (i === q.c) t.aciertos++; else t.falladas.push(modulo);
          pintarPregunta();
          $('foco').focus();
          anunciar(i === q.c ? 'Correcto' : 'Incorrecto');
        } }, rico(q.o[i]), marca ? h('span', { class: 'veredicto' }, i === q.c ? ' (correcta)' : ' (tu respuesta)') : null));
      });
      cuerpo.replaceChildren(
        h('p', { class: 'menor' }, `Pregunta ${t.n + 1} de ${total}` + (origen ? ` · ${origen(fase)}` : '')),
        h('h2', null, rico(q.p)),
        h('ul', { class: 'opciones' }, opciones),
        respondida ? h('div', { class: 'nota', id: 'foco', tabindex: -1 },
          h('strong', null, t.elegida === q.c ? 'Correcto. ' : 'No es esa. '), rico(q.e)) : '',
        respondida ? boton(t.n + 1 === total ? 'Ver resultado' : 'Siguiente pregunta', () => {
          t.n++;
          t.elegida = null;
          if (t.n === total) mutar(s => guardarEn(s).push({ fecha: hoy(), aciertos: t.aciertos, total, ts: Date.now() }));
          pintarPregunta();
          const d = cuerpo.querySelector('h2');
          d.tabIndex = -1;
          d.focus();
        }, 'principal') : '');
    };
    pintarPregunta();
    return cuerpo;
  }

  V.quiz = r => {
    let fase, modulo;
    for (const f of A.plan.fases) for (const m of f.modulos) if (m.id === r.arg) { fase = f; modulo = m; }
    if (!modulo) return V.noencontrada();
    return vista('lectura', h('p', { class: 'migas' }, enlace(deCurso('ruta/' + fase.id), `Fase ${fase.numero}: ${fase.titulo}`)),
      h('h1', null, `Quiz: ${modulo.titulo}`), cuestionario({
        elegir: () => modulo.quiz.map(q => ({ q, modulo, fase })),
        guardarEn: s => s.quizzes[modulo.id] || (s.quizzes[modulo.id] = []),
        volver: deCurso('leccion/' + modulo.lecciones[0].id)
      }));
  };

  // Al cerrar una fase: mezcla sus preguntas con otras de fases anteriores
  V.quizfase = r => {
    const fase = A.plan.fases.find(f => f.id === r.arg);
    if (!fase) return V.noencontrada();
    return vista('lectura', h('p', { class: 'migas' }, enlace(deCurso('ruta/' + fase.id), `Fase ${fase.numero}: ${fase.titulo}`)),
      h('h1', null, `Quiz de la fase: ${fase.titulo}`),
      h('p', { class: 'menor' }, 'Mezcla preguntas de esta fase con otras de fases anteriores que ya empezaste. Cambian en cada intento.'),
      cuestionario({
        elegir: () => L.preguntasDeFase(A.plan.fases, fase.id, A.estado()),
        guardarEn: s => s.quizzesFase[fase.id] || (s.quizzesFase[fase.id] = []),
        volver: deCurso('ruta/' + fase.id), repaso: true,
        origen: f => (f === fase ? 'esta fase' : `repaso de la fase ${f.numero}`)
      }));
  };

  /* ---------- Proyecto ---------- */
  V.proyecto = r => {
    const fase = A.plan.fases.find(f => f.id === r.arg);
    if (!fase) return V.noencontrada();
    const p = fase.proyecto;
    const reg = A.estado().proyectos[fase.id] || { criterios: [], enlace: '', notas: '' };
    const registro = s => s.proyectos[fase.id] || (s.proyectos[fase.id] = { criterios: [], enlace: '', notas: '' });
    const destino = h('p', null);
    const error = h('p', { class: 'error', 'aria-live': 'polite' });
    const mostrar = v => {
      const url = L.urlSegura(v);
      destino.replaceChildren(url ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, 'Abrir el entregable') : '');
      error.textContent = v.trim() && !url ? 'El enlace debe empezar por http:// o https://' : '';
    };
    const campo = h('input', { type: 'url', id: 'enlace', value: reg.enlace, placeholder: 'https://', oninput: () => {
      mostrar(campo.value);
      diferir('enlace', () => mutar(s => { if (!campo.value.trim() || L.urlSegura(campo.value)) registro(s).enlace = campo.value.trim(); }));
    } });
    mostrar(reg.enlace);
    return vista('lectura',
      h('p', { class: 'migas' }, enlace(deCurso('ruta/' + fase.id), `Fase ${fase.numero}: ${fase.titulo}`)),
      h('h1', null, p.titulo),
      h('p', null, rico(p.descripcion)),
      h('section', null, h('h2', null, 'Criterios'),
        p.criterios.map((c, n) => casilla(`criterio-${n}`, c, reg.criterios.includes(n),
          si => mutar(s => { const x = registro(s); x.criterios = alternar(x.criterios, n, si); })))),
      h('section', null, h('h2', null, 'Entregable'),
        h('label', null, 'Enlace (opcional)', campo), error, destino,
        h('label', { for: 'notas-proyecto' }, 'Notas'),
        notas('notas-proyecto', reg.notas, (s, v) => { registro(s).notas = v; })));
  };

  /* ---------- Sesión de tarjetas (Repaso y Práctica libre) ---------- */
  const activasAhora = () => L.tarjetasActivas(A.plan.fases, A.estado());
  function sinTarjetas() {
    const sig = L.siguienteLeccion(A.lista, A.estado());
    return [h('p', null, 'Aún no hay tarjetas. Las de cada módulo entran al terminar su primera lección.'),
      sig ? h('p', null, enlace(deCurso('leccion/' + sig.id), 'Ir a la siguiente lección', 'boton principal')) : ''];
  }

  // t: { cola, hechas, aciertos, visible }. sigue(registro) dice si una tarjeta continúa en la cola;
  // final(activas, repintar) da lo que se ve al vaciarla
  function sesionTarjetas({ t, sigue, textos: [mal, bien], calificar, final }) {
    const activas = new Map(activasAhora().map(x => [x.id, x]));
    const cuerpo = h('div', null);
    const enfocar = () => $('foco')?.focus({ preventScroll: true });
    const repintar = () => { pintarTarjeta(); enfocar(); };
    const pintarTarjeta = () => {
      const e = A.estado();
      // Otra pestaña pudo calificar o desmarcar mientras tanto
      t.cola = t.cola.filter(id => activas.has(id) && sigue(e.tarjetas[id]));
      if (!t.cola.length) return cuerpo.replaceChildren(...final(activas, repintar));
      const c = activas.get(t.cola[0]);
      cuerpo.replaceChildren(
        h('p', { class: 'menor' }, `Quedan ${t.cola.length} · ${c.modulo.titulo} · caja ${e.tarjetas[c.id]?.caja || 1} de 5`),
        h('div', { class: 'tarjeta', id: 'foco', tabindex: -1, 'aria-live': 'polite' },
          h('p', { class: 'frente' }, rico(c.f)),
          t.visible ? h('p', { class: 'reverso' }, rico(c.r)) : ''),
        t.visible
          ? h('div', { class: 'acciones' }, boton(mal, () => responder(false), 'secundario', { id: 'fallo' }), boton(bien, () => responder(true), 'principal', { id: 'acierto' }))
          : h('div', { class: 'acciones' }, boton('Mostrar respuesta (espacio)', mostrar, 'principal', { id: 'mostrar' })));
    };
    function mostrar() { t.visible = true; repintar(); }
    function responder(acierto) {
      calificar(t.cola[0], acierto);
      t.cola.shift();
      t.hechas++;
      if (acierto) t.aciertos++;
      t.visible = false;
      repintar();
    }
    t.tecla = ev => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || !t.cola.length) return;
      if (ev.target.closest && ev.target.closest('input, textarea, select, dialog')) return;
      if (ev.key === ' ' && !t.visible && !ev.target.closest('button, a')) { ev.preventDefault(); mostrar(); }
      else if (t.visible && (ev.key === '1' || ev.key === '2')) { ev.preventDefault(); responder(ev.key === '2'); }
    };
    pintarTarjeta();
    return cuerpo;
  }
  const nuevaSesion = cola => ({ cola, hechas: 0, aciertos: 0, visible: false });
  document.addEventListener('keydown', ev => {
    if (!A.curso) return;
    const { vista: v } = A.ruta();
    if (v === 'repaso' || v === 'practica') A.temporal[v]?.tecla(ev);
  });

  /* ---------- Ámbito de estudio: todo, una fase, un módulo o una caja ---------- */
  // El arg es 'todas', 'todas-c3', 'f01', 'f01-m2' o 'f01-c3'; cualquier otra cosa da null. Sin fase = todas
  function ambito(arg) {
    const enCaja = n => c => (A.estado().tarjetas[c.id]?.caja || 1) === n;
    const cajaDe = id => [1, 2, 3, 4, 5].find(n => arg === `${id}-c${n}`);
    if (arg === 'todas') return { filtro: () => true };
    const global = cajaDe('todas');
    if (global) return { caja: global, filtro: enCaja(global) };
    for (const fase of A.plan.fases) {
      if (arg === fase.id) return { fase, filtro: c => c.fase === fase };
      const modulo = fase.modulos.find(m => m.id === arg);
      if (modulo) return { fase, modulo, filtro: c => c.modulo === modulo };
      const caja = cajaDe(fase.id);
      if (caja) return { fase, caja, filtro: c => c.fase === fase && enCaja(caja)(c) };
    }
    return null;
  }
  const tituloFase = f => (f ? `Fase ${f.numero}: ${f.titulo}` : 'Todas las fases');
  const idAmbito = fase => (fase ? fase.id : 'todas');
  const migasCajas = fase => h('p', { class: 'migas' }, enlace(deCurso('cajas/' + idAmbito(fase)), `Cajas · ${tituloFase(fase)}`));
  const sinDelAmbito = a => a.modulo
    ? 'Las tarjetas de este módulo entran al terminar su primera lección.'
    : 'Las tarjetas de esta fase entran al terminar la primera lección de cada módulo.';
  const proximaDe = tarjetas => tarjetas.map(c => A.estado().tarjetas[c.id]?.proxima).filter(Boolean).sort()[0];

  /* ---------- Repaso ---------- */
  V.repaso = r => {
    const a = r.arg ? ambito(r.arg) : null;
    // El repaso global es el del menú, sin argumento
    if (r.arg && (!a || !a.fase || a.caja)) return V.noencontrada();
    const t = A.temporal.repaso || (A.temporal.repaso = nuevaSesion(pendientesRepaso().filter(a ? a.filtro : () => true).map(x => x.id)));
    return vista('lectura', a ? migasCajas(a.fase) : null, h('h1', null, 'Repaso'),
      a ? h('p', { class: 'menor' }, a.modulo ? `Solo el módulo «${a.modulo.titulo}» (Fase ${a.fase.numero}).` : `Solo la ${tituloFase(a.fase)}.`) : null,
      sesionTarjetas({
        t, textos: ['Fallé (1)', 'Acerté (2)'],
        sigue: registro => L.tocaRepasar(registro, hoy()),
        calificar: (id, acierto) => {
          mutar(s => {
            s.tarjetas[id] = L.calificar(s.tarjetas[id], acierto, hoy());
            s.repasos[hoy()] = (s.repasos[hoy()] || 0) + 1;
          });
          anunciar(acierto ? 'Acierto anotado' : 'Fallo anotado');
        },
        final: activas => {
          if (!activas.size) return sinTarjetas();
          const suyas = [...activas.values()].filter(a ? a.filtro : () => true);
          if (a && !suyas.length) return [h('p', null, sinDelAmbito(a)), h('p', null, enlace(deCurso('cajas/' + a.fase.id), 'Volver a las cajas'))];
          const proxima = proximaDe(suyas);
          const otra = a && pendientesRepaso().find(c => c.fase !== a.fase)?.fase;
          return [h('h2', { id: 'foco', tabindex: -1 }, t.hechas ? `Repaso terminado: ${plural(t.hechas, 'tarjeta', 'tarjetas')}` : 'Nada pendiente hoy'),
            h('p', null, proxima ? `La próxima toca el ${fechaCorta(proxima)}.` : ''),
            a ? h('p', null, enlace(deCurso('cajas/' + a.fase.id), 'Volver a las cajas'),
              otra ? [' · ', enlace(deCurso('repaso/' + otra.id), `Seguir con la fase ${otra.numero}: ${otra.titulo}`)] : null)
              : h('p', null, enlace(deCurso(), 'Volver a Hoy'), ' · ', enlace(deCurso('cajas'), 'Ver las cajas'))];
        }
      }));
  };

  /* ---------- Cajas de Leitner ---------- */
  const SIGNIFICADOS = ['Todavía no la dominas', 'La recuerdas con esfuerzo', 'La recuerdas bien', 'La recuerdas casi siempre', 'La dominas'];
  const cada = dias => `cada ${plural(dias, 'día', 'días')}`;
  const enCajas = filtro => L.repartirEnCajas(activasAhora().filter(filtro), A.estado(), hoy());
  const oculto = texto => h('span', { class: 'solo-lector' }, texto);

  function detalleCaja({ fase, caja }) {
    const e = A.estado();
    const { dias, tarjetas } = enCajas(c => !fase || c.fase === fase)[caja - 1];
    return vista('lectura', migasCajas(fase),
      h('h1', null, `Caja ${caja}`),
      h('p', null, `Se repasa ${cada(dias)}. ${SIGNIFICADOS[caja - 1]}.`),
      tarjetas.length ? [
        h('p', null, enlace(deCurso(`practica/${idAmbito(fase)}-c${caja}`), 'Practicar esta caja', 'boton principal')),
        h('ul', { class: 'caja-lista' }, tarjetas.map(c => {
          const registro = e.tarjetas[c.id];
          return h('li', null,
            h('details', null, h('summary', null, rico(c.f)), h('p', null, rico(c.r))),
            h('p', { class: 'menor' }, `${fase ? '' : `Fase ${c.fase.numero} · `}${c.modulo.titulo} · ${L.tocaRepasar(registro, hoy()) ? 'Toca hoy' : `Toca el ${fechaCorta(registro.proxima)}`}`));
        }))
      ] : h('p', null, 'Esta caja está vacía.'));
  }

  V.cajas = r => {
    const a = r.arg ? ambito(r.arg) : null;
    if (r.arg && (!a || a.modulo)) return V.noencontrada();
    if (a?.caja) return detalleCaja(a);
    const cabecera = [h('h1', null, 'Cajas de Leitner'),
      h('p', null, 'Cada acierto sube la tarjeta una caja y se repasa con menos frecuencia; un fallo la devuelve a la 1.')];
    const activas = activasAhora();
    if (!activas.length) return vista('', cabecera, sinTarjetas());
    const pendientes = pendientesRepaso();
    const nPendientes = f => (f ? pendientes.filter(c => c.fase === f) : pendientes).length;
    const conTarjetas = A.plan.fases.filter(f => activas.some(c => c.fase === f));
    const fase = a ? a.fase : conTarjetas.find(nPendientes) || conTarjetas[0]; // undefined: todas
    const selector = h('nav', { 'aria-label': 'Fases' }, h('ul', { class: 'fases-cajas' }, [undefined, ...conTarjetas].map(f => {
      const n = nPendientes(f);
      return h('li', null, h('a', { href: deCurso('cajas/' + idAmbito(f)), 'aria-current': f === fase ? 'page' : null },
        f ? [`Fase ${f.numero}`, oculto(`: ${f.titulo}`)] : ['Todas', oculto(' las fases')], n ? [oculto(', '), h('span', { class: 'menor' }, `${n} hoy`)] : null));
    })));
    const suyas = fase ? activas.filter(c => c.fase === fase) : activas;
    if (!suyas.length) return vista('', cabecera, selector,
      h('p', null, sinDelAmbito({ fase })),
      h('p', null, enlace(deCurso('ruta/' + fase.id), 'Ver la fase')));

    const hoyFase = nPendientes(fase);
    const total = (fase ? fase.modulos : A.plan.fases.flatMap(f => f.modulos)).reduce((n, m) => n + m.tarjetas.length, 0);
    const casillero = c => h('li', null, h('a', { href: deCurso(`cajas/${idAmbito(fase)}-c${c.caja}`), id: 'caja-' + c.caja, class: c.pendientes ? 'con-pendientes' : null },
      h('span', { class: 'caja-nombre' }, `Caja ${c.caja}`), oculto(': '),
      h('span', { class: 'caja-numero' }, String(c.tarjetas.length)), oculto(c.tarjetas.length === 1 ? ' tarjeta, ' : ' tarjetas, '),
      h('span', { class: 'menor' }, cada(c.dias)), oculto(', '),
      h('span', { class: 'caja-hoy menor' }, c.pendientes ? `${c.pendientes} hoy` : c.proxima ? `Toca el ${fechaCorta(c.proxima)}` : 'Vacía')));
    return vista('', cabecera, selector,
      h('h2', null, tituloFase(fase)),
      h('p', null, hoyFase ? `${plural(hoyFase, 'tarjeta toca', 'tarjetas tocan')} hoy` : `Nada pendiente hoy. La próxima toca el ${fechaCorta(proximaDe(suyas))}.`),
      h('div', { class: 'acciones' },
        hoyFase ? enlace(deCurso(fase ? 'repaso/' + fase.id : 'repaso'), fase ? 'Repasar esta fase' : 'Repasar todo', 'boton principal') : null,
        enlace(deCurso('practica/' + idAmbito(fase)), fase ? 'Practicar esta fase' : 'Practicar todo', 'boton secundario')),
      h('ol', { class: 'cajas' }, enCajas(c => !fase || c.fase === fase).map(casillero)),
      h('section', { class: 'cajas-avance' }, h('h3', null, fase ? 'Avance por módulo' : 'Avance por fase'),
        h('p', { class: 'menor' }, 'Cuenta las tarjetas dominadas: las de las cajas 4 y 5.'),
        h('ul', { class: 'avances' }, [...new Set(suyas.map(c => (fase ? c.modulo : c.fase)))].map(x => {
          const es = c => c.modulo === x || c.fase === x;
          const delGrupo = suyas.filter(es);
          const dominadas = delGrupo.filter(c => (A.estado().tarjetas[c.id]?.caja || 1) >= 4).length;
          const tocan = pendientes.filter(es).length;
          return fila([enlace(deCurso(fase ? 'leccion/' + x.lecciones[0].id : 'cajas/' + x.id), fase ? x.titulo : tituloFase(x)),
            tocan ? h('a', { href: deCurso('repaso/' + x.id), class: 'repasar-modulo' }, `Repasar ${tocan}`, oculto(`: ${x.titulo}`)) : null],
            dominadas, delGrupo.length, `${dominadas} de ${delGrupo.length}`);
        }))),
      h('p', { class: 'menor' }, suyas.length < total
        ? `${suyas.length} de ${total} tarjetas ${fase ? 'de esta fase' : 'del curso'} en tus cajas. Las demás entran al terminar la primera lección de su módulo.`
        : `Todas las tarjetas ${fase ? 'de esta fase' : 'del curso'} están en tus cajas.`));
  };

  /* ---------- Práctica libre: no escribe nada en el estado ---------- */
  V.practica = r => {
    const a = r.arg ? ambito(r.arg) : null;
    if (r.arg && !a) return V.noencontrada();
    const volver = deCurso('cajas/' + idAmbito(a?.fase));
    const nueva = () => nuevaSesion(L.barajar(activasAhora().filter(a ? a.filtro : () => true).map(x => x.id)));
    let t = A.temporal.practica;
    // Una cola que nunca tuvo tarjetas se vuelve a armar: otra pestaña pudo añadirlas
    if (!t || (!t.cola.length && !t.hechas)) t = A.temporal.practica = nueva();
    return vista('lectura',
      migasCajas(a?.fase),
      h('h1', null, 'Práctica libre'),
      a ? h('p', null, tituloFase(a.fase), a.modulo ? ` · Módulo: ${a.modulo.titulo}` : a.caja ? ` · Caja ${a.caja}` : '') : null,
      h('p', { class: 'menor' }, 'No cambia las cajas ni las fechas.'),
      sesionTarjetas({
        t, textos: ['No la sabía (1)', 'La sabía (2)'],
        sigue: () => true,
        calificar: () => {},
        final: (activas, repintar) => {
          if (!activas.size) return sinTarjetas();
          if (!t.hechas) return [h('p', null, a?.caja ? 'Esta caja está vacía.' : a ? sinDelAmbito(a) : 'No hay tarjetas que practicar.'),
            h('p', null, enlace(volver, 'Volver a las cajas'))];
          return [h('h2', { id: 'foco', tabindex: -1 }, `Sabías ${t.aciertos} de ${t.hechas}`),
            h('div', { class: 'acciones' },
              boton('Practicar otra vez', () => { Object.assign(t, nueva()); repintar(); }, 'principal'),
              enlace(volver, 'Volver a las cajas', 'boton secundario'))];
        }
      }));
  };

  /* ---------- Progreso ---------- */
  V.progreso = () => {
    const e = A.estado();
    const semanas = L.minutosPorSemana(e.sesiones, hoy(), 8);
    const maximo = Math.max(e.config.minutosSemana, ...semanas.map(s => s.minutos));
    const nombreModulo = new Map(A.plan.fases.flatMap(f => f.modulos.map(m => [m.id, m.titulo])));
    const nombreFase = new Map(A.plan.fases.map(f => [f.id, `Fase ${f.numero}: ${f.titulo}`]));
    const conNombre = (intentos, nombres, ruta) => Object.entries(intentos).filter(([id, v]) => v.length && nombres.has(id))
      .map(([id, v]) => ({ id, v, nombre: nombres.get(id), href: deCurso(ruta + id) }));
    // "f03" ordena detrás de "f03-m4": el quiz de fase va al final de la suya
    const quizzes = [...conNombre(e.quizzes, nombreModulo, 'quiz/'), ...conNombre(e.quizzesFase, nombreFase, 'quizfase/')]
      .sort((a, b) => (a.id + '-n').localeCompare(b.id + '-n'));

    const actividad = [];
    for (const s of e.sesiones) if (s.origen === 'crono' && A.porId.has(s.leccion))
      actividad.push({ fecha: s.fecha, ts: s.ts, texto: `${s.minutos} min en «${A.porId.get(s.leccion).leccion.titulo}»` });
    for (const [id, l] of Object.entries(e.lecciones)) if (l.hecha && A.porId.has(id))
      actividad.push({ fecha: l.hecha, ts: l.ts, texto: `Terminaste «${A.porId.get(id).leccion.titulo}»` });
    for (const { v, nombre } of quizzes) for (const q of v)
      actividad.push({ fecha: q.fecha, ts: q.ts, texto: `Quiz de «${nombre}»: ${q.aciertos} de ${q.total}` });
    for (const [fecha, n] of Object.entries(e.repasos))
      actividad.push({ fecha, ts: 0, texto: `Repasaste ${plural(n, 'tarjeta', 'tarjetas')}` });
    actividad.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.ts - a.ts);

    const total = e.sesiones.reduce((t, s) => t + s.minutos, 0);
    return vista('', h('h1', null, 'Progreso'),
      h('p', null, `${plural(hechas(A.lista.map(x => x.leccion)), 'lección terminada', 'lecciones terminadas')} de ${A.lista.length} · ${L.duracion(total)} de estudio.`),
      h('section', null, h('h2', null, 'Por fase'), h('ul', { class: 'avances' }, A.plan.fases.map(f => {
        const ls = f.modulos.flatMap(m => m.lecciones);
        return fila(enlace(deCurso('ruta/' + f.id), f.titulo), hechas(ls), ls.length, `${hechas(ls)} de ${ls.length}`);
      }))),
      h('section', null, h('h2', null, 'Minutos por semana'),
        h('p', { class: 'menor' }, `Meta: ${e.config.minutosSemana} minutos.`),
        h('ul', { class: 'avances' }, semanas.map(s => fila(`Desde ${fechaCorta(s.lunes)}`, s.minutos, maximo, `${s.minutos} min`)))),
      h('section', null, h('h2', null, 'Quizzes'), quizzes.length
        ? h('div', { class: 'tabla', tabindex: 0 }, h('table', null,
          h('thead', null, h('tr', null, ['Quiz', 'Último', 'Mejor', 'Intentos'].map(c => h('th', { scope: 'col' }, c)))),
          h('tbody', null, quizzes.map(({ v, nombre, href }) => h('tr', null,
            h('td', null, enlace(href, nombre)), h('td', null, `${v[v.length - 1].aciertos}/${v[v.length - 1].total}`),
            h('td', null, `${Math.max(...v.map(q => q.aciertos))}/${v[0].total}`), h('td', null, String(v.length)))))))
        : h('p', null, 'Todavía no has hecho ningún quiz. Encontrarás uno al final de cada módulo y otro al final de cada fase.')),
      h('section', null, h('h2', null, 'Actividad reciente'), actividad.length
        ? h('ul', { class: 'actividad' }, actividad.slice(0, 20).map(a => h('li', null, h('span', { class: 'menor' }, fechaCorta(a.fecha)), ' ', a.texto)))
        : h('p', null, 'Aún no hay actividad. Aparecerá cuando estudies tu primera lección.')));
  };

  /* ---------- Buscar ---------- */
  function buscar(q) {
    const e = A.estado();
    const res = [];
    const probar = (grupo, titulo, href, texto) => {
      if (L.coincide(`${titulo} ${texto}`, q)) res.push({ grupo, titulo, href, extracto: L.extracto(texto, q) });
    };
    for (const x of A.lista) {
      const l = x.leccion;
      const contenido = l.contenido.flatMap(b => b.t === 'ejemplos' ? b.x.flatMap(j => [j.en, j.es]) : [b.x, b.cab, b.filas].flat(3).filter(Boolean));
      const texto = [l.objetivo, ...contenido, l.practica.titulo, ...l.practica.pasos].join(' ');
      probar('Lecciones', l.titulo, deCurso('leccion/' + x.id), texto);
      if (e.lecciones[x.id]?.nota) probar('Tus notas', l.titulo, deCurso('leccion/' + x.id), e.lecciones[x.id].nota);
    }
    for (const f of A.plan.fases) {
      const p = e.proyectos[f.id];
      if (p?.notas) probar('Tus notas', f.proyecto.titulo, deCurso('proyecto/' + f.id), p.notas);
      for (const m of f.modulos) for (const t of m.tarjetas) probar('Tarjetas', t.f, deCurso('leccion/' + m.lecciones[0].id), t.r);
    }
    return res;
  }

  V.buscar = r => {
    const cursoId = A.curso.id;
    const ejemplo = EJEMPLO_BUSQUEDA[cursoId];
    const salida = h('div', null);
    const estadoBusqueda = h('p', { class: 'menor', 'aria-live': 'polite' });
    const ejecutar = q => {
      if (!q.trim()) {
        estadoBusqueda.textContent = `Escribe un término${ejemplo ? `, por ejemplo «${ejemplo}»` : ''}. No importan las tildes.`;
        salida.replaceChildren();
        return;
      }
      const res = buscar(q);
      estadoBusqueda.textContent = res.length ? plural(res.length, 'resultado', 'resultados') + (res.length > 60 ? ', se muestran los primeros de cada grupo' : '')
        : `Nada coincide con «${q}». Prueba con menos palabras.`;
      salida.replaceChildren(...['Tus notas', 'Lecciones', 'Tarjetas'].map(g => {
        const items = res.filter(x => x.grupo === g).slice(0, 30);
        return items.length ? h('section', null, h('h2', null, g), h('ul', { class: 'resultados' },
          items.map(x => h('li', null, enlace(x.href, x.titulo), h('p', { class: 'menor' }, x.extracto))))) : '';
      }));
    };
    let q = A.temporal.q ?? r.consulta.get('q') ?? '';
    const campo = h('input', { type: 'search', id: 'q', value: q, autocomplete: 'off', oninput: () => {
      q = A.temporal.q = campo.value;
      diferir('buscar', () => {
        // Al volcarse por una navegación la dirección ya es otra: no hay que deshacerla
        const aqui = A.ruta();
        if (aqui.curso === cursoId && aqui.vista === 'buscar')
          try { history.replaceState(null, '', deCurso('buscar') + (q ? '?q=' + encodeURIComponent(q) : '')); } catch { /* file:// restringido */ }
        ejecutar(q);
      });
    } });
    ejecutar(q);
    return vista('lectura', h('h1', null, 'Buscar'), h('label', null, 'Lecciones, tarjetas y tus notas', campo), estadoBusqueda, salida);
  };

  /* ---------- Ajustes ---------- */
  function descargar(nombre, texto) {
    // Instalada en iPhone o iPad no hay descargas: se ofrece el menú Compartir (Guardar en Archivos)
    if (navigator.standalone === true && navigator.canShare) {
      const files = [new File([texto], nombre, { type: 'application/json' })];
      if (navigator.canShare({ files })) {
        navigator.share({ files }).catch(e => {
          if (e.name !== 'AbortError') dialogo('No se pudo exportar', h('p', null, 'Vuelve a intentarlo.'), [{ texto: 'Cerrar' }]);
        });
        return;
      }
    }
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    const a = h('a', { href: url, download: nombre });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function importar(archivo) {
    const curso = A.curso;
    const fallo = texto => dialogo('No se pudo importar', h('p', null, texto), [{ texto: 'Cerrar' }]);
    if (archivo.size > 5e6) return fallo('El archivo es demasiado grande para ser una copia de tus datos.');
    archivo.text().then(texto => {
      if (A.curso !== curso) return; // se cambió de curso mientras se leía
      let datos;
      try { datos = JSON.parse(texto.replace(/^\uFEFF/, '')); } catch { return fallo('El archivo no es un JSON válido.'); }
      const r = L.limpiarEstado(datos, hoy(), A.ids);
      if (!r.ok) return fallo(r.errores.slice(0, 3).join(' '));
      // Los cursos comparten ids: sin esto, la copia de uno sustituiría el progreso de otro.
      // Las copias sin marca son de antes de que hubiera varios cursos, es decir, de cyber.
      const origen = datos.curso ?? 'cyber';
      if (origen !== curso.id) {
        const otro = A.cursos.find(c => c.id === origen);
        return fallo(`Esta copia es de ${otro ? `«${otro.titulo}»` : 'otro curso'}, no de «${curso.titulo}». Impórtala desde los Ajustes de su curso.`);
      }
      const n = Object.values(r.estado.lecciones).filter(l => l.hecha).length;
      dialogo('¿Reemplazar tus datos?', h('div', null,
        h('p', null, `La copia tiene ${plural(n, 'lección terminada', 'lecciones terminadas')}. Sustituirá todo lo que hay ahora en «${curso.titulo}».${globalThis.Sincronizacion?.conexion() ? ' También se aplicará en tus otros dispositivos sincronizados.' : ''}`),
        r.descartados ? h('p', null, `Se descartarán ${plural(r.descartados, 'entrada desconocida', 'entradas desconocidas')}.`) : null), [
        { texto: 'Reemplazar', clase: 'principal', al: () => {
          r.estado.crono = null;
          A.reemplazarEstado(r.estado);
          A.temporal = {};
          A.repintar();
          anunciar('Copia importada');
        } },
        { texto: 'Cancelar' }
      ]);
    }, () => fallo('No se pudo leer el archivo.'));
  }

  // Es común a todos los cursos: se conecta una vez por dispositivo
  function sincronizacion() {
    const S = globalThis.Sincronizacion;
    if (!S) return null;
    const con = S.conexion();
    const externo = (href, texto) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, texto);
    const estado = h('p', { id: 'sinc-estado', role: 'status' }, S.texto());
    const titulo = h('h2', null, 'Sincronizar dispositivos');
    if (con) return h('section', null, titulo,
      h('p', null, 'El progreso de todos los cursos se guarda en ', externo('https://github.com/' + con.repo, con.repo), '. Se sincroniza solo al abrir la aplicación y poco después de cada cambio.'),
      estado,
      h('div', { class: 'acciones' }, boton('Sincronizar ahora', () => S.sincronizar(), 'principal'),
        boton('Desconectar', () => dialogo('¿Desconectar este dispositivo?',
          h('p', null, 'Se borrará la clave de este dispositivo. Tu progreso se queda aquí y en GitHub, pero dejará de sincronizarse.'),
          [{ texto: 'Desconectar', clase: 'principal', al: () => { S.desconectar(); setTimeout(A.repintar); } }, { texto: 'Cancelar' }]))));

    const repo = h('input', { type: 'text', id: 'sinc-repo', placeholder: 'tu-usuario/progreso-estudio', autocapitalize: 'none', autocomplete: 'off', spellcheck: 'false' });
    const clave = h('input', { type: 'password', id: 'sinc-clave', placeholder: 'github_pat_…', autocomplete: 'off' });
    const conectar = h('button', { type: 'button', class: 'boton principal', onclick: async () => {
      conectar.disabled = true;
      const bien = await S.conectar(repo.value, clave.value);
      conectar.disabled = false;
      if (bien && A.ruta().vista === 'ajustes') { anunciar('Dispositivo conectado'); A.repintar(); }
    } }, 'Conectar');
    return h('section', null, titulo,
      h('p', null, 'Lleva el progreso de todos los cursos entre tu computadora y tu celular con un repositorio privado de tu cuenta de GitHub. Conecta cada dispositivo una vez.'),
      h('ol', null,
        h('li', null, externo('https://github.com/new?name=progreso-estudio&visibility=private', 'Crea un repositorio privado'), ' (solo la primera vez).'),
        h('li', null, externo('https://github.com/settings/personal-access-tokens/new?name=Rutas+de+estudio&contents=write', 'Crea una clave'),
          '. En «Repository access» elige «Only select repositories» y ese repositorio; en «Permissions», «Contents» con «Read and write».'),
        h('li', null, 'Pega aquí los dos datos. Quien tenga la clave puede leer y cambiar tu progreso: no la compartas.')),
      h('label', null, 'Repositorio', repo), h('label', null, 'Clave de acceso', clave),
      estado, h('div', { class: 'acciones' }, conectar));
  }

  V.ajustes = () => {
    const e = A.estado();
    const tema = h('select', { id: 'tema', onchange: () => { mutar(s => { s.config.tema = tema.value; }); A.repintar(); } },
      [['sistema', 'Como el sistema'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([v, t]) => h('option', { value: v }, t)));
    tema.value = e.config.tema;
    const archivo = h('input', { type: 'file', id: 'archivo', accept: '.json,application/json', onchange: () => {
      if (archivo.files[0]) importar(archivo.files[0]);
      archivo.value = '';
    } });
    let danadas = [];
    try { danadas = Object.keys(localStorage).filter(k => k.startsWith(A.claveDanada() + '.')); } catch { /* sin acceso */ }
    const curso = A.curso;
    const conectado = Boolean(globalThis.Sincronizacion?.conexion());
    const enTodos = conectado ? ' También se aplicará en tus otros dispositivos sincronizados.' : '';
    const vuelven = A.tieneCompartidos() ? ' Los temas compartidos que estén terminados en otro curso volverán a aparecer aquí.' : '';

    return vista('lectura', h('h1', null, 'Ajustes'),
      h('section', null, h('h2', null, 'Plan semanal'), formPlan(() => A.repintar())),
      h('section', null, h('h2', null, 'Apariencia'), h('label', null, 'Tema', tema)),
      sincronizacion(),
      h('section', null, h('h2', null, 'Copia de seguridad'),
        h('p', null, `${conectado ? '' : 'Tus datos viven solo en este navegador. '}La copia incluye solo «${curso.titulo}»: guárdala de vez en cuando.`),
        h('div', { class: 'acciones' }, boton('Exportar copia', () => {
          A.volcar();
          descargar(`${curso.id}-${hoy()}.json`, JSON.stringify({ curso: curso.id, ...A.estado() }, null, 2));
        }, 'principal')),
        h('label', null, 'Importar una copia', archivo),
        danadas.length ? h('div', { class: 'acciones' }, boton('Descargar datos dañados apartados', () =>
          descargar(`${curso.id}-danado-${hoy()}.txt`, danadas.map(k => localStorage.getItem(k)).join('\n')))) : null),
      h('section', null, h('h2', null, 'Borrar todo'),
        h('p', null, `Elimina el progreso, las notas y los ajustes de «${curso.titulo}» en este navegador. El progreso de los demás cursos se conserva.${vuelven}${enTodos} No se puede deshacer.`),
        boton('Borrar todos mis datos', () => dialogo(`¿Borrar tus datos de «${curso.titulo}»?`,
          h('p', null, 'Se perderán el progreso, las notas y el repaso. Exporta una copia antes si los quieres conservar.' + vuelven + enTodos), [
            { texto: 'Borrar todo', clase: 'peligro', al: () => {
              try { danadas.forEach(k => localStorage.removeItem(k)); } catch { /* sin acceso */ }
              A.reemplazarEstado(L.estadoInicial(hoy()));
              A.temporal = {};
              A.repintar();
              anunciar('Datos borrados');
            } },
            { texto: 'Cancelar' }
          ]), 'peligro')));
  };

  A.arrancar();
})();
