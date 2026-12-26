# Prompts de arte para o ChatGPT (item 8 — fundo do mar)

Hoje o fundo da coluna d'água é preto (`background: 0x020c1c`). Estes prompts geram o leito marinho que entra como camada inferior (Claude/Antigravity integram). Salvar em `assets/cenarios/` e enviar os PNGs.

## 1) Leito — costão rochoso (pedras, algas, enroscos)

> Create a wide seamless-tileable 2D game illustration, 2400x500 px, PNG with soft transparent top edge (top 30% fades to transparent so it blends into deep blue-teal water). Underwater seabed of a rocky Brazilian coast: large dark basalt boulders, jagged ledges and crevices, kelp and short seaweed, encrusted barnacles, a few rusty lost fishing lines and snagged old jigs tangled between rocks (these are the snag hazards, readable silhouettes). Style: Japanese sumi-e ink outlines blended with painterly watercolor and subtle glowing light ('Tinta & Glow'), muted teal and deep navy palette, soft light rays touching the rocks. Side view, flat horizontal composition, no fish, no characters, no text, no UI.

## 2) Leito — praia de arrebentação (areia)

> Same format and style (2400x500 px, PNG, top 30% fades to transparent). Underwater sandy seabed after a surf break: rippled pale sand dunes, scattered shell fragments, small patches of seagrass, a few smooth stones, faint foam bubbles drifting down from above. Teal and sandy amber palette, 'Tinta & Glow' sumi-e outlines with watercolor wash. Side view, no fish, no text, no UI.

## 3) Elementos soltos (opcional, fundo transparente)

> Sprite sheet on transparent background: 6 underwater props for a 2D fishing game — two kelp strands, a tangle of old fishing line with a rusty jig, a pointed rock, a cluster of mussels, a starfish. Same 'Tinta & Glow' style, side view, evenly spaced, no text.

Integração (Claude/Antigravity): camada em `scene-water.js` na base da coluna d'água (parallax leve) e, no costão, marcar as áreas de enrosco visíveis.

---

# Prompts de arte — Pacote 4 (mensagens, molduras, ícones e letras de pincel)

Hoje as mensagens usam molduras provisórias em CSS 9-slice (`frameURI` em `src/ui.js`, variáveis `--frame-hint|action|loss|catch`). Estes prompts geram a arte que as substitui. Salvar em `assets/ui/` e enviar os PNGs (fundo transparente).

## 1) Molduras 9-slice (4 tipos)

> Create a sprite sheet on a fully transparent background, 4 rows × 1 column, each cell 512×192 px. Four hand-inked banner frames for a mobile fishing game HUD, built to be used as 9-slice (nine-patch): rounded rectangle, uniform border thickness of about 24 px, perfectly flat and uniform centre area (no ornaments in the centre), corners of 28 px radius, nothing that would distort when the centre is stretched horizontally. Style 'Tinta & Glow': Japanese sumi-e ink outline with a slightly dry-brush edge, painterly watercolor fill, subtle inner glow. Row 1 HINT: deep teal fill (#06384a), pale cyan outline. Row 2 ACTION: hot vermilion fill (#e84335), cream outline, brighter glow. Row 3 LOSS: dark wine red fill (#7a1a22), pink-cream outline, slightly torn bottom edge. Row 4 CATCH: sea green fill (#187846), pale mint outline, small glow. Centre area flat colour, no text, no icons, no shadows outside the frame.

## 2) Ícones (8)

> Sprite sheet on transparent background, 4 columns × 2 rows, each icon 128×128 px, same 'Tinta & Glow' sumi-e ink and watercolor style, thick brush outline, cream and vermilion accents, single glow. Icons in order: 1 fishing hook, 2 cut fishing line (two frayed ends), 3 rocks with a tangled line (snag), 4 fish jumping out of water, 5 jig lure (silver, side view), 6 lure box (small tackle box), 7 new-species star badge, 8 fish with trophy ribbon. Centred, even spacing, no text, no background.

## 3) Letras de pincel (palavras de ação)

> Sprite sheet on transparent background, 2 columns × 4 rows, each cell 640×200 px. Bold hand-lettered Brazilian-Portuguese words in thick sumi-e brush calligraphy with dry-brush texture, slightly slanted upward, white-cream ink with a dark navy outline and a soft warm glow ('Tinta & Glow'). Words, one per cell, with their accents exactly as written: FISGUE! / ÓTIMO! / SALTO! / CORTOU! / ENROSCOU! / ESCAPOU! / NA CAIXA! / ESPÉCIE NOVA! Letters must be crisp and legible at 160 px width on a phone, no extra decorations that look like letters, no background.

Integração (Antigravity): frames viram `border-image` (slice 24) no lugar do SVG provisório; ícones entram à esquerda do texto da mensagem; as palavras de pincel aparecem grandes e curtas (0,8 s) nas mensagens de ação.

---

# Padrão prático de criação de peixes (N vistas — Pacote 11)

Para escalar novas espécies sem multiplicar retrabalho, o fluxo tem **2 níveis**:

1. **Nível 1 — Figurantes** (`sardinha`, cardumes e fauna de fundo):
   - **1–2 vistas:** apenas `assets/peixes/<especie>.png` (`swim`, lateral direita, fundo transparente) — e opcionalmente `front` se nadar muito perto da câmera.
   - `FishAnim` anima o nado por deformação procedural e `turnTransform` aplica o fallback de virada sem efeito papel.

2. **Nível 2 — Predadores caçados** (`xareu`, `robalo_flecha`, `sororoca`, `olho_de_boi` e futuras espécies):
   - **Etapa A — Modelo-mestre (`swim`):** gerar e aprovar `assets/peixes/<especie>.png` (lateral direita, fundo transparente, estilo *Naturalista pintado*).
   - **Etapa B — Boca aberta e cartela (2 imagens):** com o `swim` aprovado anexado como referência no ChatGPT, gerar `_strike.png` (mesmo peixe, boca aberta) e `_catch.png`, viradas para a direita, mesmo estilo e proporção. Depois medir a guelra em `tools/mouth-art.py` e rodar o script: ele gera `_mouth.png`, que é o que o jogo usa. Sacudida, salto e cansaço são movimento do corpo e não precisam de desenho.
   - **Etapa C — Vistas de virada (`front` e `back`):** com o `swim` aprovado anexado como referência, gerar `<especie>_front.png` (peixe visto de frente) e `<especie>_back.png` (peixe visto de costas/cauda). No motor (`src/fish-anim.js`), `fitPose` escala `front`/`back` pela altura `swimH` e `turnView` cobre o meio da virada com elas assim que a espécie listar `'front'` e `'back'` em `POSE_ART`.

## Piloto `front` + `back` — Xaréu (`xareu`)

Anexar `assets/peixes/xareu.png` no ChatGPT e usar este prompt (gerar 1 imagem por vez ou recortar em 2 PNGs `xareu_front.png` e `xareu_back.png`, fundo transparente):

> Using the attached Jack Crevalle (`xareu`) side-view sprite as exact color, markings, and proportions reference, paint two separate views on a fully transparent background: (1) straight-on FRONT view facing the camera, showing the wide rounded head, eyes on both sides, pectoral fins, and dorsal/anal silhouette; (2) straight-on BACK view swimming away, showing the forked tail fin in front and body tapering behind. Naturalistic painted style matching the reference, crisp edges, no text, no drop shadow.

