// Tramos de flechas distintas que van sobre la misma recta (a menos de TOL px) y se cruzan en más de MIN px.
// Uso: node edges.js <mermaider.svg>
const fs = require('fs');
const TOL = 3, MIN = 10;
const s = fs.readFileSync(process.argv[2], 'utf8');
const edges = [];
for (const m of s.matchAll(/<path class="edge" data-from="([^"]+)" data-to="([^"]+)"[^>]* d="([^"]+)"/g)) {
  const [, from, to, d] = m;
  // Puntos de paso: el final de cada orden M, L y Q (las Q son esquinas cortas).
  const pts = [];
  for (const c of d.matchAll(/([MLQ])([^MLQ]+)/g)) {
    const n = c[2].trim().split(/[ ,]+/).map(Number);
    pts.push([n[n.length - 2], n[n.length - 1]]);
  }
  const segs = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    if (Math.abs(x0 - x1) < 0.5 && Math.abs(y1 - y0) > 1) segs.push({ dir: 'V', at: x0, a: Math.min(y0, y1), b: Math.max(y0, y1) });
    else if (Math.abs(y0 - y1) < 0.5 && Math.abs(x1 - x0) > 1) segs.push({ dir: 'H', at: y0, a: Math.min(x0, x1), b: Math.max(x0, x1) });
  }
  edges.push({ name: `${from}->${to}`, from, to, segs });
}

const found = [];
for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
  for (const p of edges[i].segs) for (const q of edges[j].segs) {
    if (p.dir !== q.dir || Math.abs(p.at - q.at) > TOL) continue;
    const len = Math.min(p.b, q.b) - Math.max(p.a, q.a);
    if (len <= MIN) continue;
    const why = edges[i].to === edges[j].to ? 'mismo destino' : edges[i].from === edges[j].from ? 'mismo origen' : 'distintos';
    found.push(`${edges[i].name.padEnd(12)} y ${edges[j].name.padEnd(12)} ${p.dir === 'V' ? 'vertical  x' : 'horizontal y'}=${Math.round(p.at)} (sep ${Math.abs(p.at - q.at).toFixed(1)} px), ${Math.round(len)} px juntas  [${why}]`);
  }
}
console.log(`${edges.length} flechas; ${found.length} tramos que no se distinguen:`);
for (const f of found) console.log('  ' + f);
