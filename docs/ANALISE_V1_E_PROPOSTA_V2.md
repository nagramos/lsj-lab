# Análise v1 e Proposta v2 — LSJ Lab

> **Base auditada:** branch `main` no commit `6051d7a` (merge do PR #53 — Pacote 3C: shaders e efeitos da água), em 26/12/2026.  
> **Escopo:** diagnóstico completo da animação e do comportamento dos peixes na v1, plano de melhoria incremental em PixiJS 8 sem build (Parte 1) e proposta arquitetural para uma eventual v2 do zero (Parte 2).  
> **Convenção de evidência:** todo ponto abaixo distingue explicitamente **[VISTO]** (observado ao vivo ou em quadros), **[MEDIDO]** (extraído de script, teste ou imagem) e **[SUPOSIÇÃO]** (hipótese técnica ainda não medida no celular físico).

---

## 0. Conferência Inicial e Observação do Jogo

### Estado do repositório — **[MEDIDO]**
- `git status`: árvore limpa na `main`, sem alterações locais nem commits pendentes de push.
- Último commit na `main`: `6051d7a` (`Merge pull request #53 from nagramos/feat/water-shaders-fx`).
- `npm test`: **152/152 testes passando** (0 falhas, 0 ignorados, ~3,0 s).

### Observação ao vivo — **[VISTO]**
O jogo foi executado localmente (`http://127.0.0.1:8123/?debug`) em navegador automatizado com viewport mobile vertical (`390×844`), além da inspeção da sequência de quadros anexada (`virada-xareu-quadros.png`):
- **Patrulha e rasante:** observados cardumes de sardinhas em três faixas, sororoca, xaréu, robalo-flecha e silhuetas de vida distante. Uma sororoca executou rasante inclinando-se para cima de boca aberta em direção ao cardume.
- **Virada e pose `front`:** observada ao vivo durante a briga/fuga de um xaréu (6,5 kg) e na fisgada de uma sororoca (1,4 kg), e quadro a quadro em `virada-xareu-quadros.png` (quadros 1→5 achatando o perfil lateral, salto seco no quadro 6 para a arte frontal simétrica, congelamento nos quadros 6→17 e salto seco no quadro 18 para o perfil espelhado).
- **Arremesso, queda, ritmo, enrosco, bote, briga, fuga e captura:** observados ao vivo (incluindo enrosco no costão, janela `FISGUE!` com sororoca mergulhando sobre o jig, fuga por linha frouxa do xaréu e captura completa da sororoca com headshake).
- **Limitações da observação:** nesta sessão não ocorreu **salto fora d'água** (apenas `robalo_flecha` tem `jump: 0.55` em `src/fish-ai.js:30`) nem o estado visual **`tired`** (`stamina < 0.25`), e o sandbox do navegador não expõe `window.lsj` para leitura numérica de FPS em tempo real. Por isso, impacto de FPS em Android intermediário fica marcado como **[SUPOSIÇÃO]** onde aplicável.

---

## 1. Verificação das Pistas do Commit `6051d7a`

| Pista | Veredito | Evidência |
|---|---|---|
| **a)** Troca de textura em 1 frame + malha `14×2` | **CONFIRMADA** **[MEDIDO/VISTO]** | `animateFishView` (`src/main.js:94-116`) faz `fa.mesh.texture = tex; fa.mesh.pivot.set(w / 2, h / 2);` num único frame, sem crossfade nem histerese. `MESH_COLS = 14`, `MESH_ROWS = 2` (`src/main.js:51-52`, `8×2` na sardinha): só deforma uma linha superior e uma inferior no eixo Y. |
| **b)** Virada achata até 55%, salta para `front` por ~0,24 s e salta espelhada; `TURN_RATE = 4.5` fixo | **CONFIRMADA** **[MEDIDO/VISTO]** | `TURN_FACE_THRESHOLD = 0.55` (`src/fish-anim.js:13`), `TURN_RATE = 4.5` (`src/fish-ai.js:117`). A travessia de `+0,55` a `-0,55` leva exatamente `1,1 / 4,5 = 0,244 s` (~15 quadros a 60 FPS) preso em `front` (amplitude `0.008`, quase imóvel). Visível literalmente em `virada-xareu-quadros.png` (quadros 5→6 e 17→18). A taxa é idêntica para sardinha e olho-de-boi de 25 kg. |
| **c)** `poseFor` lê `r.turnBack`, mas `getRenderables()` nunca envia o campo | **CONFIRMADA** **[MEDIDO]** | `src/fish-anim.js:56` lê `r.turnBack`, mas `src/fish-ai.js:393-403` não inclui `turnBack` no objeto retornado. Em 5 min de simulação (seed 7), tempo total em `back` = **0,0 s** para todas as espécies. As 4 artes `*_back.png` (~824 KB no repo) são código morto. |
| **d)** Simulação de 5 min sem isca (seed 7): 16–23 trocas/min, 41–45% em < 0,3 s | **CONFIRMADA** **[MEDIDO]** | Reproduzido em Node (`seed 7`, 300 s, `IDLE`): `xareu` **19,2** trocas/min (**41,0%** < 0,3 s), `robalo_flecha` **15,7** (**41,1%**), `sororoca` **22,5** (**44,5%**), `olho_de_boi` **16,7** (**43,7%**). Quase metade das trocas acontece em < 0,3 s porque toda virada gera `swim → front` e, 0,244 s depois, `front → swim`. |
| **e)** Poses com tamanhos de corpo inconsistentes | **CONFIRMADA E AGRAVADA** **[MEDIDO]** | Medido via bounding box opaco (`alfa > 10`) após `fitPose` (`src/fish-anim.js:40-45`, que escala pela largura total do canvas `1024×512`, ignorando margens): `xareu` (`shake` 0,82× L, `jump` 0,81× L, `tired` **0,73× H**); `robalo_flecha` (`jump` **0,68× L / 1,43× H**, `tired` **0,52× H**); `sororoca` (`shake` **1,65× H**, `jump` **1,76× H**); `olho_de_boi` (`jump` **0,69× L**, `tired` **0,65× H**). Em `tired` o peixe encolhe na vertical; na `sororoca` em `shake`/`jump` o corpo explode verticalmente. |
| **f)** `artScale` cai para 25% quando existe arte da pose | **CONFIRMADA** **[MEDIDO]** | `src/fish-anim.js:157`: `this.artScale += ((hasArt ? 0.25 : 1) - this.artScale) * k`. Como todas as 4 espécies predadoras listam todas as poses em `POSE_ART`, `hasArt` é sempre `true` em `strike`, `shake`, `jump`, `tired`, `front`. A onda, o `whip` e a chicotada `KICK` caem para 25% justamente nos momentos de maior ação, "endurecendo" o peixe. |
| **g)** Posição, ângulo, lado e pose calculados separadamente | **CONFIRMADA** **[MEDIDO/VISTO]** | `_steer` (`src/fish-ai.js:513-524`) move o peixe como ponto sem restrição de curva; `_orient` (`src/fish-ai.js:533-541`) deriva `flipX`, `angle` e `face` depois; `FishAnim` (`src/fish-anim.js:151-182`) aplica uma senoide cosmética a partir de `speed` escalar, sem acoplar curvatura à taxa de giro (`dθ/dt`) nem propulsão à batida de cauda. O peixe desliza pela tela em vez de se impulsionar. |
| **h)** IA por FSM com sorteios e só 1 predador investigando | **CONFIRMADA** **[MEDIDO]** | `src/fish-ai.js:595-599` trava novos interessados via `busy` e `_avoidCrowd` (`src/fish-ai.js:660-670`) expulsa outros predadores do raio de 300 px do jig. Evita confusão no toque, mas cria comportamento mecânico: fila artificial, espera estática em ponto geométrico (`gap * ap.dx/dy`) e ausência de curiosidade em grupo (típica de xaréus e sororocas). |
| **i)** PR #39 (`feat/smooth-patrol-investigate`) aberto e em conflito | **FECHAR E REFAZER** **[MEDIDO]** | O PR #39 (`86+ / 7-` em `src/fish-ai.js`) está baseado numa versão anterior aos Pacotes 10, 11 e 3C (134 testes vs 152 atuais) e conflita com a `main`. A ideia central (`_weightFactor` + `_steerCurve` com rotação angular proporcional ao peso) **é boa e deve ser reaproveitada**, mas refeita limpa na `main` e integrada ao novo modelo de virada contínua (no PR #39, `TURN_RATE = 4.5` continuava fixo). |

---

# PARTE 1 — Melhorar a Versão Atual (PixiJS 8, JS puro, sem build)

## 1.1 Diagnóstico: Causas da Fragmentação em Ordem de Impacto

1. **Troca seca de textura inteira em 1 frame + virada em 3 blocos desconexos (`swim → front → swim`)** — *Impacto: Crítico*  
   - **Onde:** `animateFishView` (`src/main.js:94-116`), `poseFor` e `turnTransform` (`src/fish-anim.js:48-78`), `_orient` (`src/fish-ai.js:533-541`).  
   - **Evidência:** **[VISTO]** em `virada-xareu-quadros.png` e ao vivo; **[MEDIDO]** na simulação de 5 min (15,7–22,5 trocas/min/peixe, 41–45% com intervalo < 0,3 s). O olho humano lê imediatamente o "corte de figurinha": o peixe achata até 55%, pula para um retrato frontal rígido por 0,244 s e pula espelhado para o outro lado.
2. **Desacoplamento entre trajetória, curvatura do corpo e propulsão** — *Impacto: Alto*  
   - **Onde:** `_steer` (`src/fish-ai.js:513-524`), `_orient` (`src/fish-ai.js:533-541`), `FishAnim.offset` (`src/fish-anim.js:165-182`).  
   - **Evidência:** **[MEDIDO/VISTO]**. Como `vx` e `vy` são interpolados linearmente sem inércia angular (exceto na briga), o peixe desacelera até quase zero e inverte no lugar; a malha de `14×2` vértices só ondula para cima/baixo como senoide periódica, nunca dobra o corpo na direção da curva nem impulsiona o corpo a cada golpe de cauda.
3. **Salto de escala/massa entre poses e congelamento em `artScale = 0.25`** — *Impacto: Alto*  
   - **Onde:** `fitPose` (`src/fish-anim.js:40-45`), `FishAnim.update` (`src/fish-anim.js:157`).  
   - **Evidência:** **[MEDIDO]** nos PNGs (`robalo_flecha_tired` perde 48% da altura; `sororoca_jump` cresce 76% na altura; `xareu_shake` encolhe 18% na largura) e no código (`artScale` derruba `wave`, `whip` e `KICK` para 25% durante `strike`, `shake` e `jump`).
4. **Inércia e taxa de virada únicas para todas as espécies e pesos + `turnBack` morto** — *Impacto: Médio-Alto*  
   - **Onde:** `TURN_RATE = 4.5` (`src/fish-ai.js:117`), `getRenderables` (`src/fish-ai.js:393-403`).  
   - **Evidência:** **[MEDIDO]**. Um olho-de-boi de 20 kg vira tão rápido quanto uma sororoca de 1 kg, e todo peixe vira sempre "de frente para a câmera" (`back_s = 0.0 s`), criando monotonia visual.
5. **IA previsível na aproximação e ausência de vida social/específica por espécie** — *Impacto: Médio*  
   - **Onde:** `_patrol`, `_avoidCrowd`, `_investigate`, `_fight` (`src/fish-ai.js:565-967`).  
   - **Evidência:** **[MEDIDO/VISTO]**. Só um predador pode se aproximar do jig, todos estacionam num offset fixo (`gap * ap.dx/dy`) esperando `interest >= 1`, e as 4 espécies compartilham a mesma estrutura de patrulha e apenas 2 perfis de aproximação (`ambush` e `chase`).

---

## 1.2 Animação: Comparação de 3 Caminhos e Escolha

| Critério | **Caminho A:** Corrigir troca de poses (crossfade + histerese + bbox + `turnBack`) | **Caminho B (ESCOLHIDO):** Corpo único em malha com esqueleto de coluna procedural + camadas leves | **Caminho C:** Sprite sheets / animação quadro a quadro (8–12 quadros/ação) |
|---|---|---|---|
| **Como funciona** | Mantém as 8 artes por espécie; normaliza bbox, adiciona 2º `MeshPlane` para crossfade de 120–180 ms, histerese de pose, sobe `artScale` e liga `turnBack`. | Usa a arte base (`swim`) numa malha mais fina (`24×6`) dobrada por uma **cadeia de coluna (6–8 vértebras)** acoplada à velocidade e à taxa de curva `dθ/dt`. `strike`, `shake`, `jump` e `tired` viram comportamentos do esqueleto (com camadas/overlays opcionais de boca aberta e nadadeira peitoral). `front`/`back` só entram com crossfade curto no ápice da virada. | Substitui as poses estáticas por sequências desenhadas (ex.: virada em 7 quadros, bote em 6, nado em 8) empacotadas em atlas. |
| **Ganho visual** | **Médio.** Elimina o "pisca" seco e os saltos de tamanho, mas o peixe ainda parece trocar entre desenhos diferentes na briga/virada. | **Muito alto.** O peixe passa a ser **um corpo contínuo** que dobra a coluna para virar, chicoteia a cauda para arrancar, arqueia no salto e sacode a cabeça no headshake sem nunca "trocar de figurinha". | **Alto em poses isoladas**, mas ainda discreto entre ações e com risco de inconsistência de pintura entre quadros gerados por IA. |
| **Esforço de código** | **Baixo** (1–2 dias, ~150 linhas em `fish-anim.js` e `main.js`). | **Médio** (3–5 dias para esqueleto de coluna + skinning em `MeshPlane` + acoplamento com `fish-ai.js`). | **Baixo-Médio** (loader de atlas + máquina de clips), mas alto custo de recorte/alinhamento. |
| **Arte nova necessária** | **0 imagens novas.** Usa 100% das artes já existentes no repo (e ativa os 4 `*_back.png` já prontos). | **Fase 1: 0 imagens novas** (usa `swim`, `front` e `back` existentes). **Fase 2 (opcional, polimento):** 4 imagens de cabeça/boca aberta (1 por espécie predadora: `xareu`, `robalo_flecha`, `sororoca`, `olho_de_boi`) recortadas como camada de sobreposição no bote, para manter a mandíbula abrindo sem trocar o corpo todo. | **80 a 120+ imagens novas** (20–30 quadros × 4 predadores), inviável com consistência naturalista pintada no ChatGPT. |
| **Peso no celular (RAM/GPU)** | **Leve.** +1 `MeshPlane` temporário só durante crossfade; mantém ~16 MB de texturas de peixe atuais. **[SUPOSIÇÃO]** 60 FPS estável. | **Muito leve (reduz RAM!).** Menos texturas ativas em VRAM (só `swim` + `front`/`back` + opcional boca), malha `24×6` = 144 vértices/peixe (~1.600 vértices somando todos os predadores visíveis). **[SUPOSIÇÃO]** 60 FPS folgado em Android intermediário. | **Pesado.** Atlas 4K por espécie estoura memória de textura em celulares intermediários e piora tempo de carga PWA. |
| **Risco** | Baixo, porém teto visual limitado: melhora, mas não resolve a raiz da sensação de "troca de figura". | Médio na calibragem da virada 2D (escorço + crossfade para `front`/`back`) e no alinhamento da camada de boca se usada. | Muito alto: inconsistência visual entre quadros do ChatGPT gera efeito "boil" (desenho tremendo) pior que o atual. |

### Escolha direta
**Adotar o Caminho B em duas etapas encadeadas:**
1. **Imediato (Pacote 1):** aplicar as correções baratas do Caminho A (normalização de bbox, `turnBack`, taxa de virada por peso, crossfade de 140 ms e elevação de `artScale` para `0.65`) — **zero arte nova**, limpa o pior defeito em 1 PR.
2. **Estrutural (Pacote 2):** migrar `FishAnim` para **esqueleto de coluna procedural em malha `24×6`** acoplado à trajetória em curva (`_steerCurve`), de modo que nadar, virar, arrancar, dar headshake, saltar e cansar sejam **deformações contínuas do mesmo corpo**, reduzindo trocas de textura completa quase a zero.

---

## 1.3 Virada Quadro a Quadro (60 FPS)

Tomando como referência um **xaréu médio (~4 kg)** virando 180° da direita para a esquerda em **~0,42 s (~25 quadros a 60 FPS)** — mais rápido na sororoca (~0,30 s / 18 quadros) e mais lento no olho-de-boi (~0,60 s / 36 quadros):

| Quadros (60 FPS) | Tempo | O que acontece na física (`fish-ai.js`) | O que acontece no corpo/render (`fish-anim.js` + `main.js`) |
|---|---|---|---|
| **Q0–Q4** *(Preparação / C-bend)* | 0,00–0,07 s | O alvo muda de lado. `_steerCurve` começa a girar o vetor velocidade (inércia por peso), gerando taxa de curva `ω = dθ/dt` não nula e leve arco vertical (`vy` abre espaço para a curva, nunca para no lugar). | A cabeça lidera a curva e a coluna dobra em **arco C** proporcional a `ω`. A nadadeira caudal carrega para o lado externo. Escala horizontal `sx` ainda em `1.00 → 0.90`. Nenhuma troca de textura. |
| **Q5–Q9** *(Entrada no escorço)* | 0,08–0,15 s | Velocidade tangencial cai ~20–30% na curva; ângulo de guinada imaginário (`yaw`) avança de `25° → 65°`. Decide-se `turnBack` (virada "por dentro", mostrando dorso/cauda, ou "por fora", mostrando frente — alternando pela direção do arco vertical e profundidade). | O esqueleto de coluna comprime progressivamente o comprimento aparente (`sx: 0.90 → 0.58`) com **inclinação de rolamento (roll)** sutil (`±0,12 rad`) e leve escurecimento de sombra no flanco que gira para longe da luz. |
| **Q10–Q12** *(Crossfade de entrada)* | 0,16–0,20 s | `yaw` cruza `65° → 82°`. O peixe está quase perpendicular ao plano da tela, no ápice do arco vertical. | **Crossfade de 3 quadros (50 ms)** entre a malha lateral curvada (`alpha: 1 → 0`) e a vista `front` ou `back` (`alpha: 0 → 1`), ambas normalizadas pela mesma altura real do tronco (`bodyH`), mantendo continuidade de posição do olho/boca. |
| **Q13–Q15** *(Ápice — só 3 quadros!)* | 0,21–0,25 s | `yaw` passa por `90°` (`face` cruza `0`). O peixe nunca "congela": a vista `front`/`back` recebe leve inclinação de rolamento e balanço lateral acompanhando o arco (`amp` sobe de `0.008` para `0.03`). | Vista `front` (ou `back`) em 100% por apenas **3–4 quadros (~60 ms)** em vez dos 15 quadros (244 ms) atuais. O peixe já começa a girar a cabeça para o novo lado. |
| **Q16–Q18** *(Crossfade de saída)* | 0,26–0,30 s | `yaw` passa de `98° → 115°`. O vetor velocidade já aponta para a esquerda e começa a reacelerar. | **Crossfade de 3 quadros (50 ms)** de `front`/`back` (`alpha: 1 → 0`) para a malha lateral espelhada (`alpha: 0 → 1`) **já dobrada no arco de saída** (`sx: -0.58 → -0.72`). |
| **Q19–Q25** *(Chicotada e aceleração)* | 0,31–0,42 s | `_steerCurve` completa a curva e aplica um pequeno pulso de aceleração (`boost` de saída). | A cauda descarrega a curvatura acumulada numa **chicotada elástica** (meio ciclo forte de `KICK` proporcional à mudança de direção), enquanto `sx` abre de `-0.72 → -1.00` e a coluna volta à ondulação normal de cruzeiro. |

**Diferença prática:** o tempo estático na arte frontal cai de **~244 ms (15 quadros rígidos)** para **~60 ms (3–4 quadros vivos com crossfade)**, e a virada nasce da curvatura da coluna e do arco da trajetória.

---

## 1.4 Comportamento por Espécie: Natureza vs Código

### 1. Xaréu (*Caranx hippos* / *Caranx latus* — Carangidae)
- **Na natureza:** predador pelágico/costeiro de corpo alto e musculoso, fortemente gregário quando jovem/subadulto (forma cardumes que cercam e comprimem sardinhas contra a superfície e estruturas), mais solitário ou em duplas/trios quando adulto grande. Caça por perseguição veloz com ataques cortantes e viradas bruscas (*strike-and-turn*), mais ativo de dia e no crepúsculo. Na briga, faz corridas longas, potentes e sustentadas, virando o flanco largo contra a linha.  
  *Fontes:* [FishBase / A-Z Animals — *Caranx hippos*](https://a-z-animals.com/animals/jack-crevalle/), [PMC10766566 — Trophic ecology of carangids in SW Atlantic (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10766566/).
- **O que mudar no código (`src/fish-ai.js`):**
  - Na patrulha, dar leve coesão de **pequeno bando (2–3 indivíduos)** quando estão na mesma metade do mapa (sem grudar, espaçamento ~180 px).
  - Na investigação, permitir **1 "espectador curioso" secundário** que acompanha a 140–200 px atrás do líder (sem poder dar `STRIKE`, preservando a trava de 1 bote por vez).
  - Na briga, alternar corridas laterais sustentadas com **guinadas curtas de flanco** (aumenta tensão momentaneamente sem mudar a stamina total).

### 2. Robalo-flecha (*Centropomus undecimalis* — Centropomidae)
- **Na natureza:** predador de emboscada estuarino/costeiro estreitamente ligado a estruturas (pedras, sombras, canais, arrebentação). Fica quase estacionário aproveitando abrigo/corrente, observa a presa passar, aproxima-se devagar por baixo/trás e ataca por **sucção rápida e explosiva** (*gape suction*). Muito ativo no crepúsculo e à noite. Quando fisgado, é famoso por **saltos espetaculares com violentos balanços de cabeça (headshakes)** e tentativas de correr para a estrutura/fundo.  
  *Fontes:* [In The Spread — Snook Tactics & Behavior](https://inthespread.com/blog/snook-fishing-in-florida-380), [Naples Gone Fishin' — Snook Species Profile](https://naplesgonefishin.com/best-fish-to-target-in-naples-fl-over-summer/), [Lazy Naturalist / FishBase — *Centropomus undecimalis*](https://www.lazynaturalist.com/common-snook-centropomus-undecimalis/).
- **O que mudar no código (`src/fish-ai.js`):**
  - Na patrulha, ancorar preferência de `tx/ty` perto de **pedras/algas do leito** (`PROPS` de `src/seabed.js`), com planagens mais longas (`glide` 1,5–2,8 s quase parado, "espreitando").
  - Na investigação, se o jig fizer `JERK` muito brusco perto demais, o robalo hesita mais; no `FALL` lento, sobe suave por baixo e dá um bote curto e explosivo (sucção).
  - Na briga, encadear `headshake` imediatamente no ápice ou logo após o salto (`jump`), mantendo o `fight` total dentro do equilíbrio.

### 3. Sororoca (*Scomberomorus brasiliensis* — Scombridae)
- **Na natureza:** predador pelágico costeiro fusiforme de alto nível trófico (4,24), nadador contínuo de alta velocidade na meia-água/superfície. Caça em velocidade cortando cardumes de sardinhas/manjubas (*slashing*), frequentemente impulsionando presas para a superfície; possui dentes afiados que cortam linhas sem líder. Ataca em passadas velozes e, se erra, costuma dar a volta rápida ou seguir reto sem ficar "olhando" a isca parada. Na briga, faz arrancadas curtas e erráticas em alta velocidade com sacudidas frenéticas.  
  *Fontes:* [FishBase — *Scomberomorus brasiliensis*](https://www.fishbase.se/summary/Scomberomorus-brasiliensis), [SciELO / Brazilian Journal of Biology — *S. brasiliensis* fishery & diet](https://www.scielo.br/j/bjb/a/ZKcycw9ckyFx6JjVrgPWqZJ/?lang=en), [A-Z Animals — Spanish Mackerel (*Scomberomorus*)](https://a-z-animals.com/animals/spanish-mackerel/).
- **O que mudar no código (`src/fish-ai.js`):**
  - Na patrulha, **nunca planar quase parada** (`glideSpeed` alto ou sem `glide`): escombrídeos nadam continuamente em trajetórias mais retilíneas e rápidas na faixa superior.
  - Na investigação/bote, substituir a "parada no ponto de espera" por uma **interceptação em curva veloz** (hesitação mínima `0.04–0.10 s`, mantendo a janela de fisgada `STRIKE_WINDOW` inalterada para não quebrar o equilíbrio humano).
  - Na fuga após erro, sair em arrancada reta/rasa antes de mergulhar suavemente.

### 4. Olho-de-boi (*Seriola dumerili* — Carangidae)
- **Na natureza:** maior carangídeo de recifes, parcéis e fundos estruturados; fortemente associado a relevo vertical e fundo rochoso. Patrulha de forma imponente e cadenciada perto do fundo, investiga iscas com curiosidade firme (sobe para olhar jigs que caem perto da estrutura) e ataca com força bruta. Na briga, não salta nem faz acrobacias: entrega **corridas pesadas, longas e implacáveis direto para o fundo/pedras**, exigindo pressão constante para não estourar na estrutura.  
  *Fontes:* [FAO — *Seriola dumerili* Cultured Species Fact Sheet](https://www.fao.org/fishery/culturedspecies/seriola_dumerili/en), [In The Spread — Greater Amberjack on Wrecks and Reefs](https://inthespread.com/blog/amberjack-a-guide-to-sport-fishing-for-this-fierce-fighter-326), [The Tackle Room — Greater Amberjack Fight](https://thetackleroom.com/blogs/news/how-to-catch-greater-amberjack-deep-reef-and-wreck-tactics).
- **O que mudar no código (`src/fish-ai.js`):**
  - Patrulha cadenciada perto do fundo com **raio de curva bem mais largo** (`_weightFactor` alto) e sem pausas nervosas.
  - Na investigação, sobe em diagonal lenta mantendo a cabeça alinhada ao jig, sem zigue-zague; se desistir, desce pesado de volta ao fundo.
  - Na briga, reforçar a puxada vertical para o fundo (já existe `vy += 35 * u` em `src/fish-ai.js:909`) com **cabeçadas pesadas lentas** (baixa frequência, alta amplitude) em vez de tremedeira rápida.

### 5. Sardinha (*Sardinella brasiliensis* — Clupeidae)
- **Na natureza:** peixe forrageiro pelágico costeiro que forma cardumes densos sincronizados para evadir predadores. Diante de ataque, executa **expansão em flash (*flash expansion*)** — explode radialmente em todas as direções para desorientar o predador — e depois **reagrupamento em redemoinho (*milling*)** ou formação polarizada. Realiza migração vertical diária (mais rasa ao entardecer/noite).  
  *Fontes:* [FishBase — *Sardinella brasiliensis*](https://www.fishbase.se/summary/Sardinella-brasiliensis), [MDPI / PMC11763292 — Brazilian Sardine Ecosystem Modeling (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11763292/), [Clupeiformes schooling & anti-predator behavior](https://grokipedia.com/page/Clupeiformes).
- **O que mudar no código (`src/fish-ai.js`):**
  - Substituir o waypoint retilíneo do cardume (`c.tx, c.ty`) por uma **trajetória em arco/onda contínua** para o cardume nunca "quebrar o pescoço" ao inverter direção.
  - No rasante do predador, reforçar o *flash expansion* (pulso radial curto de 0,35 s + brilho/cintilação rápida no `tint` ou `alpha` simulando escamas refletindo luz ao virar).

### Como preservar o equilíbrio (`tools/sim-balance.mjs`)
Todas as mudanças comportamentais acima alteram **cinemática, patrulha visual, curiosidade secundária e assinatura da briga**, sem mexer em `SPECIES.*.sense`, `triggers`, `STRIKE_WINDOW` ou multiplicadores de `src/jigs.js`. A regra obrigatória em cada PR de IA continua sendo rodar `node tools/sim-balance.mjs` (3 seeds: 7, 11, 12; sem `--light` e com `--light`) e manter variação dentro de **±15% por espécie** frente à tabela do Pacote 11 em `docs/EQUILIBRIO.md`.

---

## 1.5 Outras Sugestões de Alto Impacto para Quem Joga

1. **Briga e leitura tátil do peixe (`src/fish-ai.js`, `src/audio.js`, `src/haptics.js`):**
   - **Som da água e da briga:** hoje `src/audio.js` tem só 6 sons sintéticos simples e a fricção (`updateDrag`) usa onda quadrada pura (`type: 'square'`, linha 67). Adicionar um clique de fricção com timbre mais orgânico (pulso curto filtrado + leve ruído metálico), som distinto de **salto/reentrada** e um **sub-grave sutil no bote** eleva muito a imersão no celular.
   - **Vibração por intensidade:** em `src/haptics.js`, adicionar padrão curto para **headshake** (`[25, 25, 25]`) e **bombeada bem-sucedida** (`[45]`) — só quando o usuário habilitou vibração.
   - **Feedback da "folga" e da "corrida":** dar uma resposta visual na linha (`drawLine` em `src/main.js:801-811`): linha vibrando levemente sob tensão > 0,85 e escurecendo/avermelhando sutilmente na ponta quando perto de romper, reduzindo a dependência de olhar só para a barra inferior.
2. **Sensação da isca (`src/main.js`, `src/physics-lsj.js`):**
   - **Rastro sutil de bolhas/cintilação no jerk certo (`ÓTIMO!`):** hoje `fx.flash` desenha um círculo branco simples (`src/main.js:641`). Trocar por um reflexo alongado na orientação do jig + 2–3 microbolhas saindo da garateia reforça o ritmo sem poluir.
3. **Câmera (`src/camera.js`):**
   - **Enquadramento da briga:** durante `FIGHT`, incluir um peso de 25–30% na direção da ponta da vara (`ROD_TIP`) ou do peixe quando ele salta, garantindo que o peixe nunca fique espremido na borda lateral da tela em pé (`390×844`) durante a corrida em U.
4. **Interface e progressão (`src/ui.js`, `src/progress.js`):**
   - **Cache PWA (`sw.js`):** `CACHE_NAME` ainda está em `'lsj-lab-v5'` (`sw.js:1`); sempre bumpar ao publicar pacotes visuais para evitar que o celular fique preso em JS/PNG antigo.
   - **Limpeza de assets legados:** `assets/peixes/peixe-1..4.png` (~2,9 MB) e arquivos `*_back.png` (se continuarem sem uso) ocupam espaço no repo; depois de ligar `turnBack`, remover os legados não referenciados.
5. **Desempenho mobile:**
   - **Pré-alocação em `syncFishViews`:** hoje `getRenderables()` (`src/fish-ai.js:393-403`) cria `[...this.sardines, ...this.fish].map(...)` (32+ objetos novos por frame, ~1.920 alocações/s). Reaproveitar um array/pool de renderables reduz pressão de Garbage Collector no Android intermediário **[SUPOSIÇÃO]**.

---

## 1.6 Plano em Pacotes Pequenos (1 PR cada, do maior ganho pelo menor esforço)

> **Regra de orquestração:** em todos os pacotes, **Antigravity (AG)** coordena arquitetura, testes, simulador, UI/dados e Git/PR; **Claude (CL)** executa física, curvas de IA, esqueleto/malha e shaders; **ChatGPT (GPT)** gera apenas artes pontuais quando explicitado.

### Os 3 Primeiros Pacotes (FAZER JÁ — zero arte nova)

| Ordem | Pacote (Branch / PR) | Objetivo | Arquivos | Critério de aceite no celular | Arte nova | Donos |
|---|---|---|---|---|---|---|
| **1 ★** | **P1 — Virada sem corte seco e poses normalizadas** (`fix/fish-turn-and-scale`) | 1) Normalizar `fitPose` pelo bounding box real do corpo (tabela de métricas pré-calculadas por PNG) para o peixe nunca encolher em `tired` ou explodir em `shake`/`jump`. 2) Ligar `turnBack` em `getRenderables()` (usando os 4 `*_back.png` já existentes). 3) Crossfade de 140 ms (2º `MeshPlane` só durante transição) + histerese de pose (mínimo 0,25 s) + `artScale` mínimo `0.60`. 4) Taxa de virada proporcional ao peso (`turnRate` por espécie/kg). | `src/fish-anim.js`, `src/fish-ai.js`, `src/main.js`, `tests/fish-anim.test.mjs`, `tests/fish-ai.test.mjs` | Olhando um xaréu, sororoca e olho-de-boi virarem na patrulha e na briga: não há salto seco para `front`, o peixe não muda de tamanho ao cansar/sacudir, o olho-de-boi vira visivelmente mais devagar que a sororoca, e alguns peixes viram mostrando as costas (`back`). | **0 imagens** | **CL** (crossfade, `fitPose` por bbox, `turnRate` por peso) + **AG** (gerar tabela de bbox via script, testes, `sim-balance`, PR) |
| **2 ★** | **P2 — Trajetória em curva + Esqueleto de coluna procedural** (`feat/fish-spine-mesh`) | 1) Fechar PR #39 e reimplementar `_steerCurve` + `_weightFactor` limpos na `main` (patrulha, investigação, fuga e rasante em curva real, sem inversão seca de `vx`). 2) Evoluir `MeshPlane` para `24×6` com cadeia de coluna procedural (6–8 segmentos) acoplada à taxa de curva `ω = dθ/dt` e à batida de cauda (o peixe dobra em C ao virar e descarrega chicotada ao sair da curva). 3) Reduzir tempo em `front`/`back` para ~60 ms no ápice da curva. | `src/fish-ai.js`, `src/fish-anim.js`, `src/main.js`, `tests/fish-ai.test.mjs`, `tests/fish-anim.test.mjs` | Ao virar na tela, o corpo do peixe dobra visivelmente na direção da curva (cabeça lidera, cauda segue) e acelera com golpe de cauda; na briga e no headshake, o peixe parece **um corpo único vivo**, sem trocar de desenho o tempo todo. | **0 imagens** | **CL** (`_steerCurve`, cadeia de coluna 2D, deformação `24×6`) + **AG** (testes de contrato, `sim-balance` 3 seeds, fechar PR #39, PR) |
| **3 ★** | **P3 — Comportamento autêntico por espécie** (`feat/species-behavior-v2`) | Implementar assinaturas reais em `src/fish-ai.js` sem quebrar equilíbrio: xaréu em pequeno bando + 1 seguidor curioso atrás do líder; robalo-flecha espreitando perto das pedras/algas com bote de sucção no `FALL` e headshake pós-salto; sororoca em nado contínuo veloz sem pausa e interceptação em curva; olho-de-boi de curva larga junto ao fundo e cabeçadas pesadas; sardinha em arco contínuo + *flash expansion*. | `src/fish-ai.js`, `src/seabed.js`, `tests/fish-ai.test.mjs`, `docs/EQUILIBRIO.md` | No celular, sem olhar o nome, o jogador reconhece cada espécie só pelo jeito de nadar e atacar (robalo parado na pedra, sororoca cortando rápido no alto, xaréus rodando em trio, olho-de-boi pesado no fundo). `sim-balance` dentro de ±15%. | **0 imagens** | **CL** (lógica comportamental por espécie) + **AG** (validação 3 seeds × 4 luzes em `sim-balance.mjs`, `EQUILIBRIO.md`, testes, PR) |

### Pacotes Seguintes (após validar os 3 primeiros no celular)

| Ordem | Pacote | Objetivo | Arquivos | Critério de aceite no celular | Arte nova | Donos |
|---|---|---|---|---|---|---|
| **4** | **P4 — Sensação da briga, linha, som e vibração** (`feat/fight-feel-audio`) | Linha vibrando sob tensão alta, fricção orgânica + som de salto/bote em `audio.js`, vibração de headshake/pump em `haptics.js`, câmera da briga com respiro lateral em tela em pé. | `src/audio.js`, `src/haptics.js`, `src/main.js`, `src/camera.js` | Briga comunica tensão sem precisar olhar só para a barra; fricção soa natural; peixe não cola na borda durante a curva em U. | **0 imagens** | **CL** (câmera/linha/áudio procedural) + **AG** (haptics, testes, PR) |
| **5** | **P5 — Camada de boca aberta no bote (opcional)** (`feat/fish-mouth-layer`) | Se no P2 o bote com corpo único ainda sentir falta de mandíbula abrindo, acoplar overlay de boca aberta sobre o osso da cabeça durante `STRIKE` e `HOOKED`. | `src/fish-anim.js`, `src/main.js`, `assets/peixes/` | No momento do bote, a boca abre sincronizada com a cabeça sem trocar o corpo nem dar salto de escala. | **4 imagens** (1 recorte de cabeça/boca aberta para cada predador: `xareu`, `robalo_flecha`, `sororoca`, `olho_de_boi`) | **GPT** (4 artes) + **AG** (recorte/alinhamento/integração) + **CL** (ancoragem no osso da cabeça) |
| **6** | **P6 — Higiene de memória, GC e PWA** (`chore/perf-gc-pwa`) | Pool de renderables em `FishManager.getRenderables()`, remoção de `peixe-1..4.png` legados após auditoria de referências, bump de `CACHE_NAME` em `sw.js`. | `src/fish-ai.js`, `sw.js`, `assets/peixes/` | Menos micro-engasgos em sessões longas no Android; atualização limpa no PWA. | **0 imagens** | **AG** |

---

# PARTE 2 — A Próxima Versão, Feita do Zero (v2)

## 2.1 Comparação de 4 Tecnologias (dados oficiais verificados em dez/2026)

| Critério | **1. PixiJS 8 + Esqueleto 2D (Procedural ou Spine 4.3)** | **2. Three.js (2.5D / 3D estilizado na Web)** | **3. Godot 4 (2D `Skeleton2D` ou 2.5D)** | **4. Unity 6 (2D/3D)** |
|---|---|---|---|---|
| **Versão atual** | PixiJS **v8.24.0** (WebGPU + WebGL); Spine **v4.3** (opcional) | Three.js **r188** (WebGL 2 + WebGPU / TSL) | Godot **4.8 stable** (dez/2026) | Unity **6** (6000.x) |
| **Licença e custo oficial** | PixiJS: **MIT (US\$ 0)** ([pixijs.com](https://pixijs.com/versions)). Spine (se usado): compra única **US\$ 69** (Essential, sem meshes/physics) ou **US\$ 379** (Professional, com meshes/weights/IK/physics) para receita < US\$ 500k/ano ([esotericsoftware.com](https://en.esotericsoftware.com/spine-purchase), [license](https://en.esotericsoftware.com/spine-editor-license)). | **MIT (US\$ 0)** ([threejs.org](https://threejs.org/), [GitHub LICENSE](https://github.com/mrdoob/three.js/blob/dev/LICENSE)). | **MIT (US\$ 0)** ([godotengine.org/license](https://godotengine.org/license/)). | Proprietária. Runtime Fee **cancelado** em set/2024 ([blog](https://unity.com/blog/unity-is-canceling-the-runtime-fee)). **Personal grátis** até US\$ 200k receita/financiamento anual; **Pro a partir de ~US\$ 2.310/ano por assento** acima disso ([unity.com/products](https://unity.com/products)). |
| **Qualidade da animação dos peixes** | **Muito alta em 2D pintado** (esqueleto de coluna + nadadeiras + malha deformada). Ainda precisa de truque (escorço + vista 3/4 ou `front`/`back`) para virada 180°. | **Excelente (máxima).** Virada 360° real sem nunca trocar sprite, nadadeiras e boca em 3D com skinning contínuo, mas exige shader caprichado para manter o "naturalista pintado". | **Muito alta** em 2D (`Skeleton2D` + `Polygon2D` nativos, grátis) ou 3D real. | **Muito alta** (2D Animation package grátis ou 3D completo com Blend Trees / IK). |
| **Água e luz** | Ótima em 2D/2.5D com shaders GLSL/WGSL leves (como o Pacote 3C já provou). | **Excepcional:** refração real, cáusticas projetadas em 3D sobre os peixes, névoa volumétrica e luz direcional real. | **Muito boa** (shaders próprios fáceis em GDScript/GLSL-like, luz 2D/3D nativa). | **Excelente** (URP + Shader Graph, ecossistema maduro de água). |
| **Desempenho em Android intermediário (60 FPS)** | **Excelente** (bundle ~150–300 KB, startup < 1,5 s, baixo uso de bateria/RAM). **[SUPOSIÇÃO]** | **Bom a muito bom** com low-poly + baked lighting, mas exige controle rigoroso de fill-rate/shadows no mobile. **[SUPOSIÇÃO]** | **Excelente nativo (APK)**; **mediano/pesado na Web** (WASM + WebGL 2.0, ~20–40 MB, cold start lento e restrições no iOS Safari). | **Excelente nativo (APK)**; **ruim/pesado na Web mobile** (WebGL Unity ainda sofre com RAM e startup em celulares). |
| **Abrir por link ou PWA** | **Nativo (nota 10).** Abre instantaneamente no WhatsApp/navegador e instala como PWA. | **Nativo (nota 9).** Abre por link/PWA; assets 3D (GLB) aumentam um pouco o download inicial. | **Fraco (nota 5).** Export HTML5 existe ([Godot Web Docs](https://docs.godotengine.org/en/latest/tutorials/export/exporting_for_web.html)), mas pesado para link casual no celular. | **Ruim para mobile web (nota 4).** Não é feito para PWA leve em celular. |
| **Publicar em loja (Android/iOS)** | Via **Capacitor / TWA** (funciona muito bem para jogo 2D leve). | Via **Capacitor / TWA** (bom, atenção a WebGL/WebGPU em WebView iOS). | **Nativo (nota 10)** — export direto Android/iOS (Vulkan/Metal/GLES3). | **Nativo (nota 10)** — padrão da indústria mobile em lojas. |
| **Facilidade para agentes de IA programarem** | **Máxima (nota 10).** 100% código JS/TS versionável, testes unitários rápidos em Node, zero arquivo binário de cena. | **Muito alta (nota 9).** 100% código JS/TS + shaders, testável em Node (lógica pura separada). | **Média (nota 6,5).** GDScript é limpo, mas rigging de `Skeleton2D`/árvore de nós `.tscn` depende muito do Editor gráfico. | **Média-Baixa (nota 5,5).** C# é bom, mas prefabs/cenas YAML, Inspector, Animator Controller e build pesado travam o ciclo dos agentes. |
| **Esforço de arte ("naturalista pintado")** | **Baixo-Médio.** Reaproveita o pipeline atual de pintura 2D (ChatGPT + recorte de partes: corpo, nadadeiras, mandíbula). | **Alto.** Exige modelar, abrir UV, pintar textura no estilo naturalista e fazer rig 3D em Blender para cada espécie. | **Médio** (2D) ou **Alto** (3D). Rigging manual no editor Godot para cada peixe. | **Médio** (2D) ou **Alto** (3D). |

---

## 2.2 Recomendação ÚNICA para a v2

**Recomendação:** **PixiJS 8 (v8.24.0) + TypeScript + Vite (MIT)** com um **motor próprio de esqueleto de coluna 2D em malha** (adotando **Spine 4.3 Pro** por US\$ 379 únicos *apenas* se o catálogo passar de ~10 espécies e entrar um animador/rigging dedicado).

**Por quê:**
1. Preserva os dois maiores diferenciais do LSJ Lab: **estilo naturalista pintado** (sem o gargalo de modelagem/UV 3D) e **abertura instantânea por link/PWA em pé no celular a 60 FPS**.
2. Maximiza a velocidade do time **Nik + Antigravity + Claude + ChatGPT**: lógica 100% testável em Node, simulador determinístico (`sim-balance`), zero editor binário travando PRs.
3. Elimina a limitação de "sem build" só quando fizer sentido (TypeScript + Vite dão tipagem, tree-shaking e hot-reload mantendo bundle leve < 250 KB).

**O que me faria mudar de ideia:**
- **Mudar para Three.js r188 (2.5D):** se, após os Pacotes 1–2 da v1, a virada 2D ainda incomodar *e* um teste prático provar que conseguimos produzir 1 peixe 3D low-poly com textura naturalista pintada (ex.: Blender + shader *watercolor/gouache*) em menos de 1 dia por espécie com boa fidelidade visual.
- **Mudar para Godot 4.8:** se a distribuição deixar de ser link/PWA e passar a ser **exclusivamente Google Play / App Store** com monetização nativa, compras no app e foco em execução 100% offline.

---

## 2.3 Arquitetura Proposta para a v2

```text
lsj-v2/
├── core/                  # 100% puro (TS, zero Pixi/DOM, determinístico com rng)
│   ├── species/           # Schema único por espécie (biometria, locomoção, dieta, briga, clima)
│   ├── locomotion/        # Física de nado com heading, curvatura ω, inércia por peso e empuxo de cauda
│   ├── perception/        # Cone de visão + linha lateral (vibração do jerk/blade) + memória curta
│   ├── ai/                # Utility AI (pontuação contínua de desejos: patrulha, caça, curiosidade, fuga)
│   ├── fight/             # Física de linha, tensão, fricção, salto, headshake e estrutura do fundo
│   ├── lure/              # Física 2D do jig (queda, planeio, roll, blade, enrosco) + ritmo
│   └── save/              # Progresso versionado (schema v2, migrations, export/import JSON)
├── render/                # PixiJS 8 (WebGPU/WebGL)
│   ├── fish-rig/          # Cadeia de coluna (spine chain) + malha skinning + camadas (peitoral, boca)
│   ├── water/             # Shaders (superfície, cáusticas, god rays, partículas, FxPool)
│   ├── camera/            # Camera25D com enquadramento dinâmico de briga e parallax
│   └── audio-haptics/     # Web Audio procedural em camadas + Haptics
├── ui/                    # HUD leve e responsivo em pé
└── tools/                 # sim-balance, bbox/rig validator, asset checker
```

### Detalhes-chave do sistema de peixes na v2
- **Corpo e locomoção:** o peixe deixa de ser um ponto `(x, y)` com `(vx, vy)` livre. Passa a ter `(x, y, heading, speed, angularVel, depthZ)`. A velocidade linear nasce de um **ciclo de batida de cauda** (empuxo pulsante suave) e a curva nasce de `angularVel` limitado por `weightKg` e formato do corpo.
- **Percepção:** em vez de um círculo mágico `sense`, cada espécie combina **cone visual** (afetado por luz/turbidez e cor da isca) + **linha lateral** (360° a curto/médio alcance, estimulada por vibração do `JERK` e do Blade Jig).
- **Decisão (Utility AI):** substitui a FSM rígida com sorteios binários por scores contínuos (`curiosity`, `hunger`, `wariness`, `schoolPull`, `structurePull`). Permite naturalmente que 2 xaréus acompanhem a isca com intensidades diferentes enquanto apenas o de maior score dá o bote.
- **Animação:** 100% dirigida pelo estado físico da cadeia de coluna (`angularVel` curva a espinha; fase do empuxo ondula a cauda; `strike` abre a camada de mandíbula; `yaw` controla escorço + crossfade curto de `front`/`back` ou 3/4).
- **Dados por espécie:** arquivo único declarativo por espécie (`xareu.ts`, `robalo_flecha.ts`, ...) contendo biometria, curva de peso, zona, perfil de percepção, pesos de Utility AI, assinatura de briga e âncoras do rig (boca, olho, base da cauda, nadadeira peitoral).
- **Salvamento:** `localStorage` com `schemaVersion`, migração automática da v1 (`lsj-lab:progress`) e botão opcional de backup/código de transferência.

---

## 2.4 O Que Reaproveitamos vs O Que Jogamos Fora

### Reaproveitamos (alto valor já validado)
- **Regras e números calibrados:** tabelas de `SPECIES`, `SPECIES_WEATHER`, `STRIKE_WINDOW`, `HOOK_SETTLE`, `LURES` (Short, Slow, Blade × 6 cores × 4 luzes) e `CONTRACTS`.
- **Simulador e suíte de testes:** `tools/sim-balance.mjs`, `tools/check-assets.mjs` e os 152 contratos de teste (adaptados às interfaces da v2).
- **Artes naturalistas pintadas:** cenários (céus por luz, costão, praia, leito, props), vida distante, jigs, UI (molduras, ícones, letras de pincel) e as artes-base dos peixes (`<especie>.png`, `*_catch.png`, `*_front.png`, `*_back.png`).
- **Módulos prontos e maduros:** `src/camera.js`, `src/scene-water.js` + `src/water-fx.js` (Pacote 3C), `src/rhythm.js`, `src/rod.js`, `src/physics-lsj.js`, `src/progress.js`.

### Jogamos fora
- **Troca discreta de 6 texturas inteiras de pose** (`*_strike`, `*_shake`, `*_jump`, `*_tired` como sprites inteiros trocados a seco — ficam apenas como referência visual, ou viram no máximo camada de boca).
- **`_steer` linear sem heading** e `TURN_RATE` global fixo em `src/fish-ai.js`.
- **Trava rígida `_avoidCrowd`** que expulsa outros peixes da cena artificialmente.
- **`MeshPlane` `14×2` com senoide cosmética desacoplada** em `src/main.js` / `src/fish-anim.js`.
- **Assets legados** (`peixe-1..4.png`, `jigs-sheet.png`).

---

## 2.5 Protótipo Mínimo da v2 (Vertical Slice)

- **Escopo fechado:** **1 espécie** (`xareu`), **1 isca** (`Short Jig` cor 1), **1 cenário** (`costao`, luz `golden`).
- **Ações obrigatórias:** nadar em patrulha, virar 180° (tanto `front` quanto `back`), perceber e seguir a isca, atacar (`FISGUE!`), brigar (corrida em U, headshake, cansaço) e fugir.
- **Critérios de sucesso (GO — vale migrar para v2):**
  1. No celular físico do Nik, o xaréu parece **um corpo único vivo** em 100% da virada e da briga (zero sensação de "troca de figurinha").
  2. Mantém **≥ 55–60 FPS** estáveis em Android intermediário com 11 predadores + 21 sardinhas + shader da água do Pacote 3C.
  3. Adicionar uma 2ª espécie de teste (ex.: `sororoca`) exige **apenas dados + recorte simples** (< 2 horas de trabalho), sem reescrever animação.
- **Critérios de abandono (NO-GO — desistir da reescrita):**
  1. Se após **1 semana de trabalho** o rig 2D da v2 não superar claramente o resultado dos Pacotes 1+2 da v1 no celular.
  2. Se o esforço de rigging/recorte por espécie passar de **1 dia por peixe**, travando a expansão futura do catálogo.

---

## 2.6 Comparação com a Parte 1: Quando Começar a v2?

**Decisão recomendada: NÃO começar a v2 agora. Executar primeiro os 3 primeiros pacotes da Parte 1 (P1, P2 e P3).**

**Justificativa objetiva:**
1. **80% da dor atual é local e concentrada em 3 arquivos** (`src/fish-ai.js`, `src/fish-anim.js`, `src/main.js`). O resto do jogo (shaders 3C, física dos 3 jigs, câmera, ritmo, contratos, progresso salvo, 152 testes, simulador) já está maduro e funcionando bem.
2. **Os Pacotes 1, 2 e 3 exigem 0 artes novas** e podem ser entregues e validados no celular em poucos dias.
3. **O Pacote 2 (esqueleto de coluna procedural + `_steerCurve`) já funciona como o protótipo real da v2 dentro da v1** — sem jogar fora o jogo pronto. Depois de testar P1+P2+P3 no celular, teremos evidência real (não suposição) para decidir se a v1 já atingiu o nível desejado ou se vale abrir a v2 (eventualmente até em Three.js 2.5D se o limite for a geometria 2D da virada).
