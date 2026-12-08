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

## Leitura

- Fisgada/ataque (reação ~0,5–1,1 s): sororoca ~53%, xaréu ~76%, robalo ~85%, olho-de-boi ~90%.
- Ataques por 1000 arremessos: xaréu 386, robalo 346, olho-de-boi 354, sororoca 239. A ordem agora é xaréu ≈ robalo ≈ olho-de-boi > sororoca; o xaréu deixou de dominar.
- Pendência de teste no celular: conferir se o robalo aparece com a frequência desejada na queda e se o grupo de xaréus ainda incomoda.
- Depois do Pacote 5: a ordem é xaréu (408) > robalo (331) ≈ olho-de-boi (314) > sororoca (246). Pendência no celular: os peixes parecem vivos sem ficar lentos? O robalo aparece na queda? Alguma fuga voa para fora da tela?
