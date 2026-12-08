# Plano — troca dos jigs (sem código neste pacote)

> **Atualização 08/12/2026 (Nik):** o plano de 5–6 iscas distintas abaixo foi substituído. Agora são **modelos** com **cores**: Isca 1 = **Short Jig** (`jig-1..6.png` são 6 cores dela; comportamento atual) e Isca 2 = **Slow Jig** (`isca2-1..6.png`). Próximo passo: `docs/prompts/isca2-slow-jig.md`.

Objetivo: seis iscas no total (hoje `JIGS` em `src/ui.js` lista 5; existe `assets/jigs/jig-6.png` sem perfil), cada uma com comportamento próprio no **jerk**, na **queda** e no **recolhimento**, e **atração diferente por espécie**. Os perfis atuais (`JIG_PROFILES` em `src/physics-lsj.js`, `RHYTHM_PROFILES` em `src/rhythm.js`) viram o ponto de partida. Divisão: AG = Antigravity, CL = Claude, GPT = ChatGPT.

## 1. Modelo de dados (AG)
Um único arquivo `src/jigs.js` passa a ser a fonte da verdade (UI, física, ritmo e IA leem dele). Cada isca:

```js
{ id, name, grams, note, art,
  fall:     { sinkSpeed, flutterWidth, flutterSpeed, leaf, tilt, settle },   // queda
  jerk:     { vx, vy, time, recoil },                                        // puxada
  retrieve: { speed, wobble, depthHold },                                    // recolhimento
  rhythm:   { span, steps, label },                                          // barra de ritmo
  cast:     { target: [min, max] },
  lure:     { JERK, FALL, RETRIEVE },       // multiplicador de atração por fase
  species:  { xareu, robalo_flecha, sororoca, olho_de_boi } }  // atração por espécie (1.0 = neutro)
```

`JIG_PROFILES` e `RHYTHM_PROFILES` viram *views* geradas desse arquivo (sem mudar quem os usa). Teste novo: toda isca tem todos os campos e as seis imagens existem.

## 2. Seis iscas propostas (identidade de uso)
| # | Nome (provisório) | Papel | Queda | Jerk | Recolhimento | Atrai mais | Atrai menos |
|---|---|---|---|---|---|---|---|
| 1 | Micro Dart | ariscos, canal raso | média, ondula rápido | curto | rápido e reto | sororoca | olho-de-boi |
| 2 | Compact Bullet | vento/corrente, afunda já | rápida, quase reta | seco e forte | reto | xaréu | sororoca |
| 3 | Slow Flutter | queda letal | lenta, folha seca larga | longo | lento | robalo-flecha | xaréu |
| 4 | Sardine Long | arremesso máximo, grandes | média, planeio | duplo | médio | olho-de-boi, xaréu | sororoca |
| 5 | Skipper Pencil | superfície | muito lenta | sobe pouco, "anda" | em zigue-zague perto da flor d'água | sororoca, xaréu | olho-de-boi |
| 6 | **Nova** (a definir com a arte jig-6) | fundo/cadência lenta | pesada, vertical | lento e longo | arrasta no fundo | olho-de-boi | xaréu |

Os números de cada linha saem do simulador (item 5), não de palpite: cada isca precisa ter um "nicho" mensurável.

## 3. Comportamento por fase (CL para a física; AG para a ligação)
- **Jerk:** hoje só `jerkVx/Vy/Time`. Acrescentar `recoil` (quanto a isca "volta" depois do puxão) e, para a isca de superfície, jerk que não tira a isca da película d'água.
- **Queda:** já tem `sinkSpeed/flutter/leaf/tilt/settle`; falta o planeio lateral (a Sardine Long e a nova isca) e a queda vertical pesada.
- **Recolhimento:** hoje é igual para todas. Novo: velocidade, ondulação e se a isca mantém a profundidade ou sobe.

## 4. Atração por espécie (AG)
Em `fish-ai.js`, a atração hoje é `s.triggers[jig.state] * jig.appeal`. Passa a ser `s.triggers[fase] * jig.appeal * jig.species[espécie]`. Mesma conta em `_patrol` e `_investigate`. O simulador já mede ataques por isca × espécie, então a tabela de equilíbrio mostra de cara se cada isca cumpre o papel da seção 2.

## 5. Ordem de execução (um PR por etapa)
1. `src/jigs.js` + testes de contrato, sem mudar números (AG). Comportamento idêntico ao atual com 5 iscas; a 6ª entra como cópia do jig-3 com arte nova.
2. Atração por espécie ligada em `fish-ai.js` com todos os multiplicadores em 1.0 (AG). Simulador deve dar o mesmo resultado.
3. Recolhimento por isca e `recoil` do jerk (CL), com testes de movimento em `tests/jig-motion.test.mjs`.
4. Preencher os multiplicadores e rodar `node tools/sim-balance.mjs` até cada isca ter nicho claro; atualizar `docs/EQUILIBRIO.md` (AG).
5. Arte final das 6 iscas e do ícone da caixa (GPT), integração no `ui.js` (AG).
6. Cadência de ritmo da 6ª isca e revisão das outras cinco com o teste no celular (AG + usuário).

## 6. Riscos
- A caixa de iscas e o contrato assumem 5 iscas em alguns textos (`JIGS.length`): varrer por número fixo antes da etapa 1.
- Mudar recolhimento afeta onde o jig passa perto do peixe: rodar a simulação inteira a cada etapa.

## 7. O que vai para quem
- **Antigravity (eu):** `src/jigs.js`, atração por espécie, UI da caixa, simulador, testes, Git/PR.
- **Claude (física):** recolhimento, recoil, queda com planeio e vertical pesada.
- **ChatGPT:** sprite da 6ª isca e revisão visual das seis no mesmo estilo (prompt entregue na etapa 5).
