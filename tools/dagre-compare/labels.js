// Posición de cada etiqueta de arista: fracción del camino vertical entre el origen (0) y el destino (1), y distancia en x
// a la recta origen-destino. Uso: node labels.js <mmdc.svg> <mermaider.svg>
const fs = require('fs');
const num = (t, k) => { const m = t.match(new RegExp('[ ]' + k + '="(-?[0-9.]+)"')); return m ? +m[1] : NaN; };

function mmdc(file) {
  const s = fs.readFileSync(file, 'utf8'); const nodes = {}, labels = [];
  for (const m of s.matchAll(/id="my-svg-flowchart-([A-Z0-9_]+)-[0-9]+"[^>]*translate\(([0-9.]+), ?([0-9.]+)\)/g)) nodes[m[1]] = [+m[2], +m[3]];
  for (const m of s.matchAll(/<g class="edgeLabel" transform="translate\(([0-9.]+), ?([0-9.]+)\)"><g class="label" data-id="L_([A-Z0-9]+(?:_[A-Z0-9]+)*?)_([A-Z0-9]+(?:_[0-9])?)_([0-9]+)"/g)) {
    // data-id = L_<from>_<to>_<n>; los ids pueden llevar "_": se prueban los cortes posibles
    const parts = (m[3] + '_' + m[4]).split('_');
    for (let k = 1; k < parts.length; k++) {
      const from = parts.slice(0, k).join('_'), to = parts.slice(k).join('_');
      if (nodes[from] && nodes[to]) { labels.push({ from, to, x: +m[1], y: +m[2] }); break; }
    }
  }
  return { nodes, labels };
}

function mer(file) {
  const s = fs.readFileSync(file, 'utf8'); const nodes = {}, labels = [];
  for (const m of s.matchAll(/<g class="node" data-id="([A-Z0-9_]+)"[^>]*>[\s\S]*?<rect([^>]*)>/g))
    nodes[m[1]] = [num(m[2], 'x') + num(m[2], 'width') / 2, num(m[2], 'y') + num(m[2], 'height') / 2];
  for (const m of s.matchAll(/<g class="edge-label" data-from="([^"]+)" data-to="([^"]+)"[^>]*>\s*<rect([^>]*)>/g))
    labels.push({ from: m[1], to: m[2], x: num(m[3], 'x') + num(m[3], 'width') / 2, y: num(m[3], 'y') + num(m[3], 'height') / 2 });
  return { nodes, labels };
}

const a = mmdc(process.argv[2]), b = mer(process.argv[3]);
const frac = (d, l) => { const [, sy] = d.nodes[l.from], [, ty] = d.nodes[l.to]; return (l.y - sy) / (ty - sy); };
const off = (d, l) => { const [sx, sy] = d.nodes[l.from], [tx, ty] = d.nodes[l.to]; const t = (l.y - sy) / (ty - sy); return l.x - (sx + t * (tx - sx)); };
console.log('arista          | mmdc: fracción  desvío x | Mermaider: fracción  desvío x   (fracción 0 = origen, 1 = destino)');
for (const l of a.labels) {
  const q = b.labels.find(k => k.from === l.from && k.to === l.to);
  const name = `${l.from}->${l.to}`.padEnd(15);
  console.log(`${name} |      ${frac(a, l).toFixed(2).padStart(5)}  ${Math.round(off(a, l)).toString().padStart(7)} |           ${q ? frac(b, q).toFixed(2).padStart(5) + '  ' + Math.round(off(b, q)).toString().padStart(7) : '(no existe)'}`);
}
