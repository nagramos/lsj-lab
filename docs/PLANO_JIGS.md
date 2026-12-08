# Plano dos jigs: modelos × cores (Pacote 7, 08/12/2026)

Decidido com o Nik: as iscas são **modelos** (comportamento) com **cores** (visual + atração conforme a luz). Fonte da verdade: `src/jigs.js`. Física, ritmo, IA e Caixa leem dali.

## Modelos

| | Isca 1: Short Jig | Isca 2: Slow Jig (Zeake S-Bit 30 g) |
|---|---|---|
| Arte | `assets/jigs/jig-1..6.png` | `assets/jigs/isca2-1..6.png` |
| Origem dos números | perfil antigo Compact Bullet (jig-2) | perfil antigo Slow Flutter (jig-3) + pesquisa |
| Jerk | dardo seco e alto (Vy −150, 0,5 s) | lift curto em zigue-zague (Vy −85, 0,45 s) |
| Queda | rápida, quase reta (~7 s até o fundo) | planando "hira-hira", balanço largo (~15 s) |
| Recolhimento | rápido e reto (220 px/s) | mais lento (165 px/s), ondula e balança de lado |
| Ritmo | 2 jerks + queda | lift curto + queda longa (verde 1,8–2,8 s) |
| Alcance | 1400–1680 | 1340–1600 |
| Atração por fase | jerk 1,15 · queda 0,85 · recolh. 1,1 | jerk 0,85 · queda 1,25 · recolh. 1,0 |
| Espécie (atração e alcance de percepção) | xaréu 1,25 · robalo 0,85 · sororoca 1,5 · olho-de-boi 0,7 | xaréu 0,75 · robalo 1,2 · sororoca 0,65 · olho-de-boi 1,6 |

Os multiplicadores por espécie saíram do simulador (`docs/EQUILIBRIO.md`, Pacote 7): Short Jig = xaréu e sororoca; Slow Jig = robalo-flecha e olho-de-boi.

## Pesquisa (passo 1)

- **Puxada:** curta e mole, 1 volta, meia ou um quarto de volta de manivela, ~1 puxada por segundo; a ponta macia da vara "joga" a isca. ([Anglers Secrets](https://anglers-secrets.com/how-to-make-actions-with-slow-pitch-jigging/?amp=1), [The Fisherman](https://www.thefisherman.com/article/the-slow-pitch-fishing-center-weighted-jigs/))
- **Queda:** slow jig largo, em folha, desliza de lado e cai planando e girando na horizontal; cai mais devagar que o jig comprido. ([The Fisherman](https://www.thefisherman.com/article/the-slow-pitch-fishing-center-weighted-jigs/), [On The Water](https://onthewater.com/slow-pitch-jigging-basics))
- **Ataques:** quase todos na deslizada e na queda; isca pendurada parada quase não leva ataque. ([Anglers Secrets](https://anglers-secrets.com/how-to-make-actions-with-slow-pitch-jigging/?amp=1))
- **Peso:** o mais leve que chega ao fundo; costão 20–60 g, barco 100–300 g. ([Saltwater Sportsman](https://www.saltwatersportsman.com/howto/slow-pitch-jig/), [FishingBooker](https://fishingbooker.com/blog/?p=4073))
- **Espécies:** amberjack/*Seriola* (olho-de-boi) é alvo clássico do slow pitch; robalo ataca o jig caindo depois da pausa; xaréu e sororoca preferem isca rápida. ([FishingBooker](https://fishingbooker.com/blog/?p=4073), [Florida Sportsman](https://www.floridasportsman.com/editorial/snook-fishing-with-jigs/396413), [Saltwater Sportsman](https://www.saltwatersportsman.com/howto/work-fishing-lures-fast), [On The Water](https://onthewater.com/how-to-catch-spanish-mackerel-from-shore))
- **Zeake S-Bit** ([zeake.jp](https://zeake.jp/items/s-bit/)): de costa, 6–60 g; peso atrás e corpo assimétrico para arremessar longe; cai em hira-hira; lift em zigue-zague; "até na recolhida simples atrai com hira-hira e brilho".
- Nenhuma fonte dá tempo de queda em segundos: os números saem do jogo e do simulador.

## Cores e luz

Cada cor tem um multiplicador de atração para cada luz (sol, golden, nublado, noite), entre 0,8 e 1,2: prata e holográfica precisam de luz, glow ganha no escuro e no nublado, cores sólidas variam pouco. Tabela em `src/jigs.js` (a do Slow Jig foi aprovada pelo Nik; a do Short Jig segue a mesma lógica). A luz vem do cenário: desde o Pacote 8 cada expedição sorteia a luz de cada ponto (`rollLights`, aparência em `LIGHT_LOOK`); `SCENARIO_LIGHT` ficou só como padrão do simulador e dos testes. A Caixa mostra quanto a cor escolhida rende na luz do ponto. As cores glow ganham um halo no motor (`glowStrength`: luz × profundidade).

## Caixa

6 iscas: 3 cores de cada modelo (`BOX_LURES`). Isca perdida sai da caixa.

## Próximos passos

- Teste no celular: duração da queda do Slow Jig, leitura do recolhimento ondulando, nome definitivo da Isca 1.
- ~~Luz do cenário e glow no motor~~ (Pacote 8). Falta arte de céu por luz.
- Novos modelos: foto do Nik → arte → um bloco novo em `MODELS`.

---

## Histórico: plano anterior (5–6 iscas distintas, substituído em 08/12)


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
