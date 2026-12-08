# Backlog — feedback de teste no celular (08/12)

Anotado a partir do teste do usuário no preview. Divisão: AG = Antigravity (integração/UI/dados), CL = Claude (física/câmera/shader), GPT = ChatGPT (arte).

## Equilíbrio e leitura da tela
- [x] Sororoca ataca pouco e quase nunca é fisgada (janela de 0,42 s curta; zona só na meia-água de cima). AG
- [x] Xaréus agressivos e em grupo de 2–3; reduzir o maior em ~12% e a variação de tamanho. AG
- [x] Sororoca +10% de tamanho; depois reduzir TODOS os peixes proporcionalmente (tela poluída). AG
- [x] Ataques quase simultâneos: cooldown global entre ataques e menos predadores vivos perto do jig. AG
- [x] Fisgada pela boca (≈70%), canto da boca (≈20%) e foul-hook na lateral/barbatana (≈10%). AG
- [x] Sardinhas "em pé" fora da água: o sprite vertical passa da linha d'água; limitar ângulo/posição perto da superfície. AG
- [x] Simulação em lote (node) para medir ataques/fisgadas por espécie antes de mexer em números. AG

## Câmera e arremesso
- [x] Início com zoom no jig; afastar conforme a força do arremesso sobe até o panorama atual. CL
- [ ] "Degrau"/corte na transição do jig entrando na água (pedir vídeo de tela). CL
- [~] Caniço: o jig já é puxado para trás ao carregar; falta a curva do caniço desenhada. CL
- [x] Peixe do fundo some atrás dos botões: reservar a base da tela (viewport com margem inferior) e mostrar o fundo acima dos botões. CL

## Fundo do mar
- [ ] Fundo hoje é preto: arte de leito (areia, pedras, algas) e enroscos visíveis no costão. Prompts prontos em docs/PROMPTS_ARTE.md. GPT + AG

## Barra de ritmo (jerk)
- [ ] Hoje: marcador em ciclo fixo de 1,5 s e verde único igual para todas as iscas. Substituir por cadência por isca (ver conversa): intervalos ideais por jig, marcador reinicia a cada jerk, padrões como "2 jerks + queda". AG + CL
- [ ] Parâmetros de cadência derivados do comportamento real de cada modelo (futuros Shimano Ocea etc.). AG
