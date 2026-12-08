# Próxima conversa — Direção de arte e fila de produção de imagens

Cole o bloco abaixo em uma conversa nova, no Claude. Esta conversa **não mexe em código do jogo**: define o estilo e deixa a produção de imagens quase automática.

```
Leia AGENTS.md, docs/PROMPTS_ARTE.md, docs/GDD_FASE1.md, docs/PLANO_PACOTES.md (só o quadro resumo), docs/prompts/*.md e OLHE as imagens atuais em assets/peixes/, assets/jigs/ e assets/cenarios/ de nagramos/lsj-lab (main). Não leia código de src/ nem tests/.

No início, informe em 2 linhas se vale continuar ou abrir nova conversa e qual agente é o ideal.

Esta conversa é só de DIREÇÃO DE ARTE. Não vamos executar o Pacote 6 agora (o prompt dele está salvo em docs/prompts/pacote-6-ui-camera.md e fica para depois).

Ponto de partida que já observei, confirme olhando todas as imagens: os peixes atuais (ex.: xareu.png, sororoca_strike.png) são ilustração naturalista realista (guache/aquarela científica, escamas e brilho iridescente, fundo branco/transparente). Mas os prompts do repositório pedem estilo "Tinta & Glow" (nanquim sumi-e + brilho). Os dois não combinam. Também confira se o cenário (costão, praia) e os jigs seguem um desses estilos ou um terceiro.

Objetivos, nesta ordem:
1. Diagnóstico: o que o conjunto de imagens que já temos tem de coerente e de incoerente (estilo, escala, luz, contorno, fundo, resolução).
2. Decisão de direção de arte, com recomendação sua e 2 alternativas: (a) naturalista realista, (b) Tinta & Glow, (c) híbrido (peixe realista, UI e cenário em tinta). Pergunte uma coisa de cada vez, com a opção recomendada primeiro. Quem decide sou eu.
3. "Bíblia de estilo" curta em docs/ARTE.md: paleta por elemento, tipo de contorno, luz, escala em pixels por espécie, resolução, fundo transparente, convenção de nomes de arquivo e pasta de destino.
4. Quem faz o quê: Claude escreve TODOS os prompts; ChatGPT só gera a imagem; eu só colo, envio e devolvo os PNGs. Claude (como Antigravity) valida, corta e integra. Deixe isso claro em docs/ARTE.md.
5. Produção quase automática, com os limites reais explicados (o ChatGPT não é acionado daqui). Proponha e, com minha aprovação, crie:
   - docs/arte/FILA.md: fila numerada de imagens a produzir; cada item com id, prompt pronto para colar, qual imagem existente anexar como referência, nome do arquivo, destino e tamanho. Prompts curtos, no formato "cole e envie", um por vez, na ordem de dependência (primeiro as que servem de referência para as outras).
   - tools/check-assets.mjs: valida cada PNG recebido (nome, tamanho, canal alfa, fundo branco que sobrou, bordas) e diz o que refazer.
   - se fizer sentido, um script para recortar planilhas (sprite sheets) em arquivos individuais e remover fundo branco (veja se há ferramenta local ou do Adobe disponível aqui).
6. Itens que a fila deve cobrir: poses (strike, jump, shake, tired, catch) de xaréu, robalo-flecha e olho-de-boi no mesmo estilo da sororoca; molduras 9-slice, ícones e letras de pincel; fundo do mar (costão e praia) e props; 6ª isca e revisão das seis iscas no mesmo estilo; sardinha.

Regras: nada na main; branch docs/arte-...; PR só quando eu pedir. Cada passo termina com uma pergunta objetiva para eu aprovar antes de seguir. Mantenha as respostas curtas.
```

## Divisão de papéis nesta conversa
- **Antigravity (Claude):** diagnóstico, `docs/ARTE.md`, fila, `tools/check-assets.mjs`, Git.
- **Claude:** escreve todos os prompts de imagem.
- **ChatGPT:** só gera as imagens da fila, uma por vez.
