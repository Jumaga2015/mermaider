#!/bin/sh
# Compara el layout dagre de Mermaider con el de mermaid (mermaid-cli con layout: dagre) sobre el fixture de
# CompoundSubgraphRankTests. Uso, desde la raíz del repositorio y con Mermaider.Cli compilado:
#   sh tools/dagre-compare/run.sh
# Deja los SVG y la página de comparación en tools/dagre-compare/out/ (fuera de git).
set -e
D=tools/dagre-compare
O=$D/out
mkdir -p "$O"

# mermaid-cli: el del repositorio (npm install) o el global
MMDC=node_modules/.bin/mmdc
[ -x "$MMDC" ] || MMDC=mmdc

# 1. Referencia: mermaid con layout: dagre (en mermaid 12 el layout por defecto es ELK)
"$MMDC" -i "$D/fixture.mmd" -o "$O/mmdc-dagre.svg" -c "$D/mmdc-dagre.json" --backgroundColor transparent -q

# 2. Mermaider con layout: dagre (front-matter del fixture)
dotnet .artifacts/bin/Mermaider.Cli/debug/Mermaider.Cli.dll -i "$D/fixture-dagre.mmd" -o "$O/mermaider-dagre.svg" > /dev/null

# 3. Medidas
echo "== Posiciones y tamaños (compare.js)"
node "$D/compare.js" "$O/mmdc-dagre.svg" "$O/mermaider-dagre.svg"
echo
echo "== Solapes de cajas (overlaps.js)"
node "$D/overlaps.js" "$O/mermaider-dagre.svg"
echo
echo "== Líneas que no se distinguen (edges.js)"
node "$D/edges.js" "$O/mermaider-dagre.svg"
echo
echo "== Etiquetas (labels.js)"
node "$D/labels.js" "$O/mmdc-dagre.svg" "$O/mermaider-dagre.svg"

# 4. Página para la comprobación visual
cat > "$O/comparar.html" <<'EOF'
<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>layout: dagre, mermaid frente a Mermaider</title>
<style>
 body{font-family:Segoe UI,Arial,sans-serif;margin:16px}
 .row{display:flex;gap:16px;align-items:flex-start}
 figure{margin:0;flex:1;border:1px solid #ccc;padding:8px}
 figcaption{font-weight:600;margin-bottom:6px}
 img{width:100%;height:auto}
</style></head><body>
<div class="row">
 <figure><figcaption>mermaid (mermaid-cli) con layout: dagre</figcaption><img src="mmdc-dagre.svg"></figure>
 <figure><figcaption>Mermaider con layout: dagre</figcaption><img src="mermaider-dagre.svg"></figure>
</div></body></html>
EOF
echo
echo "Página: $O/comparar.html"
