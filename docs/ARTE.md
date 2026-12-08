# ARTE.md — Bíblia de estilo do LSJ Lab

> Decidido em 08/12/2026 (Nik): **Naturalista pintado**. Vale para tudo que for produzido daqui em diante.
> "Tinta & Glow" (sumi-e) **deixa de ser o estilo das imagens**. O "glow" continua só como efeito do motor (brilho do jig na água, flash da fisgada), nunca pintado na imagem.
> Itens marcados com *(suposição)* ainda não foram testados no celular.

## 1. Estilo em uma frase por elemento

| Elemento | Estilo | Referência no repo |
|---|---|---|
| Peixes | Ilustração científica naturalista: guache/aquarela, escamas finas, brilho iridescente, **sem contorno preto** | `assets/peixes/sororoca.png`, `xareu.png` |
| Poses | Mesmo peixe, mesma luz, só o corpo muda | `assets/peixes/sororoca_*.png` |
| Jigs | Render pintado de produto: metal brilhante, holográfico, argola, assist hook vermelho, pena rosa | `assets/jigs/jig-1.png` |
| Cenário acima d'água | Pintura clara, céu azul com nuvens, mar turquesa (estilo da tela v1) | `assets/cenarios/costao-rochoso.png` |
| Fundo do mar | Mesma pintura, mais escura e menos saturada que os peixes, para não competir com eles | `costao-rochoso.png` (paleta) |
| UI (molduras, ícones, letras) | Pintado limpo, cantos arredondados, cores da tela v1; letras grossas pintadas a pincel, sem caligrafia sumi-e *(suposição)* | `docs/design/telas-v1.png` |

## 2. Regras comuns

- **Vista:** lateral. Peixes **virados para a direita**; iscas com a **cabeça à esquerda** (como as atuais).
- **Luz:** de cima, levemente da esquerda. Barriga clara, dorso escuro.
- **Contorno:** nenhum nos peixes e jigs; UI pode ter contorno pintado de 2–4 px.
- **Fundo:** sempre **transparente** (PNG com alfa). Sem água, sombra, chão, texto ou moldura atrás.
- **Sem texto** dentro das imagens, exceto as letras de pincel.
- **Uma imagem por pedido** (o ChatGPT erra mais em planilhas). Planilha só quando a fila disser.

## 3. Paleta

| Uso | Cores |
|---|---|
| UI base (da tela v1) | creme `#fff1cd`, tinta `#074456`, teal `#067a83`, fundo `#073b50` |
| Ação / perigo | vermelhão `#ef593f`, perigo `#e74935` |
| Alerta / ouro | `#efb72d`, ouro `#ffd75e` |
| Captura / ok | verde `#259957` |
| Brilho (só no motor) | `#6dffe0` |
| Molduras | dica `#06384a`, ação `#e84335`, perda `#7a1a22`, captura `#187846` |
| Fundo do mar | navy `#041a2e` → teal `#073b50`, pedra cinza-azulada, areia âmbar apagada |

## 4. Tamanhos

**Arquivo fonte** (o que entra no repo; o jogo reduz):

| Tipo | Tela pedida ao ChatGPT | Depois do recorte |
|---|---|---|
| Peixe base | 1536×1024 | recortado no contorno, largura ~880 px |
| Pose de peixe | 1536×1024 | quadro de 1024×512 com o peixe centrado (as poses alinham entre si) |
| Jig | 1536×1024 | recortado, largura ~450 px |
| Moldura 9-slice | 1536×1024 | largura 512 em escala uniforme (altura ~134), canto cabe no slice de 24 px |
| Ícone | 1024×1024 | reduzido para 128×128 |
| Letra de pincel | 1536×1024 | recortada, altura ~200 px |
| Fundo do mar | 1536×1024 | faixa de 1536×512, emendável na horizontal |
| Prop do fundo | 1536×1024 (planilha) | recortado em arquivos |

O ChatGPT só gera 1024×1024, 1536×1024 ou 1024×1536. Por isso o pedido usa esses tamanhos e o recorte para o tamanho final fica com o Claude.

**Escala no jogo** (proposta da tela v1, ~1 px ≈ 0,25 cm; confirmar no Pacote 6):
sardinha 70 px · robalo-flecha 170 · sororoca 180 · xaréu 230 · olho-de-boi 280 · jig 40.

## 5. Nomes e pastas

- Minúsculas, sem acento, `_` entre espécie e pose, `-` no resto.
- `assets/peixes/<especie>.png` e `assets/peixes/<especie>_<pose>.png`
  - espécies: `sardinha`, `sororoca`, `robalo_flecha`, `xareu`, `olho_de_boi`
  - poses: `strike`, `jump`, `shake`, `tired`, `catch`
- `assets/jigs/jig-1.png` … `jig-6.png`: Isca 1 nas 6 cores (nomes atuais). `assets/jigs/isca2-1.png` … `isca2-6.png`: Isca 2 em 6 cores próprias (nomes em `src/jigs.js`). Próximas iscas: `iscaN-<cor>.png`.
- `assets/cenarios/leito-costao.png`, `leito-praia.png`, `prop-<nome>.png`
- `assets/ui/frame-hint.png|frame-action.png|frame-loss.png|frame-catch.png`, `icon-<nome>.png`, `word-<palavra>.png`
- Arquivos legados: `peixe-1..4.png` (fundo magenta, duplicatas) e `jigs-sheet.png` (fundo branco) ficam até a integração confirmar que não são usados.

## 6. Quem faz o quê

| Quem | Faz | Não faz |
|---|---|---|
| **Claude** | Escreve **todos** os prompts (em inglês, curtos, "cole e envie"); mantém `docs/arte/FILA.md`; valida, recorta e integra os PNGs (papel de Antigravity) | Não gera imagem |
| **ChatGPT** | Só gera a imagem do prompt, com as referências anexadas | Não decide estilo, nome nem tamanho |
| **Nik** | Cola o prompt, anexa as referências indicadas, baixa o PNG e devolve | Não edita prompt nem imagem |

Limite real: o ChatGPT **não é acionado daqui**. A produção é "quase automática": a fila diz exatamente o que colar e anexar, e o `tools/check-assets.mjs` diz o que refazer.

## 7. Formato padrão de prompt

Sempre: referências anexadas primeiro, depois o pedido em frases curtas. Exemplo:

> Image 1 is the fish. Image 2 is the pose. Draw the fish from image 1 in the pose of image 2. Keep the same art style, colors and light. Side view, facing right. Transparent background. No water, no text. 1536x1024.

**Anexe as referências em todo pedido**, não só no primeiro: o ChatGPT esquece o estilo entre conversas e deriva dentro da mesma. Se vier fundo branco ou xadrez, não precisa pedir de novo: o script de checagem detecta e o Claude remove.

A fila de produção está em `docs/arte/FILA.md`.

## 8. Checagem e preparo (Claude)

- `node tools/check-assets.mjs` confere todos os PNGs de `assets/` (nome, tamanho, alfa, fundo opaco, xadrez falso, halo claro, desenho cortado na borda) e diz o que refazer.
- `node tools/check-assets.mjs --fix <bruto.png> <ID>` pega o PNG do ChatGPT, remove fundo branco/xadrez/magenta, recorta, redimensiona para o tamanho do item da fila e grava no destino. No B3, corta a planilha em `prop-1.png`, `prop-2.png`...
- Sem dependências (Node puro) e local: nenhuma imagem sai do computador.
