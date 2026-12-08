# FILA.md — Fila de imagens para o ChatGPT

Estilo e regras: `docs/ARTE.md`. Faça **um item por vez, na ordem**. Em cada item:

1. Abra **uma conversa nova** no ChatGPT por bloco (A, B, C...). Dentro do bloco, pode seguir na mesma conversa.
2. **Anexe sempre** os arquivos da linha "Anexar" (na ordem: imagem 1, imagem 2).
3. Cole o prompt do bloco cinza e envie.
4. Baixe o PNG e me devolva dizendo o id do item (ex.: "E3"). Não precisa renomear: eu renomeio. Pode mandar vários juntos.
5. Eu rodo `node tools/check-assets.mjs`, recorto e digo se precisa refazer. Não precisa pedir de novo por fundo branco: eu removo.

Status: `[ ]` a fazer · `[x]` recebido e aprovado. Os tamanhos pedidos são os que o ChatGPT gera (1536x1024 ou 1024x1024); o recorte para o tamanho final é meu.

## Bloco A — Molduras 9-slice (Pacote 6)
A1 vira referência para A2–A4.

### A1 · Moldura dica  `[x]`
- **Anexar:** `docs/design/telas-v1.png` (paleta)
- **Arquivo:** `assets/ui/frame-hint.png` · **Final:** 512 de largura, canto até 24 px
```text
Image 1 shows the colors of my mobile game.
Draw one empty banner frame for the game UI.
Wide rounded rectangle, about 3 times wider than tall, filling the image width.
Fill: deep teal (#06384a), flat and even in the center. Border: pale cyan, painted, same thickness all around.
No ornaments, no text, no icons. Transparent background. 1536x1024.
```

### A2 · Moldura ação  `[x]`
- **Anexar:** `assets/ui/frame-hint.png` (A1 aprovado)
- **Arquivo:** `assets/ui/frame-action.png` · **Final:** 512 de largura, canto até 24 px
```text
Image 1 is a banner frame from my game.
Draw the same frame, same shape, size and border thickness.
Only change the colors: fill bright vermilion red (#e84335), border cream.
No text. Transparent background. 1536x1024.
```

### A3 · Moldura perda  `[x]`
- **Anexar:** `assets/ui/frame-hint.png` (A1 aprovado)
- **Arquivo:** `assets/ui/frame-loss.png` · **Final:** 512 de largura, canto até 24 px
```text
Image 1 is a banner frame from my game.
Draw the same frame, same shape, size and border thickness.
Only change the colors: fill dark wine red (#7a1a22), border pale pink.
No text. Transparent background. 1536x1024.
```

### A4 · Moldura captura  `[x]` (recolorida da A1 pelo Claude; a do ChatGPT veio com texto borrado no miolo)
- **Anexar:** `assets/ui/frame-hint.png` (A1 aprovado)
- **Arquivo:** `assets/ui/frame-catch.png` · **Final:** 512 de largura, canto até 24 px
```text
Image 1 is a banner frame from my game.
Draw the same frame, same shape, size and border thickness.
Only change the colors: fill sea green (#187846), border pale mint.
No text. Transparent background. 1536x1024.
```

## Bloco B — Fundo do mar (Pacote 6)
B1 vira referência para B2 e B3.

### B1 · Leito do costão  `[x]`
- **Anexar:** `assets/cenarios/costao-rochoso.png` (estilo e cor)
- **Arquivo:** `assets/cenarios/leito-costao.png` · **Final:** 1536×512, emendável
- **Obs.:** Suposição: o ChatGPT raramente acerta a emenda; se não emendar, eu espelho as bordas no recorte.
```text
Image 1 shows the style of my game.
Draw the sea floor under that water, seen from the side.
Dark gray-blue rocks, crevices, short seaweed, barnacles, and a few old fishing lines snagged on the rocks.
Same painted style, but darker and less colorful: deep navy and teal.
Rocks only in the bottom half. Top half empty and transparent.
Left and right edges should match so it can repeat. No fish, no text. 1536x1024.
```

### B2 · Leito da praia  `[x]`
- **Anexar:** `assets/cenarios/leito-costao.png` (B1 aprovado)
- **Arquivo:** `assets/cenarios/leito-praia.png` · **Final:** 1536×512, emendável
```text
Image 1 is the sea floor of my game.
Draw a sandy sea floor in the same style and darkness.
Rippled sand, a few shells, small seagrass patches, a few smooth stones.
Sand only in the bottom half. Top half empty and transparent.
Left and right edges should match. No fish, no text. 1536x1024.
```

### B3 · Props do fundo (planilha)  `[x]` → prop-kelp-alta, prop-kelp-baixa, prop-enrosco, prop-pedra, prop-mexilhoes, prop-estrela
- **Anexar:** `assets/cenarios/leito-costao.png` (B1 aprovado)
- **Arquivo:** `assets/cenarios/props-sheet.png` · **Final:** recortado em `prop-*.png`
- **Obs.:** Planilha de propósito: eu recorto em arquivos separados.
```text
Image 1 is the sea floor of my game.
In the same style, draw 6 separate objects in a row, with space between them:
a tall kelp, a short kelp, a tangle of fishing line with a rusty lure, a pointed rock, a cluster of mussels, a starfish.
Side view. Transparent background. No text. 1536x1024.
```

## Bloco C — Letras de pincel (Pacote 6)
C1 vira referência para C2–C8. Confira os acentos antes de enviar.

### C1 · FISGUE!  `[x]`
- **Anexar:** `docs/design/telas-v1.png` (paleta)
- **Arquivo:** `assets/ui/word-fisgue.png` · **Final:** altura ~200 px
```text
Image 1 shows the colors of my mobile game.
Write the word FISGUE! in big, bold, hand-painted brush letters.
Cream letters with a thick dark navy outline. Slightly tilted upward.
Easy to read on a small phone screen. Spell it exactly: FISGUE!
Nothing else in the image. Transparent background. 1536x1024.
```

### C2 · ÓTIMO!  `[x]`
- **Anexar:** `assets/ui/word-fisgue.png` (C1 aprovado)
- **Arquivo:** `assets/ui/word-otimo.png` · **Final:** altura ~200 px
```text
Image 1 is a word from my game.
Write ÓTIMO! in exactly the same lettering, colors and outline.
Spell it exactly: ÓTIMO!
Nothing else in the image. Transparent background. 1536x1024.
```

### C3 · SALTO!  `[x]`
- **Anexar:** `assets/ui/word-fisgue.png` (C1 aprovado)
- **Arquivo:** `assets/ui/word-salto.png` · **Final:** altura ~200 px
```text
Image 1 is a word from my game.
Write SALTO! in exactly the same lettering, colors and outline.
Spell it exactly: SALTO!
Nothing else in the image. Transparent background. 1536x1024.
```

### C4 · CORTOU!  `[x]`
- **Anexar:** `assets/ui/word-fisgue.png` (C1 aprovado)
- **Arquivo:** `assets/ui/word-cortou.png` · **Final:** altura ~200 px
```text
Image 1 is a word from my game.
Write CORTOU! in exactly the same lettering, colors and outline.
Spell it exactly: CORTOU!
Nothing else in the image. Transparent background. 1536x1024.
```

### C5 · ENROSCOU!  `[x]`
- **Anexar:** `assets/ui/word-fisgue.png` (C1 aprovado)
- **Arquivo:** `assets/ui/word-enroscou.png` · **Final:** altura ~200 px
```text
Image 1 is a word from my game.
Write ENROSCOU! in exactly the same lettering, colors and outline.
Spell it exactly: ENROSCOU!
Nothing else in the image. Transparent background. 1536x1024.
```

### C6 · ESCAPOU!  `[x]`
- **Anexar:** `assets/ui/word-fisgue.png` (C1 aprovado)
- **Arquivo:** `assets/ui/word-escapou.png` · **Final:** altura ~200 px
```text
Image 1 is a word from my game.
Write ESCAPOU! in exactly the same lettering, colors and outline.
Spell it exactly: ESCAPOU!
Nothing else in the image. Transparent background. 1536x1024.
```

### C7 · NA CAIXA!  `[x]`
- **Anexar:** `assets/ui/word-fisgue.png` (C1 aprovado)
- **Arquivo:** `assets/ui/word-na-caixa.png` · **Final:** altura ~200 px
```text
Image 1 is a word from my game.
Write NA CAIXA! in exactly the same lettering, colors and outline.
Spell it exactly: NA CAIXA!
Nothing else in the image. Transparent background. 1536x1024.
```

### C8 · ESPÉCIE NOVA!  `[x]`
- **Anexar:** `assets/ui/word-fisgue.png` (C1 aprovado)
- **Arquivo:** `assets/ui/word-especie-nova.png` · **Final:** altura ~200 px
```text
Image 1 is a word from my game.
Write ESPÉCIE NOVA! in exactly the same lettering, colors and outline.
Spell it exactly: ESPÉCIE NOVA!
Nothing else in the image. Transparent background. 1536x1024.
```

## Bloco D — Ícones (Pacote 6)
D1 vira referência para D2–D8.

### D1 · Ícone um anzol  `[x]`
- **Anexar:** `docs/design/telas-v1.png` (paleta)
- **Arquivo:** `assets/ui/icon-hook.png` · **Final:** 128×128
```text
Image 1 shows the colors of my mobile game.
Draw one simple game icon: a fishing hook.
Painted style, thick dark navy outline, cream and vermilion colors.
Centered, big, easy to read when very small.
No text. Transparent background. 1024x1024.
```

### D2 · Ícone linha cortada  `[x]`
- **Anexar:** `assets/ui/icon-hook.png` (D1 aprovado)
- **Arquivo:** `assets/ui/icon-line-cut.png` · **Final:** 128×128
```text
Image 1 is an icon from my game.
Draw a new icon in exactly the same style, outline and colors: a cut fishing line with two frayed ends.
Centered, big, easy to read when very small.
No text. Transparent background. 1024x1024.
```

### D3 · Ícone enrosco  `[x]`
- **Anexar:** `assets/ui/icon-hook.png` (D1 aprovado)
- **Arquivo:** `assets/ui/icon-snag.png` · **Final:** 128×128
```text
Image 1 is an icon from my game.
Draw a new icon in exactly the same style, outline and colors: a rock with a fishing line tangled on it.
Centered, big, easy to read when very small.
No text. Transparent background. 1024x1024.
```

### D4 · Ícone salto  `[x]`
- **Anexar:** `assets/ui/icon-hook.png` (D1 aprovado)
- **Arquivo:** `assets/ui/icon-jump.png` · **Final:** 128×128
```text
Image 1 is an icon from my game.
Draw a new icon in exactly the same style, outline and colors: a fish jumping out of a splash of water.
Centered, big, easy to read when very small.
No text. Transparent background. 1024x1024.
```

### D5 · Ícone jig  `[x]`
- **Anexar:** `assets/ui/icon-hook.png` (D1 aprovado)
- **Arquivo:** `assets/ui/icon-jig.png` · **Final:** 128×128
```text
Image 1 is an icon from my game.
Draw a new icon in exactly the same style, outline and colors: a silver metal jig lure, side view.
Centered, big, easy to read when very small.
No text. Transparent background. 1024x1024.
```

### D6 · Ícone caixa de iscas  `[x]`
- **Anexar:** `assets/ui/icon-hook.png` (D1 aprovado)
- **Arquivo:** `assets/ui/icon-lure-box.png` · **Final:** 128×128
```text
Image 1 is an icon from my game.
Draw a new icon in exactly the same style, outline and colors: a small tackle box.
Centered, big, easy to read when very small.
No text. Transparent background. 1024x1024.
```

### D7 · Ícone espécie nova  `[x]`
- **Anexar:** `assets/ui/icon-hook.png` (D1 aprovado)
- **Arquivo:** `assets/ui/icon-new-species.png` · **Final:** 128×128
```text
Image 1 is an icon from my game.
Draw a new icon in exactly the same style, outline and colors: a star badge.
Centered, big, easy to read when very small.
No text. Transparent background. 1024x1024.
```

### D8 · Ícone troféu  `[x]`
- **Anexar:** `assets/ui/icon-hook.png` (D1 aprovado)
- **Arquivo:** `assets/ui/icon-trophy.png` · **Final:** 128×128
```text
Image 1 is an icon from my game.
Draw a new icon in exactly the same style, outline and colors: a fish with a trophy ribbon.
Centered, big, easy to read when very small.
No text. Transparent background. 1024x1024.
```

## Bloco E — Poses dos peixes (Pacote 7)
Uma conversa por espécie. Xaréu: 2 anexos (o peixe e a pose da sororoca). Robalo e olho-de-boi: só o peixe, com a pose em palavras, porque com a sororoca anexada o ChatGPT copiou a sororoca.

### E1 · Xaréu — bote  `[x]`
- **Anexar:** `assets/peixes/xareu.png` + `assets/peixes/sororoca_strike.png`
- **Arquivo:** `assets/peixes/xareu_strike.png` · **Final:** 1024×512, sem recorte
```text
Image 1 is the fish. Image 2 is the pose.
Draw the fish from image 1 in the pose of image 2: mouth open, lunging forward.
Keep the same fish, same art style, colors and light.
Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E2 · Xaréu — salto  `[x]`
- **Anexar:** `assets/peixes/xareu.png` + `assets/peixes/sororoca_jump.png`
- **Arquivo:** `assets/peixes/xareu_jump.png` · **Final:** 1024×512, sem recorte
```text
Image 1 is the fish. Image 2 is the pose.
Draw the fish from image 1 in the pose of image 2: body arched in the air, water drops falling.
Keep the same fish, same art style, colors and light.
Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E3 · Xaréu — sacudida  `[x]`
- **Anexar:** `assets/peixes/xareu.png` + `assets/peixes/sororoca_shake.png`
- **Arquivo:** `assets/peixes/xareu_shake.png` · **Final:** 1024×512, sem recorte
```text
Image 1 is the fish. Image 2 is the pose.
Draw the fish from image 1 in the pose of image 2: head shaking, mouth open, gills flared.
Keep the same fish, same art style, colors and light.
Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E4 · Xaréu — cansado  `[x]`
- **Anexar:** `assets/peixes/xareu.png` + `assets/peixes/sororoca_tired.png`
- **Arquivo:** `assets/peixes/xareu_tired.png` · **Final:** 1024×512, sem recorte
```text
Image 1 is the fish. Image 2 is the pose.
Draw the fish from image 1 in the pose of image 2: body straight and limp, fins down.
Keep the same fish, same art style, colors and light.
Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E5 · Xaréu — captura  `[x]`
- **Anexar:** `assets/peixes/xareu.png` + `assets/peixes/sororoca_catch.png`
- **Arquivo:** `assets/peixes/xareu_catch.png` · **Final:** 1024×512, sem recorte
```text
Image 1 is the fish. Image 2 is the pose.
Draw the fish from image 1 in the pose of image 2: calm, slightly curved, fins open, like a trophy photo.
Keep the same fish, same art style, colors and light.
Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E6 · Robalo-flecha — bote  `[x]`
- **Anexar:** só `assets/peixes/robalo_flecha.png` (sem a sororoca: com ela o ChatGPT copia o peixe errado)
- **Arquivo:** `assets/peixes/robalo_flecha_strike.png` · **Final:** 1024×512, sem recorte
```text
This is a common snook (robalo-flecha). Draw this exact same fish:
same olive-gold back, silver sides, thin black lateral line, yellow fins, same head and jaw.
New pose: mouth wide open, lunging forward, body almost straight.
Same art style, colors and light. Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E7 · Robalo-flecha — salto  `[x]`
- **Anexar:** só `assets/peixes/robalo_flecha.png` (sem a sororoca: com ela o ChatGPT copia o peixe errado)
- **Arquivo:** `assets/peixes/robalo_flecha_jump.png` · **Final:** 1024×512, sem recorte
```text
This is a common snook (robalo-flecha). Draw this exact same fish:
same olive-gold back, silver sides, thin black lateral line, yellow fins, same head and jaw.
New pose: jumping out of the water, body arched like a banana, tail bent down, a few water drops falling.
Same art style, colors and light. Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E8 · Robalo-flecha — sacudida  `[x]`
- **Anexar:** só `assets/peixes/robalo_flecha.png` (sem a sororoca: com ela o ChatGPT copia o peixe errado)
- **Arquivo:** `assets/peixes/robalo_flecha_shake.png` · **Final:** 1024×512, sem recorte
```text
This is a common snook (robalo-flecha). Draw this exact same fish:
same olive-gold back, silver sides, thin black lateral line, yellow fins, same head and jaw.
New pose: head shaking to the side, head tilted up, mouth open, gills flared.
Same art style, colors and light. Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E9 · Robalo-flecha — cansado  `[x]`
- **Anexar:** só `assets/peixes/robalo_flecha.png` (sem a sororoca: com ela o ChatGPT copia o peixe errado)
- **Arquivo:** `assets/peixes/robalo_flecha_tired.png` · **Final:** 1024×512, sem recorte
```text
This is a common snook (robalo-flecha). Draw this exact same fish:
same olive-gold back, silver sides, thin black lateral line, yellow fins, same head and jaw.
New pose: tired and limp, body straight, fins folded down, eye half closed, mouth slightly open.
Same art style, colors and light. Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E10 · Robalo-flecha — captura  `[x]`
- **Anexar:** só `assets/peixes/robalo_flecha.png` (sem a sororoca: com ela o ChatGPT copia o peixe errado)
- **Arquivo:** `assets/peixes/robalo_flecha_catch.png` · **Final:** 1024×512, sem recorte
```text
This is a common snook (robalo-flecha). Draw this exact same fish:
same olive-gold back, silver sides, thin black lateral line, yellow fins, same head and jaw.
New pose: calm, slightly curved, all fins open, like a trophy photo.
Same art style, colors and light. Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E11 · Olho-de-boi — bote  `[x]`
- **Anexar:** só `assets/peixes/olho_de_boi.png` (sem a sororoca: com ela o ChatGPT copia o peixe errado)
- **Arquivo:** `assets/peixes/olho_de_boi_strike.png` · **Final:** 1024×512, sem recorte
```text
This is a greater amberjack (olho-de-boi). Draw this exact same fish:
same olive-teal back, gold stripe from eye to tail, silver-white belly, yellow-olive fins, same head.
New pose: mouth wide open, lunging forward, body almost straight.
Same art style, colors and light. Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E12 · Olho-de-boi — salto  `[x]`
- **Anexar:** só `assets/peixes/olho_de_boi.png` (sem a sororoca: com ela o ChatGPT copia o peixe errado)
- **Arquivo:** `assets/peixes/olho_de_boi_jump.png` · **Final:** 1024×512, sem recorte
```text
This is a greater amberjack (olho-de-boi). Draw this exact same fish:
same olive-teal back, gold stripe from eye to tail, silver-white belly, yellow-olive fins, same head.
New pose: jumping out of the water, body arched like a banana, tail bent down, a few water drops falling.
Same art style, colors and light. Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E13 · Olho-de-boi — sacudida  `[x]`
- **Anexar:** só `assets/peixes/olho_de_boi.png` (sem a sororoca: com ela o ChatGPT copia o peixe errado)
- **Arquivo:** `assets/peixes/olho_de_boi_shake.png` · **Final:** 1024×512, sem recorte
```text
This is a greater amberjack (olho-de-boi). Draw this exact same fish:
same olive-teal back, gold stripe from eye to tail, silver-white belly, yellow-olive fins, same head.
New pose: head shaking to the side, head tilted up, mouth open, gills flared.
Same art style, colors and light. Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E14 · Olho-de-boi — cansado  `[ ]`
- **Anexar:** só `assets/peixes/olho_de_boi.png` (sem a sororoca: com ela o ChatGPT copia o peixe errado)
- **Arquivo:** `assets/peixes/olho_de_boi_tired.png` · **Final:** 1024×512, sem recorte
```text
This is a greater amberjack (olho-de-boi). Draw this exact same fish:
same olive-teal back, gold stripe from eye to tail, silver-white belly, yellow-olive fins, same head.
New pose: tired and limp, body straight, fins folded down, eye half closed, mouth slightly open.
Same art style, colors and light. Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

### E15 · Olho-de-boi — captura  `[ ]`
- **Anexar:** só `assets/peixes/olho_de_boi.png` (sem a sororoca: com ela o ChatGPT copia o peixe errado)
- **Arquivo:** `assets/peixes/olho_de_boi_catch.png` · **Final:** 1024×512, sem recorte
```text
This is a greater amberjack (olho-de-boi). Draw this exact same fish:
same olive-teal back, gold stripe from eye to tail, silver-white belly, yellow-olive fins, same head.
New pose: calm, slightly curved, all fins open, like a trophy photo.
Same art style, colors and light. Side view, facing right. Whole fish visible, centered.
Transparent background. No water, no text. 1536x1024.
```

## Bloco F — Seis iscas (Pacote 7)
*(Suposição)* Hoje as seis iscas têm o mesmo formato e só mudam a cor. A revisão mantém as cores e dá a cada uma a silhueta do seu papel (ver `docs/PLANO_JIGS.md`). F1 vira referência de estilo para F2–F6.

### F1 · Micro Dart (7 g)  `[ ]`
- **Anexar:** `assets/jigs/jig-1.png` (cor e estilo)
- **Arquivo:** `assets/jigs/jig-1.png` · **Final:** recortado, largura ~450 px
```text
Image 1 is a lure from my game.
Redraw it with a new shape: a short, slim dart shape, pointed at both ends.
Keep the same colors, shine, eye, split ring, red assist hook and pink feather.
Side view, facing right. Transparent background. No text. 1536x1024.
```

### F2 · Compact Bullet (15 g)  `[ ]`
- **Anexar:** `assets/jigs/jig-1.png` (F1 aprovado, estilo) + `assets/jigs/jig-2.png` (cor atual)
- **Arquivo:** `assets/jigs/jig-2.png` · **Final:** recortado, largura ~450 px
```text
Image 1 shows the style. Image 2 shows the colors.
Draw a lure in the style of image 1 with the colors of image 2.
Shape: short and thick, like a bullet, heavy at the back.
Same size of hook and feather as image 1.
Side view, facing right. Transparent background. No text. 1536x1024.
```

### F3 · Slow Flutter (20 g)  `[ ]`
- **Anexar:** `assets/jigs/jig-1.png` (F1 aprovado, estilo) + `assets/jigs/jig-3.png` (cor atual)
- **Arquivo:** `assets/jigs/jig-3.png` · **Final:** recortado, largura ~450 px
```text
Image 1 shows the style. Image 2 shows the colors.
Draw a lure in the style of image 1 with the colors of image 2.
Shape: wide and flat like a leaf, a bit curved.
Same size of hook and feather as image 1.
Side view, facing right. Transparent background. No text. 1536x1024.
```

### F4 · Sardine Long (28 g)  `[ ]`
- **Anexar:** `assets/jigs/jig-1.png` (F1 aprovado, estilo) + `assets/jigs/jig-4.png` (cor atual)
- **Arquivo:** `assets/jigs/jig-4.png` · **Final:** recortado, largura ~450 px
```text
Image 1 shows the style. Image 2 shows the colors.
Draw a lure in the style of image 1 with the colors of image 2.
Shape: long and slim like a sardine.
Same size of hook and feather as image 1.
Side view, facing right. Transparent background. No text. 1536x1024.
```

### F5 · Skipper Pencil (18 g)  `[ ]`
- **Anexar:** `assets/jigs/jig-1.png` (F1 aprovado, estilo) + `assets/jigs/jig-5.png` (cor atual)
- **Arquivo:** `assets/jigs/jig-5.png` · **Final:** recortado, largura ~450 px
```text
Image 1 shows the style. Image 2 shows the colors.
Draw a lure in the style of image 1 with the colors of image 2.
Shape: a topwater pencil lure: long, round body, slightly fat head.
Same size of hook and feather as image 1.
Side view, facing right. Transparent background. No text. 1536x1024.
```

### F6 · Nova: pesada de fundo  `[ ]`
- **Anexar:** `assets/jigs/jig-1.png` (F1 aprovado, estilo) + `assets/jigs/jig-6.png` (cor atual)
- **Arquivo:** `assets/jigs/jig-6.png` · **Final:** recortado, largura ~450 px
```text
Image 1 shows the style. Image 2 shows the colors.
Draw a lure in the style of image 1 with the colors of image 2.
Shape: short, fat and heavy in the middle, for slow vertical jigging.
Same size of hook and feather as image 1.
Side view, facing right. Transparent background. No text. 1536x1024.
```

## Fora da fila
- **Sardinha:** `assets/peixes/sardinha.png` já está no estilo e com fundo transparente. Sem pedido novo, a menos que precise de poses ou cardume.
- **Cenários acima d'água** (`costao-*`, `praia-arrebentacao`): já seguem o estilo; nada a refazer.
- **Legados:** `peixe-1..4.png` e `jigs-sheet.png` não são referência para nada.
