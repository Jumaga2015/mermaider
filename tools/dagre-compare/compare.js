// Compara posiciones y tamaños de nodos y cajas: mermaid dagre (mmdc) frente a Mermaider dagre.
// Uso: node compare.js <mmdc.svg> <mermaider.svg>
const fs = require('fs');
const num = (s, k) => { const m = s.match(new RegExp('[ ]' + k + '="(-?[0-9.]+)"')); return m ? +m[1] : NaN; };

function mmdc(file) {
  const s = fs.readFileSync(file, 'utf8'); const nodes = {}, boxes = {};
  let re = /id="my-svg-flowchart-([A-Z0-9_]+)-[0-9]+"[^>]*translate\(([0-9.]+), ?([0-9.]+)\)/g, m;
  while ((m = re.exec(s))) nodes[m[1]] = { cx: +m[2], cy: +m[3] };
  re = /<g class="cluster[^"]*" id="my-svg-([A-Z0-9_]+)"[^>]*>\s*<rect([^>]*)>/g;
  while ((m = re.exec(s))) boxes[m[1]] = { x: num(m[2], 'x'), y: num(m[2], 'y'), w: num(m[2], 'width'), h: num(m[2], 'height') };
  return { nodes, boxes };
}

function mer(file) {
  const s = fs.readFileSync(file, 'utf8'); const nodes = {}, boxes = {};
  let re = /<g class="node" data-id="([A-Z0-9_]+)"[^>]*>[\s\S]*?<rect([^>]*)>/g, m;
  while ((m = re.exec(s))) { const x = num(m[2], 'x'), y = num(m[2], 'y'), w = num(m[2], 'width'), h = num(m[2], 'height'); nodes[m[1]] = { cx: x + w / 2, cy: y + h / 2 }; }
  re = /<g class="subgraph" data-id="([A-Z0-9_]+)"[^>]*>\s*<rect([^>]*)>/g;
  while ((m = re.exec(s))) boxes[m[1]] = { x: num(m[2], 'x'), y: num(m[2], 'y'), w: num(m[2], 'width'), h: num(m[2], 'height') };
  return { nodes, boxes };
}

const a = mmdc(process.argv[2]), b = mer(process.argv[3]);
const ext = d => { const xs = [], ys = []; for (const v of Object.values(d.boxes)) { xs.push(v.x, v.x + v.w); ys.push(v.y, v.y + v.h); } return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
const ea = ext(a), eb = ext(b);
const p = (e, v, ax) => String(Math.round((v - e[ax + '0']) / (e[ax + '1'] - e[ax + '0']) * 100)).padStart(4);
console.log(`Tamaño total (px): mmdc ${Math.round(ea.x1 - ea.x0)} x ${Math.round(ea.y1 - ea.y0)} | Mermaider ${Math.round(eb.x1 - eb.x0)} x ${Math.round(eb.y1 - eb.y0)}`);
console.log('\nCAJAS, en % del ancho y del alto total');
console.log('          mmdc  x0  x1  y0  y1 | Mermaider x0  x1  y0  y1');
for (const k of Object.keys(a.boxes)) {
  const r = a.boxes[k], q = b.boxes[k];
  console.log(k.padEnd(9), '    ', p(ea, r.x, 'x'), p(ea, r.x + r.w, 'x'), p(ea, r.y, 'y'), p(ea, r.y + r.h, 'y'), ' |          ',
    q ? [p(eb, q.x, 'x'), p(eb, q.x + q.w, 'x'), p(eb, q.y, 'y'), p(eb, q.y + q.h, 'y')].join('') : '(no existe)');
}
console.log('\nNODOS (centro), en % del total, ordenados por la y de mmdc');
console.log('          mmdc   x   y | Mermaider  x   y');
const ids = Object.keys(a.nodes).sort((u, v) => a.nodes[u].cy - a.nodes[v].cy);
for (const k of ids) {
  const r = a.nodes[k], q = b.nodes[k];
  console.log(k.padEnd(9), '    ', p(ea, r.cx, 'x'), p(ea, r.cy, 'y'), ' |          ', q ? p(eb, q.cx, 'x') + p(eb, q.cy, 'y') : '(no existe)');
}
