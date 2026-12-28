// Valida todos los cursos y genera js/datos.js y js/precarga.js. Si hay errores no escribe nada.
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CURSOS, cargar } from './validar.mjs';
import { escribirPrecarga } from './precarga.mjs';

// Sin argumentos: todos los cursos. Con ids: solo esos (útil mientras un curso está a medias).
const filtro = process.argv.slice(2);
const aConstruir = filtro.length ? CURSOS.filter(c => filtro.includes(c.id)) : CURSOS;
if (!aConstruir.length) { console.error(`Ningún curso coincide con: ${filtro.join(', ')}`); process.exit(1); }

// Infografía opcional de cada tema y subtema en img/<curso>/: <id>.jpg (generar-imagenes.mjs)
// o, si no hay, <id>.svg (dibujar-infografias.mjs).
const conImagen = (curso, x) => {
  // Un tema compartido usa la imagen de su origen
  const [de, id] = x.igual ? x.igual.split(':') : [curso, x.id];
  const ruta = ['jpg', 'svg'].map(ext => `img/${de}/${id}.${ext}`)
    .find(r => existsSync(new URL('../' + r, import.meta.url)));
  if (ruta) x.imagen = ruta;
};

const cursos = [];
let errores = 0;
for (const c of aConstruir) {
  const r = cargar(c.id, c.modulos.map((_, i) => i));
  r.errores.forEach(e => console.error('ERROR', e));
  errores += r.errores.length;
  for (const m of r.fases.flatMap(f => f.modulos)) [m, ...m.lecciones].forEach(x => conImagen(c.id, x));
  cursos.push({
    id: c.id, titulo: c.titulo, subtitulo: c.subtitulo, descripcion: c.descripcion,
    icono: c.icono, clave: c.clave, fases: r.fases, recursos: r.recursos
  });
}
if (errores) {
  console.error(`No se generó js/datos.js: ${errores} errores`);
  process.exit(1);
}

// Escapa "<" y los separadores de línea Unicode para que el archivo sea seguro como script.
const json = JSON.stringify(cursos)
  .replace(/</g, '\\u003c')
  .replace(/\u2028/g, '\\u2028')
  .replace(/\u2029/g, '\\u2029');
const destino = fileURLToPath(new URL('../js/datos.js', import.meta.url));
writeFileSync(destino, `// GENERADO por scripts/construir.mjs. No editar a mano.\nwindow.CURSOS = ${json};\n`, 'utf8');
escribirPrecarga();
console.log(`js/datos.js generado: ${cursos.length} cursos (${cursos.map(c => `${c.id}: ${c.fases.length} fases`).join(', ')})`);
