# Prompt salvo — Comportamento da Isca 2 (Slow Jig)

Decidido com o Nik em 08/12/2026, na conversa de direção de arte:
- **Isca 1 = Short Jig.** Os 6 PNGs `assets/jigs/jig-1..6.png` são a mesma isca em 6 cores. O comportamento atual do jogo é o dela (o nome no jogo muda depois).
- **Isca 2 = Slow Jig** (jig largo e achatado, de folha). Arte pronta em `assets/jigs/isca2-1..6.png` (vermelho e dourado, azul sardinha, holográfica, verde zebra, azul e rosa, prata).
- Isso substitui a ideia de "5 iscas diferentes" de `docs/PLANO_JIGS.md`: agora são **modelos** de isca, cada um com várias **cores**.

Cole em uma conversa nova, no Claude:

```
Leia AGENTS.md, docs/PLANO_JIGS.md, docs/EQUILIBRIO.md, docs/ARTE.md e docs/prompts/isca2-slow-jig.md de nagramos/lsj-lab. Leia só os arquivos de src/ e tests/ que cada passo tocar (jigs, física, ritmo, IA dos peixes, caixa de iscas).

No início, informe em 2 linhas se vale continuar ou abrir nova conversa e qual agente é o ideal.

Contexto: a Isca 1 é um Short Jig (os 6 PNGs jig-1..6 são cores dela, o comportamento atual é o dela). A Isca 2 é um Slow Jig, arte em assets/jigs/isca2-1..6.png. Quero o comportamento do slow jig fiel à pesca real, que é bem documentada.

Objetivos, nesta ordem, cada um terminando com uma pergunta objetiva para eu aprovar:
1. Pesquisa (web): como o slow jig trabalha de verdade em light shore jigging e slow pitch: puxada curta e lenta (meia volta ou um quarto de volta de manivela), queda planando e girando de lado (flutter/fall), tempo longo de queda, onde acontecem os ataques (na queda), peso e profundidade típicos, e quais espécies respondem melhor (xaréu, robalo-flecha, sororoca, olho-de-boi). Cite as fontes.
2. Comparação Short Jig × Slow Jig em uma tabela curta: jerk, queda, recolhimento, ritmo, alcance, atração por espécie. Proponha os números do jogo partindo dos perfis atuais.
3. Modelo de dados: modelos de isca com cores (Isca 1 com 6 cores, Isca 2 com 6 cores). A cor muda só o visual, ou também a atração? Pergunte antes de decidir.
4. Implementação em passos pequenos, com testes, e o simulador (node tools/sim-balance.mjs) mostrando que cada isca tem nicho claro. Atualize docs/PLANO_JIGS.md e docs/EQUILIBRIO.md.

Papéis: você (Claude) faz pesquisa, física, código, testes e Git. ChatGPT só gera arte (entregue o prompt pronto se faltar alguma). Branch feat/..., nunca commit na main, npm test antes do PR, PR só quando eu pedir. Eu testo no celular pelo preview em artifact; republique os arquivos alterados a cada etapa. Respostas curtas.
```
