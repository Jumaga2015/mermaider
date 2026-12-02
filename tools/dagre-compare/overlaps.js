// Solapes en un SVG de Mermaider: cajas hermanas que se cruzan y nodos que salen de su caja.
// Uso: node overlaps.js <mermaider.svg>
const fs = require('fs');
const s = fs.readFileSync(process.argv[2], 'utf8');
const num = (t, k) => { const m = t.match(new RegExp('[ ]' + k + '="(-?[0-9.]+)"')); return m ? +m[1] : NaN; };

// Cajas, con su padre según el anidamiento de los <g class="subgraph">
const boxes = {};
const stack = [];
const tokens = s.match(/<g class="subgraph" data-id="[A-Z0-9_]+"[^>]*>\s*<rect[^>]*>|<g\b[^>]*>|<\/g>/g);
for (const t of tokens) {
  const m = t.match(/^<g class="subgraph" data-id="([A-Z0-9_]+)"[^>]*>\s*<rect([^>]*)>/);
  if (m) {
    const parent = stack.filter(x => x).pop() || null;
    boxes[m[1]] = { x0: num(m[2], 'x'), y0: num(m[2], 'y'), x1: num(m[2], 'x') + num(m[2], 'width'), y1: num(m[2], 'y') + num(m[2], 'height'), parent };
    stack.push(m[1]);
  } else if (t.startsWith('</g')) stack.pop();
  else stack.push(null);
}

console.log('CAJAS HERMANAS QUE SE SOLAPAN (px)');
const ids = Object.keys(boxes);
let n = 0;
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const a = boxes[ids[i]], b = boxes[ids[j]];
  if (a.parent !== b.parent) continue;
  const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (ox > 0 && oy > 0) { n++; console.log(`  ${ids[i]} / ${ids[j]} (dentro de ${a.parent ?? 'raíz'}): ${Math.round(ox)} x ${Math.round(oy)}`); }
}
if (!n) console.log('  ninguna');

// Nodos: rect del layout frente a lo que se dibuja (paths del cilindro)
console.log('\nNODOS CUYO DIBUJO SALE DE SU CAJA DE LAYOUT, O DE SU SUBGRAFO (px)');
const re = /<g class="node" data-id="([A-Z0-9_]+)"[^>]*data-shape="([a-z-]+)"[^>]*>([\s\S]*?)<\/g>/g;
let m;
while ((m = re.exec(s))) {
  const [_, id, shape, body] = m;
  const r = body.match(/<rect([^>]*)>/);
  if (!r) continue;
  const x = num(r[1], 'x'), y = num(r[1], 'y'), w = num(r[1], 'width'), h = num(r[1], 'height');
  // y de todos los puntos de los paths y elipses del nodo
  const ys = [];
  for (const d of body.matchAll(/ d="([^"]+)"/g)) { const nums = d[1].match(/-?[0-9.]+/g).map(Number); for (let k = 1; k < nums.length; k += 2) ys.push(nums[k]); }
  for (const e of body.matchAll(/<ellipse([^>]*)>/g)) { const cy = num(e[1], 'cy'), ry = num(e[1], 'ry'); ys.push(cy - ry, cy + ry); }
  const top = Math.min(y, ...ys), bottom = Math.max(y + h, ...ys);
  const owner = Object.entries(boxes).filter(([, b]) => x >= b.x0 && x + w <= b.x1 && y >= b.y0 && y + h <= b.y1).sort((p, q) => (p[1].x1 - p[1].x0) - (q[1].x1 - q[1].x0))[0];
  const outLayout = Math.round(y - top) > 0 || Math.round(bottom - y - h) > 0;
  const outBox = owner && (top < owner[1].y0 || bottom > owner[1].y1);
  if (outLayout || outBox)
    console.log(`  ${id.padEnd(6)} ${shape.padEnd(9)} layout y=${Math.round(y)}..${Math.round(y + h)}  dibujo y=${Math.round(top)}..${Math.round(bottom)}` + (owner ? `  caja ${owner[0]} y=${Math.round(owner[1].y0)}..${Math.round(owner[1].y1)}` : '') + (outBox ? '  <-- sale de su caja' : ''));
}
