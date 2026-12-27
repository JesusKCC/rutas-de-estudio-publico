import test from 'node:test';
import assert from 'node:assert/strict';
import '../js/logica.js'; // script clásico: se publica en globalThis.Logica

const L = globalThis.Logica;
const HOY = '2026-03-04'; // miércoles
const vacio = () => L.estadoInicial(HOY);

const fases = [{
  id: 'f00',
  modulos: [{
    id: 'f00-m1',
    lecciones: [1, 2, 3].map(n => ({ id: `f00-m1-l${n}`, minutos: 45 })),
    tarjetas: [{ f: 'a', r: 'b' }, { f: 'c', r: 'd' }]
  }]
}];
const lista = L.listarLecciones(fases);
const pendientes = lista.map(x => ({ id: x.id, minutos: x.leccion.minutos }));

test('siguiente lección: la primera sin terminar, aunque haya huecos', () => {
  const e = vacio();
  assert.equal(L.siguienteLeccion(lista, e).id, 'f00-m1-l1');
  L.marcarTerminada(e, 'f00-m1-l2', 45, HOY, 1);
  assert.equal(L.siguienteLeccion(lista, e).id, 'f00-m1-l1');
  L.marcarTerminada(e, 'f00-m1-l1', 45, HOY, 2);
  assert.equal(L.siguienteLeccion(lista, e).id, 'f00-m1-l3');
  L.marcarTerminada(e, 'f00-m1-l3', 45, HOY, 3);
  assert.equal(L.siguienteLeccion(lista, e), null);
});

test('calendario: reparte según minutos semanales y días elegidos', () => {
  const r = L.calendario(pendientes, { minutosSemana: 135, dias: [1, 3, 5] }, HOY);
  assert.deepEqual(Object.values(r.fechas), ['2026-03-04', '2026-03-06', '2026-03-09']);
  assert.equal(r.fin, '2026-03-09');
});

test('calendario: con más tiempo caben varias lecciones el mismo día; empieza en el siguiente día de estudio', () => {
  const r = L.calendario(pendientes, { minutosSemana: 180, dias: [6] }, HOY);
  assert.deepEqual(Object.values(r.fechas), ['2026-03-07', '2026-03-07', '2026-03-07']);
});

test('calendario: una lección más larga que el día ocupa varios días', () => {
  const r = L.calendario([{ id: 'x', minutos: 90 }], { minutosSemana: 90, dias: [1, 3, 5] }, HOY);
  assert.equal(r.fin, '2026-03-09');
});

test('calendario: sin días o sin minutos no entra en bucle', () => {
  for (const c of [{ minutosSemana: 300, dias: [] }, { minutosSemana: 0, dias: [1] }, { minutosSemana: 300, dias: [9] }])
    assert.deepEqual(L.calendario(pendientes, c, HOY), { fechas: {}, fin: null });
});

test('calendario: lo pendiente se recalcula desde la fecha dada', () => {
  const r = L.calendario(pendientes.slice(1), { minutosSemana: 135, dias: [1, 3, 5] }, '2026-04-01');
  assert.equal(r.fechas['f00-m1-l2'], '2026-04-01');
  assert.equal(r.fechas['f00-m1-l1'], undefined);
});

test('fecha local: no usa UTC', () => {
  assert.equal(L.fechaLocal(new Date(2026, 0, 1, 0, 5)), '2026-01-01');
  assert.equal(L.fechaLocal(new Date(2026, 0, 1, 23, 55)), '2026-01-01');
});

test('racha: hoy sin estudiar no la rompe; un día saltado sí', () => {
  const dias = new Set(['2026-03-02', '2026-03-03']);
  assert.equal(L.racha(dias, HOY), 2);
  assert.equal(L.racha(new Set([...dias, HOY]), HOY), 3);
  assert.equal(L.racha(dias, '2026-03-05'), 0);
  assert.equal(L.racha(new Set(), HOY), 0);
});

test('racha: cruza cambio de mes y de año', () => {
  assert.equal(L.racha(new Set(['2026-02-27', '2026-02-28', '2026-03-01']), '2026-03-01'), 3);
  assert.equal(L.racha(new Set(['2025-12-30', '2025-12-31', '2026-01-01']), '2026-01-02'), 3);
});

test('minutos por semana: la semana empieza en lunes', () => {
  assert.equal(L.lunesDe('2026-03-08'), '2026-03-02'); // domingo
  assert.equal(L.lunesDe('2026-03-09'), '2026-03-09');
  const s = [
    { fecha: '2026-03-01', minutos: 10 }, { fecha: '2026-03-02', minutos: 20 },
    { fecha: '2026-03-08', minutos: 30 }, { fecha: '2026-01-01', minutos: 99 }
  ];
  assert.deepEqual(L.minutosPorSemana(s, HOY, 2), [
    { lunes: '2026-02-23', minutos: 10 }, { lunes: '2026-03-02', minutos: 50 }
  ]);
});

test('duración en formato español', () => {
  assert.equal(L.duracion(0), '0 min');
  assert.equal(L.duracion(40), '40 min');
  assert.equal(L.duracion(120), '2 h');
  assert.equal(L.duracion(80), '1 h 20 min');
});

test('Leitner: acierto sube de caja, fallo vuelve a la 1', () => {
  assert.deepEqual(L.calificar(undefined, true, HOY), { caja: 2, proxima: '2026-03-07' });
  assert.deepEqual(L.calificar({ caja: 4 }, true, HOY), { caja: 5, proxima: '2026-04-03' });
  assert.equal(L.calificar({ caja: 5 }, true, HOY).caja, 5);
  assert.deepEqual(L.calificar({ caja: 4 }, false, HOY), { caja: 1, proxima: '2026-03-05' });
});

test('Leitner: cuándo toca y qué tarjetas están activas', () => {
  assert.equal(L.tocaRepasar(undefined, HOY), true);
  assert.equal(L.tocaRepasar({ caja: 2, proxima: HOY }, HOY), true);
  assert.equal(L.tocaRepasar({ caja: 2, proxima: '2026-03-01' }, HOY), true);
  assert.equal(L.tocaRepasar({ caja: 2, proxima: '2026-03-05' }, HOY), false);
  const e = vacio();
  assert.equal(L.tarjetasActivas(fases, e).length, 0);
  L.marcarTerminada(e, 'f00-m1-l2', 45, HOY, 1);
  assert.deepEqual(L.tarjetasActivas(fases, e).map(t => t.id), ['f00-m1#0', 'f00-m1#1']);
});

test('cajas: siempre cinco, con sus intervalos en días', () => {
  const r = L.repartirEnCajas([], vacio(), HOY);
  assert.deepEqual(r.map(c => c.caja), [1, 2, 3, 4, 5]);
  assert.deepEqual(r.map(c => c.dias), [1, 3, 7, 14, 30]);
  assert.deepEqual(r.map(c => [c.tarjetas.length, c.pendientes, c.proxima]), [[0, 0, null], [0, 0, null], [0, 0, null], [0, 0, null], [0, 0, null]]);
});

test('cajas: una tarjeta sin registro está en la caja 1 y pendiente', () => {
  const r = L.repartirEnCajas([{ id: 'a' }], vacio(), HOY);
  assert.deepEqual(r[0].tarjetas.map(t => t.id), ['a']);
  assert.equal(r[0].pendientes, 1);
  assert.equal(r[0].proxima, null);
  assert.deepEqual(r.slice(1).map(c => c.tarjetas.length), [0, 0, 0, 0]);
});

test('cajas: cada tarjeta va a la caja de su registro', () => {
  const e = vacio();
  e.tarjetas = { b: { caja: 3, proxima: '2026-03-10' }, c: { caja: 5, proxima: '2026-04-03' } };
  const r = L.repartirEnCajas([{ id: 'a' }, { id: 'b' }, { id: 'c' }], e, HOY);
  assert.deepEqual(r[0].tarjetas.map(t => t.id), ['a']);
  assert.deepEqual(r[2].tarjetas.map(t => t.id), ['b']);
  assert.deepEqual(r[4].tarjetas.map(t => t.id), ['c']);
  assert.deepEqual(r.map(c => c.tarjetas.length), [1, 0, 1, 0, 1]);
});

test('cajas: pendientes primero, luego por fecha próxima ascendente', () => {
  const e = vacio();
  e.tarjetas = {
    x: { caja: 3, proxima: '2026-03-10' },
    y: { caja: 3, proxima: '2026-03-06' },
    z: { caja: 3, proxima: '2026-03-01' } // vencida: pendiente
  };
  const [, , caja3] = L.repartirEnCajas([{ id: 'x' }, { id: 'y' }, { id: 'z' }], e, HOY);
  assert.deepEqual(caja3.tarjetas.map(t => t.id), ['z', 'y', 'x']);
  assert.equal(caja3.pendientes, 1);
  assert.equal(caja3.proxima, '2026-03-06');
});

test('cajas: próxima es la fecha más cercana entre las no pendientes, o null', () => {
  const e = vacio();
  e.tarjetas = { x: { caja: 2, proxima: '2026-03-10' }, y: { caja: 2, proxima: '2026-03-08' } };
  const r = L.repartirEnCajas([{ id: 'x' }, { id: 'y' }], e, HOY);
  assert.equal(r[1].proxima, '2026-03-08');
  assert.equal(r[1].pendientes, 0);
  assert.equal(r[0].proxima, null);
  assert.equal(r[2].proxima, null);
});

test('terminar sin cronómetro registra los minutos; desmarcar los revierte', () => {
  const e = vacio();
  L.marcarTerminada(e, 'f00-m1-l1', 45, HOY, 1);
  L.marcarTerminada(e, 'f00-m1-l1', 45, HOY, 2); // repetir no duplica
  assert.equal(e.sesiones.length, 1);
  assert.equal(e.sesiones[0].minutos, 45);
  L.desmarcar(e, 'f00-m1-l1');
  assert.equal(e.sesiones.length, 0);
  assert.equal(L.hecha(e, 'f00-m1-l1'), false);
});

test('con tiempo de cronómetro no se añaden minutos previstos, y desmarcar lo conserva', () => {
  const e = vacio();
  e.sesiones.push({ fecha: HOY, minutos: 20, leccion: 'f00-m1-l1', origen: 'crono', ts: 1 });
  L.marcarTerminada(e, 'f00-m1-l1', 45, HOY, 2);
  assert.equal(e.sesiones.length, 1);
  L.desmarcar(e, 'f00-m1-l1');
  assert.equal(e.sesiones.length, 1);
});

test('búsqueda sin tildes ni mayúsculas', () => {
  assert.ok(L.coincide('Autenticación y sesión', 'autenticacion SESION'));
  assert.ok(L.coincide('Criptografia', 'criptografía'));
  assert.ok(!L.coincide('Redes', 'linux'));
  assert.ok(!L.coincide('Redes', '   '));
  assert.match(L.extracto('La **contraseña** segura', 'contrasena'), /contraseña/);
});

test('texto en línea: solo negrita y código', () => {
  assert.deepEqual(L.tramos('usa `ls **x**` y **ya** <b>'), [
    { t: 'texto', x: 'usa ' }, { t: 'code', x: 'ls **x**' }, { t: 'texto', x: ' y ' },
    { t: 'b', x: 'ya' }, { t: 'texto', x: ' <b>' }
  ]);
});

test('enlace del entregable: solo http y https', () => {
  assert.equal(L.urlSegura('https://github.com/x'), 'https://github.com/x');
  for (const u of ['javascript:alert(1)', 'data:text/html,x', 'file:///c:/x', 'hola', ''])
    assert.equal(L.urlSegura(u), null);
});

test('cronómetro por marcas de tiempo, con pausa', () => {
  assert.equal(L.transcurrido({ inicio: 1000, acumulado: 500 }, 4000), 3500);
  assert.equal(L.transcurrido({ inicio: null, acumulado: 500 }, 9999999), 500);
  assert.equal(L.transcurrido({ inicio: 5000, acumulado: 0 }, 1000), 0); // reloj atrasado
  assert.equal(L.transcurrido(null, 1), 0);
});

test('cronómetro olvidado: al superar 3 horas pregunta', () => {
  assert.deepEqual(L.resumenCrono(25 * 60000), { minutos: 25, preguntar: false });
  assert.equal(L.resumenCrono(L.LIMITE_CRONO_MS).preguntar, false);
  assert.equal(L.resumenCrono(L.LIMITE_CRONO_MS + 1).preguntar, true);
  assert.equal(L.resumenCrono(20 * 3600000).preguntar, true);
});

const ids = L.idsDelPlan(fases);

test('importar: una copia válida se conserva entera', () => {
  const e = vacio();
  L.registro(e, 'f00-m1-l1').nota = 'hola';
  L.marcarTerminada(e, 'f00-m1-l1', 45, HOY, 7);
  e.tarjetas['f00-m1#0'] = { caja: 3, proxima: HOY };
  e.quizzes['f00-m1'] = [{ fecha: HOY, aciertos: 4, total: 5, ts: 1 }];
  e.proyectos.f00 = { criterios: [0], enlace: 'https://x.test', notas: 'n' };
  e.repasos[HOY] = 2;
  e.crono = { leccion: 'f00-m1-l2', inicio: 10, acumulado: 0 };
  const r = L.limpiarEstado(JSON.parse(JSON.stringify(e)), HOY, ids);
  assert.ok(r.ok);
  assert.deepEqual(r.estado, e);
  assert.equal(r.descartados, 0);
});

test('importar: descarta ids desconocidos', () => {
  const r = L.limpiarEstado({
    version: 1,
    lecciones: { 'f99-m1-l1': { nota: 'x' }, 'f00-m1-l1': { nota: 'ok' } },
    tarjetas: { 'f00-m1#50': { caja: 1, proxima: HOY } },
    sesiones: [{ fecha: HOY, minutos: 5, leccion: 'zz', origen: 'auto' }]
  }, HOY, ids);
  assert.ok(r.ok);
  assert.deepEqual(Object.keys(r.estado.lecciones), ['f00-m1-l1']);
  assert.equal(r.estado.sesiones.length, 0);
  assert.equal(r.descartados, 3);
});

test('importar: rechaza tipos erróneos', () => {
  const casos = [
    null, [], 'texto', {}, { version: '1' },
    { version: 1, lecciones: [] },
    { version: 1, lecciones: { 'f00-m1-l1': { nota: 5 } } },
    { version: 1, sesiones: {} },
    { version: 1, sesiones: [{ fecha: '2026-02-30', minutos: 5, leccion: 'f00-m1-l1', origen: 'auto' }] },
    { version: 1, config: { dias: 'lunes' } },
    { version: 1, crono: { leccion: 'f00-m1-l1', inicio: 'ayer', acumulado: 0 } }
  ];
  for (const c of casos) assert.equal(L.limpiarEstado(c, HOY, ids).ok, false, JSON.stringify(c));
});

test('importar: __proto__ no contamina nada', () => {
  const datos = JSON.parse('{"version":1,"__proto__":{"polluted":1},"lecciones":{"__proto__":{"nota":"x"},"constructor":{"nota":"x"}},"quizzes":{"__proto__":[]}}');
  for (const conIds of [ids, null]) {
    const r = L.limpiarEstado(datos, HOY, conIds);
    assert.ok(r.ok);
    assert.deepEqual(Object.keys(r.estado.lecciones), []);
    assert.equal(Object.getPrototypeOf(r.estado.lecciones), Object.prototype);
    assert.equal(({}).polluted, undefined);
    assert.equal(({}).nota, undefined);
    assert.equal(r.estado.polluted, undefined);
  }
});

test('importar: rechaza una versión futura', () => {
  const r = L.limpiarEstado({ version: 2 }, HOY, ids);
  assert.equal(r.ok, false);
  assert.equal(r.futura, true);
});

test('quiz de fase: sin repetir, repartido entre módulos y con previas solo de lo ya empezado', () => {
  const plan = [0, 1, 2].map(n => ({
    id: `f0${n}`,
    modulos: [1, 2, 3].map(m => ({
      id: `f0${n}-m${m}`, lecciones: [{ id: `f0${n}-m${m}-l1` }], quiz: [1, 2, 3, 4, 5].map(q => ({ p: `${n}-${m}-${q}` }))
    }))
  }));
  const e = vacio();
  const de = (lista, id) => lista.filter(x => x.fase.id === id);
  assert.equal(de(L.preguntasDeFase(plan, 'f02', e), 'f02').length, 10); // nada empezado antes
  L.marcarTerminada(e, 'f00-m1-l1', 45, HOY, 1);
  L.marcarTerminada(e, 'f01-m2-l1', 45, HOY, 2);
  const r = L.preguntasDeFase(plan, 'f02', e);
  assert.equal(new Set(r.map(x => x.q.p)).size, 10);
  assert.deepEqual(['f00-m1', 'f01-m2', 'f02-m1', 'f02-m2', 'f02-m3'].map(id => r.filter(x => x.modulo.id === id).length), [2, 2, 2, 2, 2]);
  assert.equal(L.preguntasDeFase(plan, 'f00', e).length, 10);
  assert.deepEqual(L.preguntasDeFase(plan, 'f99', e), []);
});

test('quiz de fase: se conserva al cargar; las copias antiguas valen y los ids ajenos se descartan', () => {
  const intento = { fecha: HOY, aciertos: 8, total: 10, ts: 1 };
  const r = L.limpiarEstado({ version: 1, quizzesFase: { f00: [intento], 'f00-m1': [intento] } }, HOY, null);
  assert.deepEqual(r.estado.quizzesFase, { f00: [intento] });
  assert.equal(r.descartados, 1);
  assert.deepEqual(L.limpiarEstado({ version: 1 }, HOY, null).estado.quizzesFase, {});
  assert.equal(L.limpiarEstado({ version: 1, quizzesFase: { f00: [{ ...intento, aciertos: 11 }] } }, HOY, null).ok, false);
});

test('temas compartidos: el origen y todos los que remiten a él forman un grupo', () => {
  const curso = (id, lecciones) => ({ id, fases: [{ modulos: [{ id: 'f00-m1', lecciones }] }] });
  const g = L.gruposCompartidos([
    curso('a', [{ id: 'f00-m1-l1' }]),
    curso('b', [{ id: 'f00-m1-l2', igual: 'a:f00-m1-l1' }]),
    curso('c', [{ id: 'f00-m1-l3', igual: 'a:f00-m1-l1' }]),
    curso('d', [{ id: 'f00-m1-l1' }])
  ]);
  assert.deepEqual([...g.keys()], ['a', 'b', 'c']);
  assert.deepEqual(g.get('b').lecciones.get('f00-m1-l2'), [{ curso: 'a', id: 'f00-m1-l1' }, { curso: 'c', id: 'f00-m1-l3' }]);

  // Lo hecho en el tercero se ve en los que remiten al mismo origen, con su fecha y sin sesiones
  const c = vacio();
  L.marcarTerminada(c, 'f00-m1-l3', 45, HOY, 9);
  const b = vacio();
  assert.ok(L.completar(b, g.get('b'), id => (id === 'c' ? c : null)));
  assert.deepEqual(b.lecciones['f00-m1-l2'], { pasos: [], nota: '', hecha: HOY, ts: 9 });
  assert.equal(b.sesiones.length, 0);
});
