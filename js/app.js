// Curso activo, estado, guardado, utilidades de DOM, cronómetro y navegación.
(function () {
  'use strict';

  const L = globalThis.Logica;
  const PLATAFORMA = 'Rutas de estudio';
  const SECCIONES = [['', 'Hoy'], ['ruta', 'Ruta'], ['repaso', 'Repaso'], ['cajas', 'Cajas'], ['progreso', 'Progreso'], ['buscar', 'Buscar'], ['ajustes', 'Ajustes']];

  // curso y plan son el curso activo (null en la pantalla de inicio)
  const A = (globalThis.App = { L, vistas: {}, temporal: {}, cursos: [], curso: null, plan: null, lista: [], porId: new Map(), ids: null });
  const $ = id => document.getElementById(id);

  /* ---------- DOM (solo textContent; nunca innerHTML) ---------- */
  function h(etiqueta, atributos, ...hijos) {
    const el = document.createElement(etiqueta);
    for (const [k, v] of Object.entries(atributos || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const hijo of hijos.flat(Infinity)) if (hijo !== null && hijo !== undefined && hijo !== false) el.append(hijo);
    return el;
  }
  const rico = texto => L.tramos(texto).map(t => (t.t === 'texto' ? t.x : h(t.t === 'b' ? 'strong' : 'code', null, t.x)));
  const anunciar = texto => { const v = $('vivo'); v.textContent = ''; setTimeout(() => { v.textContent = texto; }, 30); };
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const fechaCorta = s => L.aDate(s).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
  const hoy = () => L.fechaLocal(new Date());

  function barra(valor, maximo, etiqueta) {
    return h('progress', { class: 'barra-avance', max: Math.max(1, maximo), value: Math.min(valor, maximo), 'aria-label': etiqueta });
  }

  /* ---------- Guardado (cada curso bajo su propia clave) ---------- */
  let estado = L.estadoInicial(hoy());
  let bloqueado = true; // no escribir: pisaría datos que no entendemos (o no hay curso)
  let sinGuardar = false; // falló el último guardado: la memoria manda
  const sesiones = new Map(); // id de curso -> lo que había en memoria al salir de él
  const apartados = new Set(); // datos dañados que ya se copiaron aparte
  let pendienteDeRepintar = false; // cambió otra pestaña mientras se escribía
  let compartidos = new Map(); // id de curso -> temas que comparte con otros
  const claveDanada = () => A.curso.clave + '.danado';

  function alerta(texto, tipo) {
    const curso = A.curso ? A.curso.id : '';
    const id = `alerta-${curso}-${tipo}`;
    if ($(id)) return;
    const caja = h('div', { class: 'alerta', id, 'data-curso': curso }, h('p', null, texto),
      h('button', { type: 'button', class: 'boton secundario', onclick: () => caja.remove() }, 'Entendido'));
    $('alertas').append(caja);
  }

  // Devuelve {estado} si se entiende, {danado, futura, crudo} si no, o null si no hay nada
  function leer() {
    let crudo;
    try { crudo = localStorage.getItem(A.curso.clave); } catch { return { inaccesible: true }; }
    if (crudo === null) return null;
    try {
      const r = L.limpiarEstado(JSON.parse(crudo), hoy(), null);
      return r.ok ? { estado: r.estado } : { danado: true, futura: r.futura, crudo };
    } catch { return { danado: true, crudo }; }
  }

  function cargarEstado() {
    const r = leer();
    if (!r) { if (!bloqueado) estado = L.estadoInicial(hoy()); return; }
    if (r.estado) { estado = r.estado; bloqueado = false; return; }
    if (r.inaccesible) {
      sinGuardar = true;
      return alerta('Este navegador no permite guardar datos. Lo que hagas se perderá al cerrar.', 'guardar');
    }
    const marca = A.curso.id + '\n' + r.crudo;
    if (apartados.has(marca)) return;
    // Empezar de cero aquí no debe borrar lo sincronizado
    globalThis.Sincronizacion?.olvidarBase(A.curso.id);
    let apartado = false;
    try { localStorage.setItem(`${claveDanada()}.${Date.now()}`, r.crudo); apartado = true; apartados.add(marca); } catch { /* sin espacio */ }
    bloqueado = r.futura || !apartado;
    const de = A.curso.titulo;
    alerta(r.futura
      ? `Tus datos de «${de}» son de una versión más nueva de la aplicación. No se van a modificar: usa la versión nueva.`
      : apartado
        ? `Los datos guardados de «${de}» estaban dañados. Se apartó una copia (puedes descargarla en Ajustes) y se empieza de cero.`
        : `Los datos guardados de «${de}» están dañados y no se pudo hacer una copia. No se van a sobrescribir.`, 'danado');
  }

  function guardar() {
    if (bloqueado) return;
    try {
      localStorage.setItem(A.curso.clave, JSON.stringify(estado));
      sinGuardar = false;
      globalThis.Sincronizacion?.avisar();
    } catch {
      sinGuardar = true;
      alerta('No se pudo guardar. Exporta una copia desde Ajustes antes de cerrar.', 'guardar');
    }
  }

  /* ---------- Temas compartidos ---------- */
  // El estado de un curso que no es el activo; null si no se puede leer ni, por tanto, tocar
  function ajeno(id) {
    const s = sesiones.get(id);
    if (s && s.sinGuardar) return { estado: s.estado, bloqueado: s.bloqueado, sesion: s };
    try {
      const crudo = localStorage.getItem(A.cursos.find(c => c.id === id).clave);
      if (crudo === null) return { estado: L.estadoInicial(hoy()), nuevo: true };
      const r = L.limpiarEstado(JSON.parse(crudo), hoy(), null);
      return r.ok ? { estado: r.estado } : null;
    } catch { return null; }
  }

  // Lee cada curso una sola vez
  function lector() {
    const leidos = new Map();
    return id => {
      if (!leidos.has(id)) leidos.set(id, ajeno(id)?.estado ?? null);
      return leidos.get(id);
    };
  }

  function compartir() {
    const propios = compartidos.get(A.curso.id);
    if (propios) L.completar(estado, propios, lector());
  }

  // "cambio" devuelve si tocó algo; "crear" guarda el estado inicial aunque no haya tocado nada
  function escribirEn(id, cambio, crear) {
    const d = ajeno(id);
    if (!d || d.bloqueado) return;
    if (!cambio(d.estado) && !(crear && d.nuevo)) return;
    try {
      localStorage.setItem(A.cursos.find(c => c.id === id).clave, JSON.stringify(d.estado));
      if (d.sesion) d.sesion.sinGuardar = false;
    } catch {
      sesiones.set(id, { estado: d.estado, bloqueado: false, sinGuardar: true });
      alerta('No se pudo guardar. Exporta una copia desde Ajustes antes de cerrar.', 'guardar');
    }
  }

  // Se crea el curso aunque solo se desmarque: su pestaña abierta tiene que enterarse
  function propagar(antes, propios) {
    for (const [id, cambios] of L.cambiosCompartidos(antes, L.fotoCompartida(estado, propios), propios))
      escribirEn(id, e => L.aplicarCambios(e, cambios), true);
  }

  // Antes de reemplazar el estado, lo logrado aquí queda a salvo en los demás cursos
  function entregar(propios) {
    const ids = new Set([...propios.lecciones.values(), ...propios.modulos.values()].flat().map(o => o.curso));
    for (const id of ids)
      escribirEn(id, e => L.completar(e, compartidos.get(id), de => (de === A.curso.id ? estado : null)));
  }

  // Siempre se parte de lo último guardado, para no pisar lo hecho en otra pestaña
  function mutar(cambio) {
    if (!bloqueado && !sinGuardar) {
      const r = leer();
      if (r && r.estado) estado = r.estado;
    }
    const propios = compartidos.get(A.curso.id);
    compartir();
    const antes = propios && L.fotoCompartida(estado, propios);
    const resultado = cambio(estado);
    guardar(); // primero el propio: la otra pestaña completa leyendo este
    if (propios && !bloqueado) propagar(antes, propios);
    return resultado;
  }

  // Escritura diferida para notas y campos de texto
  const pendientes = new Map();
  function diferir(clave, fn) {
    const previo = pendientes.get(clave);
    if (previo) clearTimeout(previo.t);
    pendientes.set(clave, { fn, t: setTimeout(() => { pendientes.delete(clave); fn(); }, 500) });
  }
  function volcar() {
    for (const [clave, p] of [...pendientes]) { clearTimeout(p.t); pendientes.delete(clave); p.fn(); }
  }

  /* ---------- Sincronización: lo usa sincronizar.js ---------- */
  const editando = () => Boolean(document.activeElement && document.activeElement.matches('textarea, input:not([type=checkbox])'));

  // Id de curso -> estado, o null si aquí no se ha empezado. Falla si algo no se puede leer o guardar.
  function leerTodos() {
    volcar();
    const todos = new Map();
    for (const c of A.cursos) {
      const activo = c === A.curso;
      const s = activo ? { bloqueado, sinGuardar } : sesiones.get(c.id);
      const ilegible = () => new Error(`No se puede leer el progreso de «${c.titulo}» en este dispositivo.`);
      if (s && s.sinGuardar) throw new Error('Este navegador no está guardando los datos.');
      if (activo && bloqueado) throw ilegible();
      const crudo = localStorage.getItem(c.clave);
      if (crudo === null) { todos.set(c.id, null); continue; }
      let r = null;
      try { r = L.limpiarEstado(JSON.parse(crudo), hoy(), null); } catch { /* dañado */ }
      if (r && r.ok) todos.set(c.id, r.estado);
      else if (activo) todos.set(c.id, estado);
      else throw ilegible();
    }
    return todos;
  }

  function recibir(nuevos) {
    for (const [id, nuevo] of nuevos) {
      localStorage.setItem(A.cursos.find(c => c.id === id).clave, JSON.stringify(nuevo));
      if (A.curso && A.curso.id === id) estado = nuevo;
    }
    if (editando() || $('dialogo').open) pendienteDeRepintar = true; else pintar(false);
  }

  /* ---------- Curso activo ---------- */
  // Las escrituras diferidas deben volcarse antes: van al curso que se está dejando
  function activar(curso) {
    if (A.curso) sesiones.set(A.curso.id, { estado, bloqueado, sinGuardar });
    // Un diálogo abierto actuaría sobre el curso equivocado
    if ($('dialogo').open) $('dialogo').close();
    A.curso = A.plan = curso;
    A.temporal = {};
    A.lista = curso ? L.listarLecciones(curso.fases) : [];
    A.porId = new Map(A.lista.map((x, i) => [x.id, { ...x, i }]));
    A.ids = curso ? L.idsDelPlan(curso.fases) : null;
    firmaCrono = '';
    pendienteDeRepintar = false;
    ({ estado, bloqueado, sinGuardar } = (curso && sesiones.get(curso.id)) ||
      { estado: L.estadoInicial(hoy()), bloqueado: !curso, sinGuardar: false });
    if (curso && !sinGuardar) cargarEstado();
    if (curso) compartir();
  }

  // Avance de cualquier curso, para la pantalla de inicio. Solo lee.
  function resumenDe(curso) {
    const ids = L.idsDelPlan(curso.fases);
    const sesion = sesiones.get(curso.id);
    let datos = null, ilegible = false;
    if (sesion && sesion.sinGuardar) datos = sesion.estado;
    else try {
      const crudo = localStorage.getItem(curso.clave);
      if (crudo !== null) {
        const r = L.limpiarEstado(JSON.parse(crudo), hoy(), ids);
        if (r.ok) datos = r.estado; else ilegible = true;
      }
    } catch { ilegible = true; }
    const propios = compartidos.get(curso.id);
    if (propios && !ilegible) L.completar(datos || (datos = L.estadoInicial(hoy())), propios, lector());
    return {
      total: ids.lecciones.size,
      hechas: datos ? Object.values(datos.lecciones).filter(l => l.hecha).length : 0,
      crono: Boolean(datos && datos.crono),
      ilegible
    };
  }

  /* ---------- Diálogo ---------- */
  function dialogo(titulo, cuerpo, acciones, clase = '') {
    const d = $('dialogo');
    d.setAttribute('class', clase);
    const cerrar = () => d.close();
    d.replaceChildren(
      h('h2', { id: 'dialogo-titulo' }, titulo), cuerpo,
      h('div', { class: 'acciones' }, acciones.map(a =>
        h('button', { type: 'button', class: 'boton ' + (a.clase || 'secundario'), onclick: () => { if (a.al && a.al() === false) return; cerrar(); } }, a.texto))));
    d.showModal();
  }

  /* ---------- Cronómetro ---------- */
  const reloj = ms => {
    const s = Math.floor(ms / 1000);
    const p = n => String(n).padStart(2, '0');
    return (s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}` : p(Math.floor(s / 60))) + `:${p(s % 60)}`;
  };
  const tituloLeccion = id => { const x = A.porId.get(id); return x ? x.leccion.titulo : id; };

  function iniciarCrono(id) {
    mutar(e => { if (!e.crono) e.crono = { leccion: id, inicio: Date.now(), acumulado: 0 }; });
    pintarCrono();
    anunciar('Cronómetro iniciado');
    abrirFlotante(); // sin await antes: el navegador exige que sea dentro del clic
  }

  function pausarCrono() {
    mutar(e => {
      const k = e.crono;
      if (!k) return;
      const ahora = Date.now();
      e.crono = k.inicio === null ? { ...k, inicio: ahora } : { ...k, acumulado: L.transcurrido(k, ahora), inicio: null };
    });
    pintarCrono();
  }

  function cerrarCrono(minutos) {
    mutar(e => {
      if (!e.crono) return;
      if (minutos > 0) e.sesiones.push({ fecha: hoy(), minutos, leccion: e.crono.leccion, origen: 'crono', ts: Date.now() });
      e.crono = null;
    });
    pintarCrono();
  }

  // "despues" se llama solo si el cronómetro quedó cerrado
  function detenerCrono(despues) {
    const k = estado.crono;
    if (!k) return despues && despues();
    const r = L.resumenCrono(L.transcurrido(k, Date.now()));
    const fin = (min, texto) => { cerrarCrono(min); anunciar(texto); if (despues) despues(); else A.repintar(); };
    if (!r.preguntar) return fin(r.minutos, r.minutos ? `Guardados ${plural(r.minutos, 'minuto', 'minutos')}` : 'Menos de un minuto: no se registró');

    const previsto = A.porId.get(k.leccion);
    const campo = h('input', { type: 'number', min: 0, max: 1440, step: 1, value: previsto ? previsto.leccion.minutos : 30 });
    dialogo('¿Cuántos minutos guardar?', h('div', null,
      h('p', null, `El cronómetro lleva ${reloj(L.transcurrido(k, Date.now()))}. Parece que quedó encendido.`),
      h('label', null, 'Minutos que estudiaste de verdad', campo)), [
      { texto: 'Guardar', clase: 'principal', al: () => {
        const n = Math.round(Number(campo.value));
        if (campo.value === '' || !(n >= 0 && n <= 1440)) { campo.focus(); return false; }
        setTimeout(() => fin(n, `Guardados ${n} minutos`));
      } },
      { texto: 'Descartar el tiempo', al: () => setTimeout(() => fin(0, 'Tiempo descartado')) },
      { texto: 'Seguir contando' }
    ]);
  }

  const textoReloj = k => {
    const ms = L.transcurrido(k, Date.now());
    return reloj(ms) + (k.inicio === null ? ' en pausa' : ms > L.LIMITE_CRONO_MS ? ' (más de 3 horas)' : '');
  };

  let firmaCrono = '';
  function pintarCrono() {
    const caja = $('crono'), k = estado.crono;
    const firma = k ? `${A.curso.id}|${k.leccion}|${k.inicio === null}` : '';
    caja.hidden = !k;
    if (!k) { firmaCrono = ''; caja.replaceChildren(); return pintarFlotante(); }
    if (firma !== firmaCrono) {
      firmaCrono = firma;
      caja.replaceChildren(h('div', { class: 'barra' },
        h('span', { class: 'reloj', id: 'reloj', role: 'timer' }),
        h('a', { href: A.href('leccion/' + k.leccion), class: 'crono-titulo' }, tituloLeccion(k.leccion)),
        h('span', { class: 'acciones' },
          h('button', { type: 'button', class: 'boton secundario', onclick: pausarCrono }, k.inicio === null ? 'Reanudar' : 'Pausar'),
          puedeFlotar() && h('button', { type: 'button', class: 'boton secundario', id: 'flotar', onclick: abrirFlotante }, 'Ventana flotante'),
          h('button', { type: 'button', class: 'boton principal', onclick: () => detenerCrono() }, 'Guardar tiempo'),
          h('button', { type: 'button', class: 'boton secundario', onclick: () => {
            if (confirm('¿Descartar el tiempo del cronómetro?')) { cerrarCrono(0); A.repintar(); }
          } }, 'Descartar'))));
    }
    $('reloj').textContent = textoReloj(k);
    if ($('flotar')) $('flotar').hidden = Boolean(flotante);
    pintarFlotante();
  }

  /* ---------- Ventana flotante ---------- */
  // Siempre encima y redimensionable (Document Picture-in-Picture), con la lección que se está cronometrando
  let flotante = null, leccionFlotante = '', firmaFlotante = '';
  let partes = null; // nodos de la ventana: cab, cuerpo, reloj y pausa
  const puedeFlotar = () => 'documentPictureInPicture' in globalThis;

  async function abrirFlotante() {
    if (!puedeFlotar() || !estado.crono) return;
    let w;
    try {
      w = await documentPictureInPicture.requestWindow({ width: 520, height: 640 });
    } catch {
      return alerta('No se pudo abrir la ventana flotante. Prueba con el botón «Ventana flotante» de la barra del cronómetro.', 'flotante');
    }
    if (!estado.crono) return w.close();
    const doc = w.document;
    doc.documentElement.lang = 'es';
    // La CSP no admite estilos en línea: se enlaza la misma hoja, con su URL absoluta
    doc.head.append(h('link', { rel: 'stylesheet', href: document.querySelector('link[rel="stylesheet"]').href }));
    partes = { cab: h('header', { class: 'flotante-cab' }), cuerpo: h('main', { class: 'flotante-cuerpo' }) };
    doc.body.setAttribute('class', 'flotante');
    doc.body.append(partes.cab, partes.cuerpo);
    flotante = w;
    leccionFlotante = firmaFlotante = '';
    // El navegador frena los temporizadores de la ventana principal cuando queda tapada; la flotante siempre se ve
    w.setInterval(pintarCrono, 1000);
    // Al abrir otra se cierra la anterior: su aviso no debe afectar a la nueva
    w.addEventListener('pagehide', () => {
      if (flotante !== w) return;
      flotante = null;
      leccionFlotante = '';
      pintarCrono();
    });
    pintarCrono();
  }

  function pintarFlotante() {
    if (!flotante) return;
    const k = estado.crono;
    if (!k) {
      const w = flotante;
      flotante = null;
      leccionFlotante = '';
      return w.close();
    }
    const doc = flotante.document;
    // El navegador puede dar a la flotante un esquema de color distinto: manda el que se ve en la principal
    const t = estado.config.tema;
    doc.documentElement.dataset.tema = t !== 'sistema' ? t : matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
    const clave = `${A.curso.id}|${k.leccion}`;
    // El contenido solo se rehace si cambia la lección: rehacerlo perdería el desplazamiento
    if (clave !== leccionFlotante) {
      leccionFlotante = clave;
      partes.cuerpo.replaceChildren(A.contenidoFlotante(k.leccion));
      doc.title = tituloLeccion(k.leccion);
      flotante.scrollTo(0, 0);
    }
    const firma = `${clave}|${k.inicio === null}`;
    if (firma !== firmaFlotante) {
      firmaFlotante = firma;
      const conFoco = Boolean(partes.pausa) && doc.activeElement === partes.pausa;
      partes.reloj = h('span', { class: 'reloj', role: 'timer' });
      partes.pausa = h('button', { type: 'button', class: 'boton secundario pequeno', onclick: pausarCrono }, k.inicio === null ? 'Reanudar' : 'Pausar');
      partes.cab.replaceChildren(partes.reloj, h('span', { class: 'flotante-titulo' }, tituloLeccion(k.leccion)), partes.pausa);
      if (conFoco) partes.pausa.focus();
    }
    partes.reloj.textContent = textoReloj(k);
    sincronizarFlotante();
  }

  // Ajusta las casillas de la flotante a lo guardado, sin rehacerlas
  function sincronizarFlotante() {
    const k = estado.crono;
    if (!flotante || !k) return;
    const reg = estado.lecciones[k.leccion];
    partes.cuerpo.querySelectorAll('input').forEach((c, n) => { c.checked = Boolean(reg && reg.pasos.includes(n)); });
  }

  /* ---------- Navegación: #/<curso>/<vista>/<arg>?<consulta> ---------- */
  function ruta() {
    const crudo = location.hash.replace(/^#\/?/, '');
    const [camino, consulta = ''] = crudo.split('?');
    const [curso = '', vista = '', arg = ''] = camino.split('/');
    return { camino, curso, vista, arg, consulta: new URLSearchParams(consulta) };
  }

  // Enlace dentro del curso activo
  const enCurso = destino => '#/' + A.curso.id + (destino ? '/' + destino : '');

  function pintarCabecera(vista) {
    const curso = A.curso;
    $('marca').setAttribute('href', curso ? enCurso('') : '#/');
    $('marca-texto').textContent = curso ? curso.titulo : PLATAFORMA;
    $('ir-cursos').hidden = vista === 'inicio';
    const menu = $('menu');
    menu.hidden = !curso;
    const id = curso ? curso.id : '';
    if (menu.getAttribute('data-curso') !== id) {
      menu.setAttribute('data-curso', id);
      menu.replaceChildren(...(curso ? SECCIONES.map(([v, texto]) => h('a', { href: enCurso(v) }, texto)) : []));
    }
    [...menu.children].forEach((a, i) => {
      if (SECCIONES[i][0] === vista) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  function pintarLateral(vista) {
    const lateral = $('lateral');
    // En Ruta ya se ve la línea completa; fuera de un curso no hay ruta que mostrar
    lateral.hidden = !A.curso || vista === 'ruta';
    document.body.classList.toggle('sin-lateral', lateral.hidden);
    if (lateral.hidden) return lateral.replaceChildren();
    const actual = L.siguienteLeccion(A.lista, estado);
    lateral.replaceChildren(h('ol', { class: 'linea mini' }, A.plan.fases.map(f => {
      const ls = f.modulos.flatMap(m => m.lecciones);
      const n = ls.filter(l => L.hecha(estado, l.id)).length;
      const es = actual && actual.fase.id === f.id;
      return h('li', { class: `nodo estacion${n === ls.length ? ' hecho' : ''}${n ? ' recorrido' : ''}${es ? ' actual' : ''}` },
        h('a', { href: enCurso('ruta/' + f.id), 'aria-current': es ? 'step' : null }, f.titulo,
          h('span', { class: 'cuenta' }, `${n}/${ls.length}`)));
    })));
  }

  function aplicarTema() {
    const t = estado.config.tema;
    if (t === 'sistema') delete document.documentElement.dataset.tema;
    else document.documentElement.dataset.tema = t;
  }

  let vistaPrevia = '';
  function pintar(navegando) {
    volcar();
    const r = ruta();
    const scroll = window.scrollY;
    const activo = document.activeElement && document.activeElement.id;
    const curso = A.cursos.find(c => c.id === r.curso) || null;
    if (curso !== A.curso) activar(curso);
    if (navegando) A.temporal = {};
    // El botón Atrás no debe dejar la infografía encima de otra página
    if (navegando && $('dialogo').getAttribute('class') === 'visor' && $('dialogo').open) $('dialogo').close();
    const vista = !r.camino ? 'inicio'
      : curso && r.vista !== 'inicio' && Object.hasOwn(A.vistas, r.vista) ? r.vista : 'noencontrada';
    aplicarTema();
    for (const caja of $('alertas').children) caja.hidden = caja.getAttribute('data-curso') !== (curso ? curso.id : '');
    const nodo = A.vistas[vista](r);
    $('contenido').replaceChildren(nodo);
    pintarLateral(vista);
    pintarCrono();
    pintarCabecera(vista);
    const h1 = $('contenido').querySelector('h1');
    document.title = h1 && vista !== 'inicio' ? `${h1.textContent} · ${curso ? curso.titulo : PLATAFORMA}` : PLATAFORMA;
    if (navegando) {
      window.scrollTo(0, 0);
      // La primera carga no mueve el foco
      if (vistaPrevia !== null && h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
      const meta = vista === 'ruta' && r.arg && $(r.arg);
      if (meta) meta.scrollIntoView();
    } else {
      window.scrollTo(0, scroll);
      if (activo && $(activo)) $(activo).focus({ preventScroll: true });
    }
    vistaPrevia = r.vista;
  }

  Object.assign(A, {
    $, h, rico, anunciar, plural, fechaCorta, hoy, barra, mutar, diferir, volcar, dialogo, alerta,
    iniciarCrono, detenerCrono, sincronizarFlotante, ruta, pintar, resumenDe, claveDanada, href: (destino = '') => enCurso(destino),
    repintar: () => pintar(false),
    leerTodos, recibir, editando,
    estado: () => estado,
    compartidoCon: id => compartidos.get(A.curso.id)?.lecciones.get(id)?.map(o => A.cursos.find(c => c.id === o.curso).titulo) ?? [],
    tieneCompartidos: () => compartidos.has(A.curso.id),
    // Importar y borrar: nunca desmarcan en otros cursos
    reemplazarEstado(nuevo) {
      pendientes.forEach(p => clearTimeout(p.t));
      pendientes.clear();
      const propios = compartidos.get(A.curso.id);
      if (propios) entregar(propios);
      estado = nuevo;
      bloqueado = false;
      const traido = propios && L.fotoCompartida(estado, propios);
      compartir();
      guardar();
      // Lo que trae la copia se lleva a los demás; lo que solo se completó aquí ya está allí
      if (propios) for (const [id, cambios] of L.cambiosCompartidos(new Map(), traido, propios))
        escribirEn(id, e => L.aplicarCambios(e, cambios));
    }
  });

  A.arrancar = function () {
    const cursos = globalThis.CURSOS;
    if (!Array.isArray(cursos) || !cursos.length || !cursos.every(c => Array.isArray(c.fases) && c.fases.length)) {
      $('contenido').replaceChildren(h('h1', null, 'Falta generar el contenido'),
        h('p', null, 'Abre una terminal en la carpeta del proyecto y ejecuta ', h('code', null, 'node scripts/construir.mjs'), '. Después recarga esta página.'));
      return;
    }
    A.cursos = cursos;
    compartidos = L.gruposCompartidos(cursos);

    vistaPrevia = null;
    pintar(true);
    addEventListener('hashchange', () => pintar(true));
    // "Saltar al contenido" no debe cambiar la ruta
    $('saltar').addEventListener('click', ev => { ev.preventDefault(); $('contenido').focus(); });

    addEventListener('storage', ev => {
      // En el inicio interesa cualquier curso: solo hay que volver a leer su avance
      if (!A.curso) { if (ev.key === null || A.cursos.some(c => c.clave === ev.key)) pintar(false); return; }
      if (ev.key !== A.curso.clave && ev.key !== null) return;
      const r = leer();
      if (r && r.estado) estado = r.estado;
      else if (!r) estado = L.estadoInicial(hoy());
      else return;
      compartir();
      pintarCrono();
      if (editando() || $('dialogo').open) pendienteDeRepintar = true; else pintar(false);
    });
    addEventListener('focusout', () => setTimeout(() => {
      if (pendienteDeRepintar && !editando() && !$('dialogo').open) { pendienteDeRepintar = false; pintar(false); }
    }));

    let dia = hoy();
    setInterval(() => { if (estado.crono) pintarCrono(); }, 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return volcar();
      if (hoy() !== dia) { dia = hoy(); A.temporal = {}; pintar(false); }
    });
    addEventListener('pagehide', volcar);
    globalThis.Sincronizacion?.arrancar();
  };
})();
