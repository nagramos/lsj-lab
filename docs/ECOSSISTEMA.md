# Onde fica o LSJ Lab e como editar

Leia este arquivo antes de mexer em endereço, publicação ou na ligação com o Jigpedia. Conferido em 27/12/2026.

## Resumo
- O **LSJ Lab** é um jogo de pesca de Light Shore Jigging para o navegador do celular.
- O código do jogo fica **só** neste repositório: [nagramos/lsj-lab](https://github.com/nagramos/lsj-lab), branch `main`.
- O jogo vai ficar no **Jigpedia** ([jigpedia.com](https://jigpedia.com), repositório [nagramos/projeto-jig](https://github.com/nagramos/projeto-jig)), no mesmo modelo do Ajing Lab: uma página de apresentação em `jigpedia.com/jogos/lsj-lab/`, com o botão "Jogar" abrindo o jogo em `lsjlab.jigpedia.com`. Decisão do dono em 27/12/2026; **ainda não foi feito**.

## Endereços
| O quê | Endereço | Situação |
|---|---|---|
| Jogo publicado | https://nagramos.github.io/lsj-lab/ | No ar (GitHub Pages, a partir da `main`) |
| Página no Jigpedia | `jigpedia.com/jogos/lsj-lab/` | Decidida, ainda não criada |
| Jogo no domínio do Jigpedia | `lsjlab.jigpedia.com` | Decidido, ainda não criado. Será um Worker próprio deste repositório, com Custom domain exato no `wrangler.jsonc` daqui |

## Onde mexer
| Para mudar | Repositório |
|---|---|
| Jogo: peixes, iscas, física, telas, som, arte | `nagramos/lsj-lab` (este) |
| Página de apresentação, menu, home e rodapé do Jigpedia | `nagramos/projeto-jig` |

Não copie o código do jogo para o repositório do Jigpedia: seriam duas versões para manter, e o Jigpedia tem limite de 20.000 arquivos por versão.

## Como editar o jogo
1. Leia o `AGENTS.md`: ele tem as regras de trabalho.
2. Crie uma branch a partir da `main`. Nunca faça commit direto na `main`.
3. Edite. É JavaScript puro com PixiJS 8 pelo CDN, sem etapa de build:
   - `index.html`: página, tela de abertura e estilos iniciais
   - `src/main.js`: ponto de partida, que liga os outros módulos de `src/`
   - `assets/`: imagens
   - `sw.js` e `manifest.webmanifest`: instalação no celular e cache
   - `tests/` e `tools/`: testes e simuladores
4. Para ver no computador, rode `python3 -m http.server` na raiz e abra `http://localhost:8000`.
5. Rode `npm test`.
6. Abra um Pull Request. O merge na `main` publica o jogo no GitHub Pages.

Os caminhos dos arquivos são relativos (`./`). Mantenha assim, para o jogo funcionar em qualquer endereço.

## Cuidados ao ligar ao Jigpedia
- As regras de domínio estão em `docs/ECOSSISTEMA.md` do `nagramos/projeto-jig`. Leia antes de criar endereço.
- Nunca crie rota `jigpedia.com/*` ou `*.jigpedia.com/*` para outro Worker, nem Custom domain em `jigpedia.com`: isso tira o Jigpedia do ar.
- O progresso do jogador fica salvo no navegador, por endereço. Quem jogou no endereço antigo começa do zero no novo, a menos que se faça uma migração.
- Quando a página e o subdomínio estiverem no ar, atualize este arquivo e o `docs/ECOSSISTEMA.md` do Jigpedia.
