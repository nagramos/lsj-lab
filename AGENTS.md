# AGENTS.md — Instruções Obrigatórias do Projeto LSJ Lab

Este arquivo define as regras inegociáveis para qualquer agente de IA ou contribuidor trabalhando no repositório `nagramos/lsj-lab`.

## 1. Isolamento de Projetos
- O **LSJ Lab** (`nagramos/lsj-lab`) é um projeto **totalmente separado** do **Ajing Lab** (`nagramos/ajing-lab`) e do **Jigpedia** (`nagramos/projeto-jig`).
- O LSJ Lab **será hospedado no Jigpedia** (página `jigpedia.com/jogos/lsj-lab/` e jogo em `lsjlab.jigpedia.com`; ainda não criados), mas o código do jogo continua só neste repositório. Endereços, onde mexer e como publicar: `docs/ECOSSISTEMA.md`.
- Nunca misture domínios, Workers, rotas ou configurações entre esses repositórios.
- Embora mecânicas conceituais (como `peso + run` e a identidade visual *Tinta & Glow*) possam ser inspiradas no `ajing-lab`, o `lsj-lab` tem sua própria base de código, assets e ciclo de build.

## 2. Regra Obrigatória de Orquestração Multi-Agente (Antigravity + Claude + ChatGPT)
Este projeto opera sob **orquestração centralizada no Antigravity**, distribuindo cada tarefa para o agente com melhor custo-benefício e performance:

1. **Antigravity (Centralizador e Integrador):**
   - Mantém a visão de produto, GDD, arquitetura, pesquisa, build, testes automatizados, Git/PRs e código de fluxo/UI/dados.
   - Prepara **prompts prontos e objetivos** sempre que uma etapa precisar ser executada no **ChatGPT** ou no **Claude**.
   - Integra os arquivos, códigos e imagens retornados pelo usuário.
2. **Claude (Performance Lógica, Física e Shaders):**
   - Responsável por etapas de maior complexidade técnica: física de *jerk / fall / flutter*, câmera dinâmica 2.5D, shaders WebGL/PixiJS (ondas, refração, *god rays*, iluminação), áudio procedural e diagnósticos complexos.
3. **ChatGPT (Geração de Imagens e Artes-Base):**
   - Responsável pela geração das artes-base (cenários panorâmicos em camadas, sprites de metal jigs, novos peixes no estilo *Tinta & Glow*) e apoio criativo/visual onde houver melhor relação custo/resultado.

**Condição permanente:** Em todo diálogo, pacote ou plano de ação, sempre explicitar **qual parte fica com o Antigravity, qual vai para o Claude e qual vai para o ChatGPT**, fornecendo o prompt pronto quando necessário.

## 3. Fluxo de Git, Branches e PR
- **Nunca faça commit ou push direto na branch `main`.**
- Crie sempre uma branch descritiva (`docs/...`, `feat/...`, `fix/...`, `art/...`) e abra **Pull Request** para revisão antes do merge em `main`.
- Rode os testes e validações disponíveis antes de abrir PR com mudanças de código.

## 4. Economia de Tokens e Organização de Conversas
- **1 conversa por pacote/PR:** ao concluir um PR ou mudança grande, recomendar abrir uma conversa nova limpa.
- **No início de cada tarefa:** informar em 2 linhas se vale continuar na conversa atual ou abrir nova, e qual modelo/agente é ideal para a etapa.
- **Proibido desperdiçar tokens:** leia apenas os arquivos afetados pelo pacote atual; use terminal para build/testes rotineiros em vez de abrir browser sem necessidade.
- **Mantenha respostas objetivas, claras e orientadas a próximos passos.**
