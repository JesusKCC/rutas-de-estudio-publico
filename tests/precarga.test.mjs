import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { precarga } from '../scripts/precarga.mjs';

const url = ruta => new URL('../' + ruta, import.meta.url);
const leer = ruta => readFileSync(url(ruta), 'utf8').replace(/\r\n/g, '\n');

test('la copia sin conexión está al día (si falla: npm run construir)', () => {
  assert.equal(leer('js/precarga.js'), precarga());
});

test('la copia sin conexión incluye todo lo que carga la página y todas las infografías', () => {
  const { nucleo, imagenes } = JSON.parse(precarga().match(/PRECARGA = (.*);/)[1]);
  const guardados = new Set([...nucleo, ...imagenes]);
  for (const [, ruta] of leer('index.html').matchAll(/(?:src|href)="((?:js|css|iconos)\/[^"]+)"/g)) assert.ok(guardados.has(ruta), ruta);
  for (const [, ruta] of leer('js/datos.js').matchAll(/"imagen":"([^"]+)"/g)) assert.ok(guardados.has(ruta), ruta);
});

test('el manifiesto apunta a iconos que existen', () => {
  for (const i of JSON.parse(leer('manifest.webmanifest')).icons) assert.ok(existsSync(url(i.src)), i.src);
});
