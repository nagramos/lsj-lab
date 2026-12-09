# Plano dos Pacotes 5 a 7

Base: `main` após o Pacote 4 (PR #12), `docs/AUDITORIA.md` (branch `docs/auditoria`), `docs/BACKLOG.md`, `docs/EQUILIBRIO.md` e `docs/PLANO_JIGS.md`.
Prioridades: **1) naturalidade dos peixes, 2) UI/UX no celular**, depois câmera, desempenho e iscas.
Donos: **AG** = Antigravity (UI, dados, contratos, testes, Git), **CL** = Claude (física, câmera, IA de movimento), **GPT** = ChatGPT (só arte, prompt pronto).
Esforço: P (≤ meio dia), M (1 dia), G (> 1 dia). Risco: B/M/A.

> **Status (09/12):** Pacotes 5–10 mergeados. Pacote 11 (vistas `front`/`back` na virada, padrão N vistas e curva em U na briga) feito na branch `feat/pacote-11-polimento`, aguardando teste no celular e PR. Próximo: Pacote 12, prompt em `docs/prompts/pacote-12-artes-e-novas-especies.md`.

## Regras de cada pacote
- Uma branch por pacote, um commit por item, nunca na `main`. `npm test` (139 testes hoje) e `node tools/sim-balance.mjs` antes do PR. PR só quando o usuário pedir.
- Mudança de IA ou de iscas: rodar o simulador e comparar com a tabela "Depois do Pacote 4" de `docs/EQUILIBRIO.md` (xaréu 386, robalo 346, olho-de-boi 354, sororoca 239 ataques por 1000 arremessos). Tolerância: ±15% por espécie; fora disso, ajustar antes de seguir.
- O ambiente não roda navegador: a validação visual é do usuário, pelo preview em artifact, e eu republico os arquivos alterados a cada etapa.
- Uma conversa nova por pacote.

## Ajustes em relação ao Top 10 da auditoria
- **A5 (fuga em arco)** não estava no Top 10, mas é parte do mesmo código de naturalidade (`_flee`): entra no Pacote 5.
- **A8 (peixes mais escuros com a profundidade)** ficou fora do Top 10; custa pouco e dá leitura de profundidade: entra no Pacote 6.
- **A15 (bug de `spaceHold`)** é pequeno e pode travar a entrada: entra no Pacote 6.
- **A12 (rotação de contratos / encerrar expedição)** fica **fora** dos três pacotes (candidato ao Pacote 8): não é naturalidade nem UI crítica.

---

## Pacote 5 — Peixes Vivos (IA e naturalidade)
Arquivo principal: `src/fish-ai.js` (+ `tools/sim-balance.mjs` e um teste novo `tests/fish-ai.test.mjs`). Sem arte.

| # | Item | Dono | Esforço | Risco | Observação |
|---|---|---|---|---|---|
| 1 | **A2** Traços individuais (`speedFactor` 0,85–1,15, `boldness` 0,7–1,3, `patience` 0,8–1,2) sorteados em `_createPredator` | AG | P | B | Base dos itens seguintes; `boldness` mexe em `appeal`, `patience` em `window`/tempo de investigação. Média ≈ 1 para não deslocar o equilíbrio. |
| 2 | **A3** `wariness` (desconfiança que sobe após bote errado/escape e decai devagar) | AG | P | M | Reduz `appeal` e `window` daquele indivíduo. Cuidado: acumular demais derruba ataques/min; limitar a 0,35 e medir. |
| 3 | **A1** Patrulha orgânica em `_patrol`: *wander* suave no alvo, variação de velocidade, pausas e planagens curtas | CL | M | M | Determinístico com `rng` injetado (testes e simulador). Peixe parado reduz encontros com o jig: conferir no simulador. |
| 4 | **A5** Fuga em arco/mergulho para fundo ou sombra com desaceleração exponencial em `_flee` | CL | P | B | Mantém `f.stateTime > 2.5` como teto e o `cooldown`; só muda a trajetória. |
| 5 | **A4** Investigação e bote por espécie em `_investigate`/`_strike`: emboscada por baixo/diagonal (robalo-flecha, olho-de-boi), perseguição lateral rápida (sororoca, xaréu), com hesitação/aceleração antes do bote | CL | M | A | É o item que mais pode mexer em fisgada/ataque: a janela de mordida e o ponto da boca (`bodyPoint`) não mudam, só a aproximação. Conferir `tests/hook-point.test.mjs` e a tabela do simulador. |

**Ordem:** 1 → 2 → 3 → 4 → 5 (traços primeiro, porque os outros leem deles; o bote por último, por ser o de maior risco).
**Saída:** `docs/EQUILIBRIO.md` com seção "Depois do Pacote 5"; testes novos de contrato (traços dentro das faixas, `wariness` decai, fuga termina em `PATROL`, API pública do `FishManager` intacta).
**Confirmar no celular:** peixes parecem vivos sem ficar lentos demais? O robalo ainda aparece na queda? Alguma fuga "voa" para fora da tela?
**GPT:** nada neste pacote. **Pedir já, para chegar a tempo no Pacote 6:** poses de xaréu, robalo-flecha e olho-de-boi (prompt da auditoria, seção 7, a replicar por espécie) e molduras/letras de pincel (`docs/PROMPTS_ARTE.md`).

---

## Pacote 6 — Cena viva e interface (UI/UX e câmera)
> **Status (08/12):** feito na branch `claude/project-thread-w481ov`, um commit por item (A15, A10, A11, A8, A13a, A13b, A14, A9 + ícones, fundo do mar, poses A7 das 3 espécies). Falta o teste no celular e o PR.
Arquivos: `src/ui.js`, `src/main.js`, `src/physics-lsj.js`, `src/camera.js` (quando houver), estilos.

| # | Item | Dono | Esforço | Risco | Observação |
|---|---|---|---|---|---|
| 1 | **A15** Limpar `spaceHold` ao abrir caixa/captura | AG | P | B | Correção pontual, antes de mexer na UI. |
| 2 | **A10** Acessibilidade: hachura/ícone nas zonas de perigo da tensão, borda tracejada na zona ideal do ritmo, vibração opcional em `strike`/`jump`/`hooked` | AG | P | B | Não depende de arte. |
| 3 | **A11** Micro-tutorial contextual nos 2 primeiros arremessos (dispensável) | AG | P | B | Texto curto: "acerte o verde para atrair", "ceda linha no salto". Usa a fila de mensagens do Pacote 4. |
| 4 | **A9** Molduras 9-slice e letras de pincel (FISGUE!, ÓTIMO!, SALTO!…) no lugar do CSS provisório | GPT + AG | P | M | Depende da arte do ChatGPT; se atrasar, o CSS provisório continua. Conferir legibilidade ao sol e em tela pequena. |
| 5 | **Fundo do mar**: integrar a arte do leito (areia, pedras, algas) e enroscos visíveis | GPT + AG | P | M | Prompts já em `docs/PROMPTS_ARTE.md`. Ajustar `tint` para não competir com os peixes. |
| 6 | **A8** Escurecimento leve dos peixes por profundidade (`tint` por `depthOf(f.y)`) | AG | P | B | Combina com o fundo novo. |
| 7 | **A13a** Suavizar o "degrau" na entrada da água (`vx *= 0.12` e `vy *= 0.4` instantâneos no splash; `lookAhead` da câmera) | CL | M | M | Pedir ao usuário um vídeo de tela do arremesso forte; sem vídeo, tratar como hipótese. Testes em `tests/camera.test.mjs` e `tests/jig-motion.test.mjs`. |
| 8 | **A13b** Curva do caniço (quadrática da base do costão até `ROD_TIP`, reage a `power` e `tension`) | CL | M | M | Só visual; não altera a física do jig. |
| 9 | **A14** Pular `animateFishView` de peixe fora da câmera; `glow` só quando `fx.flash > 0` | CL | P | B | Medir pelo preview; sem navegador automatizado, validar só pelo usuário. |

**Ordem:** 1 → 2 → 3 → 6 → 7 → 8 → 9, e 4/5 entram quando a arte chegar (podem ser os últimos commits, sem bloquear o PR).
**Confirmar no celular:** peixes cortados acima das barras (se sumirem, remover `fishLayer.mask`), degrau na água, legibilidade das molduras, zonas de tensão distinguíveis sem cor.

---

## Pacote 7 — Fauna completa e troca dos jigs
> **Status (08/12):** A6 (cardume + rasante) e a animação do A7 (chicotada de cauda na fuga/rasante, bote que estica e inclina) feitos na branch `claude/project-thread-710vvs`. Jigs: Short × Slow Jig já feitos (ver `docs/PLANO_JIGS.md`). Falta o teste no celular e o PR.
Arquivos: `src/fish-ai.js`, `src/fish-anim.js`, novo `src/jigs.js`, `src/physics-lsj.js`, `src/rhythm.js`, `src/ui.js`, `tools/sim-balance.mjs`.

| # | Item | Dono | Esforço | Risco | Observação |
|---|---|---|---|---|---|
| 1 | **A6** Cardume com coesão/alinhamento e rasante de predador (dispersão) | CL | M | M | Só depois do Pacote 5 (predador já com `wander`). Cuidado com custo por frame no celular. |
| 2 | **A7** ~~Poses desenhadas das 3 espécies restantes~~ (integradas no Pacote 6) + chicotada de cauda e boca aberta em `FishAnim` | GPT + AG + CL | M | M | Código pode entrar sem a arte (cai na deformação senoidal atual). |
| 3 | **Jigs etapa 1:** `src/jigs.js` como fonte única; `JIG_PROFILES`/`RHYTHM_PROFILES` viram *views*; 6ª isca como cópia do jig-3 com arte nova; testes de contrato | AG | M | M | Números idênticos aos atuais: o simulador deve repetir a tabela. Varrer `JIGS.length`/"5 iscas" antes. |
| 4 | **Jigs etapa 2:** atração por espécie ligada em `fish-ai.js` (`triggers[fase] * appeal * species[espécie]`), tudo em 1,0 | AG | P | B | Simulador deve dar o mesmo resultado. |
| 5 | **Jigs etapa 3:** recolhimento por isca, `recoil` do jerk, queda com planeio e vertical pesada | CL | M | A | Muda por onde o jig passa perto do peixe: rodar o simulador completo a cada ajuste. `tests/jig-motion.test.mjs` ampliado. |
| 6 | **Jigs etapa 4:** preencher multiplicadores, calibrar o nicho de cada isca no simulador, atualizar `docs/EQUILIBRIO.md` | AG | M | M | Meta: cada isca com "atrai mais/menos" mensurável (seção 2 do plano dos jigs). |
| 7 | **Jigs etapa 5:** arte final das seis iscas e do ícone da caixa | GPT + AG | P | M | Prompt entregue no início do pacote; integração no `ui.js`. |
| 8 | **Jigs etapa 6:** cadência de ritmo da 6ª isca e revisão das outras cinco com teste no celular | AG + usuário | P | M | Fecha o pacote. Se a arte atrasar, etapas 7–8 viram o Pacote 8. |

**Ordem:** 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8. A fauna vem antes das iscas porque as iscas mudam o equilíbrio medido; calibrar só uma vez, com os peixes já finais.

---

## Pacote 8 — Progressão e luz do cenário (08/12)
> **Status (08/12):** mergeado (PR #19). Teste no celular feito no Pacote 9.
Arquivos: novo `src/contracts.js`, `src/jigs.js`, `src/ui.js`, `src/main.js`, `src/scene-water.js`, `tools/sim-balance.mjs`, testes `tests/contracts.test.mjs` e `tests/jigs.test.mjs`. Sem arte nova.

| # | Item | Dono | O que ficou |
|---|---|---|---|
| 1 | **A12a** Rotação de contratos | AG | 12 contratos em `CONTRACTS` (peso acima de X kg, N espécies, N capturas com a mesma isca ou modelo, captura numa luz/cenário). Sorteado por expedição sem repetir o anterior; progresso (`1/3`) na Caixa, na cartela e no fim. |
| 2 | **A12b** Encerrar expedição | AG | Botão "🏁 Encerrar expedição" na Caixa (só com o jig na mão), confirmação no próprio botão, abre o fim com troféus e contrato. "Nova expedição" sorteia contrato e luz e reabre a Caixa. |
| 3 | **Luz do cenário** | CL + AG | `rollLights` sorteia a luz de cada ponto por expedição (sol 30%, golden 30%, nublado 20%, noite 20%); contrato que pede luz garante essa luz em um ponto. `LIGHT_LOOK`: tint multiplicado nas camadas (custo zero por frame), raios mais fortes ao sol e apagados à noite, superfície com `uTint`. Card mostra a luz e uma prévia (filtro CSS) e a Caixa mostra quanto a cor rende nessa luz. `?luz=noite` força a luz para teste. |
| 4 | **Glow** | CL | Halo (sprite com degradê radial, blend add, sem filtro) atrás das cores glow, cor verde ou azul, força = luz × profundidade, pulso lento. |
| 5 | Docs | AG | Plano, backlog, equilíbrio por luz e prompt do próximo pacote. |

## Pacote 9 — Teste no celular, progresso salvo e céu por luz (08/12)
> **Status (08/12):** feito na branch `feat/pacote-9-celular-progresso`, falta o reteste no celular e o PR. Prompt da conversa seguinte: `docs/prompts/pacote-10-fluidez.md`.
Arquivos: novo `src/progress.js`, `src/fish-ai.js`, `src/fish-anim.js`, `src/physics-lsj.js`, `src/jigs.js`, `src/scene-water.js`, `src/ui.js`, `src/messages.js`, `src/main.js`; testes `tests/progress.test.mjs`, `tests/fight-motion.test.mjs`, `tests/jigs.test.mjs`; arte `assets/cenarios/costao-ceu-noite.jpg`, `costao-ceu-nublado.jpg`, `praia-noite.jpg`, `praia-nublado.jpg`.

| # | Item | Dono | O que ficou |
|---|---|---|---|
| 1 | Pendências do teste no celular | CL + AG | Respostas de 08/12 no BACKLOG. Briga mais natural (`FIGHT_MOVE`, `TURN_RATE`: virada suave, corrida em S com inércia por peso, troca de lado, cabeça para a linha quando arrastado), chicotada a cada arrancada e bote mais esticado (`KICK`, `STRIKE_FX`), sororoca ondula mais (`SPECIES_WAVE`), Slow Jig gira de lado (`roll`), noite mais clara, contrato sempre no botão da Caixa, botão de vibração em ícone branco, robalo 0,95 no Short Jig. |
| 2 | Progresso salvo | AG | `src/progress.js` (localStorage `lsj-lab:progress`, v1, à prova de storage bloqueado ou JSON quebrado): 10 troféus, recorde por espécie, contratos cumpridos (um por expedição), nº da expedição e totais. Aviso "Recorde de …" ao bater uma marca. Tela 🏆 Recordes na Caixa. `?zerar` apaga. |
| 3 | Céu por luz | GPT + CL | `SKY_ART` em `jigs.js` ({ file, horizon }): céu noturno e nublado do costão e praia noturna e nublada. Carga sob demanda ao abrir o ponto; cada arte alinha pelo próprio horizonte; com arte própria o céu recebe só 25% do tint. Sol e golden seguem com a arte original. |
| 4 | Docs | AG | Plano, backlog, equilíbrio e prompt do Pacote 10. |

## Pacote 10 — Fluidez fora da briga e equilíbrio por luz (09/12)
> **Status (09/12):** feito na branch `feat/pacote-10-fluidez`, aguardando reteste no celular e PR. Prompt da conversa seguinte: `docs/prompts/pacote-11-polimento.md`.
Arquivos: `src/fish-ai.js`, `src/fish-anim.js`, testes `tests/fish-ai.test.mjs`, `tests/fish-anim.test.mjs`, docs (`PLANO_PACOTES.md`, `BACKLOG.md`, `EQUILIBRIO.md`, `prompts/pacote-11-polimento.md`). Sem arte nova.

| # | Item | Dono | O que ficou |
|---|---|---|---|
| 1 | Fluidez fora da briga | CL | Patrulha, investigação, rasante, bote e fuga suavizados: histerese de lado e `flipThreshold` maior em `_investigate`, menor agilidade de aceleração em `_investigate`/`_flee`/`_raid`/`_strike`, teto de velocidade em `_flee` e `sororoca`/`sardinha` para nada cruzar a tela rápido demais; ondulação em `FishAnim` mais expressiva entre planagem e fuga. |
| 2 | Equilíbrio (3 seeds × luz) | AG | `sim-balance` rodado em 3 seeds (7, 11, 12) nas 4 luzes: `olho_de_boi` (217–290) e `sororoca` (354–532) dentro do alvo (multiplicadores de `jigs.js` já calibrados); comparação de modelos dentro de ±15%. |
| 3 | Docs e prompt | AG | Plano, backlog, equilíbrio e prompt do Pacote 11 atualizados. |

## Pacote 11 — Vistas `front`/`back`, padrão N vistas e briga em U (09/12)
> **Status (09/12):** feito na branch `feat/pacote-11-polimento`, aguardando teste no celular e PR. Prompt da conversa seguinte: `docs/prompts/pacote-12-artes-e-novas-especies.md`.
Arquivos: `src/fish-anim.js`, `src/main.js`, `src/fish-ai.js`, `tests/fish-anim.test.mjs`, `tests/fight-motion.test.mjs`, `docs/PROMPTS_ARTE.md`, `docs/PLANO_PACOTES.md`, `docs/BACKLOG.md`, `docs/EQUILIBRIO.md`. Sem arte nova integrada ainda (1º prompt pronto do piloto `xareu` entregue).

| # | Item | Dono | O que ficou |
|---|---|---|---|
| 1 | Vistas `front`/`back` na virada | CL + AG | `fitPose` ajusta `front`/`back` por `swimH`; `poseFor` tem fallback automático quando falta arte; `turnTransform` em `|face| < 0.55` usa `front`/`back` (quando houver) ou piso 0,48 + leve inclinação no fallback, eliminando o "efeito papel". |
| 2 | Padrão prático (N vistas) | AG + GPT | Fluxo em 2 níveis documentado em `docs/PROMPTS_ARTE.md` (figurantes 1–2 vistas; predadores caçados: `swim` + 5 poses + `front`/`back`) e 1º prompt pronto do piloto `xareu` (`front`/`back`). |
| 3 | Briga mais natural (curva em U) | CL | `smoothSide` + arco vertical em U (`sideRate`, `uTurnArc`) na troca de `runSide` em `src/fish-ai.js`. |
| 4 | Docs, equilíbrio e prompt | AG | `npm test` (139/139), `sim-balance.mjs` (sem `--light` e `--light` nas 4 luzes, tudo dentro de ±15%), docs atualizados e prompt do Pacote 12 salvo. |

---

## Quadro resumo (donos por pacote)
| Pacote | Antigravity (AG) | Claude (CL) | ChatGPT (GPT) |
|---|---|---|---|
| 5 | A2, A3, simulador, testes, docs | A1, A5, A4 | nada (pedir poses e molduras) |
| 6 | A15, A10, A11, A8, integração das molduras e do fundo | A13a, A13b, A14 | molduras 9-slice, letras de pincel, fundo do mar |
| 7 | A7 (parte código), jigs 1, 2, 4, 6, 8, UI da caixa | A6, A7 (animação), jigs 3 | poses das 3 espécies, 6ª isca e revisão das seis |
| 8 | A12a, A12b, docs | luz do cenário, glow | nada |
| 9 | progresso salvo, HUD, docs | briga natural, chicotada, roll do Slow Jig, céu por luz | 4 céus/cenas por luz |
| 10 | equilíbrio 3 seeds × luz, testes, docs | fluidez fora da briga, ondulação por velocidade | nada |
| 11 | `POSE_ART`/fallback, padrão N vistas, equilíbrio `--light`, docs | `fitPose` por `swimH`, `turnTransform`, curva em U na briga | piloto `xareu` (`front`/`back`) |

## Riscos transversais
- Sem navegador automatizado, nenhum ganho de game feel é validado antes do usuário; por isso cada pacote termina com 3–4 perguntas objetivas para o teste no celular.
- O simulador não captura fadiga, aglomeração visual, padrões de ritmo multi-passo nem enrosco (auditoria, item 16); não tratar o equilíbrio como fechado só porque a tabela bateu.
- Arte do ChatGPT é caminho crítico para A9, fundo, A7 e jigs 7: pedir cedo e manter fallback provisório.
- `docs/AUDITORIA.md` ainda está só na branch `docs/auditoria`; vai para `main` em PR próprio de documentação.
