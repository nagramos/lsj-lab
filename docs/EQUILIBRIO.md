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

## Leitura

- Fisgada/ataque (reação ~0,5–1,1 s): sororoca ~58%, xaréu ~77%, robalo ~85%, olho-de-boi ~93%. Antes do Pacote 3 a sororoca ficava em 20% e, com reação de ~1 s, em 0%.
- Pendências: xaréu domina os ataques e o robalo-flecha ataca pouco (ver docs/BACKLOG.md).
