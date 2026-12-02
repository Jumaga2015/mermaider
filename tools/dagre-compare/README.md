# dagre-compare: medir el layout dagre de Mermaider contra mermaid

Herramienta de trabajo de la rama `wip/dagre-curves`. **No va en el PR**: sirve para medir, mientras se desarrolla, cuánto se parece
`layout: dagre` de Mermaider al de mermaid. Mide sobre el mismo fixture que `CompoundSubgraphRankTests` (una copia anónima de un
diagrama real: 21 nodos, 24 aristas, 8 subgrafos, 3 de primer nivel).

## Por qué hace falta

Los tests miden reglas concretas (orden de las capas, solapes, huecos entre capas). No ven todo: el 2026-12-02 hubo tres fallos de
geometría (un hueco de media imagen, cajas que se solapaban, cajas anidadas sin separar) con todos los tests en verde. Estos
scripts comparan el dibujo entero con el de mermaid, con números, y la página `comparar.html` sirve para mirarlo.

## La referencia

mermaid 12 coloca los flowcharts con **ELK** por defecto. `layout: dagre` es el layout de mermaid 11. Por eso la referencia se
genera con `mmdc -c mmdc-dagre.json` (`{"layout":"dagre"}`). Medido con mermaid-cli 12.3.0.

## Uso

Desde la raíz del repositorio, con `Mermaider.Cli` compilado (`dotnet build src/Mermaider.Cli/Mermaider.Cli.csproj`) y
mermaid-cli disponible (`npm install` en la raíz, o instalado global):

```sh
sh tools/dagre-compare/run.sh
```

El script genera `out/mmdc-dagre.svg` (mermaid) y `out/mermaider-dagre.svg` (Mermaider), ejecuta las cuatro medidas y deja
`out/comparar.html` con los dos dibujos lado a lado. Cada script también se puede ejecutar solo, con los SVG que se quiera.

## Los scripts

| Script | Qué mide | Cómo leerlo |
|---|---|---|
| `compare.js <mmdc.svg> <mermaider.svg>` | Tamaño total, y posición de cada caja y del centro de cada nodo, en % del ancho y del alto de cada dibujo | Las dos columnas deben parecerse. Una diferencia de pocos puntos es normal; un salto grande (por ejemplo, un nodo al 56 % donde mermaid lo pone al 15 %) es un fallo |
| `overlaps.js <mermaider.svg>` | Cajas hermanas que se cruzan, y nodos cuyo dibujo sale de su caja | En el SVG de Mermaider las cajas no van anidadas: el script toma también las parejas padre-hijo (`SRV_A / SCH_A1`) por hermanas; ignórelas. Lo demás debe estar vacío |
| `edges.js <mermaider.svg>` | Tramos de dos flechas sobre la misma recta (a menos de 3 px) y juntos más de 10 px: ahí no se distingue qué línea va a dónde | Lee los tramos rectos (`L`); con curvas (`C`) no encuentra nada. Indica si las flechas comparten origen, destino o ninguno |
| `labels.js <mmdc.svg> <mermaider.svg>` | Posición de cada etiqueta: fracción del camino vertical (0 = origen, 1 = destino) y desvío horizontal respecto a la recta origen-destino | dagre pone la etiqueta en un nodo de la capa del medio: fracción cerca de 0,5 |

Los scripts leen el SVG de cada herramienta por su marcado: los `id` `my-svg-flowchart-<nodo>-<n>` y las clases `cluster` y
`edgeLabel` de mermaid-cli 12.3.0, y los `data-id` de `node`, `subgraph` y `edge-label` de Mermaider. Si una de las dos cambia
su marcado, hay que ajustar las expresiones regulares.

## Medidas de referencia (2026-12-02, fixture de este directorio)

| Medida | mermaid dagre | `9e606bc` (rama del PR) | `d9cbd75` (capas de borde) | `15faa3d` (capas de borde + curvas) |
|---|---|---|---|---|
| Tamaño | 1297 × 1790 px | 1331 × 1477 px | 1087 × 1626 px | 1087 × 1278 px |
| Mayor diferencia de y de un nodo | — | 5 puntos | 3 puntos | 3 puntos |
| Cajas hermanas que se solapan | 0 | 0 | 0 | 0 |
| Tramos de líneas que no se distinguen | 0 (curvas) | 4 | 1 | 0 (24 curvas) |
| Etiquetas: fracción de su flecha | 0,33–0,57 | 0,28–0,54 | 0,37–0,56 | 0,37–0,66 |

`15faa3d` aún no está terminado: duplica las capas (`makeSpaceForEdgeLabels` de dagre) y lleva los interruptores temporales
`MERMAIDER_NOX`, `MERMAIDER_NOY` y `MERMAIDER_NOS`. Sin las capas de borde, ese mismo intento daba 1913 × 1931 px. Falta: probar
sin duplicar las capas, quitar los interruptores, pasar la suite y mirar el resultado en `comparar.html`. Detalle:
`Externals/_issuesYprs/mermaider_160_prXXXX.md` del repositorio que usa este fork como submódulo.
