# Prompt salvo — Antigravity: investigação de fluidez e comportamento dos peixes

**Status (09/12):** pronto para colar no Antigravity. Pedido do Nik depois do reteste do Pacote 9.
Base: branch `feat/pacote-10-fluidez` (ou a `main` depois do merge do Pacote 10).

Divisão: Antigravity investiga e propõe (relatório + protótipos opcionais numa branch própria);
Claude implementa o que o Nik aprovar; ChatGPT só entra se a solução pedir arte nova (poses, quadros de animação).

```
Você é o Antigravity no projeto nagramos/lsj-lab (jogo de pesca LSJ 2.5D, PixiJS 8 pelo CDN, JS puro, sem build, testes com `npm test`).
Leia AGENTS.md primeiro e siga as regras (nunca commit na main; branch `docs/investigacao-peixes` ou `feat/...`; PR só se eu pedir).

Objetivo: investigar a fundo a FLUIDEZ e o COMPORTAMENTO dos peixes e me entregar um relatório completo com diagnóstico, soluções e sugestões priorizadas. Não precisa implementar tudo; quero entender o problema e escolher.

O que eu vejo no celular (reteste do Pacote 9):
1. A briga melhorou, mas está desigual entre as espécies (umas parecem naturais, outras não).
2. A chicotada de cauda (arrancada) e o bote (ataque esticado) NÃO aparecem para mim.
3. O Slow Jig quase não se distingue do Short Jig na tela.
4. O robalo-flecha aparece pouco (uma vez em duas partidas), embora o simulador diga que ele é o que mais ataca.
5. Quero que patrulha, investigação e fuga tenham a mesma suavidade da briga e que nada atravesse a tela rápido demais.

Arquivos para ler (só estes, salvo necessidade):
- src/fish-ai.js: estados (PATROL, INVESTIGATE, STRIKE, HOOKED, FLEE), SPECIES (velocidades, zonas, gatilhos), FIGHT_MOVE, TURN_RATE, PATROL, FLEE, SWIM_MOVE (novo no Pacote 10: nado com inércia fora da briga), APPROACH, RAID, SCHOOLING, _orient, _steer, _swim.
- src/fish-anim.js: ondulação procedural (MODES, SPECIES_WAVE), KICK (chicotada), STRIKE_FX (bote), artScale (a deformação cai para 25% quando há pose desenhada), poseFor.
- src/main.js: createFishView / animateFishView (MeshPlane deformável), syncFishViews, culling pela câmera.
- src/camera.js: a câmera segue o jig com mola (followTime 0,3 s) e lookAhead; zoom 1,6 na queda.
- src/physics-lsj.js e src/jigs.js: perfis Short × Slow (fall, retrieve, roll).
- tools/sim-balance.mjs e docs/EQUILIBRIO.md: simulador e números por espécie e por luz.
- docs/BACKLOG.md (Pacotes 7, 9 e 10) e docs/PLANO_PACOTES.md.

O que investigar e responder:
A. Briga por espécie: compare xaréu, robalo, sororoca e olho-de-boi (runSpeed, dir, run/rest, FIGHT_MOVE.turn, salto, shake, o empurrão vertical do olho-de-boi). Qual parece menos natural e por quê? Proponha parâmetros por espécie (tabela) baseados no comportamento real de cada peixe em LSJ.
B. Chicotada e bote invisíveis: meça em px de tela (celular retrato e paisagem, zoom da câmera) quanto o corpo deforma e por quanto tempo. Verifique se artScale, a troca de textura para a pose 'strike', a curta duração da mordida ou a câmera estão escondendo o efeito. Proponha como torná-los legíveis (amplitude, duração, rastro de bolhas, risco de velocidade, leve câmera lenta, tremor, som/vibração).
C. Slow × Short na tela: a câmera segue o jig de perto, então o balanço lateral (flutterWidth) some na tela? Meça o deslocamento do jig em relação à tela nos dois modelos. Proponha mudanças de câmera (filtrar a oscilação, zona morta) e/ou de física/visual (roll, inclinação, brilho de flanco, rastro) para que a queda hira-hira do Slow seja óbvia.
D. Robalo raro: compare o simulador (o robô deixa a isca afundar até 0,1–0,95 da lâmina) com um jogador que trabalha raso e rápido (ex.: workDepth 0,05–0,3 e 5 jerks antes de recolher: o robalo cai para metade). Verifique também se a câmera/culling esconde o robalo (zona 0,4–0,92, velocidade 50, a mais lenta). Proponha: zona e home do robalo, velocidade de patrulha, atração por luz/estrutura (costão), ou um modo do simulador que imite o jogador humano.
E. Fluidez fora da briga: avalie SWIM_MOVE (virada limitada, aceleração, teto de cruzeiro e de fuga), a troca de lado do sprite (_orient, flipX, TURN_RATE), o pitch (rate 10) e a transição entre estados (raid → patrol, strike → flee, investigate → strike). Aponte trancos, viradas no lugar, peixes "deslizando" de lado ou de ré, e onde a ondulação não acompanha a velocidade.
F. Desempenho no celular: custo de MeshPlane por peixe, culling, número de vértices; sugira limites.

Entregáveis:
1. docs/INVESTIGACAO_PEIXES.md com: diagnóstico por item (A–F), evidência (números, trechos de código com arquivo:linha, medições), causa provável, solução recomendada e alternativas, risco para o equilíbrio (rodar `node tools/sim-balance.mjs` em 3 seeds, 7/11/12, e com `--light` se mexer em atração; meta ±15% por espécie).
2. Uma lista priorizada (impacto × esforço) dividida em: Antigravity (fluxo/UI/dados/testes), Claude (física, câmera, animação, shaders) e ChatGPT (arte), com o prompt pronto para cada parte que for para o Claude ou o ChatGPT (ChatGPT: inglês, curto, estilo "Naturalista pintado", um por vez).
3. Opcional: protótipo das 2 soluções de maior impacto numa branch própria, com `npm test` passando, sem tocar em src/ui.js nem no CSS dos botões (outra frente mexe neles).
4. Perguntas objetivas de teste no celular para eu validar cada solução.

Seja objetivo; leia só o necessário; no início diga em 2 linhas se vale uma conversa nova e qual agente é ideal para cada parte.
```
