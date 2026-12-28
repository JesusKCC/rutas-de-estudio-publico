// Dos dispositivos simulados contra un GitHub simulado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import '../js/logica.js';

const L = globalThis.Logica, HOY = '2026-03-04';
const guion = new vm.Script(readFileSync(new URL('../js/sincronizar.js', import.meta.url), 'utf8'));
const CURSOS = [{ id: 'cyber', clave: 'c.v1', titulo: 'C' }, { id: 'ingles', clave: 'i.v1', titulo: 'I' }];

function github({ privado = true } = {}) {
  const g = { archivo: null, n: 0, envios: 0, antesDeSubir: null, perderRespuesta: false, sinRed: false, estado: 0 };
  const resp = (status, d) => ({ status, ok: status < 300, json: async () => d });
  g.fetch = async (url, o) => {
    if (g.sinRed) throw new TypeError('red');
    if (g.estado) return resp(g.estado, {});
    assert.equal(o.headers.Authorization, 'Bearer clave_1');
    if (url === 'https://api.github.com/repos/yo/p') return resp(200, { private: privado });
    assert.equal(url, 'https://api.github.com/repos/yo/p/contents/progreso.json');
    if (o.method !== 'PUT') return g.archivo ? resp(200, { ...g.archivo, encoding: 'base64' }) : resp(404, {});
    if (g.antesDeSubir) { const f = g.antesDeSubir; g.antesDeSubir = null; await f(); }
    const b = JSON.parse(o.body);
    if ((g.archivo?.sha) !== b.sha) return resp(b.sha ? 409 : 422, {});
    g.archivo = { sha: 's' + ++g.n, content: b.content };
    g.envios++;
    if (g.perderRespuesta) { g.perderRespuesta = false; throw new TypeError('red'); }
    return resp(200, {});
  };
  g.datos = () => JSON.parse(Buffer.from(g.archivo.content, 'base64').toString('utf8'));
  return g;
}

function dispositivo(g) {
  const datos = new Map();
  const localStorage = { getItem: k => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, String(v)), removeItem: k => datos.delete(k) };
  const d = { datos, editando: false, recibidos: 0 };
  const leer = c => (datos.has(c.clave) ? JSON.parse(datos.get(c.clave)) : null);
  const App = {
    L, cursos: CURSOS, hoy: () => HOY, $: () => null, alerta() {}, editando: () => d.editando,
    leerTodos: () => new Map(CURSOS.map(c => [c.id, leer(c)])),
    recibir(n) { d.recibidos++; for (const [id, e] of n) datos.set(CURSOS.find(c => c.id === id).clave, JSON.stringify(e)); }
  };
  const w = { App, localStorage, fetch: g.fetch, navigator: {}, btoa, atob, TextEncoder, TextDecoder, setTimeout: () => 1, clearTimeout() {}, setInterval() {}, addEventListener() {}, document: { addEventListener() {} } };
  vm.createContext(w);
  guion.runInContext(w);
  d.S = w.Sincronizacion;
  d.estado = (id = "cyber") => leer(CURSOS.find(c => c.id === id));
  d.cambiar = (fn, id = "cyber") => { const c = CURSOS.find(x => x.id === id), e = leer(c) || L.estadoInicial(HOY); fn(e); datos.set(c.clave, JSON.stringify(e)); };
  return d;
}

async function pareja() {
  const g = github(), pc = dispositivo(g), movil = dispositivo(g);
  pc.cambiar(e => { L.marcarTerminada(e, 'f00-m1-l1', 40, HOY, 1); e.repasos[HOY] = 5; e.config.tema = 'oscuro'; L.registro(e, 'f00-m1-l1').nota = 'ñandú 🛡️'; });
  assert.equal(await pc.S.conectar('https://github.com/yo/p.git', ' clave_1 '), true);
  assert.equal(await movil.S.conectar('yo/p', 'clave_1'), true);
  return { g, pc, movil };
}
const iguales = (a, b) => { const q = e => ({ ...e, crono: null, config: { ...e.config, tema: '' } }); assert.ok(L.mismoContenido(q(a.estado()), q(b.estado()))); };

test('el segundo dispositivo recibe el progreso; tema, cronómetro y clave no viajan', async () => {
  const { g, movil } = await pareja();
  assert.equal(movil.estado().lecciones['f00-m1-l1'].nota, 'ñandú 🛡️');
  assert.equal(movil.estado().config.tema, 'sistema');
  assert.ok(!JSON.stringify(g.datos()).includes('clave_1'));
  const n = g.envios;
  await movil.S.sincronizar();
  assert.equal(g.envios, n, 'sin cambios no se sube nada');
});

test('une lo hecho en ambos sin duplicar y converge', async () => {
  const { pc, movil } = await pareja();
  pc.cambiar(e => { L.marcarTerminada(e, 'f00-m1-l2', 30, HOY, 10); L.marcarTerminada(e, 'f00-m1-l3', 30, HOY, 11); e.repasos[HOY] += 2; });
  movil.cambiar(e => { L.marcarTerminada(e, 'f00-m1-l2', 30, HOY, 20); e.repasos[HOY] += 3; e.crono = { leccion: 'f00-m1-l1', inicio: 5, acumulado: 0 }; });
  await pc.S.sincronizar(); await movil.S.sincronizar(); await pc.S.sincronizar();
  iguales(pc, movil);
  assert.equal(pc.estado().repasos[HOY], 10);
  assert.equal(pc.estado().sesiones.filter(s => s.leccion === 'f00-m1-l2').length, 1);
  assert.equal(pc.estado().crono, null);
  assert.equal(movil.estado().crono.inicio, 5);
});

test('desmarcar y vaciar una nota también llegan al otro', async () => {
  const { pc, movil } = await pareja();
  pc.cambiar(e => { L.desmarcar(e, 'f00-m1-l1'); e.lecciones['f00-m1-l1'].nota = ''; });
  await pc.S.sincronizar(); await movil.S.sincronizar();
  assert.equal(L.hecha(movil.estado(), 'f00-m1-l1'), false);
  assert.equal(movil.estado().lecciones['f00-m1-l1'].nota, '');
  assert.equal(movil.estado().sesiones.length, 0);
});

test('la misma nota cambiada en los dos conserva ambos textos', async () => {
  const { pc, movil } = await pareja();
  pc.cambiar(e => { e.lecciones['f00-m1-l1'].nota = 'desde la PC'; });
  movil.cambiar(e => { e.lecciones['f00-m1-l1'].nota = 'desde el móvil'; });
  await pc.S.sincronizar(); await movil.S.sincronizar(); await pc.S.sincronizar();
  iguales(pc, movil);
  assert.match(pc.estado().lecciones['f00-m1-l1'].nota, /desde el móvil[^]*desde la PC/);
});

test('si otro sube entretanto, vuelve a unir', async () => {
  const { g, pc, movil } = await pareja();
  pc.cambiar(e => { e.repasos[HOY] += 1; });
  movil.cambiar(e => { e.repasos[HOY] += 1; });
  g.antesDeSubir = () => movil.S.sincronizar();
  assert.equal(await pc.S.sincronizar(), true);
  assert.equal(g.datos().cursos.cyber.repasos[HOY], 7);
});

test('una respuesta perdida o la falta de red no cuentan nada dos veces', async () => {
  const { g, pc, movil } = await pareja();
  pc.cambiar(e => { e.repasos[HOY] += 1; });
  g.perderRespuesta = true;
  assert.equal(await pc.S.sincronizar(), false);
  g.sinRed = true;
  assert.equal(await pc.S.sincronizar(), false);
  g.sinRed = false;
  pc.cambiar(e => { e.repasos[HOY] += 1; });
  await pc.S.sincronizar(); await movil.S.sincronizar();
  assert.equal(movil.estado().repasos[HOY], 7);
});

test('perder los datos en un dispositivo no los borra en el otro', async () => {
  const { pc, movil } = await pareja();
  movil.datos.delete('c.v1');
  await movil.S.sincronizar(); await pc.S.sincronizar();
  assert.ok(L.hecha(movil.estado(), 'f00-m1-l1') && L.hecha(pc.estado(), 'f00-m1-l1'));
});

test('mientras se escribe no se toca el progreso local', async () => {
  const { pc, movil } = await pareja();
  pc.cambiar(e => { e.repasos[HOY] = 9; });
  await pc.S.sincronizar();
  const n = movil.recibidos;
  movil.editando = true;
  assert.equal(await movil.S.sincronizar(), false);
  assert.equal(movil.recibidos, n);
  movil.editando = false;
  await movil.S.sincronizar();
  assert.equal(movil.estado().repasos[HOY], 9);
});

test('conserva los cursos que esta versión no conoce', async () => {
  const { g, pc } = await pareja();
  const d = g.datos();
  d.cursos.futuro = { algo: 1 };
  g.archivo = { sha: 'x', content: Buffer.from(JSON.stringify(d)).toString('base64') };
  pc.cambiar(e => { e.repasos[HOY] = 8; });
  await pc.S.sincronizar();
  assert.deepEqual(g.datos().cursos.futuro, { algo: 1 });
});

test('rechaza repositorios públicos, claves malas y archivos dañados', async () => {
  const publico = github({ privado: false }), a = dispositivo(publico);
  assert.equal(await a.S.conectar('yo/p', 'clave_1'), false);
  assert.match(a.S.texto(), /público/);
  assert.equal(publico.envios, 0);
  assert.equal(a.S.conexion(), null);

  const mala = github(), b = dispositivo(mala);
  mala.estado = 401;
  assert.equal(await b.S.conectar('yo/p', 'clave_1'), false);
  assert.equal(b.S.conexion(), null);

  const { g, pc } = await pareja();
  g.archivo = { sha: 'x', content: Buffer.from('{roto').toString('base64') };
  const antes = pc.datos.get('c.v1');
  assert.equal(await pc.S.sincronizar(), false);
  assert.equal(pc.datos.get('c.v1'), antes);
  assert.equal(g.archivo.sha, 'x');
});
