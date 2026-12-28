// Lógica pura, sin DOM. Script clásico: publica globalThis.Logica (también se puede importar en Node).
(function () {
  'use strict';

  const VERSION = 1;
  const INTERVALOS = [1, 3, 7, 14, 30]; // días de cada caja Leitner
  const LIMITE_CRONO_MS = 3 * 60 * 60 * 1000;

  /* ---------- Fechas en hora local, como texto AAAA-MM-DD ---------- */
  const dos = n => String(n).padStart(2, '0');
  const fechaLocal = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  // A mediodía para que los cambios de horario no muevan el día
  const aDate = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
  const fechaValida = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && fechaLocal(aDate(s)) === s;
  const sumarDias = (s, n) => { const d = aDate(s); d.setDate(d.getDate() + n); return fechaLocal(d); };
  const diaSemana = s => aDate(s).getDay(); // 0 = domingo
  const lunesDe = s => sumarDias(s, -((diaSemana(s) + 6) % 7));

  /* ---------- Plan ---------- */
  function listarLecciones(fases) {
    const lista = [];
    for (const fase of fases)
      for (const modulo of fase.modulos)
        for (const leccion of modulo.lecciones) lista.push({ fase, modulo, leccion, id: leccion.id });
    return lista;
  }

  const hecha = (estado, id) => Boolean(estado.lecciones[id] && estado.lecciones[id].hecha);

  const siguienteLeccion = (lista, estado) => lista.find(x => !hecha(estado, x.id)) || null;

  // Fecha prevista de cada lección pendiente, contando desde "desde" (incluido)
  function calendario(pendientes, config, desde) {
    const dias = new Set((config.dias || []).filter(d => Number.isInteger(d) && d >= 0 && d <= 6));
    const fechas = {};
    if (!dias.size || !(config.minutosSemana > 0)) return { fechas, fin: null };
    const porDia = config.minutosSemana / dias.size;
    let fecha = desde, ordinal = 0, acumulado = 0, fin = null;
    const avanzar = () => {
      if (ordinal > 0) fecha = sumarDias(fecha, 1);
      while (!dias.has(diaSemana(fecha))) fecha = sumarDias(fecha, 1);
      ordinal++;
    };
    for (const p of pendientes) {
      acumulado += p.minutos;
      const necesario = Math.max(1, Math.ceil(acumulado / porDia - 1e-9));
      while (ordinal < necesario) avanzar();
      fechas[p.id] = fin = fecha;
    }
    return { fechas, fin };
  }

  /* ---------- Racha y minutos ---------- */
  function diasEstudiados(estado) {
    const dias = new Set();
    for (const s of estado.sesiones) if (s.minutos > 0) dias.add(s.fecha);
    for (const l of Object.values(estado.lecciones)) if (l.hecha) dias.add(l.hecha);
    for (const [f, n] of Object.entries(estado.repasos)) if (n > 0) dias.add(f);
    return dias;
  }

  function racha(dias, hoy) {
    let fecha = dias.has(hoy) ? hoy : sumarDias(hoy, -1);
    let n = 0;
    while (dias.has(fecha)) { n++; fecha = sumarDias(fecha, -1); }
    return n;
  }

  // Últimas "n" semanas (lunes a domingo), de la más antigua a la actual
  function minutosPorSemana(sesiones, hoy, n) {
    const actual = lunesDe(hoy);
    const semanas = [];
    for (let i = n - 1; i >= 0; i--) semanas.push({ lunes: sumarDias(actual, -7 * i), minutos: 0 });
    for (const s of sesiones) {
      const semana = semanas.find(x => x.lunes === lunesDe(s.fecha));
      if (semana) semana.minutos += s.minutos;
    }
    return semanas;
  }

  // "40 min", "2 h", "1 h 20 min"
  function duracion(minutos) {
    const h = Math.floor(minutos / 60), m = minutos % 60;
    if (!h) return `${m} min`;
    return m ? `${h} h ${m} min` : `${h} h`;
  }

  /* ---------- Lecciones terminadas ---------- */
  const minutosCrono = (estado, id) =>
    estado.sesiones.reduce((t, s) => t + (s.leccion === id && s.origen === 'crono' ? s.minutos : 0), 0);

  const registro = (estado, id) => estado.lecciones[id] || (estado.lecciones[id] = { pasos: [], nota: '' });

  // Sin tiempo de cronómetro se registran "minutos" (los previstos, salvo que se cambien)
  function marcarTerminada(estado, id, minutos, hoy, ts) {
    const l = registro(estado, id);
    if (l.hecha) return;
    l.hecha = hoy;
    l.ts = ts;
    if (!minutosCrono(estado, id) && minutos > 0)
      estado.sesiones.push({ fecha: hoy, minutos: Math.min(1440, Math.round(minutos)), leccion: id, origen: 'auto', ts });
  }

  function desmarcar(estado, id) {
    const l = estado.lecciones[id];
    if (!l) return;
    delete l.hecha;
    delete l.ts;
    estado.sesiones = estado.sesiones.filter(s => !(s.leccion === id && s.origen === 'auto'));
  }

  /* ---------- Temas compartidos entre cursos ---------- */
  const copiar = v => JSON.parse(JSON.stringify(v));
  const igualQue = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // Por curso: { lecciones, modulos }, cada uno un Map de id propio -> [{ curso, id }] equivalentes
  function gruposCompartidos(cursos) {
    const todos = [];
    for (const c of cursos) for (const f of c.fases) for (const m of f.modulos) {
      todos.push({ tipo: 'modulos', curso: c.id, x: m });
      for (const l of m.lecciones) todos.push({ tipo: 'lecciones', curso: c.id, x: l });
    }
    const existentes = new Set(todos.map(t => `${t.curso}:${t.x.id}`));
    const grupos = new Map(); // tipo y origen -> miembros
    for (const { tipo, curso, x } of todos) {
      if (!x.igual) continue;
      const clave = `${tipo} ${x.igual}`;
      if (!grupos.has(clave)) {
        const [de, id] = x.igual.split(':');
        grupos.set(clave, { tipo, miembros: existentes.has(x.igual) ? [{ curso: de, id }] : [] });
      }
      grupos.get(clave).miembros.push({ curso, id: x.id });
    }
    const porCurso = new Map();
    for (const { tipo, miembros } of grupos.values()) {
      if (miembros.length < 2) continue;
      for (const yo of miembros) {
        if (!porCurso.has(yo.curso)) porCurso.set(yo.curso, { lecciones: new Map(), modulos: new Map() });
        porCurso.get(yo.curso)[tipo].set(yo.id, miembros.filter(m => m !== yo));
      }
    }
    return porCurso;
  }

  // Trae a "estado" lo logrado en otros cursos, sin sumar sesiones. estadoDe(curso) puede dar null.
  function completar(estado, propios, estadoDe) {
    let cambiado = false;
    for (const [id, otros] of propios.lecciones) {
      if (hecha(estado, id)) continue;
      for (const o of otros) {
        const suya = estadoDe(o.curso)?.lecciones[o.id];
        if (!suya?.hecha) continue;
        Object.assign(registro(estado, id), { hecha: suya.hecha, ts: suya.ts });
        cambiado = true;
        break;
      }
    }
    // Quiz y tarjetas de un módulo compartido: solo se rellena lo que aquí falta
    const rellenar = (seccion, clave, valor) => {
      if (valor === undefined || estado[seccion][clave] !== undefined) return;
      estado[seccion][clave] = copiar(valor);
      cambiado = true;
    };
    for (const [id, otros] of propios.modulos) for (const o of otros) {
      const suyo = estadoDe(o.curso);
      if (!suyo) continue;
      rellenar('quizzes', id, suyo.quizzes[o.id]);
      for (const k of Object.keys(suyo.tarjetas))
        if (k.startsWith(o.id + '#')) rellenar('tarjetas', id + k.slice(o.id.length), suyo.tarjetas[k]);
    }
    return cambiado;
  }

  // Lo compartido de un estado, para saber qué cambió
  function fotoCompartida(estado, propios) {
    const foto = new Map();
    const anotar = (tipo, seccion, id, sufijo, v) => foto.set(`${seccion} ${id}${sufijo}`, { tipo, seccion, id, sufijo, v: copiar(v) });
    for (const id of propios.lecciones.keys())
      if (hecha(estado, id)) anotar('lecciones', 'lecciones', id, '', { hecha: estado.lecciones[id].hecha, ts: estado.lecciones[id].ts });
    for (const id of propios.modulos.keys()) {
      if (estado.quizzes[id]) anotar('modulos', 'quizzes', id, '', estado.quizzes[id]);
      for (const k of Object.keys(estado.tarjetas))
        if (k.startsWith(id + '#')) anotar('modulos', 'tarjetas', id, k.slice(id.length), estado.tarjetas[k]);
    }
    return foto;
  }

  // Cambios entre dos fotos, repartidos por curso destino. Sin "v" es una lección desmarcada.
  function cambiosCompartidos(antes, despues, propios) {
    const cambios = [...despues].filter(([k, x]) => !antes.has(k) || !igualQue(antes.get(k).v, x.v)).map(([, x]) => x);
    for (const [k, x] of antes) if (!despues.has(k) && x.seccion === 'lecciones') cambios.push({ ...x, v: undefined });
    const porCurso = new Map();
    for (const c of cambios) for (const o of propios[c.tipo].get(c.id)) {
      if (!porCurso.has(o.curso)) porCurso.set(o.curso, []);
      porCurso.get(o.curso).push({ ...c, id: o.id });
    }
    return porCurso;
  }

  function aplicarCambios(estado, cambios) {
    let cambiado = false;
    for (const { seccion, id, sufijo, v } of cambios) {
      if (seccion === 'lecciones') {
        if (Boolean(v) === hecha(estado, id)) continue;
        if (v) Object.assign(registro(estado, id), v); else desmarcar(estado, id);
      } else {
        if (igualQue(estado[seccion][id + sufijo], v)) continue;
        estado[seccion][id + sufijo] = copiar(v);
      }
      cambiado = true;
    }
    return cambiado;
  }

  /* ---------- Repaso espaciado (Leitner) ---------- */
  function calificar(tarjeta, acierto, hoy) {
    const caja = acierto ? Math.min(INTERVALOS.length, (tarjeta ? tarjeta.caja : 1) + 1) : 1;
    return { caja, proxima: sumarDias(hoy, INTERVALOS[caja - 1]) };
  }
  const tocaRepasar = (tarjeta, hoy) => !tarjeta || tarjeta.proxima <= hoy;

  // Tarjetas de los módulos con al menos una lección terminada
  function tarjetasActivas(fases, estado) {
    const lista = [];
    for (const fase of fases)
      for (const modulo of fase.modulos)
        if (modulo.lecciones.some(l => hecha(estado, l.id)))
          modulo.tarjetas.forEach((t, i) => lista.push({ id: `${modulo.id}#${i}`, f: t.f, r: t.r, modulo, fase }));
    return lista;
  }

  // Siempre las 5 cajas. Dentro de cada una, por fecha: así las pendientes (y las nuevas) quedan primero
  function repartirEnCajas(tarjetas, estado, hoy) {
    const fecha = t => estado.tarjetas[t.id]?.proxima || '';
    return INTERVALOS.map((dias, i) => {
      const suyas = tarjetas.filter(t => (estado.tarjetas[t.id]?.caja || 1) === i + 1)
        .sort((a, b) => fecha(a).localeCompare(fecha(b)));
      const despues = suyas.filter(t => !tocaRepasar(estado.tarjetas[t.id], hoy));
      return { caja: i + 1, dias, tarjetas: suyas, pendientes: suyas.length - despues.length, proxima: despues.length ? fecha(despues[0]) : null };
    });
  }

  /* ---------- Quiz de fase ---------- */
  const PREGUNTAS_FASE = 10, PREGUNTAS_PREVIAS = 4;

  function barajar(v, azar = Math.random) {
    const a = [...v];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Preguntas de la fase mezcladas con otras de fases anteriores ya empezadas, repartidas entre módulos
  function preguntasDeFase(fases, id, estado, azar = Math.random) {
    const n = fases.findIndex(f => f.id === id);
    if (n < 0) return [];
    const repartir = (lista, cuantas) => {
      const montones = barajar(lista, azar).map(({ fase, modulo }) => barajar(modulo.quiz, azar).map(q => ({ q, modulo, fase })));
      const elegidas = [];
      for (let vuelta = 0; montones.some(m => m[vuelta]); vuelta++)
        for (const m of montones) if (m[vuelta] && elegidas.length < cuantas) elegidas.push(m[vuelta]);
      return elegidas;
    };
    const modulos = lista => lista.flatMap(fase => fase.modulos.map(modulo => ({ fase, modulo })));
    const empezado = ({ modulo }) => modulo.lecciones.some(l => hecha(estado, l.id));
    const previas = repartir(modulos(fases.slice(0, n)).filter(empezado), PREGUNTAS_PREVIAS);
    return barajar([...repartir(modulos([fases[n]]), PREGUNTAS_FASE - previas.length), ...previas], azar);
  }

  /* ---------- Texto y búsqueda ---------- */
  const normalizar = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function coincide(texto, consulta) {
    const terminos = normalizar(consulta).split(/\s+/).filter(Boolean);
    if (!terminos.length) return false;
    const base = normalizar(texto);
    return terminos.every(t => base.includes(t));
  }

  // Fragmento alrededor de la primera coincidencia
  function extracto(texto, consulta, largo = 140) {
    const limpio = String(texto).replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim().normalize('NFC');
    const termino = normalizar(consulta).split(/\s+/).filter(Boolean)[0] || '';
    const i = Math.max(0, normalizar(limpio).indexOf(termino) - 40);
    return (i > 0 ? '…' : '') + limpio.slice(i, i + largo) + (i + largo < limpio.length ? '…' : '');
  }

  // Divide **negrita** y `código` en tramos; nada más se interpreta
  function tramos(texto) {
    return String(texto).split(/(`[^`]+`|\*\*.+?\*\*)/).filter(Boolean).map(p => {
      if (p.length > 2 && p.startsWith('`') && p.endsWith('`')) return { t: 'code', x: p.slice(1, -1) };
      if (p.length > 4 && p.startsWith('**') && p.endsWith('**')) return { t: 'b', x: p.slice(2, -2) };
      return { t: 'texto', x: p };
    });
  }

  function urlSegura(texto) {
    try {
      const u = new URL(String(texto).trim());
      return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
    } catch { return null; }
  }

  /* ---------- Cronómetro por marcas de tiempo ---------- */
  const transcurrido = (crono, ahora) =>
    crono ? Math.max(0, crono.acumulado + (crono.inicio === null ? 0 : ahora - crono.inicio)) : 0;

  // Si se olvidó encendido (más de 3 horas) hay que preguntar cuánto guardar
  const resumenCrono = ms => ({ minutos: Math.round(ms / 60000), preguntar: ms > LIMITE_CRONO_MS });

  /* ---------- Estado, carga e importación ---------- */
  function estadoInicial(hoy) {
    return {
      version: VERSION,
      config: { minutosSemana: 360, dias: [1, 3, 5], inicio: hoy, configurado: false, tema: 'sistema' },
      lecciones: {}, sesiones: [], tarjetas: {}, repasos: {}, quizzes: {}, quizzesFase: {}, proyectos: {}, crono: null
    };
  }

  function idsDelPlan(fases) {
    const ids = { fases: new Set(), modulos: new Set(), lecciones: new Set(), tarjetas: new Set() };
    for (const f of fases) {
      ids.fases.add(f.id);
      for (const m of f.modulos) {
        ids.modulos.add(m.id);
        m.lecciones.forEach(l => ids.lecciones.add(l.id));
        m.tarjetas.forEach((_, i) => ids.tarjetas.add(`${m.id}#${i}`));
      }
    }
    return ids;
  }

  const PATRONES = {
    fases: /^f\d{2}$/, modulos: /^f\d{2}-m\d+$/,
    lecciones: /^f\d{2}-m\d+-l\d+$/, tarjetas: /^f\d{2}-m\d+#\d+$/
  };
  const esObjeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const entero = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const numero = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const enteros = (v, max) => Array.isArray(v) && v.every(x => entero(x, 0, max));
  const unicos = v => [...new Set(v)];

  // Reconstruye el estado campo a campo. Tipos erróneos anulan todo; ids desconocidos se descartan.
  // Con ids = null solo se comprueba la forma del id (carga local).
  function limpiarEstado(datos, hoy, ids) {
    const errores = [];
    let descartados = 0;
    const fallo = e => ({ ok: false, errores: [e], estado: null, descartados: 0 });
    if (!esObjeto(datos)) return fallo('El archivo no contiene una copia de tus datos.');
    if (!Number.isInteger(datos.version) || datos.version < 1) return fallo('Falta el número de versión.');
    if (datos.version > VERSION) return { ...fallo('La copia es de una versión más nueva de la aplicación.'), futura: true };

    const limpio = estadoInicial(hoy);
    const mal = que => errores.push(`Dato con formato incorrecto: ${que}`);
    const conocido = (tipo, id) => {
      const vale = typeof id === 'string' && (ids ? ids[tipo].has(id) : PATRONES[tipo].test(id));
      if (!vale) descartados++;
      return vale;
    };
    const seccion = (nombre, tipo, cada) => {
      const v = datos[nombre];
      if (v === undefined) return;
      if (!esObjeto(v)) return mal(nombre);
      for (const id of Object.keys(v)) if (conocido(tipo, id)) cada(id, v[id]);
    };

    const c = datos.config;
    if (c !== undefined) {
      if (!esObjeto(c)) mal('config');
      else {
        if (c.minutosSemana !== undefined) numero(c.minutosSemana) && c.minutosSemana <= 10080 ? limpio.config.minutosSemana = c.minutosSemana : mal('config.minutosSemana');
        if (c.dias !== undefined) enteros(c.dias, 6) ? limpio.config.dias = unicos(c.dias) : mal('config.dias');
        if (c.inicio !== undefined) fechaValida(c.inicio) ? limpio.config.inicio = c.inicio : mal('config.inicio');
        if (c.configurado !== undefined) typeof c.configurado === 'boolean' ? limpio.config.configurado = c.configurado : mal('config.configurado');
        if (c.tema !== undefined) ['sistema', 'claro', 'oscuro'].includes(c.tema) ? limpio.config.tema = c.tema : mal('config.tema');
      }
    }

    seccion('lecciones', 'lecciones', (id, l) => {
      if (!esObjeto(l) || (l.pasos !== undefined && !enteros(l.pasos, 99)) ||
          (l.nota !== undefined && typeof l.nota !== 'string') ||
          (l.hecha !== undefined && !fechaValida(l.hecha))) return mal(`lección ${id}`);
      const r = { pasos: unicos(l.pasos || []), nota: l.nota || '' };
      if (l.hecha) { r.hecha = l.hecha; r.ts = numero(l.ts) ? l.ts : 0; }
      limpio.lecciones[id] = r;
    });

    if (datos.sesiones !== undefined) {
      if (!Array.isArray(datos.sesiones)) mal('sesiones');
      else for (const s of datos.sesiones) {
        if (!esObjeto(s) || !fechaValida(s.fecha) || !entero(s.minutos, 1, 1440) || !['crono', 'auto'].includes(s.origen)) { mal('sesión'); break; }
        if (conocido('lecciones', s.leccion))
          limpio.sesiones.push({ fecha: s.fecha, minutos: s.minutos, leccion: s.leccion, origen: s.origen, ts: numero(s.ts) ? s.ts : 0 });
      }
    }

    seccion('tarjetas', 'tarjetas', (id, t) => {
      if (!esObjeto(t) || !entero(t.caja, 1, INTERVALOS.length) || !fechaValida(t.proxima)) return mal(`tarjeta ${id}`);
      limpio.tarjetas[id] = { caja: t.caja, proxima: t.proxima };
    });

    if (datos.repasos !== undefined) {
      if (!esObjeto(datos.repasos)) mal('repasos');
      else for (const f of Object.keys(datos.repasos)) {
        if (!fechaValida(f) || !entero(datos.repasos[f], 0, 100000)) { mal('repasos'); break; }
        limpio.repasos[f] = datos.repasos[f];
      }
    }

    for (const [nombre, tipo] of [['quizzes', 'modulos'], ['quizzesFase', 'fases']]) seccion(nombre, tipo, (id, lista) => {
      if (!Array.isArray(lista) || !lista.every(q => esObjeto(q) && fechaValida(q.fecha) && entero(q.total, 1, 100) && entero(q.aciertos, 0, q.total)))
        return mal(`quiz ${id}`);
      limpio[nombre][id] = lista.map(q => ({ fecha: q.fecha, aciertos: q.aciertos, total: q.total, ts: numero(q.ts) ? q.ts : 0 }));
    });

    seccion('proyectos', 'fases', (id, p) => {
      if (!esObjeto(p) || (p.criterios !== undefined && !enteros(p.criterios, 99)) ||
          (p.enlace !== undefined && typeof p.enlace !== 'string') ||
          (p.notas !== undefined && typeof p.notas !== 'string')) return mal(`proyecto ${id}`);
      limpio.proyectos[id] = { criterios: unicos(p.criterios || []), enlace: p.enlace || '', notas: p.notas || '' };
    });

    const k = datos.crono;
    if (k !== undefined && k !== null) {
      if (!esObjeto(k) || !numero(k.acumulado) || !(k.inicio === null || numero(k.inicio))) mal('cronómetro');
      else if (conocido('lecciones', k.leccion)) limpio.crono = { leccion: k.leccion, inicio: k.inicio, acumulado: k.acumulado };
    }

    return errores.length
      ? { ok: false, errores, estado: null, descartados }
      : { ok: true, errores, estado: limpio, descartados };
  }

  /* ---------- Sincronización: unir lo hecho en dos dispositivos ---------- */
  // JSON con las claves ordenadas: compara contenido sin importar en qué orden se escribió
  const canon = v => Array.isArray(v) ? `[${v.map(canon).join()}]`
    : esObjeto(v) ? `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join()}}`
      : JSON.stringify(v) ?? 'null';
  const mismoContenido = (a, b) => canon(a) === canon(b);

  // "base" es la última copia que ambos tenían en común: distingue lo añadido en un lado de lo borrado en el otro.
  // Sin base (la primera vez) no se borra nada. El tema y el cronómetro son siempre los de aquí.
  function fusionar(base, aqui, alli) {
    const b = base || estadoInicial(aqui.config.inicio);
    const elegir = (vb, va, vr, conflicto) =>
      mismoContenido(va, vr) || mismoContenido(vr, vb) ? va : mismoContenido(va, vb) ? vr : conflicto(va, vr);
    const conjunto = (vb, va, vr) => [...new Set([...va, ...vr])]
      .filter(x => (va.includes(x) && vr.includes(x)) || !vb.includes(x)).sort((x, y) => x - y);
    // Como un conjunto, pero dos elementos idénticos cuentan como dos
    const lista = (vb, va, vr) => {
      const contar = v => { const n = {}; return new Map(v.map(x => { const k = canon(x); n[k] = (n[k] || 0) + 1; return [`${k} ${n[k]}`, x]; })); };
      const [mb, ma, mr] = [vb, va, vr].map(contar);
      return [...new Map([...ma, ...mr])].filter(([k]) => (ma.has(k) && mr.has(k)) || !mb.has(k))
        .sort(([k1, x], [k2, y]) => x.ts - y.ts || (k1 < k2 ? -1 : 1)).map(([, x]) => x);
    };
    // Si se escribió en los dos, se conservan ambos textos
    const texto = (vb = '', va = '', vr = '') => elegir(vb, va, vr, () =>
      va.includes(vr) ? va : vr.includes(va) ? vr : `${va}\n\n— Del otro dispositivo —\n${vr}`);
    const porClave = (seccion, unir) => {
      const r = {};
      for (const k of new Set([...Object.keys(aqui[seccion]), ...Object.keys(alli[seccion])])) {
        const v = unir(b[seccion][k], aqui[seccion][k], alli[seccion][k]);
        if (v !== undefined) r[k] = v;
      }
      return r;
    };

    const marca = l => (l && l.hecha ? { hecha: l.hecha, ts: l.ts } : null);
    const lecciones = porClave('lecciones', (vb, va, vr) => ({
      pasos: conjunto(vb?.pasos || [], va?.pasos || [], vr?.pasos || []),
      nota: texto(vb?.nota, va?.nota, vr?.nota),
      ...elegir(marca(vb), marca(va), marca(vr), (x, y) => (!x ? y : !y ? x : x.ts <= y.ts ? x : y))
    }));

    // Terminar la misma lección en los dos solo registra una vez los minutos previstos
    const conAuto = new Set();
    const sesiones = lista(b.sesiones, aqui.sesiones, alli.sesiones).filter(s => {
      if (s.origen !== 'auto') return true;
      if (conAuto.has(s.leccion)) return false;
      return conAuto.add(s.leccion);
    });

    // Repasada en los dos: vale el repaso más reciente y, si son del mismo día, la caja más baja
    const repasada = t => sumarDias(t.proxima, -INTERVALOS[t.caja - 1]);
    const tarjetas = porClave('tarjetas', (vb, va, vr) => elegir(vb, va, vr, (x, y) =>
      !x ? y : !y ? x : repasada(x) !== repasada(y) ? (repasada(x) > repasada(y) ? x : y) : x.caja <= y.caja ? x : y));

    const quizzes = (vb, va, vr) => lista(vb || [], va || [], vr || []);
    const configBase = base ? b.config : { ...(aqui.config.configurado && !alli.config.configurado ? alli : aqui).config };
    const config = {};
    for (const k of Object.keys(aqui.config)) config[k] = elegir(configBase[k], aqui.config[k], alli.config[k], x => x);
    config.tema = aqui.config.tema;

    return copiar({
      version: VERSION, config, lecciones, sesiones, tarjetas,
      repasos: porClave('repasos', (vb = 0, va = 0, vr = 0) => (base ? Math.max(0, va + vr - vb) : Math.max(va, vr))),
      quizzes: porClave('quizzes', quizzes), quizzesFase: porClave('quizzesFase', quizzes),
      proyectos: porClave('proyectos', (vb, va, vr) => ({
        criterios: conjunto(vb?.criterios || [], va?.criterios || [], vr?.criterios || []),
        enlace: elegir(vb?.enlace || '', va?.enlace || '', vr?.enlace || '', (x, y) => x || y),
        notas: texto(vb?.notas, va?.notas, vr?.notas)
      })),
      crono: aqui.crono
    });
  }

  globalThis.Logica = {
    VERSION, INTERVALOS, LIMITE_CRONO_MS,
    fechaLocal, aDate, fechaValida, sumarDias, diaSemana, lunesDe,
    listarLecciones, hecha, siguienteLeccion, calendario,
    diasEstudiados, racha, minutosPorSemana, duracion,
    minutosCrono, registro, marcarTerminada, desmarcar,
    gruposCompartidos, completar, fotoCompartida, cambiosCompartidos, aplicarCambios,
    calificar, tocaRepasar, tarjetasActivas, repartirEnCajas,
    barajar, preguntasDeFase,
    normalizar, coincide, extracto, tramos, urlSegura,
    transcurrido, resumenCrono,
    estadoInicial, idsDelPlan, limpiarEstado,
    mismoContenido, fusionar
  };
})();
