// Instalación como aplicación y uso sin conexión. Solo por https: con doble clic o en el servidor local no hace nada.
(function () {
  'use strict';
  if (location.protocol !== 'https:') return;

  const manifiesto = document.createElement('link');
  manifiesto.rel = 'manifest';
  manifiesto.href = 'manifest.webmanifest';
  document.head.append(manifiesto);

  if ('serviceWorker' in navigator)
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(e => console.warn('Sin modo sin conexión:', e));
  // Pide al navegador que no borre el progreso si falta espacio
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  // El iPad se presenta como Mac, pero con pantalla táctil
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  let oferta = null;

  const refrescar = () => {
    const A = globalThis.App;
    if (A && A.cursos.length && !A.curso && !A.$('dialogo').open) A.repintar();
  };
  addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); oferta = ev; refrescar(); });
  addEventListener('appinstalled', () => { oferta = null; refrescar(); });

  globalThis.Instalacion = {
    // 'boton' si el navegador puede instalarla, 'ios' si hay que hacerlo a mano, '' si no procede
    modo: () => (instalada ? '' : oferta ? 'boton' : ios ? 'ios' : ''),
    async pedir() {
      const o = oferta;
      oferta = null; // cada oferta sirve una sola vez
      if (o) await o.prompt();
      refrescar();
    }
  };
})();
