# Tabela de equilíbrio

Gerada por `node tools/sim-balance.mjs` (sem navegador). Um robô joga: arremessa, deixa afundar até uma profundidade sorteada, trabalha a isca no ritmo (acerta o verde em 70% das tentativas), fisga com reação humana de 0,3–0,9 s e briga mantendo a tensão no meio. **É referência relativa para ajustar números, não substitui o teste no celular.**

Opções: `--casts N --seed N --scenario costao|praia --leader --hit 0.7 --react-min 0.3 --react-max 0.9 --ai <fish-ai.js antigo>` (a última simula uma versão anterior para comparar).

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

## Depois do Pacote 3, 200 arremessos por isca

Ataque = o peixe entrou em `strike`. Fisgada/ataque = quanto dos ataques viraram briga. Capturas/min inclui só briga vencida.

| Isca | min | ataques | ataques/min | fisgadas | fisgada/ataque | capturas | capt./min | enroscos | cortes |
|---|---|---|---|---|---|---|---|---|---|
| jig-1 | 86.4 | 315 | 3.6 | 191 | 61% | 153 | 1.8 | 0 | 16 |
| jig-2 | 76.7 | 282 | 3.7 | 181 | 64% | 145 | 1.9 | 0 | 21 |
| jig-3 | 92.5 | 349 | 3.8 | 203 | 58% | 164 | 1.8 | 0 | 17 |
| jig-4 | 86.0 | 332 | 3.9 | 187 | 56% | 150 | 1.7 | 0 | 15 |
| jig-5 | 93.5 | 352 | 3.8 | 193 | 55% | 160 | 1.7 | 0 | 15 |

### Por espécie (soma das 5 iscas)

| Espécie | investigou | ataques | fisgadas | fisgada/ataque | capturas | escapes |
|---|---|---|---|---|---|---|
| xareu | 767 | 757 | 371 | 49% | 339 | 32 |
| robalo_flecha | 195 | 193 | 126 | 65% | 108 | 18 |
| sororoca | 475 | 450 | 266 | 59% | 159 | 107 |
| olho_de_boi | 235 | 230 | 192 | 83% | 166 | 26 |

### Por isca × espécie (ataques / fisgadas)

| Isca | xareu | robalo_flecha | sororoca | olho_de_boi |
|---|---|---|---|---|
| jig-1 | 156 / 82 | 25 / 19 | 85 / 52 | 49 / 38 |
| jig-2 | 95 / 45 | 50 / 35 | 89 / 61 | 48 / 40 |
| jig-3 | 178 / 90 | 31 / 16 | 92 / 57 | 48 / 40 |
| jig-4 | 142 / 68 | 55 / 40 | 90 / 39 | 45 / 40 |
| jig-5 | 186 / 86 | 32 / 16 | 94 / 57 | 40 / 34 |

## Leitura

- Sororoca: fisgadas por ataque 20% → ~59% (janela 0,42 → 0,7 s); ataques da espécie caíram de ~600 para ~450 depois de reduzir o alcance de percepção (360 → 290) e o gatilho de queda (0,15), para não monopolizar a superfície.
- "Cortes" = linha cortada por dentes (sororoca com 35% de chance; 10% com líder reforçado).
- Ainda para ajustar com dados do celular: xaréu domina em ataques (~750 por 1000 arremessos); robalo-flecha ataca pouco (~190).
