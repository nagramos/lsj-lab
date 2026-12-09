# Prompt salvo — Pacote 12 (integrar `front`/`back` do piloto e replicar nas demais espécies)

**Status (09/12):** pronto para rodar depois do merge do Pacote 11 e da geração das artes `xareu_front.png` e `xareu_back.png` no ChatGPT.

Cole em uma conversa nova, no Claude / Antigravity:

```
Leia AGENTS.md, docs/PLANO_PACOTES.md (Pacote 11), docs/BACKLOG.md (seção Pacote 11) e docs/PROMPTS_ARTE.md de nagramos/lsj-lab (main após o PR do Pacote 11).
Leia só os arquivos afetados por cada item.

No início, informe em 2 linhas se vale continuar ou abrir nova conversa e qual agente é o ideal.

Papéis: você (Claude) assume também o Antigravity (contratos, testes, Git e PR). ChatGPT só gera arte: entregue prompt pronto, um por vez (inglês, curto, estilo "Naturalista pintado"). Uma branch, um commit por item, npm test e node tools/sim-balance.mjs antes do PR (±15% por espécie; com --light para a tabela por luz). Abra o PR só quando eu pedir; merge só quando eu disser "merge".

Tarefa (Pacote 12):
1. Integrar `assets/peixes/xareu_front.png` e `assets/peixes/xareu_back.png` (se já enviados nesta conversa), adicionando `'front'` e `'back'` ao `POSE_ART.xareu` em `src/fish-anim.js` e validando no `tests/fish-anim.test.mjs`.
2. Ajustar eventuais pontos do reteste no celular do Pacote 11 (curva em U na briga, fallback da virada e escala `swimH` das vistas `front`/`back`).
3. Entregar os próximos prompts prontos (um por vez) para `front`/`back` de `robalo_flecha`, `sororoca` e `olho_de_boi` (ou próxima espécie do catálogo).
4. Atualizar docs (plano, backlog, equilíbrio) e salvar em `docs/prompts/` o prompt da conversa seguinte.

Ao terminar, me dê as perguntas de teste do celular.
```
