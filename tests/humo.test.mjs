// Prueba de humo: arranca la aplicación real sobre un DOM simulado y recorre todos los cursos.
// Añade un curso de prueba (con un bloque "ejemplos") para comprobar la independencia entre cursos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const leer = ruta => readFileSync(new URL('../' + ruta, import.meta.url), 'utf8');
const html = leer('index.html');
const guiones = ['js/datos.js', 'js/logica.js', 'js/app.js', 'js/vistas.js'].map(r => new vm.Script(leer(r), { filename: r }));

/* ---------- DOM mínimo ---------- */
class Nodo {
  constructor(documento, etiqueta) {
    Object.assign(this, { documento, etiqueta, atributos: {}, hijos: [], padre: null, oyentes: {}, dataset: {}, hidden: false, open: false, value: '' });
  }
  setAttribute(k, v) { this.atributos[k] = String(v); }
  getAttribute(k) { return Object.hasOwn(this.atributos, k) ? this.atributos[k] : null; }
  removeAttribute(k) { delete this.atributos[k]; }
  get id() { return this.getAttribute('id') || ''; }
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
  focus() { this.documento.activeElement = this; }
  matches() { return false; }
  closest() { return null; }
  scrollIntoView() {}
  select() {}
  click() { this.emitir('click'); }
  showModal() { this.open = true; }
  close() { this.open = false; }
}

/* ---------- Arranque ---------- */
function ejemplar() {
  const temporizadores = new Map();
  const descargas = [];
  let siguiente = 1;

  const almacen = {};
  Object.defineProperties(almacen, {
    getItem: { value: k => (Object.hasOwn(almacen, k) ? almacen[k] : null) },
    setItem: { value: (k, v) => { almacen[k] = String(v); } },
    removeItem: { value: k => { delete almacen[k]; } }
  });

  const documento = { title: '', activeElement: null, hidden: false, oyentes: {} };
  documento.createElement = etiqueta => new Nodo(documento, etiqueta);
  documento.addEventListener = (tipo, fn) => { (documento.oyentes[tipo] ||= []).push(fn); };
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
    location: { hash: '' }, navigator: {}, scrollY: 0, scrollTo() {}, confirm: () => true,
    history: { replaceState(_e, _t, hash) { ventana.location.hash = hash; } },
    addEventListener: (tipo, fn) => { (oyentes[tipo] ||= []).push(fn); },
    setTimeout: fn => { temporizadores.set(siguiente, fn); return siguiente++; },
    clearTimeout: id => temporizadores.delete(id),
    setInterval: () => 0
  });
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
    assert.equal(app.$('menu').children.length, 6);
    for (const v of ['ruta', 'repaso', 'progreso', 'buscar', 'ajustes']) {
      visitar('/' + v);
      const actual = app.$('menu').children.filter(a => a.getAttribute('aria-current') === 'page');
      assert.deepEqual(actual.map(a => a.getAttribute('href')), [`#/${curso.id}/${v}`]);
    }
    for (const f of curso.fases) {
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
  for (const hash of ['#/cyber/nada', '#/cyber/inicio', '#/cyber/leccion/f99-m1-l1', '#/cyber/quiz/x', '#/cyber/quizfase/f99', '#/cyber/constructor']) {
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
