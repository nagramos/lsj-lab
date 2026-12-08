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
- [~] "Degrau"/corte na transição do jig entrando na água: água freia o jig em ~0,3 s e a câmera suaviza a antecipação (Pacote 6, A13a). Falta confirmar no celular. CL
- [x] Caniço desenhado em curva, vergando com força, tensão e jerk (Pacote 6, A13b). CL
- [x] Peixe do fundo some atrás dos botões: reservar a base da tela (viewport com margem inferior) e mostrar o fundo acima dos botões. CL

## Fundo do mar
- [x] Fundo do mar pintado: leito do costão e da praia, algas que balançam, pedras, mexilhões, estrelas e enroscos visíveis no costão (Pacote 6). GPT + AG

## Barra de ritmo (jerk)
- [x] Hoje: marcador em ciclo fixo de 1,5 s e verde único igual para todas as iscas. Substituir por cadência por isca (ver conversa): intervalos ideais por jig, marcador reinicia a cada jerk, padrões como "2 jerks + queda". AG + CL
- [~] Parâmetros de cadência derivados do comportamento real de cada modelo (futuros Shimano Ocea etc.). AG

## Anotado após o teste do Pacote 3 (08/12)
- [ ] **Trocar os jigs** (plano pronto em docs/PLANO_JIGS.md, sem código): mesma quantidade total (seis), cada um com comportamento próprio no jerk, na queda e no recolhimento e atração diferente por espécie (hoje: 5 perfis em `JIG_PROFILES` e `RHYTHM_PROFILES`). AG + CL + GPT
- [x] **Robalo-flecha escasso** e **xaréu demais** ao redor da isca, às vezes. Na simulação o robalo ataca ~240 por 1000 arremessos contra ~510 do xaréu. Reduzir xaréus ativos perto do jig, subir a atração/zona do robalo. AG
- [x] Sistema de mensagens com tipos (dica, ação, perda, captura), textos curtos e molduras provisórias em CSS (Pacote 4). AG
- [x] Molduras, ícones e letras de pincel (FISGUE!, ÓTIMO!, SALTO!...) integrados (Pacote 6, A9). GPT + AG
- [~] (corrigido no Pacote 4, falta confirmar no celular) Peixes do fundo ainda passam atrás da barra de força e da barra de tensão. CL
- [x] Regenerar `docs/EQUILIBRIO.md` com as janelas de mordida e o ritmo novos. AG

## Pacote 6 (08/12) — confirmar no celular
- [ ] Peixes cortados acima das barras? Se não, remover `fishLayer.mask` (A14 economiza mais).
- [ ] Degrau na entrada da água sumiu?
- [ ] Molduras e letras de pincel legíveis ao sol; zonas de tensão distinguíveis sem cor.
- [ ] Slow Jig: queda de ~15 s longa demais? Recolhimento ondulando aparece?

## Pacote 7 (08/12) — confirmar no celular
- [ ] Cardume se move junto e o rasante dispersa as sardinhas sem travar?
- [ ] Chicotada de cauda no início da fuga e bote esticado aparecem?

## Pacote 8 (08/12) — progressão e luz
- [x] Contrato gira por expedição, sem repetir o anterior (A12a). AG
- [x] Botão "Encerrar expedição" na Caixa, com confirmação (A12b). AG
- [x] Luz do cenário sorteada por expedição (sol, golden, nublado, noite), com tint, raios e superfície; nome no card; atração da cor valendo. CL + AG
- [x] Glow como efeito no motor nas cores glow. CL
- [ ] Confirmar no celular: a noite está escura demais? O halo do glow aparece sem poluir? O contrato e o botão de encerrar ficam claros?
- [ ] Céu e costa desenhados por luz (hoje só tint): céu noturno e nublado do costão e da praia. GPT + AG
- [ ] Salvar progresso (troféus, recordes por espécie, contratos cumpridos) entre sessões. AG
