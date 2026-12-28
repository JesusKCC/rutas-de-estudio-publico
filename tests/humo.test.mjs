// Prueba de humo: arranca la aplicación real sobre un DOM simulado y recorre todos los cursos.
// Añade un curso de prueba (con un bloque "ejemplos") para comprobar la independencia entre cursos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { resolver } from '../scripts/validar.mjs';

const leer = ruta => readFileSync(new URL('../' + ruta, import.meta.url), 'utf8');
const html = leer('index.html');
const guiones = ['js/datos.js', 'js/logica.js', 'js/app.js', 'js/sincronizar.js', 'js/vistas.js'].map(r => new vm.Script(leer(r), { filename: r }));

/* ---------- DOM mínimo ---------- */
class Nodo {
  constructor(documento, etiqueta) {
    Object.assign(this, { documento, etiqueta, atributos: {}, hijos: [], padre: null, oyentes: {}, dataset: {}, hidden: false, open: false, value: '', checked: false });
  }
  setAttribute(k, v) { this.atributos[k] = String(v); }
  getAttribute(k) { return Object.hasOwn(this.atributos, k) ? this.atributos[k] : null; }
  removeAttribute(k) { delete this.atributos[k]; }
  get id() { return this.getAttribute('id') || ''; }
  get ownerDocument() { return this.padre ? this.padre.ownerDocument : this.documento; }
  addEventListener(tipo, fn) { (this.oyentes[tipo] ||= []).push(fn); }
  emitir(tipo, extra = {}) { for (const fn of this.oyentes[tipo] || []) fn({ target: this, preventDefault() {}, ...extra }); }
  append(...nuevos) {
    for (const n of nuevos) { if (n instanceof Nodo) n.padre = this; this.hijos.push(n instanceof Nodo ? n : String(n)); }
  }
  replaceChildren(...nuevos) {
    for (const h of this.hijos) if (h instanceof Nodo) h.padre = null;
    this.hijos = [];
    this.append(...nuevos);
  }
  remove() { if (this.padre) this.padre.hijos = this.padre.hijos.filter(h => h !== this); this.padre = null; }
  get children() { return this.hijos.filter(h => h instanceof Nodo); }
  get firstChild() { return this.hijos[0] ?? null; }
  get textContent() { return this.hijos.map(h => (h instanceof Nodo ? h.textContent : h)).join(''); }
  set textContent(t) { this.replaceChildren(String(t)); }
  todos() { return this.children.flatMap(h => [h, ...h.todos()]); }
  querySelector(etiqueta) { return this.todos().find(n => n.etiqueta === etiqueta) || null; }
  querySelectorAll(etiqueta) { return this.todos().filter(n => n.etiqueta === etiqueta); }
  focus() { this.documento.activeElement = this; }
  matches() { return false; }
  closest() { return null; }
  scrollIntoView() {}
  select() {}
  click() { this.emitir('click'); }
  showModal() { this.open = true; }
  close() { this.open = false; }
}

/* ---------- Document Picture-in-Picture simulado ---------- */
function flotantes({ rechaza = false } = {}) {
  const abiertas = [];
  return {
    abiertas,
    async requestWindow() {
      if (rechaza) throw new Error('NotAllowedError');
      const documento = { title: '', activeElement: null };
      for (const n of ['documentElement', 'head', 'body']) documento[n] = new Nodo(documento, n);
      const oyentes = [];
      const w = {
        document: documento, cerrada: false,
        setInterval: () => 0, scrollTo() {},
        addEventListener: (_tipo, fn) => oyentes.push(fn),
        close() { if (w.cerrada) return; w.cerrada = true; for (const fn of oyentes) fn(); }
      };
      abiertas.push(w);
      return w;
    }
  };
}

/* ---------- Arranque ---------- */
// Dos cursos que remiten a cyber: un módulo entero (f00-m2) y una lección suelta (f00-m1-l3)
function cursosQueRemiten(cyber) {
  const base = cyber.fases[0];
  return ['remite', 'tercero'].map(id => {
    const [propio] = base.modulos;
    const fase = { ...base, modulos: [
      { id: 'f00-m1', igual: 'cyber:f00-m2' },
      { ...propio, id: 'f00-m2', lecciones: [{ id: 'f00-m2-l1', igual: 'cyber:f00-m1-l3' },
        ...[2, 3].map(n => ({ ...propio.lecciones[n - 1], id: `f00-m2-l${n}` }))] }
    ] };
    const r = resolver(fase, id, () => base);
    assert.deepEqual(r.errores, []);
    return { ...cyber, id, titulo: 'Curso ' + id, clave: id + '.v1', fases: [r.fase] };
  });
}

function ejemplar({ pip, remiten } = {}) {
  const temporizadores = new Map();
  const descargas = [];
  let siguiente = 1;

  const almacen = {};
  Object.defineProperties(almacen, {
    getItem: { value: k => (Object.hasOwn(almacen, k) ? almacen[k] : null) },
    setItem: { configurable: true, value: (k, v) => { almacen[k] = String(v); } },
    removeItem: { value: k => { delete almacen[k]; } }
  });

  const documento = { title: '', activeElement: null, hidden: false, oyentes: {} };
  documento.createElement = etiqueta => new Nodo(documento, etiqueta);
  documento.addEventListener = (tipo, fn) => { (documento.oyentes[tipo] ||= []).push(fn); };
  documento.querySelector = () => ({ href: 'file:///app/css/app.css' });
  documento.documentElement = new Nodo(documento, 'html');
  documento.body = new Nodo(documento, 'body');
  documento.body.classList = { toggle() {} };
  documento.getElementById = id => documento.body.todos().find(n => n.id === id) || null;
  // Los elementos fijos salen de index.html: si falta alguno, la prueba lo nota
  for (const [, etiqueta, atributos] of html.matchAll(/<([a-z]+)\s([^<>]*\bid="[^"]+"[^<>]*)>/g)) {
    const n = documento.createElement(etiqueta);
    n.setAttribute('id', atributos.match(/\bid="([^"]+)"/)[1]);
    n.hidden = /\shidden\b/.test(' ' + atributos);
    documento.body.append(n);
  }

  const ventana = {};
  const oyentes = {};
  class Direccion extends URL {
    static createObjectURL(blob) { descargas.push(blob.partes.join('')); return 'blob:prueba'; }
    static revokeObjectURL() {}
  }
  Object.assign(ventana, {
    window: ventana, document: documento, localStorage: almacen, URL: Direccion, URLSearchParams,
    Blob: class { constructor(partes) { this.partes = partes; } },
    location: { hash: '' }, navigator: {}, matchMedia: () => ({ matches: false }), scrollY: 0, scrollTo() {}, confirm: () => true,
    history: { replaceState(_e, _t, hash) { ventana.location.hash = hash; } },
    addEventListener: (tipo, fn) => { (oyentes[tipo] ||= []).push(fn); },
    setTimeout: fn => { temporizadores.set(siguiente, fn); return siguiente++; },
    clearTimeout: id => temporizadores.delete(id),
    setInterval: () => 0
  });
  documento.defaultView = ventana;
  if (pip) ventana.documentPictureInPicture = pip;
  vm.createContext(ventana);

  const app = {
    ventana, documento, almacen, descargas,
    $: id => documento.getElementById(id),
    arrancar(hash = '') {
      ventana.location.hash = hash;
      guiones[0].runInContext(ventana);
      const cursos = ventana.CURSOS;
      const copia = JSON.parse(JSON.stringify(cursos[0]));
      Object.assign(copia, { id: 'prueba', titulo: 'Curso de prueba', clave: 'prueba.v1', icono: 'charla' });
      copia.fases[0].modulos[0].lecciones[0].contenido.push(
        { t: 'ejemplos', x: [{ en: 'I am a **student**.', es: 'Soy estudiante.' }, { en: 'Zebra crossing', es: 'Paso de peatones' }] });
      cursos.push(copia);
      // Se copia a través de JSON para que los objetos sean del contexto de la app
      if (remiten) cursos.push(...JSON.parse(JSON.stringify(cursosQueRemiten(cursos[0]))));
      for (const g of guiones.slice(1)) g.runInContext(ventana);
      return app;
    },
    ir(hash) { ventana.location.hash = hash; for (const fn of oyentes.hashchange) fn(); },
    otraPestana(key) { for (const fn of oyentes.storage) fn({ key }); },
    correr() { while (temporizadores.size) { const [id, fn] = temporizadores.entries().next().value; temporizadores.delete(id); fn(); } },
    contenido: () => app.$('contenido'),
    texto: () => app.$('contenido').textContent,
    todos: etiqueta => app.contenido().todos().filter(n => n.etiqueta === etiqueta),
    pulsar(texto, raiz = app.contenido()) {
      const b = raiz.todos().find(n => n.etiqueta === 'button' && n.textContent === texto);
      assert.ok(b, `no hay botón «${texto}»`);
      b.emitir('click');
    }
  };
  return app;
}

const lecciones = curso => curso.fases.flatMap(f => f.modulos.flatMap(m => m.lecciones));

// Todos los enlaces internos visibles llevan el curso actual (o vuelven al selector)
function revisarEnlaces(app, cursoId) {
  for (const a of app.documento.body.todos().filter(n => n.etiqueta === 'a')) {
    const href = a.getAttribute('href') || '';
    if (!href.startsWith('#/') || href === '#/') continue;
    assert.ok(href === `#/${cursoId}` || href.startsWith(`#/${cursoId}/`), `enlace fuera del curso ${cursoId}: ${href}`);
  }
}

test('inicio: una tarjeta por curso, sin menú de curso y sin escribir nada', () => {
  const app = ejemplar().arrancar();
  const cursos = app.ventana.CURSOS;
  assert.equal(app.documento.title, 'Rutas de estudio');
  assert.equal(app.$('marca-texto').textContent, 'Rutas de estudio');
  assert.equal(app.$('menu').hidden, true);
  assert.equal(app.$('ir-cursos').hidden, true);
  assert.equal(app.$('lateral').hidden, true);
  assert.equal(app.todos('li').length, cursos.length);
  for (const c of cursos) {
    assert.equal(app.$('entrar-' + c.id).getAttribute('href'), '#/' + c.id);
    assert.ok(app.texto().includes(`0 de ${lecciones(c).length} lecciones`));
  }
  assert.deepEqual(Object.keys(app.almacen), []);
});

test('todos los cursos: se pintan las vistas, lecciones, quizzes y proyectos', () => {
  const app = ejemplar().arrancar();
  for (const curso of app.ventana.CURSOS) {
    const visitar = destino => {
      app.ir(`#/${curso.id}${destino}`);
      assert.ok(app.contenido().querySelector('h1'), destino);
      revisarEnlaces(app, curso.id);
    };
    visitar('');
    assert.equal(app.documento.title, `Hoy · ${curso.titulo}`);
    assert.equal(app.$('menu').hidden, false);
    assert.equal(app.$('ir-cursos').hidden, false);
    assert.equal(app.$('marca-texto').textContent, curso.titulo);
    assert.equal(app.$('menu').children.length, 7);
    for (const v of ['ruta', 'repaso', 'cajas', 'progreso', 'buscar', 'ajustes']) {
      visitar('/' + v);
      const actual = app.$('menu').children.filter(a => a.getAttribute('aria-current') === 'page');
      assert.deepEqual(actual.map(a => a.getAttribute('href')), [`#/${curso.id}/${v}`]);
    }
    visitar('/practica');
    for (const f of curso.fases) {
      for (const destino of ['cajas/', 'repaso/', 'practica/']) visitar('/' + destino + f.id);
      visitar(`/cajas/${f.id}-c1`);
      visitar(`/practica/${f.id}-c1`);
      for (const m of f.modulos) for (const destino of ['repaso/', 'practica/']) visitar('/' + destino + m.id);
      visitar('/ruta/' + f.id);
      visitar('/quizfase/' + f.id);
      assert.equal(app.todos('button').length, 4);
      visitar('/proyecto/' + f.id);
      assert.equal(app.todos('h1')[0].textContent, f.proyecto.titulo);
      for (const m of f.modulos) {
        visitar('/quiz/' + m.id);
        assert.equal(app.todos('button').length, 4);
        for (const l of m.lecciones) {
          visitar('/leccion/' + l.id);
          assert.equal(app.todos('h1')[0].textContent, l.titulo);
        }
      }
    }
  }
});

test('rutas desconocidas: curso o vista que no existen', () => {
  const app = ejemplar().arrancar('#/no-hay');
  assert.ok(app.texto().includes('Ese curso no existe'));
  assert.equal(app.$('menu').hidden, true);
  assert.equal(app.$('ir-cursos').hidden, false);
  for (const hash of ['#/cyber/nada', '#/cyber/inicio', '#/cyber/leccion/f99-m1-l1', '#/cyber/quiz/x', '#/cyber/quizfase/f99', '#/cyber/constructor', '#/cyber/cajas/6', '#/cyber/cajas/x', '#/cyber/practica/9',
    '#/cyber/cajas/3', '#/cyber/cajas/f99', '#/cyber/cajas/f00-c6', '#/cyber/cajas/f00-m1', '#/cyber/repaso/x', '#/cyber/repaso/f00-c1', '#/cyber/repaso/todas', '#/cyber/cajas/todas-c6', '#/cyber/practica/f00-m99']) {
    app.ir(hash);
    assert.ok(app.texto().includes('Esa página no existe'), hash);
    revisarEnlaces(app, 'cyber');
  }
});

test('bloque ejemplos: inglés marcado como tal, traducción aparte, y se puede buscar en ambos', () => {
  const app = ejemplar().arrancar('#/prueba/leccion/f00-m1-l1');
  const lista = app.todos('ul').find(n => n.getAttribute('class') === 'ejemplos');
  assert.equal(lista.children.length, 2);
  const [en, es] = lista.children[0].children;
  assert.equal(en.getAttribute('lang'), 'en');
  assert.equal(en.textContent, 'I am a student.');
  assert.equal(en.querySelector('strong').textContent, 'student');
  assert.equal(es.getAttribute('class'), 'es');
  assert.equal(es.textContent, 'Soy estudiante.');
  for (const q of ['zebra crossing', 'peatones']) {
    app.ir('#/prueba/buscar?q=' + encodeURIComponent(q));
    assert.ok(app.todos('a').some(a => a.getAttribute('href') === '#/prueba/leccion/f00-m1-l1'), q);
  }
});

test('el progreso, el tema, el cronómetro y el borrado de un curso no tocan a los demás', () => {
  const app = ejemplar().arrancar('#/cyber/leccion/f00-m1-l1');
  app.pulsar('Marcar como terminada');
  app.pulsar('Iniciar cronómetro');
  assert.ok(app.almacen['ciberruta.v1']);
  assert.equal(app.almacen['prueba.v1'], undefined);
  assert.equal(app.$('crono').hidden, false);

  app.ir('#/prueba/leccion/f00-m1-l1'); // mismo id de lección, otro curso
  assert.ok(!app.texto().includes('Terminada el'));
  assert.equal(app.$('crono').hidden, true);

  app.ir('#/prueba/ajustes');
  const tema = app.$('tema');
  tema.value = 'oscuro';
  tema.emitir('change');
  assert.equal(app.documento.documentElement.dataset.tema, 'oscuro');
  app.ir('#/cyber/ajustes');
  assert.equal(app.documento.documentElement.dataset.tema, undefined);

  app.ir('#/');
  const total = lecciones(app.ventana.CURSOS[0]).length;
  assert.ok(app.texto().includes(`1 de ${total} lecciones · cronómetro activo`));
  assert.ok(app.texto().includes(`0 de ${total} lecciones`));

  const antes = app.almacen['ciberruta.v1'];
  app.ir('#/prueba/ajustes');
  app.pulsar('Borrar todos mis datos');
  app.pulsar('Borrar todo', app.$('dialogo'));
  assert.equal(app.almacen['ciberruta.v1'], antes);
  app.ir('#/cyber/leccion/f00-m1-l1');
  assert.ok(app.texto().includes('Terminada el'));
});

test('una nota a medio escribir se guarda en su curso al cambiar, sin deshacer la navegación', () => {
  const app = ejemplar().arrancar('#/cyber/leccion/f00-m1-l1');
  const nota = app.$('nota');
  nota.value = 'apunte de redes';
  nota.emitir('input');
  app.ir('#/prueba/leccion/f00-m1-l1');
  assert.equal(JSON.parse(app.almacen['ciberruta.v1']).lecciones['f00-m1-l1'].nota, 'apunte de redes');
  assert.equal(app.almacen['prueba.v1'], undefined);
  assert.equal(app.$('nota').value, '');

  app.ir('#/cyber/buscar');
  const q = app.$('q');
  q.value = 'puertos';
  q.emitir('input');
  app.ir('#/prueba/ruta');
  assert.equal(app.ventana.location.hash, '#/prueba/ruta');
});

test('exportar e importar: nombre y clave del curso, y no se aceptan copias de otro', async () => {
  const app = ejemplar().arrancar('#/cyber/leccion/f00-m1-l1');
  app.pulsar('Marcar como terminada');
  app.ir('#/cyber/ajustes');
  app.pulsar('Exportar copia');
  const copia = app.descargas[0];
  assert.equal(JSON.parse(copia).curso, 'cyber');

  const importar = async (hash, texto) => {
    app.$('dialogo').close();
    app.ir(hash);
    const campo = app.$('archivo');
    campo.files = [{ size: texto.length, text: async () => texto }];
    campo.emitir('change');
    await new Promise(listo => setImmediate(listo));
    return app.$('dialogo').textContent;
  };
  assert.ok((await importar('#/prueba/ajustes', copia)).includes('no de «Curso de prueba»'));
  // Las copias antiguas no llevan marca: son de cyber
  const { curso, ...antigua } = JSON.parse(copia);
  assert.ok((await importar('#/prueba/ajustes', JSON.stringify(antigua))).includes('No se pudo importar'));
  assert.equal(app.almacen['prueba.v1'], undefined);
  assert.ok((await importar('#/cyber/ajustes', JSON.stringify(antigua))).includes('¿Reemplazar tus datos?'));
  app.pulsar('Reemplazar', app.$('dialogo'));
  assert.ok(JSON.parse(app.almacen['ciberruta.v1']).lecciones['f00-m1-l1'].hecha);

  // Un diálogo pendiente no puede actuar sobre otro curso
  app.pulsar('Borrar todos mis datos');
  assert.equal(app.$('dialogo').open, true);
  app.ir('#/prueba');
  assert.equal(app.$('dialogo').open, false);
});

test('datos guardados antes del cambio, datos dañados y otra pestaña', () => {
  const app = ejemplar();
  app.almacen['ciberruta.v1'] = JSON.stringify({ version: 1, lecciones: { 'f00-m1-l1': { pasos: [], nota: '', hecha: '2026-01-05', ts: 1 } } });
  app.almacen['prueba.v1'] = '{roto';
  app.arrancar();
  assert.ok(app.texto().includes('1 de '));
  assert.ok(app.texto().includes('No se pudo leer el progreso guardado.'));
  assert.equal(Object.keys(app.almacen).length, 2);

  const apartadas = () => Object.keys(app.almacen).filter(k => k.startsWith('prueba.v1.danado.'));
  app.ir('#/prueba');
  assert.equal(apartadas().length, 1);
  const [aviso] = app.$('alertas').children;
  assert.equal(aviso.hidden, false);
  app.ir('#/cyber/leccion/f00-m1-l1');
  assert.equal(aviso.hidden, true);
  assert.ok(app.texto().includes('Terminada el'));
  app.ir('#/prueba');
  assert.equal(apartadas().length, 1);
  assert.equal(app.$('alertas').children.length, 1);

  app.ir('#/');
  app.almacen['ciberruta.v1'] = JSON.stringify({ version: 1 });
  app.otraPestana('ciberruta.v1');
  assert.ok(!app.texto().includes('1 de '));
});

test('quiz de fase: diez preguntas, qué repasar, y el resultado aparece en Ruta y Progreso', () => {
  const app = ejemplar().arrancar('#/cyber/leccion/f00-m1-l1');
  app.pulsar('Marcar como terminada');
  app.ir('#/cyber/quizfase/f01');
  const preguntas = new Map(app.ventana.CURSOS[0].fases.flatMap(f => f.modulos.flatMap(m => m.quiz.map(q => [q.p.replace(/\*\*|`/g, ''), q]))));
  let previas = 0;
  for (let i = 0; i < 10; i++) {
    if (app.texto().includes('repaso de la fase 0')) previas++;
    const q = preguntas.get(app.todos('h2')[0].textContent);
    const buena = q.o[q.c].replace(/\*\*|`/g, '');
    const opcion = app.todos('button').find(b => (b.textContent === buena) === (i > 0)); // falla solo la primera
    opcion.emitir('click');
    app.pulsar(i === 9 ? 'Ver resultado' : 'Siguiente pregunta');
  }
  assert.equal(previas, 4);
  assert.ok(app.texto().includes('9 de 10: aprobado'));
  assert.ok(app.texto().includes('Qué repasar'));
  const [intento] = JSON.parse(app.almacen['ciberruta.v1']).quizzesFase.f01;
  assert.deepEqual([intento.aciertos, intento.total], [9, 10]);
  app.ir('#/cyber/ruta');
  assert.ok(app.texto().includes('Mejor resultado: 9 de 10'));
  app.ir('#/cyber/progreso');
  assert.ok(app.texto().includes('9/10'));
  revisarEnlaces(app, 'cyber');
});

const asentar = () => new Promise(listo => setImmediate(listo));
async function cronometrar(opciones) {
  const pip = flotantes(opciones);
  const app = ejemplar({ pip }).arrancar('#/cyber/leccion/f00-m1-l1');
  app.pulsar('Iniciar cronómetro');
  await asentar();
  const leccion = lecciones(app.ventana.CURSOS[0]).find(l => l.contenido.some(b => b.t === 'code'));
  return { app, pip, leccion, w: pip.abiertas[0] };
}
const casillas = raiz => raiz.querySelectorAll('input').filter(n => (n.id || '').startsWith('paso-'));
const marcar = (c, si) => { c.checked = si; c.emitir('change', { target: c }); };

test('ventana flotante: se abre al iniciar con la lección y su código; pausar no rehace el cuerpo', async () => {
  const pip = flotantes();
  const app = ejemplar({ pip }).arrancar('#/cyber');
  const leccion = lecciones(app.ventana.CURSOS[0]).find(l => l.contenido.some(b => b.t === 'code'));
  app.ir('#/cyber/leccion/' + leccion.id);
  app.pulsar('Iniciar cronómetro');
  await asentar();
  assert.equal(pip.abiertas.length, 1);
  const { document: doc } = pip.abiertas[0];
  assert.equal(doc.title, leccion.titulo);
  assert.equal(doc.head.querySelector('link').getAttribute('href'), 'file:///app/css/app.css');
  assert.equal(doc.body.querySelector('h1').textContent, leccion.titulo);
  const codigo = leccion.contenido.find(b => b.t === 'code').x;
  assert.ok(doc.body.querySelectorAll('pre').some(p => p.textContent === codigo));
  assert.equal(app.$('flotar').hidden, true);

  const cuerpo = doc.body.querySelector('main').firstChild;
  app.pulsar('Pausar', doc.body);
  assert.equal(doc.body.querySelector('main').firstChild, cuerpo);
  assert.ok(doc.body.querySelector('header').textContent.includes('en pausa'));
  app.pulsar('Reanudar', doc.body);

  app.pulsar('Guardar tiempo', app.$('crono'));
  assert.equal(pip.abiertas[0].cerrada, true);
});

test('ventana flotante: cerrarla a mano devuelve el botón para reabrirla', async () => {
  const { app, pip, w } = await cronometrar();
  w.close();
  assert.equal(app.$('flotar').hidden, false);
  app.pulsar('Ventana flotante', app.$('crono'));
  await asentar();
  assert.equal(pip.abiertas.length, 2);
  assert.equal(app.$('flotar').hidden, true);
});

test('ventana flotante: casillas sincronizadas en los dos sentidos', async () => {
  const { app, w } = await cronometrar();
  const enFlotante = () => casillas(w.document.body);
  const enPrincipal = () => casillas(app.contenido());
  marcar(enPrincipal()[0], true);
  assert.equal(enFlotante()[0].checked, true);
  marcar(enFlotante()[0], false);
  assert.equal(enPrincipal()[0].checked, false);

  const datos = JSON.parse(app.almacen['ciberruta.v1']);
  datos.lecciones['f00-m1-l1'].pasos = [1];
  app.almacen['ciberruta.v1'] = JSON.stringify(datos);
  app.otraPestana('ciberruta.v1');
  assert.equal(enFlotante()[1].checked, true);
});

test('sin ventana flotante disponible, o rechazada, el cronómetro sigue', async () => {
  const sin = ejemplar().arrancar('#/cyber/leccion/f00-m1-l1');
  sin.pulsar('Iniciar cronómetro');
  assert.equal(sin.$('crono').hidden, false);
  assert.equal(sin.$('flotar'), null);

  const { app } = await cronometrar({ rechaza: true });
  assert.ok(app.$('alertas').textContent.includes('No se pudo abrir la ventana flotante'));
  assert.equal(app.$('crono').hidden, false);
  assert.equal(app.$('flotar').hidden, false);
});

/* ---------- Temas compartidos ---------- */
const DIA = '2026-01-05';
const datosDe = (app, clave) => JSON.parse(app.almacen[clave]);
const guardado = extra => JSON.stringify({ version: 1, ...extra });
const terminadas = (...ids) => guardado({ lecciones: Object.fromEntries(ids.map(id => [id, { pasos: [], nota: '', hecha: DIA, ts: 7 }])) });
const compartida = (app, hash) => { app.ir(hash); return app.texto().includes('Terminada el'); };

test('compartidos: el progreso previo aparece en el curso que remite, sin sumar minutos ni escribir', () => {
  const app = ejemplar({ remiten: true });
  app.almacen['ciberruta.v1'] = terminadas('f00-m1-l3', 'f00-m2-l1');
  app.arrancar();
  assert.ok(app.texto().includes('2 de 6 lecciones'));
  assert.deepEqual(Object.keys(app.almacen), ['ciberruta.v1']);
  assert.ok(compartida(app, '#/remite/leccion/f00-m1-l1'));
  assert.ok(app.texto().includes('Tema compartido con Ciberruta, Seguridad de Apps y Curso tercero'));
  assert.ok(app.texto().includes('es el de Ciberruta.'));
  app.ir('#/remite/progreso');
  assert.ok(app.texto().includes('2 lecciones terminadas de 6 · 0 min'));
  app.ir('#/remite/ruta');
  assert.ok(app.texto().includes('compartida'));
  app.ir('#/remite/leccion/f00-m2-l2');
  assert.ok(!app.texto().includes('Tema compartido'));
  app.ir('#/cyber/leccion/f00-m1-l3');
  assert.ok(app.texto().includes('Tema compartido') && !app.texto().includes('número de fase'));
});

test('compartidos: marcar y desmarcar en ambos sentidos, creando el curso que no tenía datos', () => {
  const app = ejemplar({ remiten: true }).arrancar('#/remite/leccion/f00-m2-l1');
  app.pulsar('Marcar como terminada');
  for (const clave of ['ciberruta.v1', 'tercero.v1']) {
    const otro = datosDe(app, clave);
    assert.equal(otro.config.configurado, false);
    assert.equal(otro.sesiones.length, 0);
  }
  assert.ok(datosDe(app, 'ciberruta.v1').lecciones['f00-m1-l3'].hecha);
  assert.ok(datosDe(app, 'tercero.v1').lecciones['f00-m2-l1'].hecha);
  assert.equal(datosDe(app, 'remite.v1').sesiones.length, 1);
  assert.equal(app.almacen['prueba.v1'], undefined);

  app.ir('#/cyber/leccion/f00-m1-l3');
  app.pulsar('Desmarcar');
  for (const [clave, id] of [['ciberruta.v1', 'f00-m1-l3'], ['remite.v1', 'f00-m2-l1'], ['tercero.v1', 'f00-m2-l1']])
    assert.equal(datosDe(app, clave).lecciones[id].hecha, undefined, clave);
  assert.equal(datosDe(app, 'remite.v1').sesiones.length, 0);
  assert.ok(!compartida(app, '#/remite/leccion/f00-m2-l1'));
});

test('compartidos: desmarcar lo completado al leer, y sin temas compartidos no se toca otro curso', () => {
  const app = ejemplar({ remiten: true });
  app.almacen['ciberruta.v1'] = terminadas('f00-m1-l3');
  app.arrancar('#/remite/leccion/f00-m2-l1');
  app.pulsar('Desmarcar');
  assert.equal(datosDe(app, 'ciberruta.v1').lecciones['f00-m1-l3'].hecha, undefined);

  const antes = { ...app.almacen };
  app.ir('#/remite/leccion/f00-m2-l2');
  app.pulsar('Marcar como terminada');
  assert.equal(app.almacen['ciberruta.v1'], antes['ciberruta.v1']);
  assert.equal(app.almacen['tercero.v1'], antes['tercero.v1']);
});

test('compartidos: un curso dañado o de una versión futura no se modifica', () => {
  for (const malo of ['{roto', guardado({ version: 99 })]) {
    const app = ejemplar({ remiten: true });
    app.almacen['ciberruta.v1'] = malo;
    app.arrancar('#/remite/leccion/f00-m2-l1');
    app.pulsar('Marcar como terminada');
    app.pulsar('Desmarcar');
    app.pulsar('Marcar como terminada');
    assert.equal(app.almacen['ciberruta.v1'], malo);
    assert.ok(datosDe(app, 'tercero.v1').lecciones['f00-m2-l1'].hecha);
  }
});

test('compartidos: lo que no se pudo guardar en otro curso se conserva en memoria', () => {
  const app = ejemplar({ remiten: true }).arrancar('#/remite/leccion/f00-m2-l1');
  const real = app.almacen.setItem;
  Object.defineProperty(app.almacen, 'setItem', { configurable: true, value: (k, v) => { if (k === 'ciberruta.v1') throw new Error('lleno'); real(k, v); } });
  app.pulsar('Marcar como terminada');
  assert.equal(app.almacen['ciberruta.v1'], undefined);
  assert.ok(compartida(app, '#/cyber/leccion/f00-m1-l3'));
});

test('compartidos: quiz y tarjetas de un módulo entero, y la otra pestaña se actualiza', () => {
  const app = ejemplar({ remiten: true });
  app.almacen['ciberruta.v1'] = guardado({
    lecciones: { 'f00-m2-l1': { hecha: DIA, ts: 1 } },
    quizzes: { 'f00-m2': [{ fecha: DIA, aciertos: 4, total: 5, ts: 1 }] }
  });
  app.arrancar('#/remite/ruta');
  assert.ok(app.texto().includes('Quiz: 4 de 5'));

  app.ir('#/remite/repaso');
  app.pulsar('Mostrar respuesta (espacio)');
  app.pulsar('Acerté (2)');
  const [clave] = Object.keys(datosDe(app, 'remite.v1').tarjetas);
  assert.equal(clave, 'f00-m1#0');
  assert.equal(datosDe(app, 'ciberruta.v1').tarjetas['f00-m2#0'].caja, 2);
  assert.deepEqual(datosDe(app, 'ciberruta.v1').repasos, {});

  app.almacen['remite.v1'] = guardado({ lecciones: { 'f00-m1-l2': { hecha: DIA, ts: 2 } } });
  app.ir('#/remite/leccion/f00-m1-l2');
  app.otraPestana('remite.v1');
  assert.ok(app.texto().includes('Terminada el'));
});

test('compartidos: borrar no quita lo logrado en otros cursos y lo compartido vuelve', () => {
  const app = ejemplar({ remiten: true });
  app.almacen['ciberruta.v1'] = terminadas('f00-m1-l1', 'f00-m1-l3');
  app.arrancar('#/cyber/ajustes');
  app.pulsar('Borrar todos mis datos');
  assert.ok(app.$('dialogo').textContent.includes('volverán a aparecer'));
  app.pulsar('Borrar todo', app.$('dialogo'));
  assert.ok(datosDe(app, 'remite.v1').lecciones['f00-m2-l1'].hecha);
  assert.ok(compartida(app, '#/cyber/leccion/f00-m1-l3'));
  assert.ok(!compartida(app, '#/cyber/leccion/f00-m1-l1'));
  app.ir('#/prueba/ajustes');
  assert.ok(!app.texto().includes('volverán a aparecer'));
});

test('compartidos: importar marca en los demás y no desmarca', async () => {
  const app = ejemplar({ remiten: true });
  app.almacen['ciberruta.v1'] = terminadas('f00-m2-l1');
  app.arrancar('#/remite/ajustes');
  const texto = JSON.stringify({ curso: 'remite', ...JSON.parse(terminadas('f00-m2-l1')) });
  const campo = app.$('archivo');
  campo.files = [{ size: texto.length, text: async () => texto }];
  campo.emitir('change');
  await asentar();
  app.pulsar('Reemplazar', app.$('dialogo'));
  assert.ok(datosDe(app, 'ciberruta.v1').lecciones['f00-m1-l3'].hecha);
  assert.ok(datosDe(app, 'ciberruta.v1').lecciones['f00-m2-l1'].hecha);
  assert.ok(datosDe(app, 'remite.v1').lecciones['f00-m1-l1'].hecha);
});

test('cargar: referencias de temas compartidos resueltas y rechazadas', () => {
  const leccion = id => ({ id, titulo: id });
  const origen = { modulos: [
    { id: 'f00-m1', titulo: 'uno', lecciones: [1, 2, 3].map(n => leccion(`f00-m1-l${n}`)) },
    { id: 'f00-m2', igual: 'x:f00-m1' }
  ] };
  const leer = curso => (curso === 'o' ? origen : undefined);
  const de = (...modulos) => resolver({ modulos }, 'yo', leer);

  const bien = de({ id: 'f00-m4', igual: 'o:f00-m1' });
  assert.deepEqual(bien.errores, []);
  assert.deepEqual([...bien.origenes], ['o']);
  assert.equal(bien.fase.modulos[0].igual, 'o:f00-m1');
  assert.deepEqual(bien.fase.modulos[0].lecciones[1], { id: 'f00-m4-l2', titulo: 'f00-m1-l2', igual: 'o:f00-m1-l2' });

  const suelta = igual => ({ id: 'f00-m1', lecciones: [{ id: 'f00-m1-l1', igual }] });
  const casos = [
    [suelta('o:f00'), 'formato incorrecto'],
    [suelta('o:f00-m1'), 'tipo equivocado'],
    [{ id: 'f00-m1', igual: 'o:f00-m1-l1' }, 'tipo equivocado'],
    [suelta('nada:f00-m1-l1'), 'no existe el curso'],
    [suelta('o:f00-m9-l1'), 'no existe ese id'],
    [suelta('o:f00-m2-l1'), 'a su vez'],
    [{ id: 'f00-m1', igual: 'o:f00-m2' }, 'a su vez'],
    [suelta('yo:f00-m1-l1'), 'mismo curso'],
    [{ id: 'f00-m1', igual: 'o:f00-m1', titulo: 'propio' }, 'sobra titulo']
  ];
  for (const [modulo, error] of casos) assert.ok(de(modulo).errores[0]?.includes(error), `${error}: ${de(modulo).errores}`);
  assert.ok(de({ id: 'f00-m1', igual: 'o:f00-m1' }, suelta('o:f00-m1-l2')).errores[0].includes('ya se usa en f00-m1-l2'));
});

/* ---------- Cajas de Leitner ---------- */
const botonPresente = (app, texto) => app.contenido().todos().some(n => n.etiqueta === 'button' && n.textContent === texto);

test('cajas: una lección terminada mete todo el módulo en la caja 1; acertar en repaso sube a la 2', () => {
  const app = ejemplar();
  app.almacen['ciberruta.v1'] = terminadas('f00-m1-l3');
  app.arrancar('#/cyber/cajas/f00-c1');
  const total = app.ventana.CURSOS[0].fases[0].modulos[0].tarjetas.length;
  assert.equal(app.todos('details').length, total);

  app.ir('#/cyber/repaso');
  app.pulsar('Mostrar respuesta (espacio)');
  app.pulsar('Acerté (2)');
  const tarjetas = datosDe(app, 'ciberruta.v1').tarjetas;
  const claves = Object.keys(tarjetas);
  assert.equal(claves.length, 1);
  assert.equal(tarjetas[claves[0]].caja, 2);

  app.ir('#/cyber/cajas/f00-c2');
  assert.equal(app.todos('details').length, 1);
  app.ir('#/cyber/cajas/f00-c1');
  assert.equal(app.todos('details').length, total - 1);
});

test('práctica libre: recorre las tarjetas sin tocar el almacenamiento', () => {
  const app = ejemplar();
  app.almacen['ciberruta.v1'] = terminadas('f00-m1-l3');
  app.arrancar('#/cyber/practica');
  const total = app.ventana.CURSOS[0].fases[0].modulos[0].tarjetas.length;
  assert.equal(app.todos('h1')[0].textContent, 'Práctica libre');
  const antes = { ...app.almacen };

  for (let i = 0; i < total; i++) {
    app.pulsar('Mostrar respuesta (espacio)');
    app.pulsar(i % 2 ? 'No la sabía (1)' : 'La sabía (2)');
  }
  assert.ok(app.texto().includes(`Sabías ${Math.ceil(total / 2)} de ${total}`));
  assert.ok(botonPresente(app, 'Practicar otra vez'));
  assert.deepEqual({ ...app.almacen }, antes);
});

test('cajas y práctica: sin lecciones terminadas, mensaje de vacío y nada guardado', () => {
  const app = ejemplar().arrancar('#/cyber/cajas');
  assert.ok(app.texto().includes('Aún no hay tarjetas. Las de cada módulo entran al terminar su primera lección.'));
  app.ir('#/cyber/practica');
  assert.ok(app.texto().includes('Aún no hay tarjetas'));
  assert.deepEqual(Object.keys(app.almacen), []);
});

/* ---------- Cajas separadas por fase ---------- */
// Un módulo empezado en cada una de las dos primeras fases
function dosFases() {
  const app = ejemplar();
  app.almacen['ciberruta.v1'] = terminadas('f00-m1-l3', 'f01-m1-l1');
  app.arrancar();
  const [a, b] = app.ventana.CURSOS[0].fases;
  return { app, a, b, na: a.modulos[0].tarjetas.length, nb: b.modulos[0].tarjetas.length };
}
function acertarTodo(app) {
  let n = 0;
  while (botonPresente(app, 'Mostrar respuesta (espacio)')) {
    app.pulsar('Mostrar respuesta (espacio)');
    app.pulsar('Acerté (2)');
    n++;
  }
  return n;
}
const enlaces = app => app.todos('a').map(n => n.getAttribute('href'));

test('cajas por fase: cada una cuenta solo sus tarjetas', () => {
  const { app, b, na, nb } = dosFases();
  app.ir('#/cyber/cajas');
  assert.ok(app.texto().includes(`${na} tarjetas tocan hoy`));
  assert.ok(enlaces(app).includes('#/cyber/repaso/f00'));
  assert.ok(enlaces(app).includes('#/cyber/repaso/f00-m1'));

  app.ir('#/cyber/cajas/f01');
  assert.ok(app.texto().includes(`${nb} tarjetas tocan hoy`));
  assert.ok(app.texto().includes(b.titulo));
  assert.ok(!enlaces(app).includes('#/cyber/repaso/f00-m1'));
  const actual = app.todos('a').filter(n => n.getAttribute('aria-current') === 'page');
  assert.deepEqual(actual.map(n => n.getAttribute('href')), ['#/cyber/cajas/f01']);
  app.ir('#/cyber/cajas/f01-c1');
  assert.equal(app.todos('details').length, nb);

  app.ir('#/cyber/cajas/f02');
  assert.ok(app.texto().includes('Las tarjetas de esta fase entran al terminar la primera lección de cada módulo.'));
  assert.ok(enlaces(app).includes('#/cyber/ruta/f02'));
});

test('cajas de todas las fases: reúnen el curso y se repasan juntas', () => {
  const { app, na, nb } = dosFases();
  app.ir('#/cyber/cajas/todas');
  assert.ok(app.texto().includes(`${na + nb} tarjetas tocan hoy`));
  for (const destino of ['repaso', 'practica/todas', 'cajas/f00', 'cajas/f01', 'repaso/f01', 'cajas/todas-c1'])
    assert.ok(enlaces(app).includes('#/cyber/' + destino), destino);
  const actual = app.todos('a').filter(n => n.getAttribute('aria-current') === 'page');
  assert.deepEqual(actual.map(n => n.getAttribute('href')), ['#/cyber/cajas/todas']);
  app.ir('#/cyber/practica/todas-c1');
  assert.ok(app.texto().includes(`Quedan ${na + nb}`));
  app.ir('#/cyber/repaso');
  assert.equal(acertarTodo(app), na + nb);
  app.ir('#/cyber/cajas/todas-c2');
  assert.equal(app.todos('details').length, na + nb);
});

test('repaso de una fase: no toca la otra y ofrece seguir con ella', () => {
  const { app, na, nb } = dosFases();
  app.ir('#/cyber/repaso/f01');
  assert.equal(acertarTodo(app), nb);
  const claves = Object.keys(datosDe(app, 'ciberruta.v1').tarjetas);
  assert.equal(claves.length, nb);
  assert.ok(claves.every(id => id.startsWith('f01-')));
  assert.ok(enlaces(app).includes('#/cyber/cajas/f01'));
  assert.ok(enlaces(app).includes('#/cyber/repaso/f00'));

  app.ir('#/cyber/repaso/f00');
  assert.equal(acertarTodo(app), na);
  assert.ok(!app.texto().includes('Seguir con la fase'));
});

test('repaso de un módulo: solo sus tarjetas', () => {
  const { app, na } = dosFases();
  app.ir('#/cyber/repaso/f00-m1');
  assert.equal(acertarTodo(app), na);
  assert.ok(Object.keys(datosDe(app, 'ciberruta.v1').tarjetas).every(id => id.startsWith('f00-m1#')));
  assert.ok(app.texto().includes('Seguir con la fase 1'));
  app.ir('#/cyber/repaso/f00-m2');
  assert.ok(app.texto().includes('Las tarjetas de este módulo entran al terminar su primera lección.'));
});

test('práctica de una fase: solo las suyas y sin escribir nada', () => {
  const { app, nb } = dosFases();
  const antes = { ...app.almacen };
  app.ir('#/cyber/practica/f01');
  for (let i = 0; i < nb; i++) {
    app.pulsar('Mostrar respuesta (espacio)');
    app.pulsar('La sabía (2)');
  }
  assert.ok(app.texto().includes(`Sabías ${nb} de ${nb}`));
  assert.ok(enlaces(app).includes('#/cyber/cajas/f01'));
  app.ir('#/cyber/practica/f01-c3');
  assert.ok(app.texto().includes('Esta caja está vacía.'));
  assert.deepEqual({ ...app.almacen }, antes);
});
