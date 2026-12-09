# Prompt salvo — Pacote 11 (ajustes do reteste no celular + polimento)

**Status (09/12):** pronto para rodar depois do merge do Pacote 10.

Cole em uma conversa nova, no Claude / Antigravity:

```
Leia AGENTS.md, docs/PLANO_PACOTES.md (Pacote 10), docs/BACKLOG.md (seção Pacote 10) e docs/EQUILIBRIO.md (Pacote 10) de nagramos/lsj-lab (main após o PR do Pacote 10).
Leia só os arquivos afetados por cada item.

No início, informe em 2 linhas se vale continuar ou abrir nova conversa e qual agente é o ideal.

Papéis: você (Claude) assume também o Antigravity (contratos, testes, Git e PR). ChatGPT só gera arte: entregue prompt pronto, um por vez (inglês, curto, estilo "Naturalista pintado"). Uma branch, um commit por item, npm test e node tools/sim-balance.mjs antes do PR (±15% por espécie; com --light para a tabela por luz). Abra o PR só quando eu pedir; merge só quando eu disser "merge".

Tarefa (Pacote 11):
1. Reteste do Pacote 9 e Pacote 10 no celular: eu respondo as perguntas no início (briga natural, chicotada e bote, Slow Jig × Short, robalo, céus por luz, Recordes e contrato no HUD, fluidez fora da briga e ondulação por velocidade); ajuste o que eu apontar.
2. Polimento geral e eventuais pendências de áudio, HUD ou câmera apontadas no reteste.
3. Atualizar docs (plano, backlog, equilíbrio) e salvar em docs/prompts o prompt da conversa seguinte.

Ao terminar, me dê as perguntas de teste do celular.
```
