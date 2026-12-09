# Prompt salvo — Pacote 11 (relatório do Antigravity + ajustes dos peixes no celular)

**Status (09/12):** pronto para rodar depois do relatório do Antigravity (`docs/prompts/antigravity-fluidez-peixes.md`) e do merge do Pacote 10.

Cole em uma conversa nova, no Claude:

```
Leia AGENTS.md, docs/PLANO_PACOTES.md (Pacote 10), docs/BACKLOG.md (seções Pacote 9 e 10), docs/EQUILIBRIO.md (Pacote 10) e docs/INVESTIGACAO_PEIXES.md (relatório do Antigravity) de nagramos/lsj-lab (main após o PR do Pacote 10).
Leia só os arquivos afetados por cada item.

No início, informe em 2 linhas se vale continuar ou abrir nova conversa e qual agente é o ideal.

Papéis: você (Claude) assume também o Antigravity (contratos, testes, Git e PR). ChatGPT só gera arte: entregue prompt pronto, um por vez (inglês, curto, estilo "Naturalista pintado"). Uma branch, um commit por item, npm test e node tools/sim-balance.mjs antes do PR (3 seeds 7/11/12, ±15% por espécie; com --light para a tabela por luz). Abra o PR só quando eu pedir; merge só quando eu disser "merge". Eu testo no celular pelo preview em artifact (slug ea370743-0b8d-4f14-9723-e0fed52de65b); republique os arquivos alterados a cada etapa, sem apagar o que outras frentes publicaram (botões do HUD em src/ui.js).

Tarefa (Pacote 11):
1. Teste do Pacote 10 no celular: eu respondo no início (patrulha e fuga suaves? algum peixe cruza a tela rápido demais?).
2. Comparar o relatório do Antigravity com a branch feat/pacote-10-ajustes-celular (já pronta, não mergeada): chicotada inteira + bolhas, câmera da queda que mostra o hira-hira do Slow (CALM em camera.js), robalo em meia-água e sim-balance --raso. Me diga o que aproveitar, o que trocar e o que o relatório acrescenta; eu escolho e você aplica.
3. Briga desigual entre espécies: aplicar a tabela por espécie que eu aprovar.
4. Equilíbrio (sem luz, por luz e --raso), docs (plano, backlog, equilíbrio) e o prompt da conversa seguinte em docs/prompts.

Ao terminar, me dê as perguntas de teste do celular.
```
