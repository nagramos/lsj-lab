// HUD em HTML+CSS sobre o canvas (estilo "vidro escuro", laranja só nas ações
// principais). Não conhece PixiJS nem a física: main.js liga os dois lados.

import { LURES, MODELS, LIGHT_LOOK, SCENARIO_LIGHT, colorAppeal, lureById } from './jigs.js';
import { SPECIES_NAME, contractById, contractText } from './contracts.js';

// A9: molduras 9-slice, letras de pincel e ícones pintados (assets/ui, ver docs/arte/FILA.md).
const UI_ART = './assets/ui';
const FRAME_TYPES = ['hint', 'action', 'loss', 'catch'];
const wordSrc = (w) => `${UI_ART}/word-${w}.png`;
const iconSrc = (i) => `${UI_ART}/icon-${i}.png`;

// Iscas da caixa (todos os modelos × cores): dados em jigs.js.
export const JIGS = LURES;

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
.lsj-top-wrap{position:absolute;left:0;right:0;top:max(10px,env(safe-area-inset-top));display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;z-index:25}
.lsj-hud{width:100%;padding:0 12px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.lsj-pill{background:var(--ui-glass);border:1px solid var(--ui-line);border-radius:14px;
  box-shadow:0 4px 14px #0007,inset 0 1px 0 rgba(255,255,255,.12);
  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  padding:7px 10px;font-weight:900;font-size:12px;line-height:1.15;
  display:flex;align-items:center;gap:7px;text-align:left}
.lsj-pill small{display:block;font-size:10px;font-weight:700;opacity:.85}
.lsj-pill img{width:30px;height:18px;object-fit:contain}
.lsj-pill:disabled{opacity:.55}
.lsj-goal-pill{max-width:calc(100% - 24px);background:rgba(4,28,44,.78);border:1.5px solid rgba(255,215,94,.58);
  border-radius:999px;padding:5px 12px;font-size:11.5px;font-weight:800;color:#fff7d6;
  display:flex;align-items:center;gap:6px;box-shadow:0 3px 12px #0006;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.lsj-goal-pill b{color:var(--ui-gold);font-weight:900}
.lsj-goal-pill.done{border-color:#3ddc97;background:rgba(8,46,34,.82);color:#d7ffed}
.lsj-goal-pill.done b{color:#3ddc97}
.lsj-pill svg.vib{width:20px;height:20px;fill:none;stroke:#e8f4f2;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.lsj-pill svg.vib.off{stroke:#9fb3bd}
.lsj-pill .n{background:var(--ui-accent);color:#fff;border-radius:9px;padding:2px 6px;font-size:11px}
.lsj-pill.round{width:38px;height:38px;padding:0;justify-content:center;border-radius:50%;font-size:16px}
.lsj-hud-right{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.lsj-readout{text-align:right}

/* ---------- cartela de captura ---------- */
.lsj-catch{position:absolute;inset:0;z-index:45;display:none;align-items:center;justify-content:center;
  padding:16px;background:rgba(2,12,28,.45);pointer-events:auto}
.lsj-catch.open{display:flex}
.lsj-catch.open .lsj-catch-in{animation:lsj-catch-in .26s cubic-bezier(.2,.85,.3,1)}
@keyframes lsj-catch-in{from{opacity:0;transform:scale(.92) translateY(10px)}to{opacity:1;transform:none}}
.lsj-catch-in{width:100%;max-width:380px;background:rgba(4,26,46,.9);color:var(--ui-ink);text-align:center;
  border:1px solid rgba(125,211,252,.4);border-radius:20px;padding:14px;backdrop-filter:blur(10px);
  box-shadow:0 10px 30px #0008}
.lsj-catch-badges{display:flex;justify-content:center;gap:6px;margin-bottom:4px;flex-wrap:wrap}
.lsj-catch-badge{font-size:10px;font-weight:900;letter-spacing:.6px;text-transform:uppercase;padding:3px 9px;border-radius:999px;
  background:linear-gradient(180deg,#ffe88a,#ffc83d);color:#4f3200;box-shadow:0 2px 8px #0005}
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
.lsj-box{position:absolute;inset:0;z-index:50;pointer-events:none;overflow-y:auto;
  background:linear-gradient(180deg,#0b6f86 0%,#073b50 55%,#041a2e 100%);
  padding:max(18px,env(safe-area-inset-top)) 14px max(16px,env(safe-area-inset-bottom));
  opacity:0;transform:translateY(14px);visibility:hidden;
  transition:opacity .2s ease,transform .2s ease,visibility .2s;touch-action:pan-y}
.lsj-box.open{opacity:1;transform:translateY(0);visibility:visible;pointer-events:auto}
.lsj-box *{touch-action:pan-y}
.lsj-box-in{max-width:460px;margin:0 auto;min-height:100%;display:flex;flex-direction:column;gap:8px}
.lsj-box h2{font-size:22px;font-style:italic;letter-spacing:.4px;text-shadow:0 2px 4px #003a52;display:flex;align-items:center;gap:6px}
.lsj-box-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.lsj-box-top-r{display:flex;align-items:center;gap:8px}
.lsj-box-top span{font-size:11px;color:#bfe8e4;font-weight:700}
.lsj-rec-mini{border:1px solid #ffd75e88;border-radius:999px;padding:4px 9px;background:#06384ae8;
  color:var(--ui-gold);font-weight:800;font-size:11px}
.lsj-sec{font-size:11px;font-weight:900;letter-spacing:1px;text-transform:uppercase;color:#bfe8e4;
  display:flex;justify-content:space-between;align-items:center;margin:2px 2px -2px}
.lsj-sec b{color:var(--ui-gold)}
.lsj-scn{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.lsj-scn button{position:relative;border:2px solid #ffffffaa;border-radius:12px;overflow:hidden;height:78px;background:#087789 center 30%/cover}
.lsj-scn span{position:absolute;left:0;right:0;bottom:0;padding:14px 8px 6px;text-align:left;
  background:linear-gradient(0deg,#021423f0,transparent);font-size:12px;font-weight:900;line-height:1.15}
.lsj-weather-bar{font-size:11px;font-weight:700;color:#d6f1f8;background:#04293acc;border:1px solid rgba(125,211,252,.28);
  border-radius:10px;padding:5px 10px;display:flex;align-items:center;justify-content:space-between;gap:6px}
.lsj-weather-bar b{color:var(--ui-gold)}
.lsj-light-note{margin-top:3px;font-size:11px;font-weight:700;color:var(--ui-dim)}
.lsj-scn-bg{position:absolute;inset:0;background:center 30%/cover}
.lsj-scn small{display:block;font-weight:700;font-size:10px;color:var(--ui-gold)}
.lsj-scn .sel,.lsj-slot.sel{outline:3px solid #ff5a35;outline-offset:-3px}
.lsj-scn .sel::after,.lsj-slot.sel::after{content:"✓";position:absolute;top:5px;right:5px;width:18px;height:18px;
  border-radius:50%;background:#c93720;border:2px solid #fff5d8;display:grid;place-items:center;font:900 11px Arial;color:#fff}
.lsj-tray{background:linear-gradient(135deg,#b4d5cd,#d9e2cc 42%,#8abbb4);border:3px solid #d7e8de;
  outline:2px solid #276878;border-radius:16px;padding:8px;box-shadow:0 6px 18px #003b4d85;display:flex;flex-direction:column;gap:8px}
.lsj-tray.locked{opacity:.82}
.lsj-lock-banner{display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(90,29,20,.9);
  border:1.5px solid #ff9a7a88;border-radius:12px;padding:7px 10px;font-size:11.5px;font-weight:800;color:#ffe5dc}
.lsj-lock-banner button{flex:none;border:1px solid #ffd9cf88;border-radius:9px;padding:5px 9px;
  background:rgba(255,112,84,.92);color:#fff;font-size:11px;font-weight:900}
.lsj-model-row{display:flex;flex-direction:column;gap:4px}
.lsj-car-head{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 2px}
.lsj-car-title{font-size:11px;font-weight:900;letter-spacing:.4px;text-transform:uppercase;color:#12323a;display:flex;align-items:center;gap:6px}
.lsj-car-title small{font-size:10px;font-weight:800;text-transform:none;color:#1c535b;background:rgba(255,255,255,.5);padding:1px 6px;border-radius:999px}
.lsj-car-nav{display:flex;align-items:center;gap:4px}
.lsj-car-nav button{width:24px;height:22px;border-radius:7px;border:1px solid #1c535b44;background:rgba(255,255,255,.65);
  color:#12323a;font-size:14px;font-weight:900;line-height:1;display:grid;place-items:center}
.lsj-car-nav button:disabled{opacity:.4;cursor:default}
.lsj-car-track{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;
  padding:2px 2px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y}
.lsj-car-track::-webkit-scrollbar{display:none}
.lsj-car-track *{touch-action:pan-x pan-y}
.lsj-car-item{position:relative;flex:0 0 calc(46% - 4px);min-width:128px;scroll-snap-align:center;
  border-radius:11px;border:2px solid rgba(18,50,58,.15);background:rgba(95,143,138,.26);
  padding:5px 7px 4px;display:flex;flex-direction:column;align-items:center;gap:2px;color:#12323a}
.lsj-car-item img{width:100%;height:42px;object-fit:contain;filter:drop-shadow(0 3px 3px #0005);pointer-events:none}
.lsj-car-item .cname{font-size:10px;font-weight:800;line-height:1.1;text-align:center;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lsj-car-item .ctag{position:absolute;top:4px;left:5px;font-size:9px;font-weight:900;padding:1px 5px;border-radius:999px;background:rgba(4,26,46,.78);color:#ffd75e}
.lsj-car-item .ctag.neg{color:#ff9a7a}
.lsj-car-item.sel{outline:3px solid #ff5a35;outline-offset:-3px;background:rgba(255,255,255,.42)}
.lsj-car-item.sel::after{content:"✓";position:absolute;top:4px;right:4px;width:18px;height:18px;
  border-radius:50%;background:#c93720;border:2px solid #fff5d8;display:grid;place-items:center;font:900 11px Arial;color:#fff}
.lsj-car-item.lost{opacity:.38;filter:grayscale(1)}
.lsj-car-item.lost::before{content:"Perdida";position:absolute;inset:auto 6px 4px;background:rgba(90,14,14,.85);color:#ffd9cf;
  font-size:9px;font-weight:900;border-radius:6px;padding:1px 4px;text-align:center;z-index:2}
.lsj-car-item:disabled{cursor:default}
.lsj-tray-foot{display:flex;justify-content:space-between;font-size:10px;font-weight:800;color:#164a52;padding:0 2px}
.lsj-card{background:#06384ae8;border:1.5px solid #ffffff3d;border-radius:12px;padding:8px 10px;font-size:12px;line-height:1.35}
.lsj-card b{color:var(--ui-gold)}
.lsj-jig-desc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lsj-bars{display:grid;grid-template-columns:auto 1fr auto 1fr auto 1fr;gap:4px 6px;margin-top:5px;font-size:10px;font-weight:800;color:var(--ui-dim);align-items:center}
.lsj-bars i{display:block;height:6px;border-radius:4px;background:#ffffff25;overflow:hidden}
.lsj-bars u{display:block;height:100%;background:#ffd34d}
.lsj-contract{border:1.5px solid rgba(255,215,94,.62);border-radius:14px;padding:8px 12px;font-size:12.5px;font-weight:800;
  background:linear-gradient(135deg,rgba(8,56,74,.94),rgba(14,72,88,.88));color:#fff7d6;
  display:flex;align-items:center;justify-content:space-between;gap:8px;box-shadow:0 3px 12px #0004}
.lsj-contract .lsj-ct-badge{font-size:10px;font-weight:900;letter-spacing:.6px;text-transform:uppercase;
  color:#4f3200;background:linear-gradient(180deg,#ffe88a,#ffc83d);padding:2px 7px;border-radius:999px;flex:none}
.lsj-contract .lsj-ct-tx{flex:1;text-align:left;line-height:1.25}
.lsj-contract .lsj-ct-num{font-size:12px;font-weight:900;color:var(--ui-gold);flex:none}
.lsj-contract.done{border-color:#3ddc97;background:linear-gradient(135deg,rgba(8,54,40,.94),rgba(12,72,54,.88));color:#d7ffed}
.lsj-contract.done .lsj-ct-badge{background:#3ddc97;color:#052e1e}
.lsj-contract.done .lsj-ct-num{color:#3ddc97}
.lsj-box-actions{margin-top:auto;display:grid;grid-template-columns:1fr 1.5fr;gap:10px;align-items:stretch}
.lsj-box-actions.single{grid-template-columns:1fr}
.lsj-restart{border:1.5px solid #ffffff44;border-radius:14px;padding:13px 10px;font:900 14px "Trebuchet MS",Arial;
  background:#06384ae8;color:#e8f4f2}
.lsj-restart.warn{border-color:#ff7054;color:#ffd9cf;background:#5a1d14e8}
.lsj-cta{border:1.5px solid #ffd9cf88;border-radius:14px;padding:13px 14px;font:900 17px "Trebuchet MS",Arial;
  color:#fff;background:linear-gradient(180deg,rgba(255,112,84,.94),rgba(220,70,48,.94));
  box-shadow:0 4px 14px #0007,0 0 18px #ef593f66,inset 0 1px 0 #ffffff55;width:100%}
.lsj-cta:active{transform:translateY(2px)}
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

/* ---------- status, dock e botões (zona do polegar) ---------- */
.lsj-status{position:relative;max-width:calc(100% - 28px);text-align:center;color:#fff;font-size:13px;font-weight:800;text-shadow:0 1px 3px #000;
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
.lsj-h-ic{width:30px;height:30px;vertical-align:middle;flex:none}
.lsj-seal-ic{width:20px;height:20px;vertical-align:-5px;margin-right:4px}
.lsj-status:empty,.lsj-status.empty{opacity:0}
/* molduras 9-slice pintadas (assets/ui/frame-*.png) */
.lsj-status[data-type=hint],.lsj-status[data-type=tip]{border-image-source:var(--frame-hint)}
.lsj-status[data-type=tip]{font-size:14px;color:var(--ui-gold)}
.lsj-status[data-type=tip]{pointer-events:auto;cursor:pointer}
.lsj-status[data-type=tip]::after{content:"toque para pular as dicas ✕";display:inline-block;font-size:11px;font-weight:800;
  color:#e8f4f2;background:rgba(255,255,255,.14);padding:3px 10px;border-radius:999px;margin-top:4px}
.lsj-status[data-type=action]{border-image-source:var(--frame-action);font-size:16px;letter-spacing:.5px;animation:lsj-pulse .6s infinite alternate}
.lsj-status[data-type=loss]{border-image-source:var(--frame-loss)}
.lsj-status[data-type=catch]{border-image-source:var(--frame-catch)}
/* Caixas de texto vazadas (padrão): vidro translúcido em CSS, dá para ver o jogo atrás. ?molduras volta às PNG pintadas. */
.lsj-ui.glass .lsj-status{border:1.5px solid #8fe3ef99;border-image:none;border-radius:14px;padding:7px 14px;
  background:rgba(3,30,44,.32);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);box-shadow:0 2px 10px #0004}
.lsj-ui.glass .lsj-status[data-type=action]{border-color:#ff9a7acc;background:rgba(120,30,12,.32)}
.lsj-ui.glass .lsj-status[data-type=loss]{border-color:#ff6b6bcc;background:rgba(90,14,14,.34)}
.lsj-ui.glass .lsj-status[data-type=catch]{border-color:#ffd34dcc;background:rgba(80,60,6,.32)}
@keyframes lsj-pulse{to{transform:scale(1.05)}}
.lsj-dock{position:absolute;left:0;right:0;bottom:0;padding:12px 14px max(20px,env(safe-area-inset-bottom));
  background:linear-gradient(180deg,transparent 0,rgba(2,18,32,.22) 100%);pointer-events:none}
.lsj-dock[data-mode=idle],.lsj-dock[data-mode=cast]{background:none}
.lsj-dock-in{max-width:520px;margin:0 auto}
.lsj-panel{margin:0 4px 10px}
.lsj-panel:empty{display:none}
.lsj-row{display:grid;grid-template-columns:1fr 1.15fr;gap:14px;align-items:end;max-width:340px;margin:0 auto}
.lsj-dock[data-mode=fight] .lsj-row{grid-template-columns:1fr 1fr 1fr;gap:10px;max-width:390px}
.lsj-btn{position:relative;border:1.5px solid var(--ui-line);background:var(--ui-glass);color:var(--ui-ink);
  border-radius:16px;min-height:56px;font:900 14px "Trebuchet MS",Arial;
  box-shadow:0 4px 14px #0007,inset 0 1px 0 rgba(255,255,255,.12);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  display:none;flex-direction:column;align-items:center;justify-content:center;gap:3px;pointer-events:auto;
  touch-action:none}
.lsj-btn small{font-size:10px;font-weight:700;opacity:.85}
.lsj-btn svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.lsj-btn.accent{background:linear-gradient(180deg,rgba(255,112,84,.94),rgba(220,70,48,.94));border-color:#ffd9cf88;
  color:#fff;box-shadow:0 4px 14px #0007,0 0 18px #ef593f66,inset 0 1px 0 #ffffff55}
.lsj-btn.big{min-height:60px;font-size:15px}
.lsj-btn.on{transform:translateY(2px);background:rgba(125,211,252,.28)}
.lsj-btn.accent.on{background:linear-gradient(180deg,#e04a32,#c23c28);box-shadow:0 1px 6px #0008,0 0 24px #ff9a7a}
.lsj-btn.steel{border:none;background:none;box-shadow:none;min-height:auto;padding:2px 6px;gap:4px;backdrop-filter:none;-webkit-backdrop-filter:none}
.lsj-btn.steel::before{content:"";display:block;width:62px;height:62px;background-position:center;background-repeat:no-repeat;background-size:contain;flex:none;transition:transform .1s,filter .15s}
.lsj-btn.steel.big::before{width:70px;height:70px}
.lsj-btn.steel svg{display:none}
.lsj-btn.steel span,.lsj-btn.steel small{position:relative;z-index:1;line-height:1.1;text-shadow:0 1px 3px #000,0 0 6px #000c;pointer-events:none}
.lsj-btn.steel span{font-size:13px;letter-spacing:.4px}
.lsj-btn.steel.b-cast::before{background-image:url('./assets/ui/btn-cast.png')}
.lsj-btn.steel.b-jerk::before,.lsj-btn.steel.b-pump::before{background-image:url('./assets/ui/btn-jerk.png')}
.lsj-btn.steel.b-reel::before,.lsj-btn.steel.b-fightreel::before{background-image:url('./assets/ui/btn-reel.png')}
.lsj-btn.steel.b-give::before{background-image:url('./assets/ui/btn-give.png')}
.lsj-btn.steel.on{background:none;transform:none}
.lsj-btn.steel.on::before{transform:translateY(2px) scale(.96);filter:brightness(1.12)}
.lsj-btn:disabled{opacity:.5}
.lsj-dock[data-mode=idle] .b-cast,.lsj-dock[data-mode=cast] .b-cast{display:flex;grid-column:1/-1}
.lsj-dock[data-mode=water] .b-reel,.lsj-dock[data-mode=water] .b-jerk,
.lsj-dock[data-mode=strike] .b-reel,.lsj-dock[data-mode=strike] .b-jerk{display:flex}
.lsj-dock[data-mode=fight] .b-give,.lsj-dock[data-mode=fight] .b-pump,.lsj-dock[data-mode=fight] .b-fightreel{display:flex}
.lsj-dock[data-mode=strike] .b-jerk{animation:none}
.lsj-dock[data-mode=strike] .b-jerk::before{animation:lsj-strike-steel .35s infinite alternate}
@keyframes lsj-strike-steel{to{filter:drop-shadow(0 0 10px #ffd75e) drop-shadow(0 0 4px #ffd75e)}}
.lsj-dock[data-mode=fight] .b-pump.ready::before{filter:drop-shadow(0 0 10px #3ddc97) drop-shadow(0 0 4px #3ddc97)}
.lsj-dock[data-mode=fight][data-jump="1"] .b-give::before{animation:lsj-strike-steel .35s infinite alternate}
.lsj-dock[data-mode=idle] .b-cast.is-charging{background:none}
.lsj-dock[data-mode=idle] .b-cast.is-charging::before{filter:drop-shadow(0 0 10px #ff7054) brightness(1.12)}

/* barra de tensão (briga) */
.lsj-tension{background:var(--ui-glass);border:1px solid var(--ui-line);border-radius:14px;padding:8px 10px;
  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 4px 14px #0006}
.lsj-fight-meta{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;margin-bottom:5px;color:var(--ui-dim)}
.lsj-fight-meta .state{padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.1);color:#e8fff6;font-weight:900}
.lsj-fight-meta .state.warn{background:rgba(255,215,94,.22);color:var(--ui-gold)}
.lsj-fight-meta .state.go{background:rgba(61,220,151,.22);color:#9ef7cc}
.lsj-tension .hd{display:flex;justify-content:space-between;font-size:11px;font-weight:900;margin-bottom:4px;color:#e8fff6}
.lsj-tension .hd b{color:var(--ui-gold)}
.lsj-tension .hd b.bad{color:#ff8a78}
.lsj-tension .bar{position:relative;height:18px;border-radius:10px;background:#02111dcc;border:1px solid rgba(125,211,252,.33);overflow:hidden;transition:border-color .15s,box-shadow .15s}
.lsj-tension.jump .bar{border-color:#ffd75e;box-shadow:0 0 12px rgba(255,215,94,.45)}
.lsj-tension .zones{position:absolute;inset:0;background:linear-gradient(90deg,#efb72d55 0 20%,#259957 20% 85%,#e7493588 85%);opacity:.55}
.lsj-tension .fill{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:10px 4px 4px 10px;background:#3ddc97;box-shadow:0 0 12px currentColor}
.lsj-tension .lim{position:absolute;top:0;bottom:0;width:2px;background:#fff9}
/* A10: perigo não só por cor — hachura nas pontas, ícone e padrão no preenchimento */
.lsj-tension .hz{position:absolute;top:0;bottom:0;display:grid;place-items:center;font-size:11px;font-weight:900;
  color:#fff;text-shadow:0 0 3px #000;z-index:2;pointer-events:none}
.lsj-tension .hz.lo{left:0;width:20%;background:repeating-linear-gradient(90deg,#0000 0 5px,#ffffff2e 5px 7px)}
.lsj-tension .hz.hi{right:0;width:15%;background:repeating-linear-gradient(135deg,#0000 0 4px,#ffffff47 4px 7px)}
.lsj-tension .fill.slack{background-image:repeating-linear-gradient(90deg,#0000 0 5px,#0006 5px 7px)!important}
.lsj-tension .fill.danger{background-image:repeating-linear-gradient(135deg,#0000 0 4px,#0007 4px 7px)!important}
.lsj-tension .stam{height:6px;border-radius:4px;background:#02111dcc;margin-top:5px;overflow:hidden;border:1px solid rgba(125,211,252,.2)}
.lsj-tension .stam i{display:block;height:100%;width:0;background:#38bdf8}

/* faixa de ritmo */
.lsj-rhythm{position:absolute;right:14px;top:42%;width:46px;height:250px;margin-top:-135px;pointer-events:none;display:none}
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
.lsj-btn.steel.go{background:none;box-shadow:none}
.lsj-btn.steel.go::before{filter:drop-shadow(0 0 10px #3ddc97) drop-shadow(0 0 4px #3ddc97)}

/* barra de força (flutuante sob demanda ao segurar o arremesso) */
.lsj-power{display:none;background:var(--ui-glass);border:1px solid var(--ui-line);border-radius:14px;padding:8px 12px;
  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 4px 14px #0006}
.lsj-dock[data-charging="1"] .lsj-power{display:block}
.lsj-power .hd{display:flex;justify-content:space-between;font-size:11px;font-weight:900;margin-bottom:4px}
.lsj-power .hd b{color:var(--ui-gold)}
.lsj-power .bar{height:18px;border-radius:10px;background:#02111dcc;border:1px solid rgba(125,211,252,.33);overflow:hidden;position:relative}
.lsj-power .bar i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#3ddc97,#efb72d 70%,#ef593f);border-radius:10px}
`;

const el = (tag, cls, html) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
};

export function createUI({ onStart, onMuteToggle, onOpenBox, onEndExpedition, onForceRetrieve, vibrate = null }) {
  const style = el('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = el('div', 'lsj-ui');
  if (!new URLSearchParams(location.search).has('molduras')) root.classList.add('glass');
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
    scrollByModel: {},               // preserva posição horizontal dos carrosséis por modelo
  };
  const contractLine = (c, missLabel = 'Objetivo') => el('div', `lsj-contract${c.done ? ' done' : ''}`,
    `<span class="lsj-ct-badge">${c.done ? '✓ Cumprido' : `🎯 ${missLabel}`}</span>`
    + `<span class="lsj-ct-tx">${c.text}</span>`
    + `<span class="lsj-ct-num">${c.done ? '🏆' : `${c.have}/${c.need}`}</span>`);
  const remaining = () => box.lost.filter((l) => !l).length;

  // ---------- HUD ----------
  const topWrap = el('div', 'lsj-top-wrap');
  const hud = el('div', 'lsj-hud');
  const boxBtn = el('button', 'lsj-pill');
  boxBtn.type = 'button';
  boxBtn.setAttribute('aria-label', 'Abrir caixa de pesca');
  const muteBtn = el('button', 'lsj-pill round', '🔊');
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
  const goalPill = el('div', 'lsj-goal-pill');
  topWrap.append(hud, goalPill);
  root.appendChild(topWrap);

  let muted = false;
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.textContent = muted ? '🔇' : '🔊';
    onMuteToggle(muted);
  });

  function renderBoxBtn() {
    const j = JIGS[box.jig];
    const look = LIGHT_LOOK[box.lights[box.scenario]] || LIGHT_LOOK.golden;
    boxBtn.innerHTML = `<img src="./assets/jigs/${j.id}.png" alt="">`
      + `<span>Caixa<small>${j.name} ${j.grams} g · ${look.icon} ${look.name}</small></span>`
      + `<span class="n">${remaining()}</span>`;
    if (!box.contract.text) {
      goalPill.style.display = 'none';
    } else {
      goalPill.style.display = 'flex';
      goalPill.className = `lsj-goal-pill${box.contract.done ? ' done' : ''}`;
      goalPill.innerHTML = box.contract.done
        ? `<b>✓ Objetivo cumprido</b> <span>${box.contract.text}</span>`
        : `<span>🎯 ${box.contract.text}</span>${box.contract.need > 1 ? ` <b>${box.contract.have}/${box.contract.need}</b>` : ''}`;
    }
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
      + `<div>${p.contractsDone}<small>objetivos</small></div>`));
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
      inner.appendChild(el('h3', '', 'OBJETIVOS CUMPRIDOS'));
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
    const spotLight = box.lights[box.scenario];
    const spotLook = LIGHT_LOOK[spotLight] || LIGHT_LOOK.golden;
    inner.innerHTML = '';

    const top = el('div', 'lsj-box-top',
      `<h2><img class="lsj-h-ic" src="./assets/icons/icon-192.png" alt="" style="border-radius:50%">Caixa de pesca</h2>`);
    const topR = el('div', 'lsj-box-top-r', `<span>Exp. #${box.expedition}</span>`);
    const recMini = el('button', 'lsj-rec-mini', '🏆 Recordes');
    recMini.type = 'button';
    recMini.addEventListener('click', () => { box.view = 'records'; renderBox(); overlay.scrollTop = 0; });
    topR.appendChild(recMini);
    top.appendChild(topR);
    inner.appendChild(top);

    if (box.contract.text) inner.appendChild(contractLine(box.contract));

    inner.appendChild(el('div', 'lsj-sec', 'Ponto de pesca'));
    const scn = el('div', 'lsj-scn');
    for (const s of SCENARIOS) {
      const look = LIGHT_LOOK[box.lights[s.id]] || LIGHT_LOOK.golden;
      const b = el('button', box.scenario === s.id ? 'sel' : '', `<i class="lsj-scn-bg"></i><span>${s.name}<small>${look.icon} ${look.name} • ${s.sub}</small></span>`);
      b.type = 'button';
      const bg = b.querySelector('.lsj-scn-bg');
      bg.style.backgroundImage = `url(${s.img})`;
      bg.style.filter = look.css;
      b.disabled = box.locked;
      b.addEventListener('click', () => { box.scenario = s.id; renderBox(); });
      scn.appendChild(b);
    }
    inner.appendChild(scn);

    inner.appendChild(el('div', 'lsj-weather-bar',
      `<span><b>${spotLook.icon} ${spotLook.name}</b> · ${spotLook.hint}</span>`));

    inner.appendChild(el('div', 'lsj-sec', `<span><img class="lsj-seal-ic" src="${iconSrc('jig')}" alt="">Iscas por modelo</span><b>${remaining()} / ${BOX_SIZE}</b>`));

    if (box.locked) {
      const lockBanner = el('div', 'lsj-lock-banner',
        '<span>🔒 Jig na água — recolha para trocar de isca ou ponto</span>');
      if (onForceRetrieve) {
        const pullBtn = el('button', '', 'Recolher e trocar');
        pullBtn.type = 'button';
        pullBtn.addEventListener('click', () => {
          onForceRetrieve();
          box.locked = false;
          renderBox();
        });
        lockBanner.appendChild(pullBtn);
      }
      inner.appendChild(lockBanner);
    }

    const tray = el('div', `lsj-tray${box.locked ? ' locked' : ''}`);
    for (const model of Object.values(MODELS)) {
      const items = JIGS.map((jg, i) => ({ jg, i })).filter(({ jg }) => jg.model === model.id);
      if (!items.length) continue;

      const row = el('div', 'lsj-model-row');
      const selInModel = items.findIndex(({ i }) => i === box.jig);
      const activeIdx = selInModel >= 0 ? selInModel : 0;
      const head = el('div', 'lsj-car-head',
        `<div class="lsj-car-title">${model.name} · ${model.grams} g <small>${selInModel >= 0 ? items[selInModel].jg.color : `${items.length} cores`}</small></div>`);
      const nav = el('div', 'lsj-car-nav');
      const prevBtn = el('button', '', '‹');
      prevBtn.type = 'button';
      prevBtn.setAttribute('aria-label', `Cor anterior de ${model.name}`);
      const nextBtn = el('button', '', '›');
      nextBtn.type = 'button';
      nextBtn.setAttribute('aria-label', `Próxima cor de ${model.name}`);
      nav.append(prevBtn, nextBtn);
      head.appendChild(nav);
      row.appendChild(head);

      const track = el('div', 'lsj-car-track');
      items.forEach(({ jg, i }) => {
        const pct = Math.round((colorAppeal(jg.id, spotLight) - 1) * 100);
        const tagHtml = pct !== 0 ? `<span class="ctag${pct < 0 ? ' neg' : ''}">${pct > 0 ? `+${pct}%` : `${pct}%`}</span>` : '';
        const card = el('button', `lsj-car-item${box.jig === i ? ' sel' : ''}${box.lost[i] ? ' lost' : ''}`,
          `${tagHtml}<img src="./assets/jigs/${jg.id}.png" alt="${jg.name} ${jg.color}">`
          + `<span class="cname">${jg.color}</span>`);
        card.type = 'button';
        card.title = `${jg.name} — ${jg.color}`;
        card.disabled = box.locked || box.lost[i];
        card.addEventListener('click', () => {
          box.scrollByModel[model.id] = track.scrollLeft;
          box.jig = i;
          renderBox();
        });
        track.appendChild(card);
      });

      const stepModel = (dir) => {
        if (box.locked) return;
        const avail = items.filter(({ i }) => !box.lost[i]);
        if (!avail.length) return;
        const curPos = avail.findIndex(({ i }) => i === box.jig);
        const nextPos = curPos < 0 ? 0 : (curPos + dir + avail.length) % avail.length;
        box.jig = avail[nextPos].i;
        box.scrollByModel[model.id] = null;
        renderBox();
      };
      prevBtn.disabled = box.locked;
      nextBtn.disabled = box.locked;
      prevBtn.addEventListener('click', () => stepModel(-1));
      nextBtn.addEventListener('click', () => stepModel(1));
      track.addEventListener('scroll', () => { box.scrollByModel[model.id] = track.scrollLeft; }, { passive: true });

      row.appendChild(track);
      tray.appendChild(row);

      requestAnimationFrame(() => {
        const saved = box.scrollByModel[model.id];
        if (typeof saved === 'number') {
          track.scrollLeft = saved;
        } else if (selInModel >= 0) {
          const target = track.children[activeIdx];
          if (target) track.scrollLeft = Math.max(0, target.offsetLeft - (track.clientWidth - target.clientWidth) / 2);
        }
      });
    }

    tray.appendChild(el('div', 'lsj-tray-foot',
      `<span>${box.locked ? 'Jig em campo: recolha para trocar' : 'Arraste para o lado para ver as cores'}</span>`
      + `<span>Perdeu 1 = −1 isca</span>`));
    inner.appendChild(tray);

    const [fall, reach, vib] = j.bars;
    inner.appendChild(el('div', 'lsj-card',
      `<div class="lsj-jig-desc"><b>${j.name} ${j.grams} g</b> (${j.color}) — ${j.note}.</div>`
      + lightNote(j)
      + `<div class="lsj-bars"><span>Queda</span><i><u style="width:${fall * 100}%"></u></i>`
      + `<span>Alcance</span><i><u style="width:${reach * 100}%"></u></i>`
      + `<span>Vibração</span><i><u style="width:${vib * 100}%"></u></i></div>`));

    const actions = el('div', `lsj-box-actions${box.locked || !onEndExpedition ? ' single' : ''}`);
    if (!box.locked && onEndExpedition) {
      const restart = el('button', `lsj-restart${box.confirmEnd ? ' warn' : ''}`,
        box.confirmEnd ? 'Confirmar?' : 'Recomeçar');
      restart.type = 'button';
      restart.addEventListener('click', () => {
        if (!box.confirmEnd) { box.confirmEnd = true; renderBox(); return; }
        box.confirmEnd = false;
        overlay.classList.remove('open');
        renderBoxBtn();
        onEndExpedition();
      });
      actions.appendChild(restart);
    }
    const cta = el('button', 'lsj-cta', box.locked ? 'Voltar ▸' : 'Pescar! ▸');
    cta.type = 'button';
    cta.addEventListener('click', () => api.closeBox(true));
    actions.appendChild(cta);
    inner.appendChild(actions);
  }


  // ---------- status + dock ----------
  const status = el('div', 'lsj-status', '<img class="ic" alt=""><span class="tx"></span>');
  status.dataset.type = 'hint';
  topWrap.appendChild(status);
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

  const btnReel = hold('steel b-reel', label(ICON.reel, 'RECOLHER', 'segure'), {
    down: () => handlers.onReel?.(true), up: () => handlers.onReel?.(false),
  });
  const btnJerk = hold('steel b-jerk', label(ICON.up, 'JERK', 'no ritmo verde'), {
    down: () => handlers.onJerk?.(),
  });
  const btnGive = hold('steel b-give', label(ICON.left, 'CEDER', 'dar linha'), {
    down: () => handlers.onGive?.(true), up: () => handlers.onGive?.(false),
  });
  const btnPump = hold('steel b-pump', label(ICON.up, 'BOMBEAR', 'puxar vara'), {
    down: () => handlers.onPump?.(),
  });
  const btnFightReel = hold('steel big b-fightreel', label(ICON.reel, 'RECOLHER', 'segure'), {
    down: () => handlers.onReel?.(true), up: () => handlers.onReel?.(false),
  });
  const btnCast = hold('steel big b-cast', label('', 'ARREMESSAR', 'segure e solte'), {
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
    '<div class="lsj-fight-meta"><span class="dist">📍 ~15 m</span><span class="state">Fisgado</span></div>'
    + '<div class="hd"><span>TENSÃO DA LINHA</span><b>ideal: zona verde</b></div>'
    + '<div class="bar"><div class="zones"></div><div class="fill"></div>'
    + '<span class="lim" style="left:20%"></span><span class="lim" style="left:85%"></span>'
    + '<span class="hz lo" aria-hidden="true">≈</span><span class="hz hi" aria-hidden="true">⚠</span></div>'
    + '<div class="stam"><i></i></div>');
  const tDist = tensionEl.querySelector('.lsj-fight-meta .dist');
  const tState = tensionEl.querySelector('.lsj-fight-meta .state');
  const tFill = tensionEl.querySelector('.fill');
  const tTag = tensionEl.querySelector('.hd b');
  const tStam = tensionEl.querySelector('.stam i');
  root.appendChild(rhythmEl); // ao lado do jig: dá para ver o jig e o ritmo juntos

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
    if (next !== 'fight') dock.dataset.jump = '0';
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
    /** Recompensa ao cumprir objetivo: devolve 1 isca perdida para a caixa, se houver. */
    restoreOneLure() {
      const idx = box.lost.findIndex(Boolean);
      if (idx < 0) return null;
      box.lost[idx] = false;
      renderBoxBtn();
      return JIGS[idx];
    },
    remaining,
    /** Cartela da captura: espécie, peso, comprimento, pontos e selo do contrato. */
    showCatch({ species, image, label, weightKg, seal, sealDone, isNew = false, isRecord = false }, { onBox, onAgain }) {
      const cm = Math.round(41 * Math.cbrt(weightKg));
      const points = Math.round(weightKg * 80 + 50) + (sealDone ? 100 : 0);
      const kg = String(weightKg).replace('.', ',');
      const badges = [
        isNew ? '<span class="lsj-catch-badge">★ Espécie nova</span>' : '',
        isRecord ? '<span class="lsj-catch-badge">🏆 Novo recorde</span>' : '',
      ].filter(Boolean).join('');
      catchBox.innerHTML = `<div class="lsj-catch-in">`
        + (badges ? `<div class="lsj-catch-badges">${badges}</div>` : '')
        + `<h3>Capturado!</h3><div class="nm">${label}</div>`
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
      inner.appendChild(contractLine(contract, '🎯 Objetivo não cumprido'));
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
    setLights(lights) { box.lights = { ...lights }; renderBoxBtn(); },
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
      dock.dataset.charging = p > 0 ? '1' : '0';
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
    /** Briga: zonas frouxa (<20%), segura e risco (>85%) + energia do peixe + distância/estado. */
    setTension({ tension, stamina, jumping, running = false, distance = 0 }) {
      tFill.style.width = `${Math.round(tension * 100)}%`;
      const color = tension > 0.85 ? '#ef4444' : (tension < 0.2 ? '#f59e0b' : '#3ddc97');
      tFill.style.background = color;
      tFill.style.color = color;
      tFill.classList.toggle('danger', tension > 0.85);
      tFill.classList.toggle('slack', tension < 0.2);
      tStam.style.width = `${Math.round(stamina * 100)}%`;
      const meters = Math.max(1, Math.round(distance / 14));
      tDist.textContent = `📍 ~${meters} m`;
      const pumpReady = !jumping && (!running || stamina < 0.35);
      btnPump.classList.toggle('ready', pumpReady);
      let stateText = '⚡ Saltando! Ceda';
      let stateCls = 'state warn';
      if (!jumping) {
        if (running && stamina >= 0.35) { stateText = '💨 Correndo'; stateCls = 'state warn'; }
        else if (stamina < 0.28) { stateText = '😮‍💨 Cansado — Bombeie!'; stateCls = 'state go'; }
        else { stateText = '🎣 Brecha: Bombeie!'; stateCls = 'state go'; }
      }
      if (tState.textContent !== stateText) tState.textContent = stateText;
      if (tState.className !== stateCls) tState.className = stateCls;
      let tag = 'ideal: zona verde';
      let bad = false;
      if (jumping) { tag = '⚠ salto: ceda a linha!'; bad = true; }
      else if (tension > 0.85) { tag = 'risco de estourar: ceda'; bad = true; }
      else if (tension < 0.2) { tag = 'frouxa: recolha'; bad = true; }
      if (tTag.textContent !== tag) tTag.textContent = tag;
      tTag.classList.toggle('bad', bad);
      tensionEl.classList.toggle('jump', Boolean(jumping));
      dock.dataset.jump = jumping ? '1' : '0';
    },
    clearJumpFrame() { dock.dataset.jump = '0'; tensionEl.classList.remove('jump'); },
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
