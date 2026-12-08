# Prompt salvo — resto do Pacote 7 (fauna)

**Status (08/12):** pronto para rodar depois do merge do Pacote 6. Poses das 4 espécies já estão no jogo; as iscas (Short × Slow Jig) já foram feitas.

Cole em uma conversa nova, no Claude:

```
Leia AGENTS.md, docs/PLANO_PACOTES.md (seção Pacote 7), docs/AUDITORIA.md (itens 6 e 7) e docs/EQUILIBRIO.md de nagramos/lsj-lab (main após o Pacote 6).
Leia só os arquivos afetados por cada item.

No início, informe em 2 linhas se vale continuar ou abrir nova conversa e qual agente é o ideal.

Papéis: você (Claude) assume também o Antigravity (contratos, testes, Git e PR). ChatGPT só gera arte: entregue prompt pronto. Uma branch, um commit por item, npm test e node tools/sim-balance.mjs antes do PR (±15% por espécie). Abra o PR só quando eu pedir. Eu testo no celular pelo preview em artifact (slug ea370743-0b8d-4f14-9723-e0fed52de65b; .preview/index.html com a meta claude:search, Pixi pelo CDN); republique os arquivos alterados a cada etapa.

Tarefa: A6 (cardume com coesão/alinhamento e rasante de predador que dispersa as sardinhas, barato por frame no celular) e a parte de animação do A7 em FishAnim (chicotada de cauda no início da fuga, inclinação/estiramento no bote). Ao terminar, me dê as perguntas de teste do celular.
```
