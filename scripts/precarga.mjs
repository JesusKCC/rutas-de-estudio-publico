// Lista de archivos que el móvil guarda para funcionar sin conexión (la usa sw.js).
// La versión sale del contenido: si cambia cualquier archivo, el móvil descarga la copia nueva.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const url = ruta => new URL('../' + ruta, import.meta.url);
const NUCLEO = ['index.html', 'manifest.webmanifest', 'css/app.css', 'js/datos.js', 'js/logica.js',
  'js/instalar.js', 'js/app.js', 'js/sincronizar.js', 'js/vistas.js'];
const DESTINO = 'js/precarga.js';

const carpeta = ruta => readdirSync(url(ruta), { withFileTypes: true })
  .flatMap(d => (d.isDirectory() ? carpeta(`${ruta}/${d.name}`) : [`${ruta}/${d.name}`]))
  .filter(r => /\.(jpg|svg|png)$/.test(r)).sort();

export function precarga() {
  const imagenes = [...carpeta('iconos'), ...carpeta('img')];
  const suma = createHash('sha256');
  for (const r of [...NUCLEO, ...imagenes]) {
    const datos = readFileSync(url(r));
    // Git puede cambiar los finales de línea del texto: no deben contar como un cambio
    suma.update(r + '\n').update(/\.(jpg|png)$/.test(r) ? datos : datos.toString('utf8').replace(/\r\n/g, '\n'));
  }
  const lista = { version: suma.digest('hex').slice(0, 12), nucleo: NUCLEO, imagenes };
  return `// GENERADO por scripts/construir.mjs. No editar a mano.\nself.PRECARGA = ${JSON.stringify(lista)};\n`;
}

export const escribirPrecarga = () => writeFileSync(fileURLToPath(url(DESTINO)), precarga(), 'utf8');
