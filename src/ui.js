// HUD em HTML+CSS sobre o canvas (estilo "vidro escuro", laranja só nas ações
// principais). Não conhece PixiJS nem a física: main.js liga os dois lados.

import { BOX_LURES, LIGHT_LOOK, SCENARIO_LIGHT, colorAppeal, lureById } from './jigs.js';
import { SPECIES_NAME, contractById, contractText } from './contracts.js';

// A9: molduras 9-slice, letras de pincel e ícones pintados (assets/ui, ver docs/arte/FILA.md).
const UI_ART = './assets/ui';
const FRAME_TYPES = ['hint', 'action', 'loss', 'catch'];
const wordSrc = (w) => `${UI_ART}/word-${w}.png`;
const iconSrc = (i) => `${UI_ART}/icon-${i}.png`;

// Iscas da caixa (modelo × cor): dados em jigs.js.
export const JIGS = BOX_LURES;

export const SCENARIOS = Object.freeze([
  { id: 'costao', name: 'Costão Rochoso', sub: 'risco: enrosco', img: './assets/cenarios/costao-rochoso.png' },
  { id: 'praia', name: 'Praia de Arrebentação', sub: 'risco: correnteza', img: './assets/cenarios/praia-arrebentacao.png' },
]);

// A12a: o contrato agora gira por expedição (src/contracts.js); main.js manda texto e progresso por setContract.

export const BOX_SIZE = JIGS.length;

const CSS = `
:root{
  --ui-ink:#e8f4f2; --ui-dim:#9fd8e8; --ui-gold:#ffd75e; --ui-accent:#ef593f;
  --ui-glass:rgba(3,18,32,.62); --ui-line:rgba(125,211,252,.38);
}
.lsj-ui,.lsj-ui *{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;
  -webkit-tap-highlight-color:transparent;touch-action:none}
.lsj-ui{position:fixed;inset:0;z-index:20;pointer-events:none;color:var(--ui-ink);
  font-family:"Trebuchet MS",system-ui,Arial,sans-serif}
.lsj-ui button{font-family:inherit;color:inherit;cursor:pointer;pointer-events:auto}
.lsj-hud{position:absolute;left:0;right:0;top:max(10px,env(safe-area-inset-top));padding:0 12px;
  display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.lsj-pill{background:var(--ui-glass);border:1px solid var(--ui-line);border-radius:14px;
  box-shadow:0 4px 14px #0007,inset 0 1px 0 rgba(255,255,255,.12);
  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  padding:7px 10px;font-weight:900;font-size:12px;line-height:1.15;
  display:flex;align-items:center;gap:7px;text-align:left}
.lsj-pill small{display:block;font-size:10px;font-weight:700;opacity:.8}
.lsj-pill img{width:30px;height:18px;object-fit:contain}
.lsj-pill:disabled{opacity:.55}
.lsj-pill small.ct{margin-top:3px;color:var(--ui-gold);opacity:1;font-weight:800;white-space:normal;max-width:220px}
.lsj-pill small.ct.done{color:#3ddc97}
.lsj-pill.round svg{width:20px;height:20px;fill:none;stroke:#e8f4f2;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.lsj-pill.round svg.off{stroke:#9fb3bd}
.lsj-pill .n{background:var(--ui-accent);color:#fff;border-radius:9px;padding:2px 6px;font-size:11px}
.lsj-pill.round{width:38px;height:38px;padding:0;justify-content:center;border-radius:50%;font-size:16px}
.lsj-hud-right{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.lsj-readout{text-align:right}

/* ---------- cartela de captura ---------- */
.lsj-catch{position:absolute;inset:0;z-index:45;display:none;align-items:center;justify-content:center;
  padding:16px;background:rgba(2,12,28,.45);pointer-events:auto}
.lsj-catch.open{display:flex}
.lsj-catch-in{width:100%;max-width:380px;background:rgba(4,26,46,.88);color:var(--ui-ink);text-align:center;
  border:1px solid rgba(125,211,252,.4);border-radius:20px;padding:14px;backdrop-filter:blur(10px);
  box-shadow:0 10px 30px #0008}
.lsj-catch h3{font-size:12px;text-transform:uppercase;letter-spacing:1.2px;color:#8fd1d0}
.lsj-catch .nm{font-size:26px;font-weight:900;margin:2px 0}
.lsj-catch img{width:100%;max-height:120px;object-fit:contain;filter:drop-shadow(0 8px 8px #0004)}
.lsj-catch .selo{margin:8px 0;padding:6px 10px;border-radius:10px;font-weight:800;font-size:13px;
  background:#ffffff14;color:#bfe8e4}
.lsj-catch .selo.done{background:linear-gradient(180deg,#ffe88a,#ffc83d);color:#5b3b00}
.lsj-catch .stats{display:flex;gap:6px;margin-bottom:10px}
.lsj-catch .stats div{flex:1;background:#ffffff10;border-radius:10px;padding:6px 4px;font-weight:900;font-size:16px}
.lsj-catch .stats small{display:block;font-size:10px;font-weight:700;opacity:.75}
.lsj-catch .next{display:flex;gap:8px}
.lsj-catch .next button{flex:1;padding:11px 8px;border-radius:14px;font-weight:900;font-size:14px;
  background:var(--ui-glass);border:1px solid var(--ui-line)}
.lsj-catch .next .go{background:linear-gradient(180deg,rgba(255,112,84,.94),rgba(220,70,48,.94));border-color:#ffd9cf88}

/* ---------- fim de expedição ---------- */
.lsj-end{text-align:center;justify-content:center}
.lsj-end h2{font-size:28px}
.lsj-end ul{list-style:none;display:flex;flex-direction:column;gap:6px;margin:6px 0}
.lsj-end li{background:var(--ui-glass);border:1px solid var(--ui-line);border-radius:12px;
  padding:8px 12px;display:flex;justify-content:space-between;font-weight:800;font-size:14px}
.lsj-end li b{color:var(--ui-gold)}

/* ---------- caixa de pesca ---------- */
.lsj-box{position:absolute;inset:0;z-index:50;pointer-events:auto;overflow-y:auto;
  background:linear-gradient(180deg,#0b6f86 0%,#073b50 55%,#041a2e 100%);
  padding:max(26px,env(safe-area-inset-top)) 14px max(18px,env(safe-area-inset-bottom));
  display:none;touch-action:pan-y}
.lsj-box.open{display:block}
.lsj-box *{touch-action:pan-y}
.lsj-box-in{max-width:460px;margin:0 auto;min-height:100%;display:flex;flex-direction:column;gap:10px}
.lsj-box h2{font-size:24px;font-style:italic;letter-spacing:.5px;text-shadow:0 2px 4px #003a52}
.lsj-box-top{display:flex;justify-content:space-between;align-items:flex-end}
.lsj-box-top span{font-size:11px;color:#bfe8e4}
.lsj-sec{font-size:11px;font-weight:900;letter-spacing:1px;text-transform:uppercase;color:#bfe8e4;
  display:flex;justify-content:space-between;margin:2px 2px -2px}
.lsj-sec b{color:var(--ui-gold)}
.lsj-scn{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.lsj-scn button{position:relative;border:2px solid #fff;border-radius:14px;overflow:hidden;height:96px;background:#087789 center 30%/cover}
.lsj-scn span{position:absolute;left:0;right:0;bottom:0;padding:18px 8px 6px;text-align:left;
  background:linear-gradient(0deg,#021423ee,transparent);font-size:12px;font-weight:900;line-height:1.15}
.lsj-light-note{margin-top:4px;font-size:11px;font-weight:700;color:var(--ui-dim)}
.lsj-scn-bg{position:absolute;inset:0;background:center 30%/cover}
.lsj-scn small{display:block;font-weight:700;font-size:10px;color:var(--ui-gold)}
.lsj-scn .sel,.lsj-slot.sel{outline:3px solid #ff5a35;outline-offset:-3px}
.lsj-scn .sel::after,.lsj-slot.sel::after{content:"✓";position:absolute;top:5px;right:5px;width:20px;height:20px;
  border-radius:50%;background:#c93720;border:2px solid #fff5d8;display:grid;place-items:center;font:900 12px Arial;color:#fff}
.lsj-tray{background:linear-gradient(135deg,#b4d5cd,#d9e2cc 42%,#8abbb4);border:4px solid #d7e8de;
  outline:2px solid #276878;border-radius:18px;padding:10px;box-shadow:0 6px 18px #003b4d85}
.lsj-tray-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.lsj-slot{position:relative;height:74px;border-radius:10px;border:2px solid transparent;background:#5f8f8a33;
  overflow:hidden;color:#12323a}
.lsj-slot img{position:absolute;left:8px;top:6px;width:calc(100% - 16px);height:38px;object-fit:contain;
  filter:drop-shadow(0 3px 3px #0005);pointer-events:none}
.lsj-slot .n{position:absolute;left:7px;bottom:5px;font:800 11px/1.05 "Comic Sans MS","Segoe Print",cursive}
.lsj-slot .g{position:absolute;right:7px;bottom:5px;max-width:62%;text-align:right;font:800 10px/1.05 "Comic Sans MS",cursive;color:#7a2a1c}
.lsj-slot.lost{opacity:.4;filter:grayscale(1)}
.lsj-slot.empty{border:2px dashed #3d6d7766;display:grid;place-items:center;font-size:11px;font-weight:800;color:#3d6d77}
.lsj-slot:disabled{cursor:default}
.lsj-leader{width:100%;text-align:left;border:2px solid #276878;border-radius:14px;padding:9px 12px;background:#0b3a48;color:#e8f4f2;font-weight:800;font-size:14px}
.lsj-leader small{display:block;font-size:11px;font-weight:600;color:#9fd8e8;margin-top:2px}
.lsj-leader.sel{border-color:#3ddc97;box-shadow:0 0 12px #3ddc9780}
.lsj-leader:disabled{opacity:.6}
.lsj-tray-foot{display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:#164a52;margin-top:7px;padding:0 2px}
.lsj-card{background:#06384ae8;border:2px solid #ffffff44;border-radius:14px;padding:9px 11px;font-size:12px;line-height:1.4}
.lsj-card b{color:var(--ui-gold)}
.lsj-bars{display:grid;grid-template-columns:auto 1fr;gap:3px 8px;margin-top:5px;font-size:10px;font-weight:800;color:var(--ui-dim)}
.lsj-bars i{display:block;height:7px;border-radius:4px;background:#ffffff25;overflow:hidden;align-self:center}
.lsj-bars u{display:block;height:100%;background:#ffd34d}
.lsj-contract{border:2px solid #ffffff44;border-radius:999px;padding:8px 12px;font-size:12px;font-weight:800;
  background:#06384ae8;text-align:center}
.lsj-contract.done{border-color:var(--ui-gold);color:var(--ui-gold)}
.lsj-cta{margin-top:auto;border:1.5px solid #ffd9cf88;border-radius:16px;padding:15px;font:900 17px "Trebuchet MS",Arial;
  color:#fff;background:linear-gradient(180deg,rgba(255,112,84,.94),rgba(220,70,48,.94));
  box-shadow:0 4px 14px #0007,0 0 18px #ef593f66,inset 0 1px 0 #ffffff55;width:100%}
.lsj-cta:active{transform:translateY(2px)}
/* A12b: encerrar expedição (secundário, com confirmação no próprio botão) */
.lsj-rec-btn{width:100%;border:2px solid var(--ui-gold);border-radius:14px;padding:9px 12px;background:#06384ae8;
  color:var(--ui-gold);font-weight:900;font-size:14px;display:flex;justify-content:space-between;align-items:center}
.lsj-rec-btn small{font-size:11px;font-weight:700;color:var(--ui-dim)}
.lsj-rec h3{font-size:13px;letter-spacing:.5px;color:var(--ui-dim);margin-top:4px}
.lsj-rec-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center}
.lsj-rec-stats div{background:#06384ae8;border:2px solid #ffffff33;border-radius:12px;padding:7px 4px;font:900 18px "Trebuchet MS",Arial;color:var(--ui-gold)}
.lsj-rec-stats small{display:block;font-size:10px;font-weight:800;color:var(--ui-dim)}
.lsj-rec ul{list-style:none;display:flex;flex-direction:column;gap:5px}
.lsj-rec li{background:var(--ui-glass);border:1px solid var(--ui-line);border-radius:12px;padding:7px 10px;font-size:12px;
  display:grid;grid-template-columns:1fr auto;gap:1px 8px;align-items:center}
.lsj-rec li b{color:var(--ui-gold);font-size:14px;grid-row:span 2}
.lsj-rec li small{font-size:10px;color:var(--ui-dim)}
.lsj-rec li.none{opacity:.55}
.lsj-back{border:1.5px solid #ffffff44;border-radius:12px;padding:8px 12px;background:#06384ae8;color:#e8f4f2;font-weight:800;font-size:13px}
.lsj-end-exp{display:flex;gap:8px;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:var(--ui-dim)}
.lsj-end-exp button{border:1.5px solid #ffffff44;border-radius:12px;padding:9px 14px;background:#06384ae8;color:#e8f4f2;font-weight:800;font-size:13px}
.lsj-end-exp button.warn{border-color:#ff7054;color:#ffd9cf;background:#5a1d14e8}

/* ---------- status, dock e botões (zona do polegar) ---------- */
.lsj-status{position:absolute;left:50%;transform:translateX(-50%);top:calc(max(10px,env(safe-area-inset-top)) + 52px);
  max-width:calc(100% - 28px);text-align:center;color:#fff;font-size:13px;font-weight:800;text-shadow:0 1px 3px #000;
  border:12px solid transparent;border-image-slice:24 fill;border-image-repeat:stretch;border-image-width:12px;
  padding:1px 8px;transition:opacity .2s;white-space:normal;line-height:1.15;pointer-events:none;
  display:flex;align-items:center;justify-content:center;gap:6px}
.lsj-status .ic{width:24px;height:24px;flex:none;filter:drop-shadow(0 1px 2px #0008)}
.lsj-status .ic:not([src]){display:none}
.lsj-status .tx:empty{display:none}
.lsj-status[data-type=tip]{flex-direction:column;gap:0}
/* letra de pincel: estoura no meio da tela quando a mensagem aparece */
.lsj-word{position:absolute;left:50%;top:34%;height:64px;max-width:86%;object-fit:contain;transform:translate(-50%,-50%) scale(.4);
  opacity:0;pointer-events:none;filter:drop-shadow(0 4px 6px #0009);z-index:30}
.lsj-word.pop{animation:lsj-word 1.15s ease-out forwards}
@keyframes lsj-word{0%{opacity:0;transform:translate(-50%,-50%) scale(.4) rotate(-6deg)}
  14%{opacity:1;transform:translate(-50%,-50%) scale(1.12) rotate(2deg)}
  26%{transform:translate(-50%,-50%) scale(1) rotate(0)}
  78%{opacity:1;transform:translate(-50%,-50%) scale(1)}
  100%{opacity:0;transform:translate(-50%,-62%) scale(1)}}
.lsj-rhythm .fb img{height:26px;display:block;filter:drop-shadow(0 1px 3px #000)}
.lsj-h-ic{width:34px;height:34px;vertical-align:-8px;margin-right:6px}
.lsj-seal-ic{width:20px;height:20px;vertical-align:-5px;margin-right:4px}
.lsj-status:empty{opacity:0}
/* molduras 9-slice pintadas (assets/ui/frame-*.png) */
.lsj-status[data-type=hint],.lsj-status[data-type=tip]{border-image-source:var(--frame-hint)}
.lsj-status[data-type=tip]{font-size:14px;color:var(--ui-gold)}
.lsj-status[data-type=tip]{pointer-events:auto;cursor:pointer}
.lsj-status[data-type=tip]::after{content:"toque para pular as dicas ✕";display:block;font-size:10px;font-weight:700;color:#cfe9ee;opacity:.85;margin-top:2px}
.lsj-status[data-type=action]{border-image-source:var(--frame-action);font-size:16px;letter-spacing:.5px;animation:lsj-pulse .6s infinite alternate}
.lsj-status[data-type=loss]{border-image-source:var(--frame-loss)}
.lsj-status[data-type=catch]{border-image-source:var(--frame-catch)}
/* Caixas de texto vazadas (padrão): vidro translúcido em CSS, dá para ver o jogo atrás. ?molduras volta às PNG pintadas. */
.lsj-ui.glass .lsj-status{border:1.5px solid #8fe3ef99;border-image:none;border-radius:14px;padding:7px 14px;
  background:rgba(3,30,44,.32);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);box-shadow:0 2px 10px #0004}
.lsj-ui.glass .lsj-status[data-type=action]{border-color:#ff9a7acc;background:rgba(120,30,12,.32)}
.lsj-ui.glass .lsj-status[data-type=loss]{border-color:#ff6b6bcc;background:rgba(90,14,14,.34)}
.lsj-ui.glass .lsj-status[data-type=catch]{border-color:#ffd34dcc;background:rgba(80,60,6,.32)}
@keyframes lsj-pulse{to{transform:translateX(-50%) scale(1.06)}}
.lsj-dock{position:absolute;left:0;right:0;bottom:0;padding:14px 14px max(24px,env(safe-area-inset-bottom));
  background:linear-gradient(180deg,transparent 0,#021423f2 14px);pointer-events:none}
.lsj-dock-in{max-width:520px;margin:0 auto}
.lsj-panel{margin:0 4px 12px}
.lsj-panel:empty{display:none}
.lsj-row{display:grid;grid-template-columns:1fr 1.25fr;gap:12px;align-items:end;max-width:340px;margin:0 auto}
.lsj-btn{position:relative;border:1.5px solid var(--ui-line);background:var(--ui-glass);color:var(--ui-ink);
  border-radius:16px;min-height:56px;font:900 14px "Trebuchet MS",Arial;
  box-shadow:0 4px 14px #0007,inset 0 1px 0 rgba(255,255,255,.12);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  display:none;flex-direction:column;align-items:center;justify-content:center;gap:3px;pointer-events:auto;
  touch-action:none}
.lsj-btn small{font-size:10px;font-weight:700;opacity:.8}
.lsj-btn svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.lsj-btn.accent{background:linear-gradient(180deg,rgba(255,112,84,.94),rgba(220,70,48,.94));border-color:#ffd9cf88;
  color:#fff;box-shadow:0 4px 14px #0007,0 0 18px #ef593f66,inset 0 1px 0 #ffffff55}
.lsj-btn.big{min-height:60px;font-size:16px}
.lsj-btn.on{transform:translateY(2px);background:rgba(125,211,252,.28)}
.lsj-btn.accent.on{background:linear-gradient(180deg,#e04a32,#c23c28);box-shadow:0 1px 6px #0008,0 0 24px #ff9a7a}
.lsj-btn:disabled{opacity:.5}
.lsj-dock[data-mode=idle] .b-cast,.lsj-dock[data-mode=cast] .b-cast{display:flex;grid-column:1/-1}
.lsj-dock[data-mode=water] .b-reel,.lsj-dock[data-mode=water] .b-jerk,
.lsj-dock[data-mode=strike] .b-reel,.lsj-dock[data-mode=strike] .b-jerk{display:flex}
.lsj-dock[data-mode=fight] .b-give,.lsj-dock[data-mode=fight] .b-fightreel{display:flex}
.lsj-dock[data-mode=strike] .b-jerk{animation:lsj-strike .35s infinite alternate}
@keyframes lsj-strike{to{box-shadow:0 0 0 4px #ffd75e,0 0 26px #ffd75e}}
.lsj-dock[data-mode=idle] .b-cast.is-charging{background:linear-gradient(180deg,#e04a32,#c23c28)}

/* barra de tensão (briga) */
.lsj-tension .hd{display:flex;justify-content:space-between;font-size:11px;font-weight:900;margin-bottom:4px;color:#e8fff6}
.lsj-tension .hd b{color:var(--ui-gold)}
.lsj-tension .hd b.bad{color:#ff8a78}
.lsj-tension .bar{position:relative;height:20px;border-radius:11px;background:#02111dcc;border:1px solid rgba(125,211,252,.33);overflow:hidden}
.lsj-tension .zones{position:absolute;inset:0;background:linear-gradient(90deg,#efb72d55 0 20%,#259957 20% 85%,#e7493588 85%);opacity:.55}
.lsj-tension .fill{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:11px 4px 4px 11px;background:#3ddc97;box-shadow:0 0 12px currentColor}
.lsj-tension .lim{position:absolute;top:0;bottom:0;width:2px;background:#fff9}
/* A10: perigo não só por cor — hachura nas pontas, ícone e padrão no preenchimento */
.lsj-tension .hz{position:absolute;top:0;bottom:0;display:grid;place-items:center;font-size:11px;font-weight:900;
  color:#fff;text-shadow:0 0 3px #000;z-index:2;pointer-events:none}
.lsj-tension .hz.lo{left:0;width:20%;background:repeating-linear-gradient(90deg,#0000 0 5px,#ffffff2e 5px 7px)}
.lsj-tension .hz.hi{right:0;width:15%;background:repeating-linear-gradient(135deg,#0000 0 4px,#ffffff47 4px 7px)}
.lsj-tension .fill.slack{background-image:repeating-linear-gradient(90deg,#0000 0 5px,#0006 5px 7px)!important}
.lsj-tension .fill.danger{background-image:repeating-linear-gradient(135deg,#0000 0 4px,#0007 4px 7px)!important}
.lsj-tension .stam{height:7px;border-radius:4px;background:#02111dcc;margin-top:5px;overflow:hidden;border:1px solid rgba(125,211,252,.2)}
.lsj-tension .stam i{display:block;height:100%;width:0;background:#38bdf8}
.lsj-frame{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .15s;
  box-shadow:inset 0 0 0 5px #ffd75e,inset 0 0 60px #ffd75e99}
.lsj-ui.jump .lsj-frame{opacity:1;animation:lsj-frame .45s infinite alternate}
@keyframes lsj-frame{to{box-shadow:inset 0 0 0 8px #fff2a8,inset 0 0 90px #ffd75ecc}}

/* faixa de ritmo */
.lsj-rhythm{position:absolute;right:12px;top:50%;width:46px;height:250px;margin-top:-135px;pointer-events:none;display:none}
.lsj-rhythm .l1{position:absolute;top:-17px;left:-10px;right:-10px;text-align:center;font-size:10px;font-weight:900;letter-spacing:1px;
  color:#bfe8e4;text-shadow:0 1px 3px #000}
.lsj-rhythm .track{position:absolute;left:12px;width:22px;top:0;bottom:0;border-radius:11px;background:#02111dcc;
  border:1px solid rgba(125,211,252,.33);overflow:hidden}
.lsj-rhythm .sweet{position:absolute;left:0;right:0;background:linear-gradient(180deg,#3ddc97aa,#3ddc97,#3ddc97aa);
  box-shadow:0 0 14px #3ddc97;border-top:2px dashed #fff;border-bottom:2px dashed #fff}
.lsj-rhythm .sweet{transition:top .3s ease,height .3s ease}
.lsj-rhythm .sweet.pop{animation:lsj-sweetpop .5s ease-out}
@keyframes lsj-sweetpop{0%{filter:brightness(2.4);transform:scaleX(1.5)}100%{filter:none;transform:none}}
.lsj-rhythm .pips{position:absolute;left:0;right:0;top:-34px;display:flex;justify-content:center;gap:5px}
.lsj-rhythm .pips i{width:9px;height:9px;border-radius:50%;border:2px solid #7dd3fcaa;box-sizing:border-box}
.lsj-rhythm .pips i.on{background:#3ddc97;border-color:#c9ffe6;box-shadow:0 0 8px #3ddc97}
.lsj-rhythm .sweet.flash{background:#c9ffe6;box-shadow:0 0 26px #fff}
.lsj-rhythm .mark{position:absolute;left:5px;width:36px;height:6px;margin-top:-3px;border-radius:3px;
  background:#fff;box-shadow:0 0 10px #fff}
.lsj-rhythm .trail{position:absolute;left:12px;width:22px;height:70px;border-radius:0 0 11px 11px;
  background:linear-gradient(180deg,rgba(255,255,255,.3),transparent)}
.lsj-rhythm .hist{position:absolute;left:0;right:0;bottom:-18px;display:flex;justify-content:center;gap:4px}
.lsj-rhythm .hist i{width:7px;height:7px;border-radius:50%;background:#3ddc97;opacity:.9}
.lsj-rhythm .hist i.miss{background:#efb72d;border-radius:1px;transform:rotate(45deg) scale(.85)}
.lsj-rhythm .l2{position:absolute;right:0;bottom:-36px;white-space:nowrap;font-size:11px;font-weight:900;color:var(--ui-gold);
  text-shadow:0 1px 3px #000}
.lsj-rhythm .fb{position:absolute;right:52px;top:50%;margin-top:-10px;white-space:nowrap;font-size:16px;font-weight:900;
  letter-spacing:1px;text-shadow:0 1px 4px #000;opacity:0;transition:opacity .25s}
.lsj-rhythm .fb.show{opacity:1}
.lsj-rhythm .fb.ok{color:#c9ffe6}
.lsj-rhythm .fb.bad{color:#ffd75e}
.lsj-btn.go{box-shadow:0 0 0 4px #3ddc97,0 0 28px #3ddc97;background:linear-gradient(180deg,#3ddc97,#1f9d66);border-color:#c9ffe6}
.lsj-btn.go small{font-weight:900;font-size:12px}

/* ---------- Botões "molinete premium" (metal usinado, prata e dourado). ?vidro volta ao vidro escuro ---------- */
.lsj-ui.metal{--m-face:conic-gradient(from 210deg,#f4f6f8,#8e98a0 12%,#e7ebee 25%,#6c7780 38%,#f8fafb 50%,#87919a 63%,#dfe4e7 75%,#707b84 88%,#f4f6f8);
  --m-lathe:repeating-radial-gradient(circle,rgba(255,255,255,.10) 0 1px,rgba(0,0,0,.06) 1px 2px,transparent 2px 3px);
  --m-brush:repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 1px,rgba(0,0,0,.05) 1px 2px,transparent 2px 4px);
  --m-gun:linear-gradient(180deg,#7b858d 0%,#48525a 40%,#2a3238 52%,#353e45 78%,#4d575f 100%);
  --m-gold:linear-gradient(180deg,#fff0bf 0%,#e9c769 26%,#bf9634 50%,#d9b555 72%,#9a7424 100%);
  --m-gold-line:#c9a24a}
/* knob redondo (mudo, vibração): tampa de fricção vista de cima, borda serrilhada, poço escuro para o ícone branco */
.lsj-ui.metal .lsj-pill.round{position:relative;isolation:isolate;width:46px;height:46px;border:0;
  background:radial-gradient(circle,#1d252b 0 47%,#0a0e11 50%,rgba(0,0,0,0) 52%),var(--m-lathe),var(--m-face);
  box-shadow:0 4px 10px #000a,inset 0 0 0 1.5px var(--m-gold-line),inset 0 0 0 3px #0006;backdrop-filter:none;-webkit-backdrop-filter:none}
.lsj-ui.metal .lsj-pill.round::before{content:"";position:absolute;inset:-3px;border-radius:50%;z-index:-1;
  background:repeating-conic-gradient(#3b4349 0 5deg,#b9c1c6 5deg 10deg);
  -webkit-mask:radial-gradient(farthest-side,#0000 calc(100% - 4px),#000 calc(100% - 3.5px));
          mask:radial-gradient(farthest-side,#0000 calc(100% - 4px),#000 calc(100% - 3.5px))}
.lsj-ui.metal .lsj-pill.round svg{width:20px;height:20px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.lsj-ui.metal .lsj-pill.round svg.off{stroke:#aab6bd}
.lsj-ui.metal .lsj-pill.round:active{transform:translateY(1px) rotate(12deg)}
/* placas: alumínio escovado grafite com filete dourado (secundárias) */
.lsj-ui.metal .lsj-btn,.lsj-ui.metal .lsj-pill:not(.round),.lsj-ui.metal .lsj-catch .next button,.lsj-ui.metal .lsj-back,.lsj-ui.metal .lsj-end-exp button{
  position:relative;background:var(--m-brush),var(--m-gun);border:1px solid #0b0f12;color:#f4f7f9;text-shadow:0 1px 1px #000c;
  box-shadow:0 4px 12px #0009,inset 0 1px 0 #ffffff70,inset 0 -1px 0 #0009,inset 0 0 0 2px rgba(220,228,234,.16);
  backdrop-filter:none;-webkit-backdrop-filter:none}
.lsj-ui.metal .lsj-btn::after,.lsj-ui.metal .lsj-cta::after{content:"";position:absolute;inset:4px;border-radius:12px;
  border:1px solid rgba(201,162,74,.6);pointer-events:none}
.lsj-ui.metal .lsj-btn small{opacity:.9}
/* ação principal: dourado champanhe anodizado */
.lsj-ui.metal .lsj-btn.accent,.lsj-ui.metal .lsj-cta,.lsj-ui.metal .lsj-catch .next .go{position:relative;
  background:var(--m-brush),var(--m-gold);border:1px solid #4d380b;color:#241803;text-shadow:0 1px 0 #fff6;
  box-shadow:0 4px 12px #0009,0 0 14px rgba(233,199,105,.35),inset 0 1px 0 #fffbe8,inset 0 -1px 0 #5a420e,inset 0 0 0 2px rgba(255,255,255,.18)}
.lsj-ui.metal .lsj-btn.accent::after,.lsj-ui.metal .lsj-cta::after{border-color:rgba(60,42,8,.45)}
.lsj-ui.metal .lsj-btn.on{transform:translateY(2px);filter:brightness(.82);
  box-shadow:0 1px 4px #000a,inset 0 2px 6px #0008}
.lsj-ui.metal .lsj-btn.accent.on{filter:brightness(.88);box-shadow:0 1px 4px #000a,0 0 22px rgba(255,224,140,.7),inset 0 2px 6px #5a420e88}
.lsj-ui.metal .lsj-btn.go{background:var(--m-brush),linear-gradient(180deg,#b9ffe0,#3ddc97 40%,#1f9d66);color:#06301c;
  box-shadow:0 0 0 3px #3ddc97,0 0 26px #3ddc97,inset 0 1px 0 #fff}
.lsj-ui.metal .lsj-btn.go::after{border-color:#06301c55}

/* barra de força */
.lsj-power .hd{display:flex;justify-content:space-between;font-size:11px;font-weight:900;margin-bottom:4px}
.lsj-power .hd b{color:var(--ui-gold)}
.lsj-power .bar{height:22px;border-radius:12px;background:#02111dcc;border:1px solid rgba(125,211,252,.33);overflow:hidden;position:relative}
.lsj-power .bar i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#3ddc97,#efb72d 70%,#ef593f);border-radius:12px}
`;

const el = (tag, cls, html) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
};

export function createUI({ onStart, onMuteToggle, onOpenBox, onEndExpedition, vibrate = null }) {
  const style = el('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = el('div', 'lsj-ui');
  const qs = new URLSearchParams(location.search);
  if (!qs.has('molduras')) root.classList.add('glass');
  if (!qs.has('vidro')) root.classList.add('metal'); // botões de molinete premium (?vidro = estilo antigo)
  for (const k of FRAME_TYPES) root.style.setProperty(`--frame-${k}`, `url("${UI_ART}/frame-${k}.png")`);
  // baixa as letras e ícones antes: a primeira vez não aparece vazia
  for (const w of ['fisgue', 'otimo', 'salto', 'cortou', 'enroscou', 'escapou', 'na-caixa', 'especie-nova']) { const im = new Image(); im.src = wordSrc(w); }
  document.body.appendChild(root);

  // ---------- estado da caixa ----------
  const box = {
    scenario: 'costao',
    jig: 0,                          // índice em JIGS
    lost: new Array(BOX_SIZE).fill(false),
    locked: false,                   // true = só consulta (jig em campo)
    leader: false,                   // líder reforçado (reduz corte de dentes; peixe desconfia mais)
    expedition: 1,
    progress: null,                  // Pacote 9: resumo do progresso salvo (main.js manda por setProgress)
    view: 'box',                     // 'box' | 'records'
    lights: { ...SCENARIO_LIGHT },   // Pacote 8: luz de cada ponto nesta expedição (main.js sorteia)
    confirmEnd: false,               // A12b: 1º toque em "Encerrar" pede confirmação
    contract: { text: '', have: 0, need: 1, done: false },
  };
  const contractLine = (c, missLabel = '🎯 Contrato') => el('div', `lsj-contract${c.done ? ' done' : ''}`,
    `${c.done ? `<img class="lsj-seal-ic" src="${iconSrc('trophy')}" alt="">Contrato cumprido` : missLabel}: ${c.text}`
    + (c.done || c.need <= 1 ? '' : ` <b>${c.have}/${c.need}</b>`));
  const remaining = () => box.lost.filter((l) => !l).length;

  // ---------- HUD ----------
  const hud = el('div', 'lsj-hud');
  const boxBtn = el('button', 'lsj-pill');
  boxBtn.type = 'button';
  boxBtn.setAttribute('aria-label', 'Abrir caixa de pesca');
  const SPEAKER = (off) => '<svg viewBox="0 0 24 24"' + (off ? ' class="off"' : '') + '><path d="M4 9h4l5-4v14l-5-4H4z"/>'
    + (off ? '<path d="M16 9l5 6M21 9l-5 6"/>' : '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>') + '</svg>';
  const muteBtn = el('button', 'lsj-pill round', SPEAKER(false));
  muteBtn.type = 'button';
  muteBtn.setAttribute('aria-label', 'Mutar / desmutar áudio');
  const right = el('div', 'lsj-hud-right');
  right.appendChild(muteBtn);
  // A10: vibração opcional (só aparece onde o aparelho vibra)
  if (vibrate?.supported) {
    const vibBtn = el('button', 'lsj-pill round');
    vibBtn.type = 'button';
    const paint = () => {
      // Pacote 9: ícone em traço branco (o emoji laranja sumia no fundo); riscado = desligada
      vibBtn.innerHTML = `<svg class="vib${vibrate.enabled ? '' : ' off'}" viewBox="0 0 24 24"><rect x="8" y="4" width="8" height="16" rx="2"/>`
        + `<path d="M4.5 9v6M2 10.5v3M19.5 9v6M22 10.5v3"/>${vibrate.enabled ? '' : '<path d="M3 3l18 18"/>'}</svg>`;
      vibBtn.setAttribute('aria-pressed', String(vibrate.enabled));
      vibBtn.setAttribute('aria-label', vibrate.enabled ? 'Vibração ligada' : 'Vibração desligada');
    };
    vibBtn.addEventListener('click', () => { vibrate.setEnabled(!vibrate.enabled); paint(); });
    paint();
    right.appendChild(vibBtn);
  }
  hud.append(boxBtn, right);
  root.appendChild(hud);

  let muted = false;
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.innerHTML = SPEAKER(muted);
    onMuteToggle(muted);
  });

  function renderBoxBtn() {
    const j = JIGS[box.jig];
    boxBtn.innerHTML = `<img src="./assets/jigs/${j.id}.png" alt="">`
      + `<span>Caixa<small>${j.name} ${j.grams} g · ${j.color}</small>`
      // Pacote 9: o contrato fica sempre à vista no HUD (antes só aparecia na Caixa e na cartela)
      + (box.contract.text ? `<small class="ct${box.contract.done ? ' done' : ''}">${box.contract.done ? '✓ Contrato cumprido' : `🎯 ${box.contract.text}${box.contract.need > 1 ? ` ${box.contract.have}/${box.contract.need}` : ''}`}</small>` : '')
      + `</span><span class="n">${remaining()}</span>`;
  }

  // ---------- tela da Caixa ----------
  const overlay = el('div', 'lsj-box');
  const inner = el('div', 'lsj-box-in');
  overlay.appendChild(inner);
  root.appendChild(overlay);
  const endBox = el('div', 'lsj-box');
  const catchBox = el('div', 'lsj-catch');
  root.appendChild(catchBox);
  root.appendChild(endBox);

  // Pacote 8: quanto a cor rende na luz do ponto escolhido
  function lightNote(j) {
    const light = box.lights[box.scenario];
    const pct = Math.round((colorAppeal(j.id, light) - 1) * 100);
    const name = (LIGHT_LOOK[light] || LIGHT_LOOK.golden).name;
    const say = pct > 0 ? `<b>+${pct}%</b> de atração` : pct < 0 ? `<b>${pct}%</b> de atração` : 'atração normal';
    return `<div class="lsj-light-note">Cor nesta luz (${name}): ${say}</div>`;
  }

  // Pacote 9: tela de recordes (a partir da Caixa), com o progresso salvo no aparelho
  const fmtKg = (kg) => `${String(kg).replace('.', ',')} kg`;
  const lureName = (id) => { const l = lureById(id); return l ? `${l.name} ${l.color}` : ''; };
  const where = (r) => [lureName(r.lure), LIGHT_LOOK[r.light]?.name, SCENARIOS.find((s) => s.id === r.scenario)?.name, r.expedition && `exp. #${r.expedition}`]
    .filter(Boolean).join(' • ');
  function renderRecords() {
    const p = box.progress || { expeditionsDone: 0, fish: 0, kg: 0, contractsDone: 0, contractsById: {}, records: {}, trophies: [] };
    inner.innerHTML = '';
    inner.classList.add('lsj-rec');
    const top = el('div', 'lsj-box-top', `<h2><img class="lsj-h-ic" src="${iconSrc('trophy')}" alt="">Recordes</h2>`);
    const back = el('button', 'lsj-back', '◂ Caixa');
    back.type = 'button';
    back.addEventListener('click', () => { box.view = 'box'; renderBox(); overlay.scrollTop = 0; });
    top.appendChild(back);
    inner.appendChild(top);
    inner.appendChild(el('div', 'lsj-rec-stats',
      `<div>${p.expeditionsDone}<small>expedições</small></div><div>${p.fish}<small>peixes</small></div>`
      + `<div>${p.contractsDone}<small>contratos</small></div>`));
    inner.appendChild(el('h3', '', 'RECORDE POR ESPÉCIE'));
    const rec = el('ul');
    for (const sp of ['xareu', 'robalo_flecha', 'sororoca', 'olho_de_boi']) {
      const r = p.records[sp];
      rec.appendChild(r
        ? el('li', '', `<span>${SPECIES_NAME[sp]}</span><b>${fmtKg(r.kg)}</b><small>${where(r)}</small>`)
        : el('li', 'none', `<span>${SPECIES_NAME[sp]}</span><b>—</b><small>ainda não capturado</small>`));
    }
    inner.appendChild(rec);
    inner.appendChild(el('h3', '', 'TROFÉUS (MAIORES CAPTURAS)'));
    const tr = el('ul');
    if (!p.trophies.length) tr.appendChild(el('li', 'none', '<span>Nenhuma captura ainda</span>'));
    p.trophies.forEach((t, i) => tr.appendChild(el('li', '', `<span>${i + 1}. ${SPECIES_NAME[t.species] || t.species}</span><b>${fmtKg(t.kg)}</b><small>${where(t)}</small>`)));
    inner.appendChild(tr);
    const ids = Object.keys(p.contractsById);
    if (ids.length) {
      inner.appendChild(el('h3', '', 'CONTRATOS CUMPRIDOS'));
      const cl = el('ul');
      for (const id of ids) {
        const c = contractById(id);
        cl.appendChild(el('li', '', `<span>${c ? contractText(c) : id}</span><b>×${p.contractsById[id]}</b>`));
      }
      inner.appendChild(cl);
    }
    inner.appendChild(el('div', 'lsj-light-note', `Total: ${fmtKg(Math.round(p.kg * 10) / 10)} • salvo neste aparelho`));
  }

  function renderBox() {
    if (box.view === 'records') return renderRecords();
    inner.classList.remove('lsj-rec');
    const j = JIGS[box.jig];
    inner.innerHTML = '';
    inner.appendChild(el('div', 'lsj-box-top', `<h2><img class="lsj-h-ic" src="${iconSrc('lure-box')}" alt="">Caixa de pesca</h2><span>Expedição #${box.expedition}</span>`));

    inner.appendChild(el('div', 'lsj-sec', 'Ponto de pesca'));
    const scn = el('div', 'lsj-scn');
    for (const s of SCENARIOS) {
      const look = LIGHT_LOOK[box.lights[s.id]] || LIGHT_LOOK.golden;
      const b = el('button', box.scenario === s.id ? 'sel' : '', `<i class="lsj-scn-bg"></i><span>${s.name}<small>${look.name} • ${s.sub}</small></span>`);
      b.type = 'button';
      const bg = b.querySelector('.lsj-scn-bg');
      bg.style.backgroundImage = `url(${s.img})`;
      bg.style.filter = look.css;
      b.disabled = box.locked;
      b.addEventListener('click', () => { box.scenario = s.id; renderBox(); });
      scn.appendChild(b);
    }
    inner.appendChild(scn);

    inner.appendChild(el('div', 'lsj-sec', `<span><img class="lsj-seal-ic" src="${iconSrc('jig')}" alt="">Iscas da caixa</span><b>${remaining()} / ${BOX_SIZE}</b>`));
    const tray = el('div', 'lsj-tray');
    const grid = el('div', 'lsj-tray-grid');
    JIGS.forEach((jg, i) => {
      const s = el('button', `lsj-slot${box.jig === i ? ' sel' : ''}${box.lost[i] ? ' lost' : ''}`,
        `<img src="./assets/jigs/${jg.id}.png" alt=""><span class="n">${jg.name}</span><span class="g">${jg.color}</span>`);
      s.type = 'button';
      s.disabled = box.locked || box.lost[i];
      s.addEventListener('click', () => { box.jig = i; renderBox(); });
      grid.appendChild(s);
    });
    grid.appendChild(el('div', 'lsj-slot empty', '+ iscas extras<br>(fase 2)'));
    tray.appendChild(grid);
    tray.appendChild(el('div', 'lsj-tray-foot',
      `<span>${box.locked ? 'Jig em campo: troca só depois de recolher' : 'Toque na isca para ver os detalhes'}</span>`
      + `<span>Perdeu 1 = −1 isca</span>`));
    inner.appendChild(tray);

    const [fall, reach, vib] = j.bars;
    inner.appendChild(el('div', 'lsj-card',
      `<b>${j.name} ${j.grams} g</b> (${j.color}) — ${j.note}.`
      + lightNote(j)
      + `<div class="lsj-bars"><span>Queda</span><i><u style="width:${fall * 100}%"></u></i>`
      + `<span>Alcance</span><i><u style="width:${reach * 100}%"></u></i>`
      + `<span>Vibração</span><i><u style="width:${vib * 100}%"></u></i></div>`));

    const ld = el('button', `lsj-leader${box.leader ? ' sel' : ''}`,
      `<span>Líder reforçado<small>${box.leader ? 'Ligado: dentes cortam menos, peixe morde com menos tempo' : 'Desligado: sororoca pode cortar a linha'}</small></span>`);
    ld.type = 'button';
    ld.disabled = box.locked;
    ld.addEventListener('click', () => { box.leader = !box.leader; renderBox(); });
    inner.appendChild(ld);

    inner.appendChild(contractLine(box.contract));

    const p = box.progress;
    const recBtn = el('button', 'lsj-rec-btn', `<span>🏆 Recordes</span><small>${p ? `${p.fish} peixes • ${p.contractsDone} contratos` : ''}</small>`);
    recBtn.type = 'button';
    recBtn.addEventListener('click', () => { box.view = 'records'; renderBox(); overlay.scrollTop = 0; });
    inner.appendChild(recBtn);

    const cta = el('button', 'lsj-cta', box.locked ? 'Voltar ▸' : 'Ir para o ponto ▸');
    cta.type = 'button';
    cta.addEventListener('click', () => api.closeBox(true));
    inner.appendChild(cta);

    // A12b: encerrar a expedição na hora (só com o jig na mão), com confirmação
    if (!box.locked && onEndExpedition) {
      const endRow = el('div', 'lsj-end-exp');
      const mk = (text, cls, fn) => {
        const b = el('button', cls, text);
        b.type = 'button';
        b.addEventListener('click', fn);
        endRow.appendChild(b);
      };
      if (!box.confirmEnd) {
        mk('🏁 Encerrar expedição', '', () => { box.confirmEnd = true; renderBox(); });
      } else {
        endRow.appendChild(el('span', '', 'Encerrar e ver os troféus?'));
        mk('Cancelar', '', () => { box.confirmEnd = false; renderBox(); });
        mk('Encerrar', 'warn', () => {
          box.confirmEnd = false;
          overlay.classList.remove('open');
          renderBoxBtn();
          onEndExpedition();
        });
      }
      inner.appendChild(endRow);
    }
  }


  // ---------- status + dock ----------
  const status = el('div', 'lsj-status', '<img class="ic" alt=""><span class="tx"></span>');
  status.dataset.type = 'hint';
  root.appendChild(status);
  const statusIc = status.querySelector('.ic');
  const statusTx = status.querySelector('.tx');
  const word = el('img', 'lsj-word');
  word.alt = '';
  root.appendChild(word);
  let lastMsgId = 0;
  // A11: tocar numa dica do micro-tutorial pula todas
  let onSkip = null;
  status.addEventListener('click', () => { if (status.dataset.type === 'tip') onSkip?.(); });

  const dock = el('div', 'lsj-dock');
  dock.dataset.mode = 'idle';
  const dockIn = el('div', 'lsj-dock-in');
  const panel = el('div', 'lsj-panel');
  const row = el('div', 'lsj-row');
  dockIn.append(panel, row);
  dock.appendChild(dockIn);
  root.appendChild(dock);

  const ICON = {
    reel: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg>',
  };
  const active = new Map(); // botão -> up()
  function hold(cls, html, { down, up }) {
    const b = el('button', `lsj-btn ${cls}`, html);
    b.type = 'button';
    const release = () => {
      if (!active.has(b)) return;
      active.delete(b);
      b.classList.remove('on');
      up?.();
    };
    b.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary && e.pointerType === 'mouse') return;
      e.preventDefault();
      if (active.has(b) || b.disabled) return;
      try { b.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
      active.set(b, up);
      b.classList.add('on');
      down?.();
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, release);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    row.appendChild(b);
    return b;
  }
  const label = (icon, text, sub) => `${icon}<span>${text}</span><small>${sub}</small>`;

  const btnReel = hold('b-reel', label(ICON.reel, 'RECOLHER', 'segure'), {
    down: () => handlers.onReel?.(true), up: () => handlers.onReel?.(false),
  });
  const btnJerk = hold('accent b-jerk', label(ICON.up, 'JERK', 'no ritmo verde'), {
    down: () => handlers.onJerk?.(),
  });
  const btnGive = hold('b-give', label(ICON.left, 'CEDER', 'segure p/ dar linha'), {
    down: () => handlers.onGive?.(true), up: () => handlers.onGive?.(false),
  });
  const btnFightReel = hold('accent big b-fightreel', label(ICON.reel, 'RECOLHER', 'segure'), {
    down: () => handlers.onReel?.(true), up: () => handlers.onReel?.(false),
  });
  const btnCast = hold('accent big b-cast', label('', 'ARREMESSAR', 'segure e solte'), {
    down: () => handlers.onCastDown?.(), up: () => handlers.onCastUp?.(),
  });

  const power = el('div', 'lsj-power',
    '<div class="hd"><span>FORÇA DO ARREMESSO</span><b>≈ 40 m</b></div><div class="bar"><i></i></div>');
  const powerFill = power.querySelector('i');
  const powerLabel = power.querySelector('b');

  const rhythmEl = el('div', 'lsj-rhythm',
    '<span class="l1">RITMO</span><div class="pips"></div><span class="l2">aguardando jerk</span>'
    + '<div class="track"><div class="sweet"></div><div class="hist"></div></div><div class="trail"></div><div class="mark"></div><div class="fb"></div>');
  const rhythmSweet = rhythmEl.querySelector('.sweet');
  const rhythmPips = rhythmEl.querySelector('.pips');
  let lastSweet = '';
  const rhythmMark = rhythmEl.querySelector('.mark');
  const rhythmHist = rhythmEl.querySelector('.hist');
  const rhythmTag = rhythmEl.querySelector('.l2');
  const rhythmTrail = rhythmEl.querySelector('.trail');
  const rhythmFb = rhythmEl.querySelector('.fb');
  let fbTimer = 0;
  let sweetFlash = 0;

  const tensionEl = el('div', 'lsj-tension',
    '<div class="hd"><span>TENSÃO DA LINHA</span><b>ideal: zona verde</b></div>'
    + '<div class="bar"><div class="zones"></div><div class="fill"></div>'
    + '<span class="lim" style="left:20%"></span><span class="lim" style="left:85%"></span>'
    + '<span class="hz lo" aria-hidden="true">≈</span><span class="hz hi" aria-hidden="true">⚠</span></div>'
    + '<div class="stam"><i></i></div>');
  const tFill = tensionEl.querySelector('.fill');
  const tTag = tensionEl.querySelector('.hd b');
  const tStam = tensionEl.querySelector('.stam i');
  root.appendChild(rhythmEl); // ao lado do jig: dá para ver o jig e o ritmo juntos
  const frame = el('div', 'lsj-frame');
  root.appendChild(frame);

  const handlers = {};
  let mode = 'idle';
  panel.appendChild(power);
  const PANELS = {};
  PANELS.idle = [power];
  PANELS.fight = [tensionEl];
  function setMode(next) {
    if (next === mode) return;
    // solta tudo o que estava preso: o botão pode ter sumido da tela
    for (const [b, up] of [...active]) { active.delete(b); b.classList.remove('on'); up?.(); }
    mode = next;
    dock.dataset.mode = next;
    if (next !== 'fight') root.classList.remove('jump');
    btnCast.disabled = next === 'cast';
    panel.replaceChildren(...(PANELS[next] ?? []));
    rhythmEl.style.display = next === 'water' || next === 'strike' ? 'block' : 'none';
    api.onModeChange?.(next, panel);
  }

  const api = {
    root,
    box,
    get isOpen() { return overlay.classList.contains('open') || catchBox.classList.contains('open') || endBox.classList.contains('open'); },

    openBox({ locked = false } = {}) {
      box.locked = locked;
      box.confirmEnd = false;
      box.view = 'box';
      renderBox();
      overlay.classList.add('open');
      overlay.scrollTop = 0;
      onOpenBox?.();
    },
    closeBox(confirm = false) {
      overlay.classList.remove('open');
      renderBoxBtn();
      if (confirm) onStart({ scenario: box.scenario, jig: JIGS[box.jig], leader: box.leader, locked: box.locked });
    },
    /** Isca perdida (enrosco / dentuço sem líder): sai da bandeja. */
    loseCurrent() {
      box.lost[box.jig] = true;
      const next = box.lost.findIndex((l) => !l);
      if (next >= 0) box.jig = next;
      renderBoxBtn();
      return remaining();
    },
    remaining,
    /** Cartela da captura: espécie, peso, comprimento, pontos e selo do contrato. */
    showCatch({ species, image, label, weightKg, seal, sealDone }, { onBox, onAgain }) {
      const cm = Math.round(41 * Math.cbrt(weightKg));
      const points = Math.round(weightKg * 80 + 50) + (sealDone ? 100 : 0);
      const kg = String(weightKg).replace('.', ',');
      catchBox.innerHTML = `<div class="lsj-catch-in"><h3>Capturado!</h3><div class="nm">${label}</div>`
        + `<img src="${image || `./assets/peixes/${species}.png`}" alt="">`
        + `<div class="selo${sealDone ? ' done' : ''}">${sealDone ? `<img class="lsj-seal-ic" src="${iconSrc('trophy')}" alt="">` : '🎯 '}${seal}</div>`
        + `<div class="stats"><div><small>Peso</small>${kg} kg</div><div><small>Comprimento</small>${cm} cm</div>`
        + `<div><small>Pontos</small>+${points}</div></div><div class="next"></div></div>`;
      const next = catchBox.querySelector('.next');
      const mk = (text, cls, fn) => {
        const b = el('button', cls, text);
        b.type = 'button';
        b.addEventListener('click', () => { catchBox.classList.remove('open'); fn(); });
        next.appendChild(b);
      };
      mk('🧰 Caixa', '', onBox);
      mk('Arremessar de novo ▸', 'go', onAgain);
      catchBox.classList.add('open');
      return points;
    },
    currentJig() { return JIGS[box.jig]; },
    /** Fim da expedição (bandeja vazia ou "Encerrar expedição"): troféus e contrato. */
    showExpeditionEnd({ catches, contract, reason }, onAgain) {
      const total = catches.reduce((a, c) => a + c.weightKg, 0);
      endBox.innerHTML = '';
      const inner = el('div', 'lsj-box-in lsj-end');
      inner.appendChild(el('h2', '', `<img class="lsj-h-ic" src="${iconSrc('trophy')}" alt="">Expedição encerrada`));
      inner.appendChild(el('div', 'lsj-card', reason));
      inner.appendChild(contractLine(contract, '🎯 Contrato não cumprido'));
      const list = el('ul');
      if (!catches.length) list.appendChild(el('li', '', 'Nenhum peixe desta vez'));
      for (const c of catches) list.appendChild(el('li', '', `<span>${c.label}</span><b>${c.weightKg} kg</b>`));
      inner.appendChild(list);
      inner.appendChild(el('div', 'lsj-card', `<b>${catches.length}</b> peixes • <b>${total.toFixed(1)} kg</b> no total`));
      const again = el('button', 'lsj-cta', 'Nova expedição ▸');
      again.type = 'button';
      again.addEventListener('click', () => {
        endBox.classList.remove('open');
        box.lost.fill(false);
        box.jig = 0;
        renderBoxBtn();
        onAgain();
      });
      inner.appendChild(again);
      endBox.appendChild(inner);
      endBox.classList.add('open');
    },
    /** Luz de cada ponto de pesca nesta expedição: { costao: 'noite', praia: 'sol' }. */
    setLights(lights) { box.lights = { ...lights }; },
    /** Contrato da expedição: { text, have, need, done }. */
    setContract(c) { box.contract = c; renderBoxBtn(); },
    /** Pacote 9: resumo do progresso salvo (progressSummary); também dá o número da expedição. */
    setProgress(p) { box.progress = p; box.expedition = p.expedition; },
    /** Liga o "toque para pular" das dicas do micro-tutorial. */
    setTipsSkippable(on, skip) { onSkip = on ? skip : null; },
    setBoxEnabled(enabled) { boxBtn.disabled = !enabled; },
    refresh() { renderBoxBtn(); },

    handlers,
    get mode() { return mode; },
    setMode,
    panel,
    /** Y (px, a partir do topo do jogo) em que começa a base com barras e botões; o peixe não passa daqui. */
    dockTop() {
      const host = root.getBoundingClientRect();
      return dockIn.getBoundingClientRect().top - host.top;
    },
    /** type: hint | tip | action | loss | catch (molduras 9-slice). art: { id, word, icon } da fila de mensagens. */
    setMessage(text, type = 'hint', art = null) {
      if (statusTx.textContent !== text) statusTx.textContent = text;
      if (status.dataset.type !== type) status.dataset.type = type;
      const ic = art?.icon ? iconSrc(art.icon) : '';
      if ((statusIc.getAttribute('src') || '') !== ic) { if (ic) statusIc.src = ic; else statusIc.removeAttribute('src'); }
      if (art?.id && art.id !== lastMsgId) {
        lastMsgId = art.id;
        if (art.word) {
          word.src = wordSrc(art.word);
          word.classList.remove('pop');
          void word.offsetWidth; // reinicia a animação
          word.classList.add('pop');
        }
      }
    },
    setPower(p, meters) {
      powerFill.style.width = `${Math.round(p * 100)}%`;
      powerLabel.textContent = `≈ ${meters} m`;
      btnCast.classList.toggle('is-charging', p > 0);
    },
    /** Configura a faixa verde (uma vez) e atualiza marcador / sequência. */
    setRhythm({ phase, combo, history, sweet, next, flash, inSweet, pattern }) {
      // o marcador sobe como o jig: da base (0) ao topo (1)
      rhythmSweet.style.top = `${(1 - sweet[1]) * 100}%`;
      rhythmSweet.style.height = `${(sweet[1] - sweet[0]) * 100}%`;
      const sk = sweet.join();
      if (lastSweet && sk !== lastSweet) { // o verde mudou de lugar: destaca
        rhythmSweet.classList.remove('pop');
        void rhythmSweet.offsetWidth;
        rhythmSweet.classList.add('pop');
      }
      lastSweet = sk;
      // bolinhas = cadência do padrão; a acesa é o passo atual (só nas iscas com mais de um passo)
      const pk = pattern && pattern.total > 1 ? `${pattern.index}/${pattern.total}` : '';
      if (rhythmPips.dataset.k !== pk) {
        rhythmPips.dataset.k = pk;
        rhythmPips.innerHTML = pk ? Array.from({ length: pattern.total }, (_, i) => `<i class="${i === pattern.index ? 'on' : ''}"></i>`).join('') : '';
      }
      rhythmMark.style.top = `${(1 - phase) * 100}%`;
      rhythmTrail.style.top = `${(1 - phase) * 100}%`;
      // o botão acende e avisa quando é a hora de apertar
      const go = Boolean(inSweet) && mode === 'water';
      btnJerk.classList.toggle('go', go);
      const sub = btnJerk.querySelector('small');
      const want = mode === 'strike' ? 'toque agora!' : (go ? 'AGORA!' : 'no ritmo verde');
      if (sub.textContent !== want) sub.textContent = want;
      if (flash) sweetFlash = 0.18;
      else sweetFlash = Math.max(0, sweetFlash - 0.016);
      rhythmSweet.classList.toggle('flash', sweetFlash > 0);
      const step = '';
      const tag = combo >= 3 ? `ÓTIMO ×${combo}` : (combo > 0 ? `BOM ×${combo}` : `${step}${pattern ? pattern.label : ''}`);
      if (rhythmTag.textContent !== tag) rhythmTag.textContent = tag;
      const key = history.map((h) => (h ? 1 : 0)).join('');
      if (rhythmHist.dataset.k !== key) {
        rhythmHist.dataset.k = key;
        rhythmHist.innerHTML = history.map((h) => `<i class="${h ? '' : 'miss'}"></i>`).join('');
      }
    },
    /** Briga: zonas frouxa (<20%), segura e risco (>85%) + energia do peixe. */
    setTension({ tension, stamina, jumping }) {
      tFill.style.width = `${Math.round(tension * 100)}%`;
      const color = tension > 0.85 ? '#ef4444' : (tension < 0.2 ? '#f59e0b' : '#3ddc97');
      tFill.style.background = color;
      tFill.style.color = color;
      tFill.classList.toggle('danger', tension > 0.85);
      tFill.classList.toggle('slack', tension < 0.2);
      tStam.style.width = `${Math.round(stamina * 100)}%`;
      let tag = 'ideal: zona verde';
      let bad = false;
      if (jumping) { tag = '⚠ risco de soltar: linha tensa!'; bad = true; }
      else if (tension > 0.85) { tag = 'risco de estourar: ceda'; bad = true; }
      else if (tension < 0.2) { tag = 'frouxa: recolha'; bad = true; }
      if (tTag.textContent !== tag) tTag.textContent = tag;
      tTag.classList.toggle('bad', bad);
      root.classList.toggle('jump', Boolean(jumping));
    },
    clearJumpFrame() { root.classList.remove('jump'); },
    rhythmFeedback(text, good) {
      if (good) rhythmFb.innerHTML = `<img src="${wordSrc('otimo')}" alt="${text}">`;
      else rhythmFb.textContent = text;
      rhythmFb.className = `fb show ${good ? 'ok' : 'bad'}`;
      clearTimeout(fbTimer);
      fbTimer = setTimeout(() => rhythmFb.classList.remove('show'), 600);
    },
    setStrikeLabel(on) {
      btnJerk.querySelector('span').textContent = on ? 'FISGAR!' : 'JERK';
    },
  };

  boxBtn.addEventListener('click', () => api.openBox({ locked: boxBtn.dataset.locked === '1' }));
  api.setBoxLocked = (locked) => { boxBtn.dataset.locked = locked ? '1' : '0'; };

  renderBoxBtn();
  return api;
}
