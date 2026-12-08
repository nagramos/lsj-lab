# Praia de Arrebentação em camadas — prompts para o ChatGPT (item 5)

Mesmo padrão do costão: PNG transparente por camada, 16:9 (ou mais largo), estilo *Tinta & Glow*,
base de cada camada limpa/recortada, sem personagens, UI ou texto. Entrega em `assets/cenarios/`.

**Camada 1 — Céu do entardecer (opaca, faixa larga 3:1)**
"Wide 3:1 panoramic 2D game sky layer, sunset golden hour, warm amber to rose gradient, soft painterly
clouds with sumi-e ink edges, a low glowing sun near the horizon. Bottom 20% fades to a flat warm haze
so it blends into a water line. No ground, no sea, no text."

**Camada 2 — Dunas e vegetação de restinga (PNG transparente, recortada na base)**
"Transparent-background 2D game layer, wide 3:1: low sand dunes with beach grass and a few dark
silhouette shrubs on the left third, fading to empty on the right. Sumi-e ink outlines with warm
painterly color. Bottom edge cut flat and clean, everything above is the artwork, rest fully transparent."

**Camada 3 — Areia molhada + espuma da arrebentação (PNG transparente)**
"Transparent-background 2D game layer, wide 3:1: wet sand shoreline on the left with receding white foam
lace and small breaking wave crest at its edge, turquoise-amber reflections. Right 60% fully transparent.
Sumi-e outlines, painterly. No text."

**Camada 4 — Ondas quebrando (sprite sheet horizontal, 4 quadros, fundo transparente)**
"Transparent-background sprite strip of 4 frames of a small ocean wave rising, curling and breaking into
white foam, side view, same style, each frame 512x256, evenly spaced."

Divisão: ChatGPT gera as artes; Antigravity integra (camadas/parallax); Claude faz correnteza/ondas no
shader (`scene-water.js`) e o efeito da correnteza na queda do jig.
