// Dibuja en SVG las infografías descritas en infografias/<curso>/*.json y las guarda en img/<curso>/.
// Uso: node scripts/dibujar-infografias.mjs [archivo.json ...]  (sin argumentos: todos los cursos)
// Si un texto no cabe o una ficha está mal formada lo dice y no escribe esa imagen.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const ANCHO = 1344, ALTO = 756;
const C = {
  fondo: '#F7FAFC', tinta: '#12314F', gris: '#52657A', borde: '#D5E0EA', blanco: '#FFFFFF',
  azul: '#1F5F99', verde: '#0B7A75', rojo: '#B42318', rojoFondo: '#FDECEA', banda: '#E6EFF6', codigo: '#1E2D40'
};
const TONOS = [C.azul, C.verde, '#3C5A78', '#0F6E8C'];

// Iconos de trazo sobre una cuadrícula de 24x24.
export const ICONOS = {
  pc: 'M3 4h18v12H3z M8 20h8 M12 16v4',
  portatil: 'M5 5h14v10H5z M2 19h20l-3-4H5z',
  servidor: 'M4 3h16v7H4z M4 14h16v7H4z M8 6.5h.01 M8 17.5h.01 M12 6.5h5 M12 17.5h5',
  router: 'M3 13h18v7H3z M7 16.5h.01 M11 16.5h.01 M16 13V8 M12.5 6.5a5 5 0 0 1 7 0 M10.5 4a8 8 0 0 1 11 0',
  red: 'M9 3h6v5H9z M2 16h6v5H2z M16 16h6v5h-6z M12 8v4 M5 16v-4h14v4',
  nube: 'M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5-1A4.5 4.5 0 0 0 7 18z',
  candado: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2',
  candadoAbierto: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 7.5-2 M12 15v2',
  escudo: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z M8.5 12l2.5 2.5 4.5-5',
  alerta: 'M12 3l10 18H2z M12 10v5 M12 18h.01',
  usuario: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 4-6 8-6s8 2 8 6',
  usuarios: 'M9 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5 M16 5.5a3 3 0 0 1 0 6 M18 14.5c2.5.5 4 2.5 4 5.5',
  llave: 'M8 14a5 5 0 1 1 4.5-3L21 19v2h-3v-2h-2v-2h-2l-2-2a5 5 0 0 1-4 0z M7 8h.01',
  documento: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7',
  carpeta: 'M3 6h6l2 2h10v11H3z',
  terminal: 'M3 4h18v16H3z M7 9l3 3-3 3 M12 15h5',
  codigo: 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16',
  baseDatos: 'M4 6c0-4 16-4 16 0s-16 4-16 0z M4 6v12c0 4 16 4 16 0V6 M4 12c0 4 16 4 16 0',
  lupa: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M15 15l6 6',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M8 12l3 3 5-6',
  equis: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M9 9l6 6 M15 9l-6 6',
  libro: 'M3 5c4-2 7-1 9 1 2-2 5-3 9-1v14c-4-2-7-1-9 1-2-2-5-3-9-1z M12 6v14',
  engranaje: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2',
  globo: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',
  correo: 'M3 5h18v14H3z M3 6l9 7 9-7',
  bicho: 'M8 9h8v6a4 4 0 0 1-8 0z M9 9a3 3 0 0 1 6 0 M12 11v8 M3 8l5 3 M21 8l-5 3 M3 14h5 M16 14h5 M5 21l4-3 M19 21l-4-3',
  ojo: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  grafica: 'M3 3v18h18 M7 16v-5 M12 16V7 M17 16v-8',
  bandera: 'M5 21V4 M5 4h12l-2 4 2 4H5',
  cpu: 'M6 6h12v12H6z M9.5 9.5h5v5h-5z M9 2v4 M15 2v4 M9 18v4 M15 18v4 M2 9h4 M2 15h4 M18 9h4 M18 15h4',
  memoria: 'M2 7h20v9H2z M6 7v6 M10 7v6 M14 7v6 M18 7v6 M5 16v3 M9 16v3 M15 16v3 M19 16v3',
  disco: 'M4 4h16v16H4z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 12h.01',
  movil: 'M7 2h10v20H7z M11 18h2',
  wifi: 'M2 9a15 15 0 0 1 20 0 M5 13a10 10 0 0 1 14 0 M8.5 16.5a5 5 0 0 1 7 0 M12 20h.01',
  muro: 'M3 4h18v16H3z M3 9.3h18 M3 14.6h18 M9 4v5.3 M15 9.3v5.3 M9 14.6V20',
  diana: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 12h.01',
  bombilla: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 11c.5.5.5 1 .5 1.5h6c0-.5 0-1 .5-1.5A6 6 0 0 0 12 3z',
  calendario: 'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4'
};

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Ancho aproximado de Segoe UI / Consolas, en múltiplos del tamaño de letra.
const anchoTexto = (t, tam, mono, negrita) => mono ? t.length * tam * 0.56 : [...t].reduce((s, ch) =>
  s + (/[iIl.,;:!|'()\[\]j ]/.test(ch) ? 0.29 : /[mwMW@%]/.test(ch) ? 0.85 : /[A-ZÁÉÍÓÚÑ0-9]/.test(ch) ? 0.62 : 0.51), 0) * tam * (negrita ? 1.07 : 1);

const partir = (texto, ancho, tam, mono, negrita) => {
  const lineas = [];
  let actual = '';
  for (const p of String(texto).split(/\s+/)) {
    const prueba = actual ? actual + ' ' + p : p;
    if (anchoTexto(prueba, tam, mono, negrita) <= ancho) { actual = prueba; continue; }
    if (actual) lineas.push(actual);
    actual = p;
    if (anchoTexto(p, tam, mono, negrita) > ancho) return null;
  }
  if (actual) lineas.push(actual);
  return lineas;
};

const txt = (x, y, t, tam, { color = C.tinta, peso = 400, ancla = 'middle', mono = false } = {}) =>
  `<text x="${x}" y="${y}" font-size="${tam}" font-weight="${peso}" text-anchor="${ancla}" fill="${color}"${mono ? ' font-family="Consolas,monospace"' : ''}>${esc(t)}</text>`;

const icono = (nombre, x, y, lado, color) => {
  if (!ICONOS[nombre]) throw new Error(`icono desconocido "${nombre}"`);
  return `<path transform="translate(${x} ${y}) scale(${lado / 24})" d="${ICONOS[nombre]}" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
};

const caja = (x, y, w, h, { relleno = C.blanco, borde = C.borde, radio = 12, grosor = 1.5 } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radio}" fill="${relleno}" stroke="${borde}" stroke-width="${grosor}"/>`;

const flecha = (x1, y1, x2, y2, color = C.verde) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="3" fill="none" marker-end="url(#punta)"/>`;

// Bloque de líneas de texto ajustado a un rectángulo: prueba tamaños de mayor a menor.
// Una línea escrita `así` se dibuja como comando en una etiqueta oscura.
const bloque = (lineas, x, y, w, h, { max = 19, min = 13, color = C.tinta, centrado = true, peso = 400, vcentrado = false } = {}) => {
  for (let tam = max; tam >= min; tam--) {
    const partes = [];
    let alto = 0, cabe = true;
    for (const linea of lineas) {
      const mono = /^`[^`]+`$/.test(linea);
      const limpio = mono ? linea.slice(1, -1) : linea.replace(/`/g, '');
      const trozos = partir(limpio, w - (mono ? 14 : 0), tam, mono, peso >= 600);
      if (!trozos) { cabe = false; break; }
      partes.push({ mono, trozos });
      alto += trozos.length * tam * 1.3 + tam * 0.45;
    }
    alto -= tam * 0.45;
    if (!cabe || alto > h) continue;
    let cy = y + (vcentrado ? (h - alto) / 2 : 0), s = '';
    const cx = centrado ? x + w / 2 : x;
    for (const { mono, trozos } of partes) {
      if (mono) {
        const an = Math.max(...trozos.map(t => anchoTexto(t, tam, true))) + 16;
        s += `<rect x="${centrado ? cx - an / 2 : x}" y="${cy - 2}" width="${an}" height="${trozos.length * tam * 1.3 + 4}" rx="6" fill="${C.codigo}"/>`;
      }
      for (const t of trozos) {
        s += txt(mono && !centrado ? cx + 8 : cx, cy + tam, t, tam, { color: mono ? '#E8F1F8' : color, ancla: centrado ? 'middle' : 'start', mono, peso });
        cy += tam * 1.3;
      }
      cy += tam * 0.45;
    }
    return s;
  }
  throw new Error(`texto demasiado largo: "${lineas.join(' / ')}"`);
};

// `letra` (opcional en el diagrama) sube el tamaño máximo del texto cuando hay poco contenido.
const tarjeta = (n, x, y, w, h, i, letra = 20) => {
  const color = n.rojo ? C.rojo : TONOS[i % TONOS.length];
  const conIcono = n.icono && h >= 170;
  let s = caja(x, y, w, h, { borde: n.rojo ? C.rojo : C.borde, relleno: n.rojo ? C.rojoFondo : C.blanco });
  s += `<rect x="${x + 16}" y="${y}" width="${w - 32}" height="5" fill="${color}"/>`;
  let cy = y + 18;
  if (conIcono) { s += icono(n.icono, x + w / 2 - 26, cy, 52, color); cy += 66; }
  const altoTitulo = 52;
  s += bloque([n.titulo], x + 10, cy, w - 20, altoTitulo, { max: 22, min: 14, peso: 700, color, vcentrado: true });
  cy += altoTitulo + 10;
  if (n.lineas?.length) s += bloque(n.lineas, x + 14, cy, w - 28, y + h - cy - 10, { max: letra, color: C.tinta });
  return s;
};

const DIAGRAMAS = {
  // Secuencia de 2 a 5 pasos.
  flujo(d, a) {
    const n = d.nodos.length, hueco = 40, w = Math.min(330, (a.w - hueco * (n - 1)) / n);
    const x0 = a.x + (a.w - (w * n + hueco * (n - 1))) / 2;
    const h = Math.min(390, a.h), y = a.y + (a.h - h) / 2;
    return d.nodos.map((nodo, i) => {
      const x = x0 + i * (w + hueco);
      return tarjeta(nodo, x, y, w, h, i, d.letra) + (i < n - 1 ? flecha(x + w + 6, y + h / 2, x + w + hueco - 6, y + h / 2) : '');
    }).join('');
  },
  // Comparación de 2 a 4 columnas.
  columnas(d, a) {
    const n = d.nodos.length, hueco = 22, w = Math.min(520, (a.w - hueco * (n - 1)) / n);
    const x0 = a.x + (a.w - (w * n + hueco * (n - 1))) / 2;
    const h = Math.min(400, a.h), y = a.y + (a.h - h) / 2;
    return d.nodos.map((nodo, i) => tarjeta(nodo, x0 + i * (w + hueco), y, w, h, i, d.letra)).join('');
  },
  // Niveles o lista ordenada de 3 a 7 filas.
  capas(d, a) {
    const n = d.nodos.length, hueco = 9, h = Math.min(88, (a.h - hueco * (n - 1)) / n);
    const y0 = a.y + (a.h - (h * n + hueco * (n - 1))) / 2;
    return d.nodos.map((nodo, i) => {
      const y = y0 + i * (h + hueco), color = nodo.rojo ? C.rojo : TONOS[i % TONOS.length];
      return caja(a.x + 60, y, a.w - 120, h, { relleno: nodo.rojo ? C.rojoFondo : C.blanco, borde: nodo.rojo ? C.rojo : C.borde, radio: 10 }) +
        `<rect x="${a.x + 60}" y="${y}" width="340" height="${h}" rx="10" fill="${color}"/>` +
        (nodo.icono ? icono(nodo.icono, a.x + 76, y + h / 2 - 17, 34, C.blanco) : '') +
        bloque([nodo.titulo], a.x + 122, y + 3, 266, h - 6, { max: 21, min: 14, peso: 700, color: C.blanco, vcentrado: true }) +
        bloque(nodo.lineas, a.x + 420, y + 3, a.w - 500, h - 6, { max: 19, min: 13, vcentrado: true });
    }).join('');
  },
  // Concepto central con 3 a 6 elementos alrededor (también mapas de red).
  centro(d, a) {
    const n = d.nodos.length, filas = Math.ceil(n / 2), hueco = 16;
    const w = 420, h = Math.min(190, (a.h - hueco * (filas - 1)) / filas);
    const cx = a.x + a.w / 2, cy = a.y + a.h / 2, rw = 270, rh = 190;
    let lineas = '', cajas = '';
    d.nodos.forEach((nodo, i) => {
      const izq = i % 2 === 0, fila = Math.floor(i / 2);
      const enColumna = izq ? filas : Math.floor(n / 2);
      const y0 = a.y + (a.h - (h * enColumna + hueco * (enColumna - 1))) / 2;
      const x = izq ? a.x : a.x + a.w - w, y = y0 + fila * (h + hueco), color = nodo.rojo ? C.rojo : TONOS[i % TONOS.length];
      lineas += `<path d="M${izq ? x + w : x} ${y + h / 2}L${cx} ${cy}" stroke="${color}" stroke-width="2.5" stroke-dasharray="7 5"/>`;
      cajas += caja(x, y, w, h, { relleno: nodo.rojo ? C.rojoFondo : C.blanco, borde: color });
      const margen = nodo.icono ? 72 : 16;
      if (nodo.icono) cajas += icono(nodo.icono, x + 16, y + h / 2 - 22, 44, color);
      cajas += bloque([nodo.titulo], x + margen, y + 8, w - margen - 12, 26, { max: 20, min: 13, peso: 700, color, centrado: false });
      cajas += bloque(nodo.lineas || [], x + margen, y + 40, w - margen - 12, h - 46, { max: d.letra ?? 17, min: 12, centrado: false });
    });
    return lineas + cajas +
      caja(cx - rw / 2, cy - rh / 2, rw, rh, { relleno: C.tinta, borde: C.tinta, radio: 18 }) +
      (d.centro.icono ? icono(d.centro.icono, cx - 30, cy - rh / 2 + 22, 60, C.blanco) : '') +
      bloque([d.centro.titulo], cx - rw / 2 + 14, cy + 4, rw - 28, rh / 2 - 14, { max: 24, min: 15, peso: 700, color: C.blanco, vcentrado: true });
  },
  // Ciclo de 3 a 6 fases, en dos filas que se recorren en el sentido del reloj.
  ciclo(d, a) {
    const n = d.nodos.length, arriba = Math.ceil(n / 2), abajo = n - arriba;
    const hueco = 56, w = Math.min(360, (a.w - hueco * (arriba - 1)) / arriba), h = (a.h - 46) / 2;
    const pos = d.nodos.map((_, i) => {
      const sup = i < arriba, enFila = sup ? arriba : abajo, k = sup ? i : abajo - 1 - (i - arriba);
      const x0 = a.x + (a.w - (w * enFila + hueco * (enFila - 1))) / 2;
      return { x: x0 + k * (w + hueco), y: sup ? a.y : a.y + h + 46 };
    });
    return d.nodos.map((nodo, i) => {
      const p = pos[i], q = pos[(i + 1) % n];
      let f;
      if (p.y === q.y) f = p.x < q.x ? flecha(p.x + w + 6, p.y + h / 2, q.x - 6, q.y + h / 2) : flecha(p.x - 6, p.y + h / 2, q.x + w + 6, q.y + h / 2);
      else {
        // Las diagonales salen y llegan descentradas para que la de ida y la de vuelta no se monten.
        const dx = Math.sign(q.x - p.x) * w * 0.2, x1 = p.x + w / 2 + dx, x2 = q.x + w / 2 - dx;
        f = p.y < q.y ? flecha(x1, p.y + h + 5, x2, q.y - 6) : flecha(x1, p.y - 5, x2, q.y + h + 6);
      }
      return tarjeta({ ...nodo, titulo: `${i + 1}. ${nodo.titulo}` }, p.x, p.y, w, h, i) + f;
    }).join('');
  },
  // Tabla de 2 a 4 columnas y hasta 7 filas.
  tabla(d, a) {
    const cols = d.cab.length, filas = d.filas.length;
    const anchos = cols === 2 ? [0.34, 0.66] : cols === 3 ? [0.24, 0.38, 0.38] : [0.19, 0.27, 0.27, 0.27];
    const hc = 48, h = Math.min(72, (a.h - hc) / filas), y0 = a.y + (a.h - hc - h * filas) / 2;
    let s = caja(a.x, y0, a.w, hc + h * filas, { radio: 10 }) + `<rect x="${a.x}" y="${y0}" width="${a.w}" height="${hc}" rx="10" fill="${C.tinta}"/>`;
    let x = a.x;
    anchos.forEach((p, c) => {
      const w = a.w * p;
      s += bloque([d.cab[c]], x + 10, y0 + 4, w - 20, hc - 8, { max: 20, min: 13, peso: 700, color: C.blanco, vcentrado: true });
      d.filas.forEach((fila, f) => {
        s += bloque([fila[c]], x + 12, y0 + hc + f * h + 2, w - 24, h - 4, { max: 19, min: 12, peso: c === 0 ? 700 : 400, color: c === 0 ? C.azul : C.tinta, vcentrado: true });
      });
      x += w;
    });
    for (let f = 1; f < filas; f++) s += `<path d="M${a.x} ${y0 + hc + f * h}h${a.w}" stroke="${C.borde}"/>`;
    return s;
  }
};
const LIMITES = { flujo: [2, 5], columnas: [2, 4], capas: [3, 7], centro: [3, 6], ciclo: [3, 6] };

export const dibujar = f => {
  for (const k of ['id', 'titulo', 'subtitulo', 'diagrama', 'claves']) if (!f[k]) throw new Error(`falta "${k}"`);
  if (f.claves.length !== 3) throw new Error('"claves" debe tener exactamente 3');
  const d = f.diagrama, dibuja = DIAGRAMAS[d.tipo];
  if (!dibuja) throw new Error(`tipo de diagrama desconocido "${d.tipo}"`);
  const lim = LIMITES[d.tipo];
  if (lim && (d.nodos?.length < lim[0] || d.nodos?.length > lim[1] || !d.nodos)) throw new Error(`"${d.tipo}" admite de ${lim[0]} a ${lim[1]} nodos`);
  if (d.tipo === 'tabla' && (d.cab.length < 2 || d.cab.length > 4 || d.filas.length > 7 || d.filas.some(x => x.length !== d.cab.length))) throw new Error('tabla: 2-4 columnas, máximo 7 filas, todas completas');

  const area = { x: 40, y: 128, w: ANCHO - 80, h: f.aviso ? 448 : 500 };
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${ALTO}" width="${ANCHO}" height="${ALTO}" font-family="'Segoe UI',system-ui,sans-serif">` +
    `<title>${esc(f.titulo)}</title>` +
    `<defs><marker id="punta" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${C.verde}"/></marker></defs>` +
    `<rect width="${ANCHO}" height="${ALTO}" fill="${C.fondo}"/>`;
  s += bloque([f.titulo], 40, 20, ANCHO - 80, 56, { max: 40, min: 26, peso: 700, vcentrado: true });
  s += bloque([f.subtitulo], 40, 80, ANCHO - 80, 30, { max: 21, min: 15, color: C.gris, vcentrado: true });
  s += dibuja(d, area);
  if (f.aviso) {
    s += caja(240, 588, ANCHO - 480, 52, { relleno: C.rojoFondo, borde: C.rojo });
    s += icono('alerta', 258, 600, 28, C.rojo);
    s += bloque([f.aviso], 298, 592, ANCHO - 560, 44, { max: 18, min: 13, color: C.rojo, peso: 600, vcentrado: true });
  }
  s += caja(40, 654, ANCHO - 80, 84, { relleno: C.banda, borde: C.banda });
  const w = (ANCHO - 80) / 3;
  f.claves.forEach((c, i) => {
    const x = 40 + i * w;
    s += `<circle cx="${x + 30}" cy="696" r="16" fill="${TONOS[i]}"/>` + txt(x + 30, 702, i + 1, 17, { color: C.blanco, peso: 700 });
    s += bloque([c], x + 56, 660, w - 72, 72, { max: 18, min: 13, centrado: false, vcentrado: true });
  });
  return s + '</svg>\n';
};

// El curso es la carpeta que contiene el archivo de fichas.
const FICHAS = join(RAIZ, 'infografias');
const archivos = process.argv.slice(2).length ? process.argv.slice(2).map(a => resolve(a))
  : readdirSync(FICHAS).flatMap(c => readdirSync(join(FICHAS, c)).filter(a => a.endsWith('.json')).map(a => join(FICHAS, c, a)));
let hechas = 0, fallos = 0;
for (const archivo of archivos) {
  const destino = join(RAIZ, 'img', basename(dirname(archivo)));
  mkdirSync(destino, { recursive: true });
  let lista;
  try { lista = JSON.parse(readFileSync(archivo, 'utf8')); }
  catch (e) { console.error(`${basename(archivo)}: JSON no válido: ${e.message}`); fallos++; continue; }
  for (const ficha of lista) {
    try {
      if (!/^f\d\d-m\d+(-l\d+)?$/.test(ficha.id)) throw new Error('id no válido');
      writeFileSync(join(destino, `${ficha.id}.svg`), dibujar(ficha), 'utf8');
      hechas++;
    } catch (e) { console.error(`${ficha.id}: ${e.message}`); fallos++; }
  }
}
console.log(`${hechas} infografías dibujadas, ${fallos} con errores`);
if (fallos) process.exitCode = 1;
