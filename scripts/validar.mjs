// Valida contenido/<curso>/fase-NN.json contra el contrato (docs/PLAN.md y docs/PLAN-INGLES.md).
// Uso:
//   node scripts/validar.mjs                 -> todos los cursos, todas las fases (exige las 11)
//   node scripts/validar.mjs ingles          -> todas las fases del curso "ingles"
//   node scripts/validar.mjs ingles 0 1 3    -> solo esas fases de "ingles"
//   node scripts/validar.mjs 0 1             -> esas fases del curso por defecto (cyber)
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const base = fileURLToPath(new URL('../contenido/', import.meta.url));
export const CURSOS = JSON.parse(readFileSync(join(base, 'cursos.json'), 'utf8')).cursos;
const cursoPorId = id => CURSOS.find(c => c.id === id);
const CURSO_DEFECTO = 'cyber';

// Compatibilidad: valores del curso cyber expuestos como antes.
export const MODULOS = cursoPorId(CURSO_DEFECTO).modulos;
const dirCurso = c => join(base, c.dir);
const recursosDe = c => JSON.parse(readFileSync(join(base, c.recursos), 'utf8'));
export const recursos = recursosDe(cursoPorId(CURSO_DEFECTO));

const texto = v => typeof v === 'string' && v.trim().length > 0;
const lista = v => Array.isArray(v) && v.length > 0 && v.every(texto);
const ejemplos = v => Array.isArray(v) && v.length > 0 && v.every(e => e && typeof e === 'object' && !Array.isArray(e) && texto(e.en) && texto(e.es));
const palabras = s => s.split(/\s+/).filter(Boolean).length;
// Texto plano de un bloque, para contar palabras y para la codificación.
const textoBloque = b => b.t === 'ejemplos'
  ? b.x.map(e => `${e.en} ${e.es}`).join(' ')
  : [b.x, b.cab, b.filas].flat(3).filter(v => typeof v === 'string').join(' ');

// contexto = { modulos, recursos } del curso.
export function validarFase(f, n, contexto) {
  const MODS = contexto?.modulos ?? MODULOS;
  const REC = contexto?.recursos ?? recursos;
  const err = [];
  const mal = (donde, que) => err.push(`${donde}: ${que}`);
  const id = `f${String(n).padStart(2, '0')}`;
  if (f.id !== id) mal(id, `id debe ser ${id}`);
  if (f.numero !== n) mal(id, `numero debe ser ${n}`);
  if (!texto(f.titulo) || !texto(f.resumen)) mal(id, 'falta titulo o resumen');
  const mods = f.modulos ?? [];
  if (mods.length !== MODS[n]) mal(id, `esperados ${MODS[n]} módulos, hay ${mods.length}`);
  mods.forEach((m, i) => {
    const mid = `${id}-m${i + 1}`;
    if (m.id !== mid) mal(mid, `id incorrecto (${m.id})`);
    if (!texto(m.titulo)) mal(mid, 'falta titulo');
    if (m.lecciones?.length !== 3) mal(mid, 'deben ser 3 lecciones');
    (m.lecciones ?? []).forEach((l, j) => {
      const lid = `${mid}-l${j + 1}`;
      if (l.id !== lid) mal(lid, `id incorrecto (${l.id})`);
      if (!texto(l.titulo) || !texto(l.objetivo)) mal(lid, 'falta titulo u objetivo');
      if (!(Number.isInteger(l.minutos) && l.minutos >= 25 && l.minutos <= 90)) mal(lid, 'minutos fuera de 25-90');
      const c = l.contenido ?? [];
      if (c.length < 6 || c.length > 16) mal(lid, `${c.length} bloques (6-16)`);
      let total = 0;
      c.forEach((b, k) => {
        const bien =
          ['p', 'h', 'nota', 'aviso', 'code'].includes(b.t) ? texto(b.x) :
          ['ul', 'ol'].includes(b.t) ? lista(b.x) :
          b.t === 'ejemplos' ? ejemplos(b.x) :
          b.t === 'tabla' ? lista(b.cab) && b.filas?.length > 0 && b.filas.every(r => Array.isArray(r) && r.length === b.cab.length && r.every(x => typeof x === 'string')) :
          false;
        if (!bien) mal(lid, `bloque ${k + 1} (${b.t}) mal formado`);
        total += palabras(textoBloque(b));
      });
      if (total < 220) mal(lid, `solo ${total} palabras (mínimo 220)`);
      const pr = l.practica ?? {};
      if (!texto(pr.titulo) || !texto(pr.comprobacion) || !lista(pr.pasos) || pr.pasos.length < 3 || pr.pasos.length > 8) mal(lid, 'práctica incompleta (3-8 pasos, título y comprobación)');
      const r = l.recursos ?? [];
      if (r.length < 1 || r.length > 3) mal(lid, 'recursos: de 1 a 3');
      r.forEach(x => { if (!Object.hasOwn(REC, x)) mal(lid, `recurso desconocido "${x}"`); });
    });
    if (m.quiz?.length !== 5) mal(mid, 'el quiz debe tener 5 preguntas');
    (m.quiz ?? []).forEach((q, k) => {
      const w = `${mid} pregunta ${k + 1}`;
      if (!texto(q.p) || !texto(q.e)) mal(w, 'falta p o e');
      if (!lista(q.o) || q.o.length !== 4 || new Set(q.o).size !== 4) mal(w, 'necesita 4 opciones distintas');
      if (!(Number.isInteger(q.c) && q.c >= 0 && q.c <= 3)) mal(w, 'c debe ser 0-3');
      if (/todas las anteriores|ninguna de las anteriores|\bopción [a-d1-4]\b/i.test([...(q.o ?? []), q.e].join(' '))) mal(w, 'depende del orden de las opciones');
    });
    if (!(m.tarjetas?.length >= 5 && m.tarjetas.length <= 8) || !m.tarjetas.every(t => texto(t.f) && texto(t.r))) mal(mid, 'de 5 a 8 tarjetas con f y r');
  });
  const p = f.proyecto ?? {};
  if (!texto(p.titulo) || !texto(p.descripcion) || !lista(p.criterios) || p.criterios.length < 4 || p.criterios.length > 7) mal(id, 'proyecto incompleto (4-7 criterios)');
  const s = JSON.stringify(f);
  if (/https?:\/\/(?!(localhost|127\.|192\.168\.|10\.|[\w.-]*example\.(com|org|net)|[\w.-]*\.(local|lab|test)|\$|\{|<|kali|ubuntu|IP|httpbin))/i.test(s)) mal(id, `URL externa en el texto: ${s.match(/https?:\/\/(?!localhost|127\.|192\.168\.|10\.|[\w.-]*example\.)[^\s"\\]{0,40}/i)?.[0]}`);
  if (s.includes('\uFFFD') || /Ã[¡©­³º±]/.test(s)) mal(id, 'codificación rota');
  return err;
}

// Temas compartidos: `igual` ("curso:id") trae el módulo o la lección de otro curso.
const REF = /^([\w-]+):(f(\d{2})-m\d+(-l\d+)?)$/;
const ficheroFase = n => `fase-${String(n).padStart(2, '0')}.json`;
const leerJson = ruta => JSON.parse(readFileSync(ruta, 'utf8').replace(/^\uFEFF/, ''));

// leerFase(curso, n) da la fase sin resolver, null si falta y undefined si no existe el curso.
// vistos (origen -> id propio) se comparte entre las fases de un mismo curso.
export function resolver(f, cursoId, leerFase, vistos = new Map()) {
  const errores = [], origenes = new Set();
  const traer = (x, tipo) => {
    const mal = que => { errores.push(`${x.id}: ${que} (igual: "${x.igual}")`); return null; };
    const sobra = Object.keys(x).filter(k => k !== 'id' && k !== 'igual');
    if (sobra.length) return mal(`una referencia solo admite id e igual, sobra ${sobra.join(', ')}`);
    const r = typeof x.igual === 'string' && x.igual.match(REF);
    if (!r) return mal('formato incorrecto: se espera "curso:fNN-mN" o "curso:fNN-mN-lN"');
    const [, curso, id, n, esLeccion] = r;
    if (Boolean(esLeccion) !== (tipo === 'lección')) return mal(`tipo equivocado: se esperaba un id de ${tipo}`);
    if (curso === cursoId) return mal('el origen está en el mismo curso');
    const fase = leerFase(curso, Number(n));
    if (fase === undefined) return mal(`no existe el curso "${curso}"`);
    const modulo = fase?.modulos?.find(m => m.id === id.replace(/-l\d+$/, ''));
    const origen = esLeccion ? modulo?.lecciones?.find(l => l.id === id) : modulo;
    // No se encadenan: así cada tema tiene un solo origen
    if (modulo?.igual || origen?.igual || (!esLeccion && origen?.lecciones?.some(l => l.igual))) return mal('el origen es a su vez un "igual"');
    if (!origen) return mal('no existe ese id');
    origenes.add(curso);
    return { ...structuredClone(origen), id: x.id, igual: x.igual };
  };
  const unico = l => {
    if (vistos.has(l.igual)) errores.push(`${l.id}: el origen "${l.igual}" ya se usa en ${vistos.get(l.igual)}`);
    else vistos.set(l.igual, l.id);
  };
  const modulos = (f.modulos ?? []).map(m => {
    if (m.igual !== undefined) {
      const copia = traer(m, 'módulo');
      if (!copia) return m;
      const curso = m.igual.split(':')[0];
      copia.lecciones = (copia.lecciones ?? []).map((l, j) => ({ ...l, id: `${m.id}-l${j + 1}`, igual: `${curso}:${l.id}` }));
      copia.lecciones.forEach(unico);
      return copia;
    }
    return {
      ...m,
      lecciones: m.lecciones?.map(l => {
        if (l.igual === undefined) return l;
        const copia = traer(l, 'lección');
        if (copia) unico(copia);
        return copia ?? l;
      })
    };
  });
  return { fase: { ...f, modulos }, errores, origenes };
}

// cargar(cursoId, numeros) o, por compatibilidad, cargar(numeros) para el curso por defecto.
export function cargar(cursoONumeros, numeros) {
  let curso, nums;
  if (Array.isArray(cursoONumeros)) { curso = cursoPorId(CURSO_DEFECTO); nums = cursoONumeros; }
  else { curso = cursoPorId(cursoONumeros) ?? cursoPorId(CURSO_DEFECTO); nums = numeros ?? curso.modulos.map((_, i) => i); }
  const propios = recursosDe(curso);
  const contexto = { modulos: curso.modulos, recursos: propios };
  const dir = dirCurso(curso);
  const fases = [], errores = [];
  const vistos = new Map(), ajenos = {};
  const leerFase = (id, n) => {
    const c = cursoPorId(id);
    if (!c) return undefined;
    const ruta = join(dirCurso(c), ficheroFase(n));
    return existsSync(ruta) ? leerJson(ruta) : null;
  };
  for (const n of nums) {
    const ruta = join(dir, ficheroFase(n));
    if (!existsSync(ruta)) { errores.push(`[${curso.id}] falta ${ruta}`); continue; }
    try {
      const { fase: f, errores: malas, origenes } = resolver(leerJson(ruta), curso.id, leerFase, vistos);
      if (malas.length) { malas.forEach(e => errores.push(`[${curso.id}] ${e}`)); continue; }
      // Los recursos de los temas traídos vienen de su curso; los propios mandan
      for (const id of origenes) Object.assign(ajenos, recursosDe(cursoPorId(id)));
      contexto.recursos = { ...ajenos, ...propios };
      validarFase(f, n, contexto).forEach(e => errores.push(`[${curso.id}] ${e}`));
      fases.push(f);
    } catch (e) { errores.push(`[${curso.id}] fase ${n}: ${e.message}`); }
  }
  return { fases, errores, curso, recursos: contexto.recursos };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const idArg = args.length && cursoPorId(args[0]) ? args.shift() : null;
  const nums = args.map(Number).filter(n => Number.isInteger(n));
  const cursos = idArg ? [cursoPorId(idArg)] : CURSOS;
  let totalFases = 0, totalErrores = 0;
  for (const c of cursos) {
    const numeros = nums.length ? nums : c.modulos.map((_, i) => i);
    const { fases, errores } = cargar(c.id, numeros);
    errores.forEach(e => console.error('ERROR', e));
    console.log(`[${c.id}] ${fases.length} fases leídas, ${errores.length} errores`);
    totalFases += fases.length; totalErrores += errores.length;
  }
  if (cursos.length > 1) console.log(`TOTAL: ${totalFases} fases, ${totalErrores} errores`);
  process.exitCode = totalErrores ? 1 : 0;
}
