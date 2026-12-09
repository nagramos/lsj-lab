# Prompt para o Antigravity: botões em aço fosco (continuação do PR #24)

Cole no Antigravity:

```text
Repo nagramos/lsj-lab. Leia AGENTS.md, docs/ARTE.md e src/ui.js (regras .lsj-btn.steel).
Contexto: os PRs #23/#24 trouxeram os botões em aço fosco (assets/ui/btn-*.png) e a tela de abertura nova.
O PR "fix/botoes-aco" já corrigiu a distorção (background-size:contain, altura própria, JERK verde com drop-shadow).

Falta:
1. Recortar de novo os PNGs a partir da imagem original, com o círculo inteiro e margem transparente de ~6 px:
   - btn-cast.png está cortado nas duas laterais;
   - btn-jerk.png está cortado à direita e tem um pedaço do botão vizinho;
   - btn-reel.png tem lascas dos botões vizinhos nas bordas.
   Confira cada um sobre fundo magenta: só um círculo, nada encostando na borda. Tamanho final 256x256 (quadrado).
2. Textos dos botões em português, como no resto do jogo: ARREMESSAR, RECOLHER, JERK (pode manter) e CEDER.
   Se a imagem não puder ser refeita agora, tire o texto do PNG e deixe o ícone; o rótulo vem do HTML (span/small já existem, hoje com opacity:0).
3. CEDER (b-give) ainda usa o estilo antigo: criar btn-give.png no mesmo estilo e a regra .lsj-btn.steel.b-give.
4. Rodar npm test (116 testes) e abrir PR em branch nova; nunca commit na main.
5. Depois do merge, republicar o preview no celular: o merge na main NÃO atualiza o preview.
   Suba index.html (com a meta claude:search), src/ui.js e todos os assets/ui/btn-*.png novos.
```
