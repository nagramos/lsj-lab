# Prompt salvo — Pacote 6 (UI/UX e câmera)

**Status: adiado** até a direção de arte ser decidida (ver `proxima-conversa-direcao-de-arte.md`). Os itens sem arte (A15, A10, A11, A8, A13a, A13b, A14) podem rodar antes; as molduras (A9) e o fundo do mar dependem da arte.

Cole em uma conversa nova, no Claude:

```
Leia AGENTS.md, docs/PLANO_PACOTES.md (seção Pacote 6), docs/BACKLOG.md e docs/AUDITORIA.md de nagramos/lsj-lab (main após o Pacote 5, PR #13 e #14 mergeados).
Leia só os arquivos afetados por cada item.

No início, informe em 2 linhas se vale continuar ou abrir nova conversa e qual agente é o ideal.

Papéis: você (Claude) assume também o Antigravity (UI, contratos, testes, Git e PR). ChatGPT só gera arte: entregue prompt pronto. Branch feat/..., nunca commit na main, um commit por item, npm test antes do PR. Abra o PR só quando eu pedir. Nada roda em navegador aqui: eu testo no celular pelo preview em artifact (https://claude.ai/artifact/5BxpnYE6vuq79YLawn4Q8P) e você republica os arquivos alterados com publish_files a cada etapa.

Pendências do Pacote 4 a confirmar no celular (te digo o resultado): peixes cortados acima das barras (se sumirem, remover fishLayer.mask em src/main.js), mensagens sem sobreposição.

Tarefa: execute o Pacote 6 na ordem do plano: A15 (spaceHold), A10 (acessibilidade e vibração), A11 (micro-tutorial), A8 (peixes mais escuros com a profundidade), A13a (degrau na entrada da água), A13b (curva do caniço), A14 (culling). Os itens de arte (molduras A9 e fundo do mar) entram quando eu enviar os PNGs; se não chegarem, ficam para o fim, sem bloquear o PR. Ao terminar, me dê as perguntas de teste do celular.
```
