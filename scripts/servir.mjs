// Servidor estático para previsualizar. Solo escucha en 127.0.0.1.
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, resolve, relative, sep, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const PUERTO = Number(process.env.PORT) || 4173;
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.md': 'text/plain; charset=utf-8'
};

const fuera = ruta => {
  const rel = relative(raiz, ruta);
  return rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel);
};

createServer(async (pet, res) => {
  const fin = (codigo, texto) => { res.writeHead(codigo, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(texto); };
  if (pet.method !== 'GET' && pet.method !== 'HEAD') return fin(405, 'Método no permitido');
  // Solo nombres locales: evita que una web ajena lea los archivos reasignando su DNS
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(pet.headers.host ?? '')) return fin(403, 'Prohibido');
  try {
    let camino = decodeURIComponent(new URL(pet.url, 'http://x').pathname);
    if (camino.endsWith('/')) camino += 'index.html';
    const ruta = resolve(raiz, '.' + camino);
    if (fuera(ruta) || fuera(await realpath(ruta))) return fin(403, 'Prohibido');
    const datos = await readFile(ruta);
    res.writeHead(200, {
      'Content-Type': TIPOS[extname(ruta).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
    });
    res.end(pet.method === 'HEAD' ? undefined : datos);
  } catch { fin(404, 'No encontrado'); }
}).listen(PUERTO, '127.0.0.1', () => console.log(`http://127.0.0.1:${PUERTO}/`));
