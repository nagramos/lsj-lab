# Tabela de equilíbrio

Gerada por `node tools/sim-balance.mjs` (sem navegador). Um robô joga: arremessa, deixa afundar até uma profundidade sorteada, trabalha a isca no ritmo (acerta o verde em 70% das tentativas), fisga com reação humana de 0,5–1,1 s (medida em vídeo real: ~1 s) e briga mantendo a tensão no meio. **É referência relativa para ajustar números, não substitui o teste no celular.**

Opções: `--casts N --seed N --scenario costao|praia --leader --hit 0.7 --react-min 0.5 --react-max 1.1 --ai <fish-ai.js antigo>` (a última simula uma versão anterior para comparar).

## Antes do Pacote 3 (PR #10), 200 arremessos por isca

Ataque = o peixe entrou em `strike`. Fisgada/ataque = quanto dos ataques viraram briga. Capturas/min inclui só briga vencida.

| Isca | min | ataques | ataques/min | fisgadas | fisgada/ataque | capturas | capt./min | enroscos | cortes |
|---|---|---|---|---|---|---|---|---|---|
| jig-1 | 79.8 | 351 | 4.4 | 174 | 50% | 171 | 2.1 | 0 | 3 |
| jig-2 | 76.7 | 396 | 5.2 | 182 | 46% | 180 | 2.3 | 0 | 2 |
| jig-3 | 86.0 | 361 | 4.2 | 180 | 50% | 177 | 2.1 | 0 | 3 |
| jig-4 | 82.9 | 362 | 4.4 | 180 | 50% | 173 | 2.1 | 0 | 7 |
| jig-5 | 82.5 | 403 | 4.9 | 188 | 47% | 181 | 2.2 | 0 | 7 |

### Por espécie (soma das 5 iscas)

| Espécie | investigou | ataques | fisgadas | fisgada/ataque | capturas | escapes |
|---|---|---|---|---|---|---|
| xareu | 1184 | 1174 | 570 | 49% | 570 | 0 |
| robalo_flecha | 272 | 271 | 183 | 68% | 183 | 0 |
| sororoca | 511 | 305 | 57 | 19% | 35 | 22 |
| olho_de_boi | 123 | 123 | 94 | 76% | 94 | 0 |

### Por isca × espécie (ataques / fisgadas)

| Isca | xareu | robalo_flecha | sororoca | olho_de_boi |
|---|---|---|---|---|
| jig-1 | 242 / 118 | 57 / 39 | 36 / 5 | 16 / 12 |
| jig-2 | 206 / 94 | 64 / 46 | 92 / 16 | 34 / 26 |
| jig-3 | 261 / 131 | 55 / 32 | 26 / 5 | 19 / 12 |
| jig-4 | 201 / 98 | 52 / 35 | 72 / 15 | 37 / 32 |
| jig-5 | 264 / 129 | 43 / 31 | 79 / 16 | 17 / 12 |

## Depois do Pacote 3 (janelas de mordida calibradas, ritmo por isca), 200 arremessos por isca

Ataque = o peixe entrou em `strike`. Fisgada/ataque = quanto dos ataques viraram briga. Capturas/min inclui só briga vencida.

| Isca | min | ataques | ataques/min | fisgadas | fisgada/ataque | capturas | capt./min | enroscos | cortes |
|---|---|---|---|---|---|---|---|---|---|
| jig-1 | 95.2 | 264 | 2.8 | 210 | 80% | 173 | 1.8 | 0 | 10 |
| jig-2 | 92.9 | 243 | 2.6 | 206 | 85% | 182 | 2.0 | 0 | 5 |
| jig-3 | 93.7 | 282 | 3.0 | 213 | 76% | 176 | 1.9 | 0 | 14 |
| jig-4 | 95.6 | 257 | 2.7 | 212 | 82% | 182 | 1.9 | 0 | 6 |
| jig-5 | 103.4 | 276 | 2.7 | 208 | 75% | 183 | 1.8 | 0 | 8 |

### Por espécie (soma das 5 iscas)

| Espécie | investigou | ataques | fisgadas | fisgada/ataque | capturas | escapes |
|---|---|---|---|---|---|---|
| xareu | 516 | 509 | 392 | 77% | 358 | 34 |
| robalo_flecha | 249 | 239 | 203 | 85% | 171 | 32 |
| sororoca | 229 | 224 | 130 | 58% | 77 | 53 |
| olho_de_boi | 361 | 350 | 324 | 93% | 290 | 34 |

### Por isca × espécie (ataques / fisgadas)

| Isca | xareu | robalo_flecha | sororoca | olho_de_boi |
|---|---|---|---|---|
| jig-1 | 112 / 85 | 43 / 34 | 40 / 28 | 69 / 63 |
| jig-2 | 76 / 63 | 57 / 49 | 25 / 11 | 85 / 83 |
| jig-3 | 113 / 89 | 53 / 44 | 66 / 36 | 50 / 44 |
| jig-4 | 92 / 72 | 46 / 44 | 37 / 24 | 82 / 72 |
| jig-5 | 116 / 83 | 40 / 32 | 56 / 31 | 64 / 62 |

## Depois do Pacote 4 (robalo-flecha mais presente, menos xaréu perto do jig), 200 arremessos por isca

Mudanças em `src/fish-ai.js`: xaréu `sense` 360→320 (menos xaréus chegam ao jig de longe); robalo-flecha `sense` 250→260, `speed` 40→50, zona 0,45–0,9→0,4–0,92 e `home` 0,55–0,75→0,5–0,8 (passa mais tempo onde o jig cai). Ataques por 1000 arremessos: xaréu 509→386, robalo 239→346. Tentativas descartadas: xaréu 2 no mapa (237 ataques, escasso demais) e robalo `sense` 340 (566, passou a dominar).

Ataque = o peixe entrou em `strike`. Fisgada/ataque = quanto dos ataques viraram briga. Capturas/min inclui só briga vencida.

| Isca | min | ataques | ataques/min | fisgadas | fisgada/ataque | capturas | capt./min | enroscos | cortes |
|---|---|---|---|---|---|---|---|---|---|
| jig-1 | 96.6 | 268 | 2.8 | 212 | 79% | 178 | 1.8 | 0 | 8 |
| jig-2 | 88.0 | 247 | 2.8 | 196 | 79% | 177 | 2.0 | 0 | 7 |
| jig-3 | 90.4 | 284 | 3.1 | 205 | 72% | 181 | 2.0 | 0 | 11 |
| jig-4 | 95.6 | 258 | 2.7 | 206 | 80% | 178 | 1.9 | 0 | 7 |
| jig-5 | 101.7 | 268 | 2.6 | 213 | 79% | 187 | 1.8 | 0 | 6 |

### Por espécie (soma das 5 iscas)

| Espécie | investigou | ataques | fisgadas | fisgada/ataque | capturas | escapes |
|---|---|---|---|---|---|---|
| xareu | 390 | 386 | 294 | 76% | 267 | 27 |
| robalo_flecha | 350 | 346 | 294 | 85% | 270 | 24 |
| sororoca | 246 | 239 | 126 | 53% | 77 | 49 |
| olho_de_boi | 358 | 354 | 318 | 90% | 287 | 31 |

### Por isca × espécie (ataques / fisgadas)

| Isca | xareu | robalo_flecha | sororoca | olho_de_boi |
|---|---|---|---|---|
| jig-1 | 69 / 53 | 78 / 66 | 42 / 23 | 79 / 70 |
| jig-2 | 78 / 58 | 64 / 54 | 21 / 12 | 84 / 72 |
| jig-3 | 74 / 52 | 81 / 69 | 86 / 43 | 43 / 41 |
| jig-4 | 76 / 62 | 48 / 41 | 44 / 21 | 90 / 82 |
| jig-5 | 89 / 69 | 75 / 64 | 46 / 27 | 58 / 53 |

## Depois do Pacote 5 (peixes vivos: traços individuais, desconfiança, patrulha orgânica, fuga em arco, bote por espécie), 200 arremessos por isca

Mudanças em `src/fish-ai.js`: traços individuais (`speedFactor`, `boldness`, `patience`), `wariness`, patrulha com serpenteio/pausas, fuga em arco e bote por espécie (emboscada por baixo: robalo-flecha e olho-de-boi; perseguição lateral: xaréu e sororoca). Ajustes de equilíbrio medidos no simulador:
- Ousadia só decide quem investiga e a paciência só alonga a investigação: sem isso a sororoca caía ~25% (ataques 239→~180).
- Sororoca com `wary` 0,25 (erra muito por janela curta; não deve ficar arisca por isso).
- `sense`: xaréu 320→300, robalo-flecha 260→268 (a patrulha nova e a emboscada deslocaram os dois).

Ataques por 1000 arremessos, média de 3 seeds (7, 11, 12), contra o Pacote 4 (seed 7): xaréu 408 (386), robalo-flecha 331 (346), sororoca 246 (239), olho-de-boi 314 (354). Todos dentro de ±15%.

Tabelas completas do seed 7:

| Isca | min | ataques | ataques/min | fisgadas | fisgada/ataque | capturas | capt./min | enroscos | cortes |
|---|---|---|---|---|---|---|---|---|---|
| jig-1 | 92.7 | 255 | 2.8 | 197 | 77% | 171 | 1.8 | 0 | 9 |
| jig-2 | 85.7 | 237 | 2.8 | 174 | 73% | 159 | 1.9 | 0 | 6 |
| jig-3 | 93.0 | 269 | 2.9 | 211 | 78% | 179 | 1.9 | 0 | 11 |
| jig-4 | 94.0 | 260 | 2.8 | 204 | 78% | 175 | 1.9 | 0 | 9 |
| jig-5 | 101.3 | 275 | 2.7 | 204 | 74% | 174 | 1.7 | 0 | 11 |

### Por espécie (soma das 5 iscas)

| Espécie | investigou | ataques | fisgadas | fisgada/ataque | capturas | escapes |
|---|---|---|---|---|---|---|
| xareu | 407 | 395 | 274 | 69% | 249 | 25 |
| robalo_flecha | 382 | 356 | 306 | 86% | 277 | 29 |
| sororoca | 237 | 223 | 117 | 52% | 67 | 50 |
| olho_de_boi | 354 | 322 | 293 | 91% | 265 | 28 |

### Por isca × espécie (ataques / fisgadas)

| Isca | xareu | robalo_flecha | sororoca | olho_de_boi |
|---|---|---|---|---|
| jig-1 | 88 / 58 | 60 / 51 | 43 / 27 | 64 / 61 |
| jig-2 | 63 / 37 | 65 / 59 | 34 / 14 | 75 / 64 |
| jig-3 | 80 / 63 | 78 / 68 | 65 / 36 | 46 / 44 |
| jig-4 | 77 / 58 | 71 / 58 | 38 / 22 | 74 / 66 |
| jig-5 | 87 / 58 | 82 / 70 | 43 / 18 | 63 / 58 |

## Pacote 7: Short Jig × Slow Jig (2 modelos de isca, 6 cores cada), 200 arremessos por modelo

Mudanças: os 5 perfis antigos viraram 2 modelos em `src/jigs.js` (Short Jig herdou o Compact Bullet; Slow Jig = Zeake S-Bit 30 g, base no antigo Slow Flutter + recolhimento "hira-hira"). A atração passa a ser fase × `lure[fase]` × `species[espécie]` × cor na luz × ritmo. Em `fish-ai.js`, a preferência da espécie pelo modelo (`species`) também multiplica o `sense`: a isca do agrado é notada de mais longe. Sem isso os multiplicadores quase não mudavam nada (a chance de ataque satura com o tempo de exposição, e o Slow Jig fica mais tempo na meia-água do xaréu).

O simulador roda o modelo sem cor (cor neutra = 1); a cor só soma ±20% conforme a luz (tabela em `src/jigs.js`). Hoje os dois cenários são golden hour.

Média de 3 seeds (7, 11, 12), ataques por 200 arremessos:

| Modelo | xaréu | robalo-flecha | sororoca | olho-de-boi | ataques/min |
|---|---|---|---|---|---|
| Short Jig | **87** | 68 | **54** | 42 | 2,9 |
| Slow Jig | 48 | **89** | 34 | **65** | 2,5 |

Nicho: Short Jig ≈ 1,8× mais xaréu e 1,6× mais sororoca; Slow Jig ≈ 1,3× mais robalo-flecha e 1,5× mais olho-de-boi. Por 1000 arremessos (soma dos modelos), contra o Pacote 5: xaréu 337 (408), robalo-flecha 392 (331), sororoca 220 (246), olho-de-boi 267 (314). O total depende de qual isca o jogador usa, então vale olhar o nicho, não a soma.

Tabelas completas do seed 7:

Ataque = o peixe entrou em `strike`. Fisgada/ataque = quanto dos ataques viraram briga. Capturas/min inclui só briga vencida.

| Isca | min | ataques | ataques/min | fisgadas | fisgada/ataque | capturas | capt./min | enroscos | cortes |
|---|---|---|---|---|---|---|---|---|---|
| short | 87.9 | 249 | 2.8 | 196 | 79% | 175 | 2.0 | 0 | 6 |
| slow | 94.6 | 232 | 2.5 | 173 | 75% | 156 | 1.6 | 0 | 4 |

### Por espécie (soma dos modelos)

| Espécie | investigou | ataques | fisgadas | fisgada/ataque | capturas | escapes |
|---|---|---|---|---|---|---|
| xareu | 144 | 140 | 109 | 78% | 101 | 8 |
| robalo_flecha | 180 | 165 | 133 | 81% | 122 | 11 |
| sororoca | 94 | 74 | 35 | 47% | 23 | 12 |
| olho_de_boi | 110 | 102 | 92 | 90% | 85 | 7 |

### Por isca × espécie (ataques / fisgadas)

| Isca | xareu | robalo_flecha | sororoca | olho_de_boi |
|---|---|---|---|---|
| short | 91 / 77 | 74 / 62 | 46 / 23 | 38 / 34 |
| slow | 49 / 32 | 91 / 71 | 28 / 12 | 64 / 58 |

Pendência no celular: a queda do Slow Jig (~15 s até o fundo) é longa demais para o ritmo do jogo? O recolhimento ondulando aparece bem? O Short Jig ainda é gostoso de trabalhar?

## Leitura

- Fisgada/ataque (reação ~0,5–1,1 s): sororoca ~53%, xaréu ~76%, robalo ~85%, olho-de-boi ~90%.
- Ataques por 1000 arremessos: xaréu 386, robalo 346, olho-de-boi 354, sororoca 239. A ordem agora é xaréu ≈ robalo ≈ olho-de-boi > sororoca; o xaréu deixou de dominar.
- Pendência de teste no celular: conferir se o robalo aparece com a frequência desejada na queda e se o grupo de xaréus ainda incomoda.
- Depois do Pacote 5: a ordem é xaréu (408) > robalo (331) ≈ olho-de-boi (314) > sororoca (246). Pendência no celular: os peixes parecem vivos sem ficar lentos? O robalo aparece na queda? Alguma fuga voa para fora da tela?

## Pacote 7: A6 cardume + rasante (08/12)
Rasante de predador nos cardumes (raro: cada predador a ~40 s quando perto de cardume, recarga 18–30 s) e boids nas sardinhas. Ataques por espécie, soma dos 2 modelos, 200 arremessos por modelo:

| Espécie | antes (seed 7) | depois (seed 7) | antes (seeds 7+11+23) | depois (7+11+23, 1ª versão do rasante) |
|---|---|---|---|---|
| xareu | 147 | 142 (−3%) | 466 | 460 |
| robalo_flecha | 164 | 151 (−8%) | 464 | 484 |
| sororoca | 84 | 87 (+4%) | 222 | 218 |
| olho_de_boi | 117 | 127 (+9%) | 354 | 351 |

Dentro de ±15%. A variação entre seeds (sororoca 58–84 com o mesmo código) é maior que o efeito do rasante. A7 (animação) não mexe na simulação.

## Pacote 8: luz do cenário (08/12)
Cada expedição sorteia a luz de cada ponto; a cor da isca multiplica a atração conforme a luz (0,85–1,2, tabela em `src/jigs.js`). O glow é só visual. Simulação com as 6 iscas da Caixa (`node tools/sim-balance.mjs --light <luz>`), costão, 200 arremessos por isca (1200 por linha). Ataques por espécie:

| Luz | xaréu | robalo-flecha | sororoca | olho-de-boi | seed |
|---|---|---|---|---|---|
| sol | 440 | 476 | 260 | 328 | 7 |
| golden | 414 | 442 | 257 | 379 | 7 |
| nublado | 428 | 470 | 244 | 333 | 7 |
| noite | 502 | 437 | 257 | 327 | 7 |
| golden | 407 | 563 | 206 | 344 | 11 |
| noite | 442 | 485 | 246 | 356 | 11 |

Referência (modelos com cor neutra, seed 7, ×3 para 1200 arremessos): xaréu 426, robalo 453, sororoca 261, olho-de-boi 381. Sol, golden e nublado ficam dentro de ±15% por espécie. Noite contra golden, média dos seeds 7 e 11: xaréu +15%, robalo −8%, sororoca +9%, olho-de-boi −6%. O xaréu sobe à noite porque duas das três cores glow da Caixa (Zebra glow holográfica no Short Jig e Verde zebra no Slow Jig) ganham 1,1–1,2 no escuro e as pratas/holográficas caem: é o efeito pedido da cor, na borda da tolerância. Se no celular a noite parecer "fácil demais", baixar a Verde zebra de 1,2 para 1,15.

Leitura por isca (seed 7): a mesma cor com o mesmo multiplicador dá números iguais (ex.: Zebra glow 1,05 no sol, golden e nublado), e a diferença entre cores na mesma luz é do tamanho da variação entre seeds. A luz pesa mais na escolha da cor do que no total de peixes.

## Pacote 9: briga natural e robalo no Short Jig (08/12)
Mudanças que mexem na simulação: robalo no Short Jig 0,85 → 0,95; briga com `FIGHT_MOVE` (corrida 30% mais lenta, inércia, troca de lado); balanço maior do Slow Jig. Céu por luz, roll, noite mais clara e HUD são só visuais.

Sem luz (2 modelos, 200 arremessos cada), ataques por espécie, média dos seeds 7, 11 e 12: antes xaréu 139, robalo 166, sororoca 79, olho-de-boi 122; depois 132 (−5%), 158 (−5%), 76 (−5%), 129 (+5%). Robalo com o Short Jig (seed 7): 62 → 73.

Por luz (6 iscas da Caixa, 1200 arremessos, seed 7), ataques, com o Pacote 8 entre parênteses:

| Luz | xaréu | robalo-flecha | sororoca | olho-de-boi |
|---|---|---|---|---|
| sol | 424 (440) | 462 (476) | 217 (260) | 401 (328) |
| golden | 413 (414) | 454 (442) | 241 (257) | 387 (379) |
| nublado | 443 (428) | 445 (470) | 216 (244) | 419 (333) |
| noite | 413 (502) | 496 (437) | 219 (257) | 368 (327) |

Golden fica dentro de ±15% em tudo. Nas outras luzes a sororoca cai até −17% e o olho-de-boi sobe até +26% num seed só; a média das quatro luzes dá sororoca −12% e olho-de-boi +15% (borda). Como a troca da briga muda a sequência de sorteios, parte disso é ruído de seed (já vimos sororoca 58–84 com o mesmo código). Se no celular o olho-de-boi parecer frequente demais, baixar `species.olho_de_boi` do Slow Jig de 1,6 para 1,45.

---

## Pós-Blade Jig + Polimento (09/12 — 3 modelos: Short × Slow × Blade)

Simulação com `node tools/sim-balance.mjs` (200 arremessos por modelo, seed 7, costão, sem líder, ritmo 70%), após adicionar `RETRIEVE: 0.45` ao `robalo_flecha` ([src/fish-ai.js](file:///home/antigravity/nagramos/lsj-lab/src/fish-ai.js)):

| Isca | min | ataques | ataques/min | fisgadas | fisgada/ataque | capturas | capt./min | cortes |
|---|---|---|---|---|---|---|---|---|
| short | 77.6 | 255 | 3.3 | 181 | 71% | 143 | 1.8 | 19 |
| slow | 89.2 | 265 | 3.0 | 193 | 73% | 155 | 1.7 | 21 |
| blade | 85.7 | 264 | 3.1 | 209 | 79% | 174 | 2.0 | 13 |

### Por isca × espécie (ataques / fisgadas)

| Isca | xareu | robalo_flecha | sororoca | olho_de_boi |
|---|---|---|---|---|
| short | 74 / 49 | 84 / 69 | 82 / 49 | 15 / 14 |
| slow | 36 / 22 | 79 / 62 | 100 / 63 | 50 / 46 |
| blade | 59 / 42 | 106 / 97 | 62 / 38 | 37 / 32 |

---

## Pacote 10: fluidez fora da briga e 3 seeds por luz (09/12)

Mudanças em `src/fish-ai.js` e `src/fish-anim.js`: suavização da investigação, fuga, rasante e bote (sem alterar multiplicadores de `src/jigs.js`, que já traziam o ajuste `sororoca` 1.5→1.9 / 0.65→0.95 e `olho_de_boi` 0.7→0.55 / 1.6→1.25).

### 3 modelos sem `--light` (seed 7, 200 arremessos por modelo, vs Pós-Blade Jig)

| Isca | min | ataques | ataques/min | fisgadas | fisgada/ataque | capturas | capt./min | cortes |
|---|---|---|---|---|---|---|---|---|
| short | 81.9 | 259 | 3.2 | 190 | 73% | 159 | 1.9 | 15 |
| slow | 91.5 | 258 | 2.8 | 199 | 77% | 168 | 1.8 | 19 |
| blade | 83.7 | 269 | 3.2 | 201 | 75% | 164 | 2.0 | 12 |

Por espécie (soma dos 3 modelos, seed 7): `xareu` 164 (169, −3%), `robalo_flecha` 270 (269, +0.4%), `sororoca` 235 (244, −3.7%), `olho_de_boi` 117 (102, +14.7%). Tudo dentro de ±15%.

### Por luz — média de 3 seeds (7, 11, 12), 6 iscas da Caixa (1200 arremessos/seed)

| Luz | xaréu | robalo-flecha | sororoca | olho-de-boi |
|---|---|---|---|---|
| sol | 425 | 422 | 532 | 217 |
| golden | 335 | 526 | 449 | 244 |
| nublado | 300 | 527 | 429 | 243 |
| noite | 297 | 493 | 354 | 290 |

Olho-de-boi (217–290) e sororoca (354–532) equilibrados e respondendo ao clima conforme esperado (`sol`: xaréu e sororoca no topo; `nublado`/`noite`: robalo-flecha e olho-de-boi sobem).

---

## Pacote 11: curva em U na briga (09/12)

Mudança em `src/fish-ai.js`: `smoothSide` + arco em U (`sideRate: 2.4`, `uTurnArc: 0.85`) ao trocar `runSide` na briga. `src/fish-anim.js`, `src/main.js` e `docs/PROMPTS_ARTE.md` não alteram a simulação.

### 3 modelos sem `--light` (seed 7, 200 arremessos por modelo)

| Isca | min | ataques | ataques/min | fisgadas | fisgada/ataque | capturas | capt./min | cortes |
|---|---|---|---|---|---|---|---|---|
| short | 79.3 | 263 | 3.3 | 186 | 71% | 151 | 1.9 | 19 |
| slow | 94.6 | 263 | 2.8 | 206 | 78% | 164 | 1.7 | 18 |
| blade | 86.3 | 275 | 3.2 | 197 | 72% | 168 | 1.9 | 11 |

Por espécie (soma dos 3 modelos, seed 7): `xareu` 195, `robalo_flecha` 264, `sororoca` 225, `olho_de_boi` 117.

### Por luz — `--light` (seed 7, 6 iscas da Caixa, 1200 arremessos/luz)

| Luz | xaréu | robalo-flecha | sororoca | olho-de-boi |
|---|---|---|---|---|
| sol | 426 | 419 | 542 | 237 |
| golden | 355 | 524 | 444 | 255 |
| nublado | 316 | 478 | 430 | 260 |
| noite | 344 | 483 | 353 | 285 |

Soma das 4 luzes vs Pacote 10: `xareu` +6,2%, `robalo_flecha` −3,3%, `sororoca` +0,3%, `olho_de_boi` +4,3% (tudo dentro de ±15%).


## Janela de fisgada e início da briga (09/12, branch fix/janela-strike)

Objetivo: tempo real de reação humana no celular. `src/fish-ai.js`:

- `SPECIES.*.window` (base): xaréu 0,95→1,5; robalo 1,0→1,6; sororoca 0,85→1,45; olho-de-boi 1,05→1,65.
- `STRIKE_WINDOW = { min: 1.1, max: 1.8, modExp: 0.5 }`: paciência × desconfiança × clima × líder entram com o desvio pela metade (raiz) e a janela fica presa em 1,1–1,8 s. Pior caso antes 0,46 s (sororoca, noite, arisca, líder); agora 1,10 s.
- `FIGHT.breakGrace` 0,35→0,65 s; `FIGHT.startTension` 0,45→0,40.
- `HOOK_SETTLE = { time: 1.2, riseK: 0.4 }`: nos primeiros 1,2 s após `_hook` a subida da tensão começa a 40% e cresce até 100%, sem headshake. A corrida inicial continua.
- Recolhendo direto com o peixe correndo (peso máximo): rompe em 1,90–2,28 s (antes 1,15–1,50 s).

Sim (200 arremessos, seed 7): reação 0,5–1,1 s → fisgada/ataque ~100% (antes 71–78%), capturas/min 1,9–2,1 (antes 1,7–1,9). Reação 0,7–1,5 s → 95–98% (antes 16–40%). O desafio passa a ficar na briga (escapes da sororoca sobem).

## Virada contínua (26/12)

Mudança em `src/fish-ai.js`: tempo de virada por espécie/peso e posição da boca durante a virada. Ataques somados em 9 seeds (1 a 7, 11 e 12), 200 arremessos por modelo, sem `--light`, contra a `main` em 6051d7a:

| | xaréu | robalo-flecha | sororoca | olho-de-boi |
|---|---|---|---|---|
| antes | 1320 | 2292 | 1438 | 769 |
| depois | 1268 | 2245 | 1445 | 814 |
| diferença | −3,9% | −2,1% | +0,5% | +5,9% |

## Nado em curva (26/12)
200 arremessos por isca, 9 seeds (1 a 7, 11 e 12), costão, sem líder. Ataques somados, comparados com a `main` anterior (cdbe8a2).

| Espécie | antes | depois | diferença |
|---|---|---|---|
| xareu | 1268 | 1183 | −6,7% |
| robalo_flecha | 2245 | 2269 | +1,1% |
| sororoca | 1445 | 1508 | +4,4% |
| olho_de_boi | 814 | 808 | −0,7% |

Sem o ajuste de alcance e gatilhos, o olho-de-boi subia 12% e o robalo caía 7%.

## Comportamento por espécie, parte 1 (27/12)
Mesmo método (200 arremessos por isca, 9 seeds), comparado com a `main` anterior (dfd2106).

| Espécie | ataques antes | depois | diferença | capturas |
|---|---|---|---|---|
| xareu | 1183 | 1199 | +1,4% | +0,5% |
| robalo_flecha | 2269 | 2298 | +1,3% | +1,0% |
| sororoca | 1508 | 1423 | −5,6% | −10,9% |
| olho_de_boi | 808 | 833 | +3,1% | −0,5% |

Sem `STYLE.notice` e o alcance maior do robalo (312), a sororoca subia 31% e o robalo caía 26%.

## Comportamento por espécie, parte 2: a briga (27/12)
Mesmo método (200 arremessos por isca, 9 seeds), comparado com a `main` anterior (46a7568).

| Espécie | ataques antes | depois | diferença | capturas |
|---|---|---|---|---|
| xareu | 1199 | 1150 | −4,1% | −2,0% |
| robalo_flecha | 2298 | 2355 | +2,5% | +2,4% |
| sororoca | 1423 | 1398 | −1,8% | −2,5% |
| olho_de_boi | 833 | 825 | −1,0% | +2,1% |

O alcance (`sense`) foi refeito: xaréu 318, robalo 288, olho-de-boi 324.
