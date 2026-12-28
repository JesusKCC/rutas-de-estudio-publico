// Sincroniza el progreso de todos los cursos con un archivo de un repositorio privado de GitHub.
(function () {
  'use strict';

  const A = globalThis.App;
  const L = A.L;
  const CLAVE = 'rutas.sinc'; // { repo, clave }: solo en este dispositivo, nunca en las copias
  const BASE = 'rutas.sinc.base'; // lo último que este dispositivo y GitHub tenían en común
  const ARCHIVO = 'progreso.json';
  const FORMATO = 1;
  const ESPERA_MS = 10000, CADA_MS = 5 * 60 * 1000;

  const fallo = (texto, tipo = 'otro') => Object.assign(new Error(texto), { tipo });
  const guardado = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const conexion = () => { const c = guardado(CLAVE); return c && c.repo && c.clave ? c : null; };

  let mensaje = '', privado = '', enCurso = null, repetir = false, temporizador = null, pospuesta = false;
  const texto = () => mensaje || (conexion() ? 'Pendiente de sincronizar.' : '');
  function decir(t) {
    mensaje = t;
    const nodo = A.$('sinc-estado');
    if (nodo) nodo.textContent = texto();
  }

  /* ---------- GitHub ---------- */
  async function api(con, ruta, opciones = {}) {
    let r;
    try {
      r = await fetch(`https://api.github.com/repos/${con.repo}${ruta}`, {
        ...opciones, cache: 'no-store', // GitHub permite guardar la respuesta un minuto: sería una copia vieja
        headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + con.clave, 'X-GitHub-Api-Version': '2022-11-28' }
      });
    } catch { throw fallo('Sin conexión. Se sincronizará cuando vuelva.', 'red'); }
    if (r.status === 401) throw fallo('GitHub no acepta la clave: está mal copiada o ha caducado. Vuelve a conectar con una válida.', 'clave');
    if (r.status === 403) throw fallo('GitHub rechazó el acceso. Comprueba que la clave tiene «Contents» con «Read and write»; si es así, prueba más tarde.', 'clave');
    if (r.status >= 500 || r.status === 429) throw fallo('GitHub no responde ahora. Se volverá a intentar.', 'red');
    return r;
  }

  // El progreso nunca se sube a un repositorio que pueda ver cualquiera
  async function comprobarRepo(con) {
    if (privado === con.repo) return;
    const r = await api(con, '');
    if (r.status === 404) throw fallo('No se encuentra el repositorio, o la clave no tiene acceso a él.', 'clave');
    if (!r.ok) throw fallo(`GitHub respondió con un error (${r.status}).`);
    if (!(await r.json()).private) throw fallo('Ese repositorio es público. Usa uno privado para que nadie vea tu progreso.', 'clave');
    privado = con.repo;
  }

  const aBase64 = t => {
    let s = '';
    for (const b of new TextEncoder().encode(t)) s += String.fromCharCode(b);
    return btoa(s);
  };
  const deBase64 = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0)));

  async function bajar(con) {
    const r = await api(con, '/contents/' + ARCHIVO);
    if (r.status === 404) return { sha: null, envio: null, crudos: {}, cursos: {} };
    if (!r.ok) throw fallo(`GitHub respondió con un error (${r.status}).`);
    let d = await r.json();
    const { sha } = d;
    // A partir de 1 MB el contenido se pide aparte
    if (d.encoding !== 'base64') d = await (await api(con, '/git/blobs/' + sha)).json();
    let datos;
    try { datos = JSON.parse(deBase64(d.content)); } catch { datos = null; }
    const nueva = () => fallo('El progreso guardado en GitHub es de una versión más nueva. Cierra y vuelve a abrir la aplicación.');
    if (datos && datos.formato > FORMATO) throw nueva();
    if (!datos || datos.formato !== FORMATO || !datos.cursos) throw fallo(`El archivo ${ARCHIVO} de GitHub está dañado. No se ha cambiado nada.`);
    const cursos = {};
    for (const c of A.cursos) {
      if (!datos.cursos[c.id]) continue;
      const l = L.limpiarEstado(datos.cursos[c.id], A.hoy(), null);
      if (l.futura) throw nueva();
      if (!l.ok) throw fallo(`El progreso de «${c.titulo}» en GitHub está dañado. No se ha cambiado nada.`);
      cursos[c.id] = l.estado;
    }
    return { sha, envio: datos.envio, crudos: datos.cursos, cursos };
  }

  /* ---------- Una vuelta: bajar, unir, guardar aquí y subir ---------- */
  const leerBase = repo => { const b = guardado(BASE); return b && b.repo === repo && b.cursos ? b : { repo, envio: null, cursos: {} }; };
  const guardarBase = b => localStorage.setItem(BASE, JSON.stringify(b));
  const paraSubir = e => ({ ...e, crono: null, config: { ...e.config, tema: 'sistema' } });
  const sigue = con => { const c = conexion(); return Boolean(c && c.repo === con.repo && c.clave === con.clave); };

  async function vuelta(con) {
    await comprobarRepo(con);
    for (let intento = 0; intento < 4; intento++) {
      const alli = await bajar(con);
      if (!sigue(con)) return false;
      const base = leerBase(con.repo);
      // El envío anterior llegó aunque se perdiera la respuesta: ya es común
      if (alli.envio && alli.envio === base.envio) base.cursos = alli.cursos;

      // Desde aquí hasta subir no hay esperas: nadie puede cambiar el progreso a la mitad
      const locales = A.leerTodos();
      const nuevos = new Map(), subir = {};
      for (const [id, aqui] of locales) {
        const suyo = alli.cursos[id];
        if (!aqui && !suyo) continue;
        // Si aquí falta el progreso, o en GitHub, no es que se haya borrado a propósito: sin base no se borra nada
        const unido = !suyo ? aqui : L.fusionar(aqui ? base.cursos[id] : null, aqui || L.estadoInicial(A.hoy()), suyo);
        if (!aqui || !L.mismoContenido(aqui, unido)) nuevos.set(id, unido);
        subir[id] = paraSubir(unido);
      }
      // Lo que se está escribiendo pisaría lo recibido: se espera a que termine
      if (nuevos.size && A.editando()) { pospuesta = true; return false; }
      if (nuevos.size) A.recibir(nuevos);
      const cambia = Object.keys(subir).some(id => !alli.cursos[id] || !L.mismoContenido(subir[id], paraSubir(alli.cursos[id])));
      const envio = cambia ? `${Date.now()}-${Math.random().toString(36).slice(2)}` : null;
      guardarBase({ repo: con.repo, envio, cursos: alli.cursos });
      if (!cambia) return true;

      const r = await api(con, '/contents/' + ARCHIVO, { method: 'PUT', body: JSON.stringify({
        message: `Progreso del ${new Date().toLocaleString('es')}`,
        content: aBase64(JSON.stringify({ formato: FORMATO, envio, cursos: { ...alli.crudos, ...subir } })),
        ...(alli.sha ? { sha: alli.sha } : {})
      }) });
      if (r.ok) { if (sigue(con)) guardarBase({ repo: con.repo, envio, cursos: subir }); return true; }
      if (r.status === 404) throw fallo('La clave no permite escribir en el repositorio. Dale «Contents» con «Read and write».', 'clave');
      if (r.status !== 409 && r.status !== 422) throw fallo(`GitHub respondió con un error (${r.status}).`);
      // Otro dispositivo subió algo entretanto: se vuelve a bajar y unir
    }
    throw fallo('Otro dispositivo está sincronizando. Se volverá a intentar.', 'red');
  }

  // Devuelve si quedó todo sincronizado. Nunca hay dos a la vez, ni en otra pestaña.
  function sincronizar() {
    if (!conexion()) return Promise.resolve(false);
    if (enCurso) { repetir = true; return enCurso; }
    clearTimeout(temporizador);
    temporizador = null;
    pospuesta = false;
    decir('Sincronizando…');
    enCurso = (async () => {
      let bien = false;
      try {
        const una = async () => { const con = conexion(); return con ? vuelta(con) : false; };
        bien = await (navigator.locks ? navigator.locks.request('rutas-sinc', una) : una());
        decir(bien ? `Sincronizado a las ${new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}.`
          : pospuesta ? 'Se sincronizará cuando termines de escribir.' : '');
      } catch (e) {
        decir(e.message);
        ultimoFallo = e;
        if (e.tipo === 'clave' && !conectando) A.alerta(`No se está sincronizando tu progreso. ${e.message}`, 'sinc');
      }
      enCurso = null;
      if (repetir) { repetir = false; if (bien) avisar(); }
      return bien;
    })();
    return enCurso;
  }
  let ultimoFallo = null, conectando = false;

  // Tras un cambio se espera un poco, para reunir varios en un solo envío
  function avisar() {
    if (!conexion()) return;
    if (enCurso) { repetir = true; return; }
    clearTimeout(temporizador);
    temporizador = setTimeout(sincronizar, ESPERA_MS);
  }

  async function conectar(repo, clave) {
    const con = {
      repo: String(repo).trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/(\.git)?\/*$/, ''),
      clave: String(clave).trim()
    };
    if (!/^[\w.-]+\/[\w.-]+$/.test(con.repo)) { decir('Escribe el repositorio como usuario/nombre.'); return false; }
    if (!/^[\w-]+$/.test(con.clave)) { decir('Pega la clave de acceso completa.'); return false; }
    conectando = true;
    try {
      privado = '';
      decir('Conectando…');
      await comprobarRepo(con);
      localStorage.setItem(CLAVE, JSON.stringify(con));
      ultimoFallo = null;
      const bien = await sincronizar();
      if (!bien && ultimoFallo && ultimoFallo.tipo !== 'red') { desconectar(); decir(ultimoFallo.message); return false; }
      return true;
    } catch (e) {
      decir(e.message);
      return false;
    } finally { conectando = false; }
  }

  function desconectar() {
    clearTimeout(temporizador);
    try { localStorage.removeItem(CLAVE); localStorage.removeItem(BASE); } catch { /* sin acceso */ }
    privado = '';
    decir('');
  }

  function olvidarBase(id) {
    const b = guardado(BASE);
    if (!b || !b.cursos || !b.cursos[id]) return;
    delete b.cursos[id];
    b.envio = null;
    try { guardarBase(b); } catch { /* sin espacio */ }
  }

  function arrancar() {
    sincronizar();
    addEventListener('online', sincronizar);
    document.addEventListener('visibilitychange', () => {
      // Al salir solo se sube lo que esperaba; al volver siempre se mira si hay algo nuevo
      if (!document.hidden || temporizador) sincronizar();
    });
    addEventListener('focusout', () => setTimeout(() => { if (pospuesta && !A.editando()) sincronizar(); }));
    setInterval(() => { if (!document.hidden) sincronizar(); }, CADA_MS);
  }

  globalThis.Sincronizacion = { conexion, texto, conectar, desconectar, sincronizar, avisar, olvidarBase, arrancar };
})();
