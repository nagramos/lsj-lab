# Backlog — feedback de teste no celular (08/12)

Anotado a partir do teste do usuário no preview. Divisão: AG = Antigravity (integração/UI/dados), CL = Claude (física/câmera/shader), GPT = ChatGPT (arte).

## Equilíbrio e leitura da tela
- [x] Sororoca ataca pouco e quase nunca é fisgada (janela de 0,42 s curta; zona só na meia-água de cima). AG
- [x] Xaréus agressivos e em grupo de 2–3; reduzir o maior em ~12% e a variação de tamanho. AG
- [x] Sororoca +10% de tamanho; depois reduzir TODOS os peixes proporcionalmente (tela poluída). AG
- [x] Ataques quase simultâneos: cooldown global entre ataques e menos predadores vivos perto do jig. AG
- [x] Fisgada pela boca (≈70%), canto da boca (≈20%) e foul-hook na lateral/barbatana (≈10%). AG
- [x] Sardinhas "em pé" fora da água: o sprite vertical passa da linha d'água; limitar ângulo/posição perto da superfície. AG
- [x] Simulação em lote (node) para medir ataques/fisgadas por espécie antes de mexer em números. AG

## Câmera e arremesso
- [x] Início com zoom no jig; afastar conforme a força do arremesso sobe até o panorama atual. CL
- [x] "Degrau"/corte na transição do jig entrando na água: água freia o jig em ~0,3 s e a câmera suaviza a antecipação (Pacote 6, A13a). Confirmado no celular (08/12). CL
- [x] Caniço desenhado em curva, vergando com força, tensão e jerk (Pacote 6, A13b). CL
- [x] Peixe do fundo some atrás dos botões: reservar a base da tela (viewport com margem inferior) e mostrar o fundo acima dos botões. CL

## Fundo do mar
- [x] Fundo do mar pintado: leito do costão e da praia, algas que balançam, pedras, mexilhões, estrelas e enroscos visíveis no costão (Pacote 6). GPT + AG

## Barra de ritmo (jerk)
- [x] Hoje: marcador em ciclo fixo de 1,5 s e verde único igual para todas as iscas. Substituir por cadência por isca (ver conversa): intervalos ideais por jig, marcador reinicia a cada jerk, padrões como "2 jerks + queda". AG + CL
- [~] Parâmetros de cadência derivados do comportamento real de cada modelo (futuros Shimano Ocea etc.). AG

## Anotado após o teste do Pacote 3 (08/12)
- [x] **Trocar os jigs** (feito no Pacote 7: Short Jig × Slow Jig, 6 cores cada; plano pronto em docs/PLANO_JIGS.md, sem código): mesma quantidade total (seis), cada um com comportamento próprio no jerk, na queda e no recolhimento e atração diferente por espécie (hoje: 5 perfis em `JIG_PROFILES` e `RHYTHM_PROFILES`). AG + CL + GPT
- [x] **Robalo-flecha escasso** e **xaréu demais** ao redor da isca, às vezes. Na simulação o robalo ataca ~240 por 1000 arremessos contra ~510 do xaréu. Reduzir xaréus ativos perto do jig, subir a atração/zona do robalo. AG
- [x] Sistema de mensagens com tipos (dica, ação, perda, captura), textos curtos e molduras provisórias em CSS (Pacote 4). AG
- [x] Molduras, ícones e letras de pincel (FISGUE!, ÓTIMO!, SALTO!...) integrados (Pacote 6, A9). GPT + AG
- [x] (corrigido no Pacote 4, confirmado no celular em 08/12) Peixes do fundo ainda passam atrás da barra de força e da barra de tensão. CL
- [x] Regenerar `docs/EQUILIBRIO.md` com as janelas de mordida e o ritmo novos. AG

## Pacote 6 (08/12) — confirmar no celular
- [x] Peixes cortados acima das barras? Não (teste 08/12). Máscara mantida: é ela que impede o peixe de passar atrás da base.
- [x] Degrau na entrada da água sumiu? Sim (08/12).
- [x] Molduras e letras de pincel legíveis ao sol; zonas de tensão distinguíveis sem cor (08/12).
- [x] Slow Jig: queda de ~15 s ok; ondulação não aparecia (quase igual ao Short). Pacote 9: a folha gira de lado (`roll` em jigs.js) e balança mais.

## Pacote 7 (08/12) — confirmar no celular
- [x] Cardume se move junto e o rasante dispersa as sardinhas sem travar (08/12).
- [x] Chicotada e bote não apareciam. Pacote 9: mais fortes, e a chicotada sai a cada arrancada da briga.

## Pacote 8 (08/12) — progressão e luz
- [x] Contrato gira por expedição, sem repetir o anterior (A12a). AG
- [x] Botão "Encerrar expedição" na Caixa, com confirmação (A12b). AG
- [x] Luz do cenário sorteada por expedição (sol, golden, nublado, noite), com tint, raios e superfície; nome no card; atração da cor valendo. CL + AG
- [x] Glow como efeito no motor nas cores glow. CL
- [x] Teste no celular (08/12): noite escura demais (clareada no Pacote 9), halo ok, contrato não era visto (agora fica no botão da Caixa).
- [x] Céu e costa desenhados por luz: céu noturno e nublado do costão e praia noturna e nublada (`SKY_ART` em jigs.js; o tint vira ajuste fino). GPT + AG
- [x] Salvar progresso (troféus, recordes por espécie, contratos cumpridos, nº da expedição) em localStorage + tela de Recordes na Caixa (`src/progress.js`; `?zerar` apaga). AG

## Pacote 9 (08/12) — teste no celular e ajustes
- [x] Briga mais natural: virada suave, corrida em S com inércia por peso, troca de lado, cabeça para a linha quando arrastado (`FIGHT_MOVE`, `TURN_RATE` em fish-ai.js). CL
- [x] Sororoca ondula mais (`SPECIES_WAVE` em fish-anim.js). CL
- [x] Botão de vibração com ícone em traço branco (o emoji laranja sumia). AG
- [x] Robalo no Short Jig 0,85 → 0,95. AG
- [ ] Confirmar no celular: a briga ficou natural (virada, S, arrastado de cabeça)? Chicotada e bote aparecem? O Slow Jig agora se distingue do Short? O robalo voltou? Céus por luz combinam com a cena? Recordes e contrato no HUD claros?
- [x] Movimento natural fora da briga (patrulha e investigação) com a mesma virada suave: conferir se basta ou se precisa de mais. CL

## Pacote 10 (09/12) — fluidez fora da briga e equilíbrio
- [x] Patrulha, investigação, rasante, bote e fuga suavizados: histerese de lado na investigação, `flipThreshold` maior, agilidade e tetos de velocidade ajustados para nada cruzar a tela rápido demais. CL
- [x] Ondulação por velocidade em `FishAnim` com diferença nítida entre planagem lenta e fuga/perseguição. CL
- [x] Equilíbrio validado em 3 seeds (7, 11, 12) por luz (`sol`, `golden`, `nublado`, `noite`) e entre modelos (`±15%`). AG
- [x] Teste no celular (09/12): chicotada/bote, Slow Jig × Short, robalo, céus e HUD aprovados; na virada o achatamento em `scale.x` gera "efeito papel" e a briga ainda pode ser mais natural → resolvido no Pacote 11 com vistas `front`/`back` (`fitPose` por altura) + padrão replicável de N vistas para novos peixes.

## Pacote 11 (09/12) — vistas `front`/`back`, padrão N vistas e briga em U
- [x] `src/fish-anim.js` + `src/main.js`: `fitPose` ajusta `front`/`back` por `swimH`, `poseFor` tem fallback automático quando falta arte, e `turnTransform` evita efeito papel (`|face| < 0.55` usa `front`/`back` quando houver, ou piso 0.48 + leve inclinação no fallback). CL + AG
- [x] `docs/PROMPTS_ARTE.md`: padrão em 2 níveis (figurantes 1–2 vistas; predadores caçados: `swim` + 5 poses + `front`/`back`) e 1º prompt pronto do piloto (`xareu`). AG
- [x] `src/fish-ai.js`: `smoothSide` + arco vertical em U (`uTurnArc`, `sideRate`) na troca de `runSide` durante a briga. CL
- [x] ChatGPT: `front` e `back` gerados e integrados para os 4 predadores (`xareu`, `robalo_flecha`, `olho_de_boi`, `sororoca`). GPT + AG
- [ ] Celular: validar a virada com `front`/`back` e a curva em U da briga no celular.

## Virada contínua (26/12) — animação sem "troca de figura"
- [x] `src/fish-turn.js`: o peixe vira em profundidade, com a cabeça na frente e o corpo atrás, usando a mesma imagem lateral; `front`/`back` só cobrem o meio da virada. O corpo tem volume na dobra. CL
- [x] Tempo de virada por espécie e peso (`TURN.time`, `TURN.heavy`); metade das viradas mostra as costas (o campo `turnBack` nunca chegava ao desenho). O corpo não empina mais ao inverter o lado. CL
- [x] Troca de pose com transição curta (`POSE_FADE`; bote em 0,05 s) e mais movimento sobre as poses desenhadas (`ART_WAVE`). CL
- [x] Modo de teste `#peixes` (`src/fish-lab.js`): cada ação de cada espécie, com câmera lenta. CL
- [x] Celular (26/12): 58 a 60 FPS com a virada nova.

## Ações com corpo único (26/12)
- [x] Bote, sacudida, salto e cansaço são movimentos do mesmo corpo (`MODES` em `src/fish-anim.js`), sem trocar de desenho. O corpo dobra ao longo da espinha (`bendSpine`), com o comprimento conservado. CL
- [x] Boca aberta com o corpo idêntico ao do nado: `assets/peixes/<especie>_mouth.png`, gerada das artes atuais por `tools/mouth-art.py` (nado + cabeça da arte `strike`). CL
- [x] O anzol e a linha seguem a boca desenhada, também na dobra (`drawnHook`). CL
- [x] O jogo não carrega mais `strike`, `shake`, `jump` e `tired` (16 imagens a menos, 4 novas). Os arquivos ficam no repositório: `strike` é a fonte da boca; os outros três estão sem uso. CL
- [ ] Celular: validar bote, sacudida, salto e cansaço no modo `#peixes` e numa briga.

## Nado em curva (26/12)
- [x] Patrulha, rasante, fuga e aproximação da isca: o peixe só anda para onde a cabeça aponta (`_swim` e `SWIM` em `src/fish-ai.js`). Para voltar, vira em profundidade sem parar e desenha um arco na tela. Substitui a ideia do PR #39. CL
- [x] Bote: com a isca na boca o peixe invertia de lado umas 4 vezes por segundo; agora só troca se a isca passar para trás do corpo. CL
- [x] `tools/sim-motion.mjs`: mede nado de ré, paradas na virada e inversões por minuto. CL
- [x] Equilíbrio refeito: alcance do robalo 276 e do olho-de-boi 312, gatilhos do olho-de-boi 5% menores (ver `docs/EQUILIBRIO.md`). CL
- [ ] Celular: validar o nado e o bote.

## Comportamento por espécie, parte 1 (27/12): nadar e chegar na isca
- [x] Patrulha própria (`STYLE` em `src/fish-ai.js`): xaréu cruza a água em grupo; robalo fica parado num posto; sororoca dá disparadas; olho-de-boi às vezes sobe do fundo. CL
- [x] Chegada própria (`APPROACH`): xaréu rodeia a isca; robalo freia por baixo e hesita; sororoca chega em ziguezague; olho-de-boi sobe quase na vertical. CL
- [x] `STYLE.notice` acerta a frequência de ataques sem mexer no jeito de nadar. CL
- [ ] Celular: dá para reconhecer cada espécie só pelo movimento?

## Comportamento por espécie, parte 2 (27/12): a briga
- [x] Briga própria (`FIGHT_STYLE` em `src/fish-ai.js`): xaréu em corridas longas de lado; robalo arranca para baixo, depois salta e sacode; sororoca corre mais e corta o rumo; olho-de-boi puxa para o fundo em bombadas. CL
- [x] A briga usa o nado em curva, e a linha arrasta o peixe por cima dele. Recolhido sem correr, o peixe vira a cabeça para a linha e fica assim até a próxima corrida. CL
- [x] O xaréu invertia de lado 98 vezes por minuto de briga; agora são 17. Medido com `tools/sim-fight.mjs`. CL
- [ ] Celular: a briga de cada espécie parece diferente na mão?

## Próximo pacote — 3C: Shaders e Efeitos (em aberto)
- [ ] **Shaders WebGL/PixiJS e Efeitos:** refinar ondas, refração subaquática, *god rays* (raios de luz), partículas e feedback visual de fisgada/salto sem pesar no FPS mobile. CL + AG

## Futuro (salvo para etapas seguintes)
- [ ] **3A — Novas iscas e cadências reais:** derivar parâmetros de cadência de modelos reais em `JIG_PROFILES` / `RHYTHM_PROFILES`, UI da Caixa, simulação de equilíbrio e novos sprites. AG + CL + GPT
- [ ] **3B — Novos peixes predadores:** expandir catálogo além dos 4 predadores atuais usando o padrão de N vistas (`docs/PROMPTS_ARTE.md`). GPT + CL + AG
- [ ] **Manutenção e validação:** validar PR #51 (HUD limpo) e Pacote 11 no celular, bumpar `CACHE_NAME` em `sw.js` se o PWA mantiver cache antigo, e fazer triagem dos PRs antigos abertos (`#39` e `#4`). AG
