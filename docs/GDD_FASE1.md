# LSJ Lab — Game Design Document (Fase 1 / MVP)

> **Status:** Rascunho fundador (Opção A: Light Shore Jigging 2.5D Panorâmico + Modo Caixa Limitada)  
> **Estética:** *Tinta & Glow* (ilustração sumi-ê / pincel + atmosfera de luz na água, inspirada em *Ajing Lab* e *Cast n Chill*)  
> **Plataforma alvo:** Web / PWA Mobile-First (60 FPS no celular e desktop)

---

## 1. Visão & Câmera (2.5D Panorâmico Dinâmico)

Diferente do *Ajing Lab* clássico (tela fixa 480×800), o **LSJ Lab** usa um **cenário panorâmico largo** dividido pela linha d'água (aprox. 35% céu/costão/praia, 65% coluna d'água), com **câmera dinâmica que segue a isca**:

1. **Arremesso (Zoom Out):** Mostra o costão/praia, o céu, a arrebentação e o arco longo do metal jig (40m–80m).
2. **Trabalho Subaquático (Zoom Médio):** A câmera acompanha o jig descendo e subindo. O jogador vê raios de sol na água (*god rays*), partículas, relevo do fundo e peixes saindo da sombra para perseguir o brilho metálico.
3. **Fisgada & Salto (Zoom Dinâmico):** Quando o peixe sobe à superfície e salta, a câmera acompanha a explosão na água e a curvatura da vara.

---

## 2. Core Loop de Light Shore Jigging (SLJ)

1. **Arremesso Longo:** Barra de força simples (segurar e soltar) para alcançar canais além da arrebentação ou poços fundos do costão.
2. **Fall (Queda / Contagem):** O jig afunda conforme seu peso e formato (*Compact* afunda rápido; *Slow Flutter* cai planando e tremendo). Muitas fisgadas acontecem **na queda**.
3. **Jerk Rítmico (Sem Fadiga no Touch):**
   - Em vez de cliques frenéticos, o jogador usa um botão/gesto rítmico (*Jerk*) com **indicador de cadência (Sweet Spot)**.
   - Acertar o ritmo faz o jig dar um disparo + flash metálico de luz, multiplicando a atração de pelágicos.
4. **Ataque & Fisgada:**
   - Ataque de perseguição (pelágicos em alta velocidade), ataque na queda (*fall bite*) ou emboscada do fundo.
5. **Briga (`peso + run` + Salto):**
   - Aproveita a física de *drag* e corrida de linha.
   - **Novidade SLJ — Salto / *Headshake*:** Espécies como *Xaréu*, *Robalo* e *Barracuda* saltam. Se a linha ficar **frouxa** no salto, há risco real de perder o peixe.

---

## 3. Cenários Iniciais (Fase 1)

| Cenário | Horário | Perfil Subaquático | Risco Principal |
| :--- | :--- | :--- | :--- |
| **Costão Rochoso** | Amanhecer dourado | Queda brusca de profundidade, lajes e pedras no fundo | **Enrosco:** deixar o jig bater e arrastar no fundo pode prender/perder a isca |
| **Praia de Arrebentação** | Entardecer / Golden Hour | Fundo de areia, canal pós-arrebentação, espuma oxigenada | **Correnteza / Ondas:** jig muito leve não passa a arrebentação nem segura no canal |

---

## 4. Arsenal Inicial & Modo "Caixa Limitada"

### Metal Jigs Iniciais (5 modelos base)
1. **Micro Dart 7g** — alcance curto, ideal para canal raso e peixes menores/ariscos.
2. **Compact Bullet 15g** — afunda rápido, corta vento e correnteza forte.
3. **Slow Flutter 20g** — queda lenta em folha seca (*flutter*), letal para pelágicos na descida.
4. **Sardine Long 28g** — arremesso máximo, atrai grandes predadores (*Sawara*, *Inada*, *Xaréu*).
5. **Skipper Pencil 18g** — trabalho de superfície (*topwater*) para explosões na flor d'água.

### Modo "Caixa Fechada" (Expedição / Roguelite)
- Antes de entrar no ponto, o jogador monta uma **caixa com apenas 5 iscas** e escolhe **1 Contrato de Espécie** (ex.: *"Capturar 1 Xaréu > 2kg ou 3 espécies diferentes do costão"*).
- **Perda Real:** Enrosco severo no fundo ou mordida de peixe dentuço (*Sawara*, *Barracuda*) sem líder reforçado consome aquela isca da expedição.
- **Anti Soft-Lock:** Se perder as 5 iscas, a expedição encerra imediatamente contabilizando os pontos/troféus já capturados até ali.

---

## 5. Stack Técnica Enxuta (Custo Zero de Infra)

- **Renderização:** **PixiJS v8 (WebGL 2D)** — gratuito, roda a 60 FPS no celular, permite shaders de água, refração, raios de sol e *glow* sem 3D pesado.
- **Áudio:** **Web Audio API** procedural (ondas, vento, estalo do *jerk*, *drag* gritando, *splash* de salto).
- **Deploy:** HTML5/PWA estático (Cloudflare Pages/Workers gratuito).

---

## 6. Matriz de Distribuição (Antigravity + Claude + ChatGPT)

| Tarefa da Fase 1 | Responsável | Entregável |
| :--- | :--- | :--- |
| **Artes-base dos 2 cenários (camadas)** | **ChatGPT** | Céu, horizonte, costão/praia, textura de pedra/areia |
| **Sprites dos 5 Metal Jigs + 4 peixes novos** | **ChatGPT** | PNGs limpos no estilo *Tinta & Glow* |
| **Motor PixiJS (câmera 2.5D + shader de água/luz)** | **Claude** | Módulo `scene-water.js` + `camera.js` |
| **Física de Jerk/Fall/Salto + `peso + run`** | **Claude** | Módulo `physics-lsj.js` |
| **Estrutura do repo, UI, Caixa Limitada, Build e Testes** | **Antigravity** | Setup, HUD, lógica de contratos, integração e PRs |

---

## 7. Prompts Prontos para Você Usar Agora

### A) Prompts para o **ChatGPT** (Gerar as Primeiras Artes)

> **Prompt 1 — Cenário 1: Costão Rochoso (Camada de Superfície + Céu)**  
> *"Create a wide panoramic 2D game background illustration (16:9, 1920x1080) of a dramatic coastal rocky shore in Japan/Brazil at golden dawn. Style: stylized Japanese sumi-e ink outlines blended with rich painterly watercolor and subtle glowing light ('Tinta & Glow' aesthetic). Left side shows dark wet volcanic rocks and a small cliff ledge; right side opens to deep ocean horizon with soft mist and warm sunrise reflection. Keep the bottom 25% simple and flat so it can blend seamlessly into an underwater layer. No characters, no UI, no text."*

> **Prompt 2 — Cenário 2: Praia de Arrebentação (Camada de Superfície + Céu)**  
> *"Create a wide panoramic 2D game background illustration (16:9, 1920x1080) of a wild ocean beach at sunset golden hour. Style: stylized Japanese ink outlines blended with rich painterly colors ('Tinta & Glow' aesthetic). Show rolling turquoise-and-amber ocean waves breaking into white foam near a sandy shore on the left, and open sea on the right. Warm dramatic sky. Keep the bottom 25% clean to blend into an underwater layer. No characters, no UI, no text."*

> **Prompt 3 — Metal Jigs (Sheet de 5 Iscas)**  
> *"Create a clean 2D game asset sheet on a solid pure white background showing 5 distinct saltwater metal jigs for Light Shore Jigging, side-view, horizontal orientation, evenly spaced: (1) tiny micro dart jig in silver-blue, (2) compact bullet jig in pink-silver, (3) leaf-shaped slow-flutter jig in glowing chartreuse-gold, (4) slim long sardine jig in holographic sardine blue, (5) topwater pencil lure in white-red head. Style: crisp hand-inked outlines with metallic sheen and subtle bioluminescent glow accents. No text, no labels, no shadows on background."*

### B) Prompt para o **Claude** (Motor PixiJS — Só usar quando formos codar a Fase 1)

> **Briefing Técnico — Motor 2.5D Panorâmico + Shader de Água (PixiJS v8)**  
> *"Preciso de um protótipo modular em JavaScript puro + PixiJS v8 (WebGL, mobile-first 60 FPS) para um jogo de Light Shore Jigging 2.5D panorâmico. O mundo tem largura lógica de 1920px e altura 1080px, dividido em superfície (0–360px) e coluna d'água (360–1080px). Crie: (1) Câmera 2.5D com zoom suave que acompanha a posição (x, y) do jig, fazendo zoom out no arremesso e zoom médio debaixo d'água; (2) Shader/filtro leve de água na linha y=360 com ondulação senoidal, reflexo sutil, raios de luz verticais (god rays) com alpha animado e gradiente de profundidade escuro até y=1080; (3) Física simples de metal jig com estados CAST -> FALL (afundamento com flutter senoidal) -> JERK (impulso diagonal para cima/esquerda ao acionar) -> RETRIEVE. Sem dependências pesadas além de PixiJS v8 via CDN."*
