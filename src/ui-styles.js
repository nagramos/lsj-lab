// Estilos do HUD, Caixa de Pesca e Recordes (extraídos de src/ui.js).
export const CSS = `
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
.lsj-goal-pill{align-self:center;margin:0 12px;max-width:calc(100% - 24px);background:rgba(3,18,32,.52);border:1px solid rgba(255,215,94,.34);
  border-radius:999px;padding:3px 10px;font-size:10.5px;font-weight:800;color:#fff7d6;
  display:flex;align-items:center;gap:6px;box-shadow:0 2px 10px #0005;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);
  white-space:nowrap;overflow:hidden}
.lsj-goal-pill span{overflow:hidden;text-overflow:ellipsis}
.lsj-goal-ic{width:16px;height:16px;object-fit:contain;flex:none;filter:drop-shadow(0 1px 3px #0008)}
.lsj-goal-pill b{color:var(--ui-gold);font-weight:900;flex:none}
.lsj-goal-pill.done{border-color:rgba(61,220,151,.55);background:rgba(8,46,34,.68);color:#d7ffed}
.lsj-goal-pill.done b{color:#3ddc97}
.lsj-ui[data-mode="strike"] .lsj-goal-pill,.lsj-ui[data-mode="fight"] .lsj-goal-pill{display:none!important}
.lsj-pill svg.vib{width:20px;height:20px;fill:none;stroke:#e8f4f2;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.lsj-pill svg.vib.off{stroke:#9fb3bd}
.lsj-pill .n{background:var(--ui-accent);color:#fff;border-radius:9px;padding:2px 6px;font-size:11px}
.lsj-pill.round{width:36px;height:36px;padding:0;justify-content:center;border-radius:50%;font-size:16px}
.lsj-pill.round.icon-btn{width:36px;height:36px;border:none;background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}
.lsj-pill.round.icon-btn img{width:36px;height:36px;object-fit:contain;display:block;filter:drop-shadow(0 3px 6px #0008)}
.lsj-hud-right{display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex:none}
.lsj-hud-btns{display:flex;flex-direction:row;align-items:center;gap:6px}
.lsj-readout{text-align:right}
.lsj-depth-pill{display:none;align-items:center;gap:5px;padding:3px 8px;border-radius:999px;
  background:var(--ui-glass);border:1px solid var(--ui-line);font-size:10.5px;font-weight:900;
  color:#d9f3fa;box-shadow:0 3px 10px #0006;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);
  font-variant-numeric:tabular-nums;white-space:nowrap}
.lsj-depth-pill.bottom{border-color:rgba(255,215,94,.85);background:rgba(62,42,6,.82);color:var(--ui-gold)}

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
.lsj-catch img.lsj-seal-ic{width:20px;height:20px;max-height:none;filter:drop-shadow(0 1px 3px #0006)}
.lsj-catch .selo{margin:8px 0;padding:6px 10px;border-radius:10px;font-weight:800;font-size:13px;
  background:#ffffff14;color:#bfe8e4;display:flex;align-items:center;justify-content:center;gap:5px}
.lsj-catch .selo.done{background:linear-gradient(180deg,#ffe88a,#ffc83d);color:#5b3b00}
.lsj-catch .stats{display:flex;gap:6px;margin-bottom:10px}
.lsj-catch .stats div{flex:1;background:#ffffff10;border-radius:10px;padding:6px 4px;font-weight:900;font-size:16px}
.lsj-catch .stats small{display:block;font-size:10px;font-weight:700;opacity:.75}
.lsj-catch .next{display:flex;gap:8px}
.lsj-catch .next button{flex:1;padding:11px 8px;border-radius:14px;font-weight:900;font-size:14px;
  background:var(--ui-glass);border:1px solid var(--ui-line);display:inline-flex;align-items:center;justify-content:center;gap:6px}
.lsj-catch .next button img.lsj-btn-ic{width:22px;height:22px;max-height:none;filter:drop-shadow(0 2px 4px #0007)}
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
.lsj-box-top-r{display:flex;align-items:center;gap:6px}
.lsj-box-top span{font-size:11px;color:#bfe8e4;font-weight:700}
.lsj-rec-mini{border:1px solid #ffd75e88;border-radius:999px;padding:4px 9px;background:#06384ae8;
  color:var(--ui-gold);font-weight:800;font-size:11px;display:inline-flex;align-items:center;gap:5px}
.lsj-box-close{width:34px;height:34px;border:none;background:none;padding:0;display:grid;place-items:center;flex:none}
.lsj-box-close img{width:34px;height:34px;object-fit:contain;display:block;filter:drop-shadow(0 2px 5px #0008)}
.lsj-btn-ic{width:20px;height:20px;object-fit:contain;flex:none;filter:drop-shadow(0 2px 4px #0007)}
.lsj-sec{font-size:11px;font-weight:900;letter-spacing:1px;text-transform:uppercase;color:#bfe8e4;
  display:flex;justify-content:space-between;align-items:center;margin:2px 2px -2px}
.lsj-sec b{color:var(--ui-gold)}
.lsj-spot-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center}
.lsj-scn{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.lsj-scn button{position:relative;border:2px solid #ffffffaa;border-radius:11px;overflow:hidden;height:58px;background:#087789 center 30%/cover}
.lsj-scn span{position:absolute;left:0;right:0;bottom:0;padding:12px 7px 5px;text-align:left;
  background:linear-gradient(0deg,#021423f0,transparent);font-size:11.5px;font-weight:900;line-height:1.1}
.lsj-weather-spot{display:flex;align-items:center;gap:7px;max-width:124px;padding:2px 0}
.lsj-ws-ic{font-size:26px;line-height:1;filter:drop-shadow(0 2px 6px #0008);flex:none}
.lsj-ws-tx{display:flex;flex-direction:column;gap:1px;line-height:1.15;min-width:0}
.lsj-ws-tx b{font-size:12px;font-weight:900;color:var(--ui-gold)}
.lsj-ws-tx small{font-size:10px;font-weight:700;color:#d6f1f8}
.lsj-light-note{margin-top:3px;font-size:11px;font-weight:700;color:var(--ui-dim)}
.lsj-scn-bg{position:absolute;inset:0;background:center 30%/cover}
.lsj-scn small{display:block;font-weight:700;font-size:9.5px;color:#d6f1f8}
.lsj-scn .sel,.lsj-slot.sel{outline:3px solid #ff5a35;outline-offset:-3px}
.lsj-scn .sel::after,.lsj-slot.sel::after{content:"✓";position:absolute;top:4px;right:4px;width:17px;height:17px;
  border-radius:50%;background:#c93720;border:2px solid #fff5d8;display:grid;place-items:center;font:900 10px Arial;color:#fff}
.lsj-tray{background:linear-gradient(135deg,#b4d5cd,#d9e2cc 42%,#8abbb4);border:3px solid #d7e8de;
  outline:2px solid #276878;border-radius:16px;padding:8px;box-shadow:0 6px 18px #003b4d85;display:flex;flex-direction:column;gap:7px}
.lsj-tray.locked{opacity:.82}
.lsj-lock-banner{display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(90,29,20,.9);
  border:1.5px solid #ff9a7a88;border-radius:12px;padding:7px 10px;font-size:11.5px;font-weight:800;color:#ffe5dc}
.lsj-lock-banner button{flex:none;border:1px solid #ffd9cf88;border-radius:9px;padding:5px 9px;
  background:rgba(255,112,84,.92);color:#fff;font-size:11px;font-weight:900}
.lsj-model-row{display:flex;flex-direction:column;gap:4px}
.lsj-car-head{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 2px}
.lsj-car-title{font-size:11px;font-weight:900;letter-spacing:.4px;text-transform:uppercase;color:#12323a;display:flex;align-items:center;gap:5px}
.lsj-car-goal{display:inline-flex;align-items:center;line-height:1}
.lsj-car-goal img{width:15px;height:15px;object-fit:contain;filter:drop-shadow(0 1px 2px #0004)}
.lsj-car-nav{display:flex;align-items:center;gap:5px}
.lsj-car-nav button{width:34px;height:28px;border-radius:8px;border:1px solid #1c535b44;background:rgba(255,255,255,.68);
  color:#12323a;font-size:16px;font-weight:900;line-height:1;display:grid;place-items:center}
.lsj-car-nav button:disabled{opacity:.4;cursor:default}
.lsj-car-track{position:relative;display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x proximity;
  padding:2px 14px 4px 2px;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;
  -webkit-mask-image:linear-gradient(90deg,#000 0,#000 92%,transparent 100%);
  mask-image:linear-gradient(90deg,#000 0,#000 92%,transparent 100%)}
.lsj-car-track::-webkit-scrollbar{display:none}
.lsj-car-track *{touch-action:pan-x pan-y}
.lsj-car-item{position:relative;flex:0 0 calc(46% - 4px);min-width:124px;min-height:56px;scroll-snap-align:center;
  border-radius:11px;border:2px solid rgba(18,50,58,.15);background:rgba(95,143,138,.26);
  padding:7px 8px;display:flex;align-items:center;justify-content:center;color:#12323a}
.lsj-car-item img{width:100%;height:40px;object-fit:contain;filter:drop-shadow(0 3px 3px #0005);pointer-events:none}
.lsj-jig-art.has-blade{position:relative;display:inline-flex;align-items:center;height:40px;margin-right:24px;filter:drop-shadow(0 3px 3px #0005);pointer-events:none}
.lsj-jig-art.has-blade .jig-body{width:auto;height:100%;object-fit:contain;filter:none}
.lsj-jig-art.has-blade .jig-blade{position:absolute;left:95%;top:37.9%;width:43%;height:auto;transform:translateY(-48%);filter:none}
.lsj-pill .lsj-jig-art.has-blade{height:18px;margin-right:11px;filter:none}
.lsj-car-item .ctag{position:absolute;bottom:4px;right:5px;z-index:2;font-size:9px;font-weight:900;padding:1px 6px;
  border-radius:999px;background:rgba(4,26,46,.88);color:#ffd75e;box-shadow:0 1px 4px #0004}
.lsj-car-item .ctag.neg{color:#ff9a7a}
.lsj-car-item.sel{outline:3px solid #ff5a35;outline-offset:-3px;background:rgba(255,255,255,.45)}
.lsj-car-item.sel::after{content:"✓";position:absolute;top:4px;right:4px;z-index:2;width:17px;height:17px;
  border-radius:50%;background:#c93720;border:2px solid #fff5d8;display:grid;place-items:center;font:900 10px Arial;color:#fff}
.lsj-car-item.lost{opacity:.38;filter:grayscale(1)}
.lsj-car-item.lost::before{content:"Perdida";position:absolute;inset:auto 6px 4px;background:rgba(90,14,14,.85);color:#ffd9cf;
  font-size:9px;font-weight:900;border-radius:6px;padding:1px 4px;text-align:center;z-index:2}
.lsj-car-item:disabled{cursor:default}
.lsj-tray-foot{display:flex;justify-content:space-between;font-size:10px;font-weight:800;color:#164a52;padding:0 2px}
.lsj-tray-foot.end{justify-content:flex-end}
.lsj-card{background:#06384ae8;border:1.5px solid #ffffff3d;border-radius:12px;padding:8px 10px;font-size:12px;line-height:1.35}
.lsj-card b{color:var(--ui-gold)}
.lsj-leader-btn{width:100%;background:#06384ae8;border:1.5px solid rgba(125,211,252,.35);border-radius:12px;
  padding:8px 10px;text-align:left}
.lsj-leader-btn.on{border-color:rgba(61,220,151,.75);background:linear-gradient(135deg,rgba(12,56,72,.95),rgba(12,58,44,.9))}
.lsj-leader-btn:disabled{opacity:.58;cursor:default}
.lsj-leader-body{display:flex;flex-direction:column;gap:6px;width:100%}
.lsj-leader-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:900;color:var(--ui-ink)}
.lsj-switch{position:relative;display:inline-flex;align-items:center;justify-content:flex-end;width:58px;height:24px;padding:0 7px;
  border-radius:999px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.24);flex:none;transition:background .18s,border-color .18s}
.lsj-switch i{position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#cfe7ef;transition:transform .18s,background .18s}
.lsj-switch b{font-size:10px;font-weight:900;letter-spacing:.4px;color:#bfe8e4}
.lsj-leader-btn.on .lsj-switch{justify-content:flex-start;background:rgba(61,220,151,.25);border-color:#3ddc97}
.lsj-leader-btn.on .lsj-switch i{transform:translateX(34px);background:#3ddc97}
.lsj-leader-btn.on .lsj-switch b{color:#c9ffe6}
.lsj-leader-metrics{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.lsj-lm{display:grid;grid-template-columns:1fr auto;gap:3px 6px;align-items:center;font-size:10px;font-weight:800;color:var(--ui-dim)}
.lsj-lm b{font-size:10px;font-weight:900;color:var(--ui-ink)}
.lsj-lm.gain b{color:#7ef4be}
.lsj-lm.loss b{color:#ffb39e}
.lsj-lm i{grid-column:1/-1;display:block;height:5px;border-radius:999px;background:#ffffff22;overflow:hidden}
.lsj-lm i u{display:block;height:100%;border-radius:999px;transition:width .2s ease}
.lsj-lm.gain i u{background:#3ddc97}
.lsj-lm.loss i u{background:#ff9a7a}
.lsj-jig-desc{font-size:13px;line-height:1.25}
.lsj-bars{display:grid;grid-template-columns:auto 1fr auto 1fr auto 1fr;gap:4px 6px;margin-top:5px;font-size:10px;font-weight:800;color:var(--ui-dim);align-items:center}
.lsj-bars i{display:block;height:6px;border-radius:4px;background:#ffffff25;overflow:hidden}
.lsj-bars u{display:block;height:100%;background:#ffd34d}
.lsj-contract{border:1.5px solid rgba(255,215,94,.62);border-radius:14px;padding:8px 12px;font-size:12.5px;font-weight:800;
  background:linear-gradient(135deg,rgba(8,56,74,.94),rgba(14,72,88,.88));color:#fff7d6;
  display:flex;align-items:center;justify-content:space-between;gap:8px;box-shadow:0 3px 12px #0004}
.lsj-contract .lsj-ct-badge{font-size:10px;font-weight:900;letter-spacing:.6px;text-transform:uppercase;
  color:#4f3200;background:linear-gradient(180deg,#ffe88a,#ffc83d);padding:2px 7px;border-radius:999px;flex:none;
  display:inline-flex;align-items:center;gap:4px}
.lsj-ct-ic{width:14px;height:14px;object-fit:contain;flex:none}
.lsj-ct-done-ic{width:18px;height:18px;object-fit:contain;display:block}
.lsj-contract .lsj-ct-tx{flex:1;text-align:left;line-height:1.25}
.lsj-contract .lsj-ct-num{font-size:12px;font-weight:900;color:var(--ui-gold);flex:none}
.lsj-contract.done{border-color:#3ddc97;background:linear-gradient(135deg,rgba(8,54,40,.94),rgba(12,72,54,.88));color:#d7ffed}
.lsj-contract.done .lsj-ct-badge{background:#3ddc97;color:#052e1e}
.lsj-contract.done .lsj-ct-num{color:#3ddc97}
.lsj-box-actions{margin-top:auto;display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:stretch}
.lsj-box-actions.single{grid-template-columns:1fr}
.lsj-restart{border:1.5px solid #ffffff38;border-radius:14px;padding:12px 14px;font:800 13px "Trebuchet MS",Arial;
  background:rgba(6,56,74,.55);color:#cfe7ef;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.lsj-restart.warn{border-color:#ff7054;color:#ffd9cf;background:#5a1d14e8}
.lsj-cta{border:1.5px solid #ffd9cf88;border-radius:14px;padding:13px 14px;font:900 17px "Trebuchet MS",Arial;
  color:#fff;background:linear-gradient(180deg,rgba(255,112,84,.94),rgba(220,70,48,.94));
  box-shadow:0 4px 14px #0007,0 0 18px #ef593f66,inset 0 1px 0 #ffffff55;width:100%;
  display:inline-flex;align-items:center;justify-content:center;gap:7px}
.lsj-cta:active{transform:translateY(2px)}
.lsj-rec-btn{width:100%;border:2px solid var(--ui-gold);border-radius:14px;padding:9px 12px;background:#06384ae8;
  color:var(--ui-gold);font-weight:900;font-size:14px;display:flex;justify-content:space-between;align-items:center}
.lsj-rec-btn small{font-size:11px;font-weight:700;color:var(--ui-dim)}
.lsj-rec h3{font-size:13px;letter-spacing:.5px;color:var(--ui-dim);margin-top:4px;display:flex;align-items:center;gap:6px}
.lsj-sec-ic{width:18px;height:18px;object-fit:contain;flex:none;filter:drop-shadow(0 1px 3px #0007)}
.lsj-rec-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center}
.lsj-rec-stats div{background:#06384ae8;border:2px solid #ffffff33;border-radius:12px;padding:7px 4px;font:900 18px "Trebuchet MS",Arial;color:var(--ui-gold)}
.lsj-rec-stats small{display:block;font-size:10px;font-weight:800;color:var(--ui-dim)}
.lsj-rec ul{list-style:none;display:flex;flex-direction:column;gap:5px}
.lsj-rec li{background:var(--ui-glass);border:1px solid var(--ui-line);border-radius:12px;padding:7px 10px;font-size:12px;
  display:grid;grid-template-columns:1fr auto;gap:1px 8px;align-items:center}
.lsj-rec li b{color:var(--ui-gold);font-size:14px;grid-row:span 2}
.lsj-rec li small{font-size:10px;color:var(--ui-dim)}
.lsj-rec li.none{opacity:.55}
.lsj-back{border:1.5px solid #ffffff44;border-radius:12px;padding:7px 11px;background:#06384ae8;color:#e8f4f2;font-weight:800;font-size:13px;
  display:inline-flex;align-items:center;gap:6px}

/* ---------- status, dock e botões (zona do polegar) ---------- */
.lsj-status{position:relative;align-self:center;margin:0 12px;max-width:min(88vw,380px);text-align:center;color:#fff;font-size:12.5px;font-weight:800;text-shadow:0 1px 3px #000;
  border:12px solid transparent;border-image-slice:24 fill;border-image-repeat:stretch;border-image-width:12px;
  padding:1px 8px;transition:opacity .2s;white-space:normal;line-height:1.2;pointer-events:none;
  display:flex;align-items:center;justify-content:center;gap:6px}
.lsj-status .ic{width:20px;height:20px;flex:none;filter:drop-shadow(0 1px 2px #0008)}
.lsj-status .ic:not([src]){display:none}
.lsj-status .tx:empty{display:none}
.lsj-status[data-type=tip]{flex-direction:column;gap:0}
/* letra de pincel: estoura no meio da tela quando a mensagem aparece */
.lsj-word{position:absolute;left:50%;top:36%;width:auto;height:auto;max-width:min(80vw,330px);max-height:60px;object-fit:contain;transform:translate(-50%,-50%) scale(.4);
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
.lsj-status:empty,.lsj-status.empty{display:none;opacity:0}
/* molduras 9-slice pintadas (assets/ui/frame-*.png) */
.lsj-status[data-type=hint],.lsj-status[data-type=tip]{border-image-source:var(--frame-hint)}
.lsj-status[data-type=tip]{font-size:13.5px;color:var(--ui-gold)}
.lsj-status[data-type=tip]{pointer-events:auto;cursor:pointer}
.lsj-status[data-type=tip]::after{content:"toque para pular as dicas ✕";display:inline-block;font-size:11px;font-weight:800;
  color:#e8f4f2;background:rgba(255,255,255,.14);padding:3px 10px;border-radius:999px;margin-top:4px}
.lsj-status[data-type=action]{border-image-source:var(--frame-action);font-size:15px;letter-spacing:.4px;animation:lsj-pulse .6s infinite alternate}
.lsj-status[data-type=loss]{border-image-source:var(--frame-loss)}
.lsj-status[data-type=catch]{border-image-source:var(--frame-catch)}
/* Caixas de texto vazadas (padrão): toast discreto e centralizado sem bordas pesadas. ?molduras volta às PNG pintadas. */
.lsj-ui.glass .lsj-status{border:1px solid rgba(125,211,252,.2);border-image:none;border-radius:999px;padding:5px 14px;
  background:rgba(3,18,32,.52);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);box-shadow:0 2px 10px #0004}
.lsj-ui.glass .lsj-status[data-type=tip]{border-radius:16px;padding:7px 14px;border-color:rgba(255,215,94,.38)}
.lsj-ui.glass .lsj-status[data-type=action]{border-color:rgba(255,154,122,.45);background:rgba(90,26,14,.52);animation:none;font-size:13px;letter-spacing:.2px}
.lsj-ui.glass .lsj-status[data-type=loss]{border-color:rgba(255,107,107,.45);background:rgba(76,14,14,.52)}
.lsj-ui.glass .lsj-status[data-type=catch]{border-color:rgba(255,211,77,.45);background:rgba(64,48,8,.5)}
@keyframes lsj-pulse{to{transform:scale(1.05)}}
.lsj-dock{position:absolute;left:0;right:0;bottom:0;padding:12px 14px max(20px,env(safe-area-inset-bottom));
  background:linear-gradient(180deg,transparent 0,rgba(2,18,32,.22) 100%);pointer-events:none}
.lsj-dock[data-mode=idle],.lsj-dock[data-mode=cast]{background:none}
.lsj-dock-in{max-width:520px;margin:0 auto}
.lsj-panel{margin:0 4px 10px}
.lsj-panel:empty{display:none}
/* grade fixa de 1 linha e 3 colunas: RECOLHER sempre à esquerda, ação de vara (JERK/FISGAR/PUXAR) sempre à direita, CEDER no centro */
.lsj-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:auto;gap:10px;align-items:start;max-width:390px;margin:0 auto}
.lsj-btn{position:relative;min-width:0;border:1.5px solid var(--ui-line);background:var(--ui-glass);color:var(--ui-ink);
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
.lsj-btn.steel{border:none;background:none;box-shadow:none;min-height:auto;padding:2px 4px;gap:4px;backdrop-filter:none;-webkit-backdrop-filter:none}
.lsj-btn.steel::before{content:"";display:block;width:64px;height:64px;background-position:center;background-repeat:no-repeat;background-size:contain;flex:none;transition:transform .1s,filter .15s}
.lsj-btn.steel.big::before{width:74px;height:74px}
.lsj-btn.steel svg{display:none}
.lsj-btn.steel span,.lsj-btn.steel small{position:relative;z-index:1;line-height:1.1;text-shadow:0 1px 3px #000,0 0 6px #000c;pointer-events:none}
.lsj-btn.steel span{font-size:13px;letter-spacing:.4px}
.lsj-btn.steel.b-cast::before{background-image:url('./assets/ui/btn-cast.png')}
.lsj-btn.steel.b-jerk::before{background-image:url('./assets/ui/btn-jerk.png')}
.lsj-btn.steel.b-pump::before{background-image:url('./assets/ui/btn-pump.png')}
.lsj-btn.steel.b-reel::before,.lsj-btn.steel.b-fightreel::before{background-image:url('./assets/ui/btn-reel.png')}
.lsj-btn.steel.b-give::before{background-image:url('./assets/ui/btn-give.png')}
.lsj-btn.steel.on{background:none;transform:none}
.lsj-btn.steel.on::before{transform:translateY(2px) scale(.95);filter:brightness(1.12)}
.lsj-btn:disabled{opacity:.5}
.lsj-dock[data-mode=idle] .b-cast,.lsj-dock[data-mode=cast] .b-cast{display:flex;grid-column:1/-1;grid-row:1}
.lsj-dock[data-mode=water] .b-reel,.lsj-dock[data-mode=strike] .b-reel,
.lsj-dock[data-mode=fight] .b-fightreel{display:flex;grid-column:1;grid-row:1}
.lsj-dock[data-mode=fight] .b-give{display:flex;grid-column:2;grid-row:1}
.lsj-dock[data-mode=water] .b-jerk,.lsj-dock[data-mode=strike] .b-jerk,
.lsj-dock[data-mode=fight] .b-pump{display:flex;grid-column:3;grid-row:1}
.lsj-dock[data-mode=strike] .b-jerk{animation:none}
.lsj-dock[data-mode=strike] .b-jerk::before{background-image:url('./assets/ui/btn-strike.png');transform:scale(1.08);animation:lsj-strike-steel .35s infinite alternate}
.lsj-dock[data-mode=strike] .b-jerk span{color:var(--ui-gold)}
@keyframes lsj-strike-steel{to{transform:scale(1.14);filter:drop-shadow(0 0 14px #ffd13b) drop-shadow(0 0 6px #ff9f1c)}}
.lsj-dock[data-mode=fight] .b-pump.ready::before{filter:drop-shadow(0 0 10px #3ddc97) drop-shadow(0 0 4px #3ddc97)}
/* guia transparente da 1ª fisgada (fundo translúcido, peixe e botões visíveis) */
.lsj-fight-guide{position:absolute;inset:0;z-index:42;display:none;align-items:center;justify-content:center;
  padding:16px 14px 200px;background:rgba(2,16,28,.44);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);pointer-events:auto}
.lsj-fight-guide.open{display:flex}
.lsj-fg-card{width:100%;max-width:380px;background:rgba(4,28,44,.86);border:1.5px solid rgba(125,211,252,.52);
  border-radius:16px;padding:14px 14px 12px;box-shadow:0 8px 26px #0009;display:flex;flex-direction:column;gap:10px;color:#e8f4f2}
.lsj-fg-card h3{font-size:15px;font-weight:900;color:var(--ui-gold);text-align:center}
.lsj-fg-tension{display:flex;flex-direction:column;gap:4px}
.lsj-fg-bar{display:grid;grid-template-columns:1fr 2fr 1fr;height:20px;border-radius:10px;overflow:hidden;
  border:1px solid rgba(125,211,252,.33);font-size:10px;font-weight:900;text-align:center;line-height:20px;color:#fff;text-shadow:0 1px 2px #000}
.lsj-fg-bar .lo{background:repeating-linear-gradient(90deg,#0000 0 5px,#ffffff26 5px 7px),#efb72d99}
.lsj-fg-bar .ok{background:#259957cc}
.lsj-fg-bar .hi{background:repeating-linear-gradient(135deg,#0000 0 4px,#ffffff38 4px 7px),#e74935b8}
.lsj-fg-note{font-size:11px;text-align:center;color:var(--ui-dim)}
.lsj-fg-note b{color:#9ef7cc}
.lsj-fg-cols{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;align-items:stretch}
.lsj-fg-col{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;
  background:rgba(255,255,255,.04);border:1px solid rgba(125,211,252,.18);border-radius:12px;padding:8px 4px}
.lsj-fg-col .fg-ico{display:block;width:54px;height:54px;background-position:center;background-repeat:no-repeat;background-size:contain;flex:none}
.lsj-fg-col .fg-ico.reel{background-image:url('./assets/ui/btn-reel.png')}
.lsj-fg-col .fg-ico.give{background-image:url('./assets/ui/btn-give.png')}
.lsj-fg-col .fg-ico.pump{background-image:url('./assets/ui/btn-pump.png')}
.lsj-fg-col b{font-size:12px;font-weight:900;letter-spacing:.3px;color:#fff}
.lsj-fg-col small{font-size:10.5px;line-height:1.25;color:var(--ui-dim)}
.lsj-fg-card .go{margin-top:2px;border:1.5px solid #ffd9cf88;border-radius:12px;padding:9px 12px;font-size:13px;font-weight:900;
  background:linear-gradient(180deg,#ff7054,#dc4630);color:#fff;box-shadow:0 4px 12px #0006}
.lsj-fg-card .go:disabled{opacity:.6;cursor:default}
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
.lsj-tension .zones{position:absolute;inset:0;background:linear-gradient(90deg,#efb72d77 0 20%,#259957cc 20% 85%,#e74935aa 85%);opacity:.8}
.lsj-tension .fill{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:10px 4px 4px 10px;background:#3ddc97;opacity:.34}
.lsj-tension .needle{position:absolute;top:-1px;bottom:-1px;width:5px;border-radius:3px;background:#fff;box-shadow:0 0 8px #fff,0 0 3px #000;transform:translateX(-50%);z-index:4;pointer-events:none}
.lsj-tension .lim{position:absolute;top:0;bottom:0;width:2px;background:#fff9;z-index:3}
/* A10: perigo não só por cor — hachura nas pontas e ícone */
.lsj-tension .hz{position:absolute;top:0;bottom:0;display:grid;place-items:center;font-size:11px;font-weight:900;
  color:#fff;text-shadow:0 0 3px #000;z-index:2;pointer-events:none}
.lsj-tension .hz.lo{left:0;width:20%;background:repeating-linear-gradient(90deg,#0000 0 5px,#ffffff24 5px 7px)}
.lsj-tension .hz.hi{right:0;width:15%;background:repeating-linear-gradient(135deg,#0000 0 4px,#ffffff36 4px 7px)}
.lsj-tension .fill.slack{background-image:repeating-linear-gradient(90deg,#0000 0 5px,#0004 5px 7px)!important}
.lsj-tension .fill.danger{background-image:repeating-linear-gradient(135deg,#0000 0 4px,#0004 4px 7px)!important}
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
.lsj-rhythm .fb{position:absolute;right:58px;top:50%;margin-top:-10px;white-space:nowrap;font-size:16px;font-weight:900;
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
