# Prompt salvo — Pacote 6 (UI/UX e câmera)

**Status (08/12): pronto para rodar.** A direção de arte foi decidida e a fila inteira está na `main` (molduras, leitos, props, palavras, ícones e poses das 4 espécies). As iscas viraram 2 modelos × 6 cores (Short Jig e Slow Jig, `src/jigs.js`).

Cole em uma conversa nova, no Claude:

```
Leia AGENTS.md, docs/PLANO_PACOTES.md (seção Pacote 6), docs/BACKLOG.md e docs/AUDITORIA.md de nagramos/lsj-lab e docs/ARTE.md (main após a arte e as iscas Short/Slow Jig).
Leia só os arquivos afetados por cada item.

No início, informe em 2 linhas se vale continuar ou abrir nova conversa e qual agente é o ideal.

Papéis: você (Claude) assume também o Antigravity (UI, contratos, testes, Git e PR). ChatGPT só gera arte: entregue prompt pronto. Branch feat/..., nunca commit na main, um commit por item, npm test antes do PR. Abra o PR só quando eu pedir. Nada roda em navegador aqui: eu testo no celular pelo preview em artifact (https://claude.ai/artifact/VvU9ATdFhpSwWA7togLmnJ, slug ea370743-0b8d-4f14-9723-e0fed52de65b; publique de .preview/index.html com a meta claude:search, Pixi pelo CDN) e você republica os arquivos alterados com publish_files a cada etapa.

Pendências a confirmar no celular (te digo o resultado): peixes cortados acima das barras (se sumirem, remover fishLayer.mask em src/main.js), mensagens sem sobreposição; Slow Jig: queda de ~15 s até o fundo está longa demais? o recolhimento ondulando aparece bem?

Tarefa: execute o Pacote 6 na ordem do plano: A15 (spaceHold), A10 (acessibilidade e vibração), A11 (micro-tutorial), A8 (peixes mais escuros com a profundidade), A13a (degrau na entrada da água), A13b (curva do caniço), A14 (culling). Depois, a arte que já está em assets/ (docs/arte/FILA.md diz o que é cada PNG): molduras e letras de pincel (A9), leito e props do fundo do mar, ícones, e as poses de xaréu, robalo-flecha e olho-de-boi em POSE_ART (src/fish-anim.js). Se faltar alguma imagem, entregue o prompt pronto para o ChatGPT. Ao terminar, me dê as perguntas de teste do celular.
```
