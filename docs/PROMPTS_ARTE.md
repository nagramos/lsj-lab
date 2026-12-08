# Prompts de arte para o ChatGPT (item 8 — fundo do mar)

Hoje o fundo da coluna d'água é preto (`background: 0x020c1c`). Estes prompts geram o leito marinho que entra como camada inferior (Claude/Antigravity integram). Salvar em `assets/cenarios/` e enviar os PNGs.

## 1) Leito — costão rochoso (pedras, algas, enroscos)

> Create a wide seamless-tileable 2D game illustration, 2400x500 px, PNG with soft transparent top edge (top 30% fades to transparent so it blends into deep blue-teal water). Underwater seabed of a rocky Brazilian coast: large dark basalt boulders, jagged ledges and crevices, kelp and short seaweed, encrusted barnacles, a few rusty lost fishing lines and snagged old jigs tangled between rocks (these are the snag hazards, readable silhouettes). Style: Japanese sumi-e ink outlines blended with painterly watercolor and subtle glowing light ('Tinta & Glow'), muted teal and deep navy palette, soft light rays touching the rocks. Side view, flat horizontal composition, no fish, no characters, no text, no UI.

## 2) Leito — praia de arrebentação (areia)

> Same format and style (2400x500 px, PNG, top 30% fades to transparent). Underwater sandy seabed after a surf break: rippled pale sand dunes, scattered shell fragments, small patches of seagrass, a few smooth stones, faint foam bubbles drifting down from above. Teal and sandy amber palette, 'Tinta & Glow' sumi-e outlines with watercolor wash. Side view, no fish, no text, no UI.

## 3) Elementos soltos (opcional, fundo transparente)

> Sprite sheet on transparent background: 6 underwater props for a 2D fishing game — two kelp strands, a tangle of old fishing line with a rusty jig, a pointed rock, a cluster of mussels, a starfish. Same 'Tinta & Glow' style, side view, evenly spaced, no text.

Integração (Claude/Antigravity): camada em `scene-water.js` na base da coluna d'água (parallax leve) e, no costão, marcar as áreas de enrosco visíveis.
