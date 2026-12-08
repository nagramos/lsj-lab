# Briefing — Pacote de código 1 (UI vertical, controles e cena)

> Para colar no início de uma conversa nova. Antes de tudo, ler `AGENTS.md`, `docs/GDD_FASE1.md` e abrir `docs/design/telas-v1.html` (mockup de referência; o PNG está em `docs/design/telas-v1.png`).
> **Status do mockup:** aprovação visual final pendente ("lá depois"). Se o dono pedir ajustes, atualizar o mockup antes de codar a tela afetada.

## Divisão (AGENTS.md)
- **Antigravity:** HUD/UI em HTML+CSS sobre o canvas (caixa de pesca, botões, barras), estado da caixa e contratos, integração dos assets, testes, branch e PR.
- **Claude:** `physics-lsj.js` (velocidades, ritmo), `camera.js` (zoom aberto/fechado, janela vertical), `scene-water.js` (camadas, água, raios), bug do `jig.reset()`.
- **ChatGPT:** nada obrigatório neste pacote. Opcional: camadas da praia (céu + pedras/areia) com prompts adaptados dos do costão.

## Decisões já aprovadas
1. Estilo **vidro escuro** translúcido (laranja só nas ações principais: Arremessar, Jerk, Recolher).
2. Arremesso com **zoom aberto** (panorama); ao cair na água a câmera **fecha de novo no jig** (comportamento atual de zoom no jig deve ser mantido).
3. Indicador de ritmo em **faixa horizontal** com sweet spot e histórico de acertos.
4. Troca de isca **só pela Caixa** (pausa).

## Escopo (nesta ordem, um commit por item)
1. **Caixa de pesca** (tela antes do arremesso): escolha de cenário (Costão/Praia) + bandeja de 5 iscas + contrato. Remove os `<select>` do topo (`createTopHud` em `main.js`). Atalho "Caixa" no HUD com isca atual e iscas restantes.
2. **Controles separados:** botão **Arremessar** (segurar = força, soltar = lança), **Jerk** e **Recolher** (segurar) na zona do polegar. Na briga: **Recolher** + **Ceder**; Jerk some. Manter Espaço no desktop. O toque na tela inteira deixa de ser botão.
3. **Faixa de ritmo:** ~1 batida a cada 1,2 s; acertar a faixa verde = jerk forte + flash; acertos em sequência aumentam atração; errar só perde o bônus (sem fadiga).
4. **Barra de tensão** na briga: zonas frouxa (<20%), segura, risco (>85%) + barra de energia do peixe; aviso de salto com moldura dourada.
5. **Escala dos peixes** (comprimento em px; hitboxes e `sense` em `fish-ai.js` acompanham):

   | | Hoje | Alvo |
   |---|---|---|
   | Jig | 32 | 40 |
   | Sardinha | 46 | 70 |
   | Sororoca | 92 | 180 |
   | Robalo-flecha | 100 | 170 |
   | Xaréu | 90 | 230 |
   | Olho-de-boi | 108 | 280 |

6. **Velocidades** (`TUNING`, propostas a calibrar jogando): `sinkSpeed` 125→70, `flutterSpeed` 5→3,2, `jerkVy` −240→−130, `jerkTime` 0,38→0,55, `retrieveSpeed` 360→220, câmera `lookAhead` 0,15→0,08.
7. **Cenário em camadas** (sem esticar, sem cobrir a água): usar `assets/cenarios/costao-ceu.jpg` (2048×1536, horizonte em 77,9%, base `#19a7b4`) e `assets/cenarios/costao-pedras.png` (712×840, transparente, base reta, lado esquerdo). Céu e pedras só **acima** da linha d'água; abaixo dela só o shader (gradiente, raios, partículas, onda na superfície). Parallax: céu mais lento que as pedras. Remover o `scenarioBg` esticado 1920×460 (alpha 0,9) e a máscara. Mundo continua 1920×1080; janela vertical mostra ~500×1080 no zoom normal.
8. **Câmera vertical:** no arremesso, zoom aberto mostrando o panorama (aceitar faixas extras de céu/água nas bordas, sem aparecer nada fora do mundo); ao tocar a água, fechar no jig.
9. **Bug (item final do pacote):** após capturar peixe fisgado no fundo, o próximo arremesso para na superfície. No `onEvent 'caught'` de `main.js` o estado é zerado à mão; usar `jig.reset()` e conferir que `FishManager` também sai do estado de briga. Escrever teste/roteiro que reproduz: fisgar no fundo → capturar → arremessar → o jig deve afundar.

## Arquivos e assets
- Código: `src/main.js`, `camera.js`, `physics-lsj.js`, `scene-water.js`, `fish-ai.js`, `audio.js`.
- Assets prontos: `assets/jigs/jig-1..5.png` (6 existe, não usar: caixa tem 5), `assets/peixes/*.png`, camadas do costão acima. Praia ainda usa `praia-arrebentacao.png` inteira; manter até haver camadas.
- Referência visual (somente leitura): `nagramos/ajing-lab` (botões, bandeja, selo de contrato). Não copiar código nem misturar domínios.

## Regras
- Nunca commit/push na `main`. Branch `feat/...`, PR para revisão.
- Rodar testes/validações disponíveis antes do PR; não afirmar teste em celular real se foi só navegador/Playwright.
- 1 conversa por pacote; ler só os arquivos afetados.
- No início, informar em 2 linhas: continuar/abrir nova conversa e qual agente é ideal.

## Critério de pronto
- Fluxo completo vertical (390×844) sem seletores no topo: Caixa → Arremesso → Queda/Jerk → Fisgada → Briga → Captura → novo arremesso.
- Peixes visivelmente maiores que o jig; jig sobe/desce mais devagar; água visível por inteiro; zoom no jig após o arremesso preservado; bug do `jig.reset()` corrigido.
