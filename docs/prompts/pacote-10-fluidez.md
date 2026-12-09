# Prompt salvo — Pacote 10 (reteste do Pacote 9 + fluidez dos peixes fora da briga)

**Status (09/12):** pronto para rodar depois do merge do Pacote 9.

Cole em uma conversa nova, no Claude:

```
Leia AGENTS.md, docs/PLANO_PACOTES.md (Pacote 9), docs/BACKLOG.md (seção Pacote 9) e docs/EQUILIBRIO.md (Pacote 9) de nagramos/lsj-lab (main após o PR do Pacote 9).
Leia só os arquivos afetados por cada item.

No início, informe em 2 linhas se vale continuar ou abrir nova conversa e qual agente é o ideal.

Papéis: você (Claude) assume também o Antigravity (contratos, testes, Git e PR). ChatGPT só gera arte: entregue prompt pronto, um por vez (inglês, curto, estilo "Naturalista pintado"). Uma branch, um commit por item, npm test e node tools/sim-balance.mjs antes do PR (±15% por espécie; com --light para a tabela por luz). Abra o PR só quando eu pedir; merge só quando eu disser "merge". Eu testo no celular pelo preview em artifact (slug ea370743-0b8d-4f14-9723-e0fed52de65b); republique os arquivos alterados a cada etapa.

Tarefa (Pacote 10):
1. Reteste do Pacote 9 no celular: eu respondo as perguntas no início (briga natural, chicotada e bote, Slow Jig × Short, robalo, céus por luz, Recordes e contrato no HUD); ajuste o que eu apontar.
2. Fluidez fora da briga: patrulha, investigação e fuga com a mesma suavidade da briga (virada, aceleração, ondulação por velocidade); conferir que nada atravessa a tela rápido demais.
3. Equilíbrio: rodar sim-balance em 3 seeds por luz; se o olho-de-boi seguir acima de +15% ou a sororoca abaixo de −15%, ajustar os multiplicadores do modelo.
4. Atualizar docs (plano, backlog, equilíbrio) e salvar em docs/prompts o prompt da conversa seguinte.

Ao terminar, me dê as perguntas de teste do celular.
```
