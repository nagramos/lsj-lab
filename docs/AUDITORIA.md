# Auditoria Técnica e de Game Feel — LSJ Lab (até Pacote 4)

> **Data:** 08/12/2026 | **Branch:** `docs/auditoria` | **Base:** `main` após Pacote 4  
> **Validação automática:** `npm test` — **47/47 testes passando** | `node tools/sim-balance.mjs` — referência em `docs/EQUILIBRIO.md` (Pacote 4).

---

## 1. Naturalidade dos Peixes (Prioridade Máxima)

### 1.1 Patrulha, Fuga, Investigação, Bote e Briga
1. **Patrulha em rotas retas e velocidade constante por espécie**
   - **Sintoma:** Os peixes nadam em linha reta de um ponto a outro, com a mesma velocidade e sem pausas ou curvas orgânicas.
   - **Causa no código:** [`src/fish-ai.js:353-371`](src/fish-ai.js#L353-L371) (`_newPatrolTarget` sorteia apenas `tx, ty` aleatórios; `_patrol` chama `_steer` com `s.speed * this.u` fixo e agilidade `1.5`).
   - **Sugestão objetiva:** Adicionar *wander* (ruído suave no ângulo/alvo), variação de velocidade (aceleração/desaceleração e breves pausas/planagens) e micro-ondas na trajetória.
   - **Esforço:** M | **Dono:** CL

2. **Falta de personalidade / variação por indivíduo**
   - **Sintoma:** Todos os peixes da mesma espécie reagem igual a cada arremesso (mesma curiosidade, timidez, velocidade de nado e janela de ataque).
   - **Causa no código:** [`src/fish-ai.js:272-287`](src/fish-ai.js#L272-L287) (`_createPredator` só varia `scale` e `weightKg`; não há traços individuais como `boldness`, `speedFactor`, `curiosity`).
   - **Sugestão objetiva:** Sortear na criação do peixe multiplicadores individuais (`speedFactor` 0.85–1.15, `boldness` 0.7–1.3, `patience` 0.8–1.2) e usá-los em `_patrol`, `_investigate` e `_strike`.
   - **Esforço:** P | **Dono:** AG

3. **Sem memória de engano (peixe fisgado/errado não fica arisco)**
   - **Sintoma:** Um peixe que errou o bote ou escapou volta a atacar exatamente com a mesma facilidade após `cooldown` de 6–10 s.
   - **Causa no código:** [`src/fish-ai.js:449-460`](src/fish-ai.js#L449-L460) (`_startFlee` apenas define `cooldown` e não registra histórico de rejeição/engano).
   - **Sugestão objetiva:** Adicionar `wariness` (desconfiança acumulada por peixe, decaindo devagar com o tempo) que reduz `appeal` e `window` nas próximas investigações daquele indivíduo.
   - **Esforço:** P | **Dono:** AG

4. **Investigação e bote sincronizados / mecânicos**
   - **Sintoma:** O peixe "cola" atrás do jig a uma distância fixa (`gap`) e depois dá um bote direto no ponto exato da boca, sempre no mesmo ritmo.
   - **Causa no código:** [`src/fish-ai.js:408-429`](src/fish-ai.js#L408-L429) (`_investigate` mantém `jig.x + side * gap` fixo) e [`src/fish-ai.js:437-447`](src/fish-ai.js#L437-L447) (`_strike` usa `agility = 14` direto na boca).
   - **Sugestão objetiva:** Variar o ângulo de aproximação (por baixo/diagonal em emboscada para robalo e olho-de-boi; lateral/rápida para sororoca/xaréu) e incluir uma breve hesitação/aceleração antes do bote.
   - **Esforço:** M | **Dono:** CL

5. **Fuga sempre em linha reta para a borda mais distante da vara**
   - **Sintoma:** Ao errar o bote ou escapar, o peixe foge em linha reta até a borda lateral.
   - **Causa no código:** [`src/fish-ai.js:449-470`](src/fish-ai.js#L449-L470) (`_startFlee` fixa `tx` na borda `left` ou `right` e `stateTime > 2.5`).
   - **Sugestão objetiva:** Fazer a fuga em arco/mergulho rápido para o fundo ou sombra, com desaceleração exponencial.
   - **Esforço:** P | **Dono:** CL

### 1.2 Cardumes, Sardinhas e Relação com Predadores
6. **Sardinhas ignoram predadores como caça real (sem "bait ball" / dispersão dramática)**
   - **Sintoma:** Os cardumes vagam em terços fixos e as sardinhas apenas se afastam radialmente de qualquer peixe/jig dentro de `110 * u`, sem formar bola defensiva (*bait ball*) nem reagir a ataques reais.
   - **Causa no código:** [`src/fish-ai.js:657-713`](src/fish-ai.js#L657-L713) (`_updateSardines` aplica repulsão simples por distância sem coesão/alinhamento *boids* nem atração do predador pelo cardume).
   - **Sugestão objetiva:** (a) Adicionar regra leve de coesão/alinhamento entre sardinhas do mesmo cardume; (b) quando um predador está em `PATROL` perto de um cardume, fazê-lo ocasionalmente "cercar" ou dar rasante, gerando explosão/dispersão de sardinhas.
   - **Esforço:** M | **Dono:** CL

### 1.3 Animação do Corpo e Profundidade
7. **Deformação procedural sem abertura de boca no bote e cauda pouco expressiva na fuga**
   - **Sintoma:** Mesmo com `POSE_ART` na sororoca, as outras espécies dependem 100% da deformação senoidal em `MeshPlane`, que não abre a boca no `STRIKE` nem dá "chicotada" forte de cauda no início da `FLEE`.
   - **Causa no código:** [`src/fish-anim.js:49-56`](src/fish-anim.js#L49-L56) (`MODES` tem apenas `amp`, `freq`, `arch`, `whip`) e [`src/fish-anim.js:15-17`](src/fish-anim.js#L15-L17) (só `sororoca` tem poses desenhadas).
   - **Sugestão objetiva:** (a) Gerar poses-chave (`strike`, `jump`, `shake`, `tired`, `catch`) para `xareu`, `robalo_flecha` e `olho_de_boi` via ChatGPT; (b) em `FishAnim`, aumentar `amp` e `freq` no estado `FLEE` e adicionar leve inclinação/estiramento no `STRIKE`.
   - **Esforço:** M (código) / M (arte) | **Dono:** AG + CL + GPT

8. **Escala/profundidade sem diferenciação atmosférica (tinta & glow)**
   - **Sintoma:** Peixes no fundo ou nas bordas têm o mesmo contraste/brilho dos peixes perto da superfície.
   - **Causa no código:** [`src/main.js:406-423`](src/main.js#L406-L423) (`syncFishViews` aplica apenas posição, `scale` e `rotation`, sem `tint` ou `alpha` por profundidade).
   - **Sugestão objetiva:** Aplicar leve escurecimento (`tint`) proporcional à profundidade (`depthOf(f.y)`) para integrar os peixes à coluna d'água.
   - **Esforço:** P | **Dono:** AG

---

## 2. UI e UX (Celular, Uma Mão, Polegar)

### 2.1 HUD, Áreas de Toque e Legibilidade
9. **Molduras de mensagem provisórias (SVG simples) e ícones de pincel ausentes**
   - **Sintoma:** As mensagens (`FISGUE!`, `SALTO!`, etc.) usam retângulos SVG gerados em código (`frameURI`), quebrando a estética *Tinta & Glow*.
   - **Causa no código:** [`src/ui.js:5-14`](src/ui.js#L5-L14) e [`src/ui.js:150-154`](src/ui.js#L150-L154) (comentário explícito de provisório).
   - **Sugestão objetiva:** Substituir pelas artes 9-slice e letras de pincel geradas pelo ChatGPT (já listadas no `BACKLOG.md`).
   - **Esforço:** P (integração) | **Dono:** GPT + AG

10. **Daltonismo e acessibilidade na barra de ritmo e tensão**
    - **Sintoma:** A barra de ritmo usa verde (`#3ddc97`) e amarelo (`#efb72d`), e a barra de tensão usa verde/vermelho/âmbar apenas por cor, sem ícone, textura ou padrão distinto.
    - **Causa no código:** [`src/ui.js:188-189`](src/ui.js#L188-L189) (gradiente da tensão) e [`src/ui.js:611`](src/ui.js#L611) (`#ef4444` / `#f59e0b` / `#3ddc97`).
    - **Sugestão objetiva:** Adicionar marcações visuais (ex.: hachura/ícone `⚠` nas zonas de perigo da tensão; borda tracejada/pulso mais nítido na zona ideal do ritmo) + vibração háptica (`navigator.vibrate`) opcional em `strike`, `jump` e `hooked`.
    - **Esforço:** P | **Dono:** AG

11. **Onboarding implícito (jogador novo pode não entender Jerk, Ritmo e Tensão)**
    - **Sintoma:** As dicas iniciais (`Segure para dar força...`, `Queda...`) são curtas, mas não explicam que *acertar o verde aumenta a atração* nem que *ceder linha no salto evita perder o peixe*.
    - **Causa no código:** [`src/main.js:20-26`](src/main.js#L20-L26) (`HINTS` estáticos) e [`src/ui.js:300-356`](src/ui.js#L300-L356) (Caixa sem guia rápido).
    - **Sugestão objetiva:** Adicionar um micro-tutorial contextual nos 2 primeiros arremessos (pode ser dispensado) ou 3 linhas visuais na primeira abertura da Caixa.
    - **Esforço:** P | **Dono:** AG

12. **Ritmo do jogo: repetição e progressão curta (1 contrato fixo)**
    - **Sintoma:** Só existe 1 contrato fixo (`1 Xaréu > 2 kg ou 3 espécies diferentes`) e a expedição só termina quando acabam as 5 iscas.
    - **Causa no código:** [`src/ui.js:29-34`](src/ui.js#L29-L34) (`CONTRACT` único e estático).
    - **Sugestão objetiva:** Criar rotação de contratos (3–4 contratos por cenário) e botão opcional "Encerrar expedição" na Caixa para o jogador sair com seus troféus quando quiser.
    - **Esforço:** M | **Dono:** AG

---

## 3. Outros Pontos de Melhoria (Física, Câmera, Desempenho, Equilíbrio e Riscos)

13. **Câmera: possível "degrau" na entrada da água e caniço sem curva desenhada**
    - **Sintoma:** Reportado no `BACKLOG.md` (item em aberto): transição abrupta quando o jig entra na água e ausência visual do caniço vergando ao carregar/brigar.
    - **Causa no código:** [`src/physics-lsj.js:170-178`](src/physics-lsj.js#L170-L178) (`vx *= 0.12`, `vy *= 0.4` instantâneos no splash) e [`src/main.js:344-347`](src/main.js#L344-L347) (move o jig para trás ao carregar, mas não desenha o caniço).
    - **Sugestão objetiva:** Suavizar o `lookAhead` da câmera na transição `CAST -> FALL` e desenhar a curva quadrática do caniço partindo da base do costão até `ROD_TIP` (reagindo à `power` e à `tension`).
    - **Esforço:** M | **Dono:** CL

14. **Desempenho no celular: `MeshPlane` por peixe + `fishMask` + `glow.clear()` todo frame**
    - **Sintoma:** Em celulares intermediários, atualizar 11 `MeshPlane` (14×2 vértices) com `buf.update()` todo frame + máscara de tela inteira (`fishMask`) pode gerar overhead de GPU/CPU.
    - **Causa no código:** [`src/main.js:90-100`](src/main.js#L90-L100) (`animateFishView` atualiza buffer todo frame mesmo para peixes fora da câmera) e [`src/main.js:322-325`](src/main.js#L322-L325) (`fishLayer.mask = fishMask`).
    - **Sugestão objetiva:** Pular `animateFishView` para peixes fora do frustum da câmera; só redesenhar `glow` quando `fx.flash > 0` (ou usar `Sprite` com `tint`/`alpha` em vez de `Graphics.circle`).
    - **Esforço:** P | **Dono:** CL

15. **Risco de bug / estado: `timer` de `rhythmFb` e `spaceHold` em `bindControls`**
    - **Sintoma:** Se o jogador apertar e soltar Espaço rapidamente ou perder o foco da janela, `spaceHold` é limpo, mas `ui.isOpen` no `spaceDownAction` não bloqueia `spaceUpAction` se a tela abrir no meio do toque.
    - **Causa no código:** [`src/main.js:505-516`](src/main.js#L505-L516).
    - **Sugestão objetiva:** Garantir `clearTimeout(spaceHold)` também quando `ui.openBox` ou `showCatch` é chamado.
    - **Esforço:** P | **Dono:** AG

16. **O que a simulação (`docs/EQUILIBRIO.md`) NÃO captura**
    - **Leitura:** `tools/sim-balance.mjs` simula um robô com `hit = 0.7`, reação `0.5–1.1s` e tensão constante no meio.
    - **Lacunas:**
      1. **Fadiga e aprendizado do jogador:** o robô não erra por cansaço nem melhora com o tempo.
      2. **Efeito visual de aglomeração:** o robô não enxerga se 3 xaréus estão na mesma faixa poluindo a tela.
      3. **Padrões de ritmo multi-passo:** o robô acerta 70% de qualquer padrão, mas no celular padrões como `2 jerks + queda` têm curva de aprendizado diferente de `1 jerk`.
      4. **Enrosco real (`snag = 0` na simulação):** a simulação não testa o jogador deixando o jig bater no fundo do costão.

---

## 4. Tabela Priorizada

| ID | Área | Achado | Impacto | Esforço | Dono | Pacote sugerido |
|---|---|---|---|---|---|---|
| A1 | Naturalidade | Patrulha em rotas retas e velocidade constante | A | M | CL | Pacote 5 |
| A2 | Naturalidade | Falta de personalidade/variação por indivíduo | A | P | AG | Pacote 5 |
| A3 | Naturalidade | Sem memória de engano (`wariness`) | M | P | AG | Pacote 5 |
| A4 | Naturalidade | Investigação e bote mecânicos/iguais | A | M | CL | Pacote 5 |
| A6 | Naturalidade | Sardinhas sem coesão nem caça/dispersão real | M | M | CL | Pacote 6 |
| A7 | Animação/Arte | Poses desenhadas faltando (xaréu, robalo, olho) + fuga | A | M | AG+CL+GPT | Pacote 6 |
| A13 | Câmera/Física | Degrau na entrada d'água + curva do caniço | A | M | CL | Pacote 6 |
| A9 | UI/Arte | Molduras 9-slice e letras de pincel do ChatGPT | M | P | GPT+AG | Pacote 6 |
| A10 | Acessibilidade | Daltonismo (tensão/ritmo) + vibração háptica | M | P | AG | Pacote 7 |
| A11 | UX/Onboarding | Micro-tutorial nos 2 primeiros arremessos | M | P | AG | Pacote 7 |
| A14 | Desempenho | Culling de `animateFishView` fora da câmera | M | P | CL | Pacote 7 |
| A12 | Progressão | Rotação de contratos + encerrar expedição manual | M | M | AG | Pacote 7 |

---

## 5. Top 10 de Ganho por Esforço (Ordem Recomendada: Pacotes 5 a 7)

- **Pacote 5 — Peixes Vivos (IA e Naturalidade):**
  1. **A2** (Variação individual: `boldness`, `speedFactor`, `patience`) — *AG, P*
  2. **A3** (Memória de engano: `wariness`) — *AG, P*
  3. **A1** (Patrulha orgânica com *wander* e variação de velocidade) — *CL, M*
  4. **A4** (Investigação/bote com ângulos de emboscada por espécie) — *CL, M*
- **Pacote 6 — Câmera, Cardumes e Arte *Tinta & Glow*:**
  5. **A13** (Suavização da entrada na água + curva do caniço) — *CL, M*
  6. **A6** (Coesão de cardume + rasante de predador nas sardinhas) — *CL, M*
  7. **A9** (Integração das molduras e letras de pincel) — *GPT + AG, P*
  8. **A7** (Poses desenhadas das 3 espécies restantes + animação de fuga) — *GPT + AG + CL, M*
- **Pacote 7 — Polimento Mobile, Acessibilidade e Progressão:**
  9. **A10** (Acessibilidade para daltonismo + vibração háptica) — *AG, P*
  10. **A11 + A14** (Onboarding rápido + culling de animação fora da tela) — *AG + CL, P*

---

## 6. Validado por Código/Simulação vs. Hipótese a Confirmar no Celular

- **Validado por leitura de código e simulação:**
  - `npm test`: 47/47 testes passando.
  - `sim-balance.mjs`: ataques equilibrados após Pacote 4 (xaréu 386, robalo 346, olho-de-boi 354, sororoca 239 por 1000 arremessos).
  - Ausência de variação individual, memória (`wariness`), *wander* na patrulha e curva do caniço confirmadas diretamente no código.
- **Hipóteses a confirmar no celular (perguntas objetivas para o usuário testar):**
  1. *Peixes do fundo:* Após o Pacote 4, os peixes do fundo ainda passam atrás da barra de força/tensão ou o `fishMask` resolveu 100%?
  2. *Degrau na água:* Ao arremessar com força máxima, a câmera dá um "tranco" visual no momento exato do `splash`?
  3. *Robalo vs. Xaréu:* Na prática no celular, o robalo-flecha está aparecendo na queda com a frequência esperada e o grupo de xaréus parou de poluir a tela?
  4. *Padrões de ritmo:* A cadência `2 jerks + queda` (Compact Bullet) é confortável com uma mão/polegar ou exige atenção demais na barra lateral?

---

## 7. Prompts Prontos (Claude e ChatGPT)

### Para o **Claude** (Pacote 5 — Naturalidade dos Peixes em `src/fish-ai.js`)
> *"Atue como engenheiro de gameplay em JavaScript puro (ES Module, sem dependências). No arquivo `src/fish-ai.js` do projeto LSJ Lab, preciso tornar o comportamento dos peixes mais natural e menos robótico, mantendo os testes atuais passando. Implemente: (1) Patrulha orgânica em `_patrol` com wander suave (desvio senoidal/aleatório do alvo), variação de velocidade e breves pausas; (2) Aproximação em `_investigate` diferenciada por espécie (emboscada por baixo para `robalo_flecha` e `olho_de_boi`, perseguição lateral para `sororoca` e `xareu`); (3) Fuga em `_flee` em arco para o fundo/sombra com desaceleração, em vez de linha reta até a borda. Mantenha a API pública de `FishManager` intacta."*

### Para o **ChatGPT** (Pacote 6 — Poses de Peixes + Molduras *Tinta & Glow*)
> *"Create a clean 2D game asset sheet on a transparent background (or pure white if needed) in Japanese sumi-e ink outlines + subtle bioluminescent glow ('Tinta & Glow' style), matching our existing `sororoca` poses. Generate 4 poses for `xareu` (Giant Trevally), facing RIGHT, horizontal orientation: (1) `strike` (mouth open lunging), (2) `jump` (arched body mid-air), (3) `shake` (head thrashing), (4) `tired` (fins drooped, exhausted). No text, no labels, no shadows."*
