# Prompt salvo — Pacote 11 (vistas `front`/`back` na virada, padrão de peixes e briga mais natural)

**Status (09/12):** pronto para rodar depois do merge do Pacote 10.

Cole em uma conversa nova, no Claude / Antigravity:

```
Leia AGENTS.md, docs/PLANO_PACOTES.md (Pacote 10), docs/BACKLOG.md (seção Pacote 10) e docs/EQUILIBRIO.md (Pacote 10) de nagramos/lsj-lab (main após o PR do Pacote 10).
Leia só os arquivos afetados por cada item.

No início, informe em 2 linhas se vale continuar ou abrir nova conversa e qual agente é o ideal.

Papéis: você (Claude) assume também o Antigravity (contratos, testes, Git e PR). ChatGPT só gera arte: entregue prompt pronto, um por vez (inglês, curto, estilo "Naturalista pintado"). Uma branch, um commit por item, npm test e node tools/sim-balance.mjs antes do PR (±15% por espécie; com --light para a tabela por luz). Abra o PR só quando eu pedir; merge só quando eu disser "merge".

Tarefa (Pacote 11):
1. Vistas `front` e `back` na virada (fim do "efeito papel"):
   - Atualizar `src/fish-anim.js` (`fitPose` ajustando `front`/`back` pela altura do nado `swimH` em vez da largura `swimW`; `poseFor` / `POSE_ART` com fallback automático) e `src/main.js` (trocar para `front`/`back` na faixa `|face| < 0.55` em vez de achatar `scale.x` até 0.2; se a espécie ainda não tiver `front`/`back`, usar piso menos extremo + leve inclinação).
2. Padrão prático de criação de peixes (N vistas):
   - Documentar em `docs/PROMPTS_ARTE.md` o fluxo em 2 níveis (figurantes: 1–2 vistas; predadores caçados: modelo `swim` aprovado + 5 poses de ação/cartela + `front`/`back`), e entregar o 1º prompt pronto para o ChatGPT gerar `front` e `back` de uma espécie piloto (usando o `swim` aprovado como referência).
3. Briga mais natural:
   - Suavizar a curva de retorno e troca de lado (`runSide`) em `src/fish-ai.js` para o peixe fazer arcos em U mais orgânicos durante a briga.
4. Atualizar docs (plano, backlog, equilíbrio) e salvar em docs/prompts o prompt da conversa seguinte.

Ao terminar, me dê as perguntas de teste do celular.
```
