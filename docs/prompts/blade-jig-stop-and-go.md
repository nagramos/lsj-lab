# Blade Jig (Makippa 30 g): nado reto, recolhimento na camada e stop-and-go

Branch `feat/blade-stop-and-go` (commit ab8d190, a partir da main com o PR #34). `npm test`: 131 passando (128 antigos + 3 novos). Short e Slow ficam idênticos: os campos novos são opcionais e só o Blade os define.

## 1. `src/physics-lsj.js`

**a) Comentário do perfil** (logo abaixo da linha `retrieveSpeed/Wobble/Freq/Sway`):

```js
//   retrieveRise  opcional: nado horizontal subindo de leve (px de subida por px andado) até autoRetrieveX;
//                 null = recolhimento antigo (diagonal direto à superfície junto ao costão)
```

**b) `JIG_PROFILES`**: depois de `retrieveSpeed: ..., retrieveSway: m.retrieve.sway,` acrescente:

```js
  retrieveRise: m.retrieve.rise ?? null,
```

**c) `#updateRetrieve(dt)`**: troque só a linha do `goal`:

```js
// ANTES
    const goal = this.lifting ? ROD_TIP : { x: 430, y: WORLD.waterY + 6 };

// DEPOIS
    // Blade Jig (retrieveRise): antes disso nada na camada, quase horizontal subindo de leve,
    // até chegar perto do costão (autoRetrieveX) ou da superfície (ceilingY)
    const rise = this.p.retrieveRise;
    const swim = !this.lifting && rise != null && this.x > TUNING.autoRetrieveX && this.y > TUNING.ceilingY;
    const goal = this.lifting ? ROD_TIP
      : swim ? { x: this.x - 1000, y: this.y - 1000 * rise } // alvo longe na direção do nado: nunca é alcançado
        : { x: 430, y: WORLD.waterY + 6 };
```

O resto da função não muda: velocidade, sway, enrosco no fundo e ângulo usam `dx/dy` do `goal`. Com o alvo "longe à frente", o Blade nada em linha reta na camada; ao passar de `x <= 560` (ou encostar no `ceilingY`), cai no caminho antigo até (430, superfície) e depois `ROD_TIP`. O `stopRetrieve()` já existente faz o stop-and-go: solta, o jig volta para `FALL` (afunda a 78 px/s) e o próximo `startRetrieve()` retoma na nova profundidade.

## 2. `src/rhythm.js`

**a) `RHYTHM`**: acrescente a constante:

```js
  stopGoMin: 0.5, // stop-and-go: voltar a recolher antes disso não conta (toque rápido, Espaço segurado após o jerk)
```

**b) `reset()`**: no fim, `this.reeling = false; // stop-and-go: recolhendo agora (marcador parado)`. **`restartClock()`**: no fim, `this.reeling = false;`.

**c) Troque `update(dt)` por este bloco** (a API pública `window`, `sweet`, `nextSweet`, `phase`, `patternInfo`, `press()`, `appeal` fica igual):

```js
  update(dt) {
    if (!this.reeling) this.t += dt;
  }

  /** O modelo aceita stop-and-go (recolher no verde também conta)? */
  get stopGo() {
    return Boolean(this.profile.stopGo);
  }

  /** Começou a recolher. Stop-and-go: avalia como um press(); senão (ou cedo demais) retorna null. */
  onRetrieveStart() {
    if (!this.stopGo || this.reeling) return null;
    this.reeling = true;
    if (this.t < this.cfg.stopGoMin) { this.t = 0; return null; }
    return this.press();
  }

  /** Soltou o recolhimento: a pausa (queda) começa a contar do zero. */
  onRetrieveStop() {
    if (!this.stopGo || !this.reeling) return;
    this.reeling = false;
    this.t = 0;
  }
```

Regras: o marcador conta desde o último jerk, a última pausa ou o splash. Voltar a recolher dentro do verde é um `press()` (acerto soma combo; fora do verde zera, como no jerk). Recolher contínuo congela o marcador e não mexe no combo. Toque com menos de 0,5 s não conta nem zera (isso evita que o Espaço segurado no desktop, que dá jerk e recolhe 450 ms depois, quebre a sequência). Perfis sem `stopGo` retornam `null` e nada muda.

## 3. `src/main.js`

**a) Criação da lâmina** (antigas linhas 509–517):

```js
  const bladeView = new Sprite(bladeSpinTex);
  bladeView.anchor.set(0.06, 0.48); // girador esquerdo do blade-spin.png (220×105)
  const bladeScale = (NOSE * 0.85) / bladeSpinTex.width;
  bladeView.scale.set(bladeScale);
  bladeView.visible = false;
  let bladeSpin = 0;
  const bladeFlash = createGlowView();
  bladeFlash.visible = false;
```

(o `bladeFlash.tint` fixo sai; a cor passa a ser por isca no ticker).

**b) Bloco do ticker** (antigas linhas 572–604, do comentário `// Blade Jig (Makippa)` até antes de `// Pacote 8: glow`):

```js
    // Blade Jig (Makippa): corpo estável; a lâmina na argola traseira gira com a velocidade e pisca
    const inWater = jig.y > WORLD.waterY + 4 && jig.state !== JigState.IDLE;
    const showBlade = jig.profileId === 'blade' && !fight && jig.state !== JigState.IDLE;
    bladeView.visible = showBlade;
    bladeFlash.visible = false;
    if (showBlade) {
      const cos = Math.cos(jig.angle);
      const sin = Math.sin(jig.angle);
      // argola em (447, 110.6) do blade-1.png (450×292) = local (+0.96, −0.15)·NOSE, seguindo o roll da isca
      const ly = -NOSE * 0.15 * (jigView.scale.y / jigView.scale.x);
      const tailX = jig.x + cos * NOSE * 0.96 - sin * ly;
      const tailY = jig.y + sin * NOSE * 0.96 + cos * ly;
      bladeView.position.set(tailX, tailY);
      const spinning = !jig.onBottom && (jig.state === JigState.FALL || jig.state === JigState.JERK || jig.state === JigState.RETRIEVE);
      if (spinning) {
        // giro ∝ velocidade: vivo no recolhimento, calmo na queda
        const k = jig.state === JigState.RETRIEVE ? 0.17 : 0.1;
        bladeSpin += dt * Math.min(36, 4 + jig.speed * k);
        const flip = Math.cos(bladeSpin);
        bladeView.rotation = jig.angle + 0.09 * Math.sin(bladeSpin * 0.5);
        bladeView.scale.set(bladeScale, bladeScale * Math.max(0.18, Math.abs(flip)) * (flip < 0 ? -1 : 1));
        // flash nítido só quando a lâmina fica de frente (|flip| > 0,8), proporcional à luz do cenário
        const glint = inWater ? Math.pow(Math.max(0, Math.abs(flip) - 0.8) / 0.2, 3) : 0;
        const lightK = 0.35 + 0.65 * Math.min(1.2, LIGHT_LOOK[jig.light]?.rays ?? 1);
        const flashAlpha = 0.85 * glint * lightK * Math.min(1, 0.4 + jig.speed / 220);
        if (flashAlpha > 0.02) {
          const half = NOSE * 0.42; // meio da lâmina
          bladeFlash.visible = true;
          bladeFlash.tint = jig.lureId === 'blade-4' ? 0xffe8a3 : 0xf5fbff; // Akakin dourado reflete quente
          bladeFlash.position.set(tailX + Math.cos(bladeView.rotation) * half, tailY + Math.sin(bladeView.rotation) * half);
          bladeFlash.scale.set((34 * (0.7 + 0.5 * glint)) / 128);
          bladeFlash.alpha = flashAlpha;
        }
      } else {
        bladeView.rotation = jig.angle;
        bladeView.scale.set(bladeScale);
      }
    }
```

O `ly` acompanha o achatamento do roll (`jigView.scale.y / scale.x`) para a argola não descolar da isca. O giro é proporcional à velocidade (≈ 8 rad/s caindo, ≈ 36 rad/s recolhendo), o "abano" é de ±0,09 rad e o flash só acende com a lâmina de frente (`|flip| > 0,8`, curva cúbica = brilho curto e nítido), escalado pelos `rays` da luz (noite ainda pisca, fraco).

**c) `reel(held)`** em `bindControls` (antigas linhas 816–823):

```js
  const reel = (held) => {
    if (fishManager.getFightInfo()) {
      fishManager.setReeling(held);
      return;
    }
    const before = jig.state;
    if (held) jig.startRetrieve();
    else jig.stopRetrieve();
    // stop-and-go (Blade Jig): só conta quando o recolhimento começou/parou de verdade
    if (!rhythm.stopGo || jig.state === before) return;
    if (!held) { rhythm.onRetrieveStop(); return; }
    const res = rhythm.onRetrieveStart();
    if (!res) return;
    ui.rhythmFeedback(res.hit ? 'ÓTIMO!' : (res.timing === 'cedo' ? 'CEDO' : 'TARDE'), res.hit);
    jig.appeal = rhythm.appeal;
    if (res.hit) fx.flash = 1;
    ui.setRhythm({ ...rhythmView(rhythm), flash: res.hit });
  };
```

O `jerk()` não muda, então Short e Slow continuam só com o ritmo do jerk.

## 4. `src/jigs.js` (`MODELS.blade`)

```js
    note: 'nada reto sem rolar; a lâmina traseira gira e pisca. Recolhe na camada e segura a profundidade no stop-and-go (Makippa)',
    retrieve: { speed: 190, wobble: 0.04, freq: 14, sway: 0, rise: 0.12 }, // corpo estável; sobe ~23 px/s nadando
    roll: { fall: 0.1, retrieve: 0 }, // non-rolling: quem vibra é a lâmina
    rhythm: { span: 2.8, steps: [[0.9, 1.5], [1.0, 1.7]], label: 'recolhe + pausa curta', stopGo: true },
```

`fall`, `jerk`, `cast`, `lure`, `species` e `bars` ficam como estão. Nos comentários de campos, documente `retrieve.rise` e `rhythm.stopGo` (opcionais). Conta de referência: recolhendo contínuo o Blade sobe ~23 px/s, e uma pausa de 0,8 s devolve ~60 px. Por isso o ciclo "1,5 s recolhe + 0,8 s pausa" segura a camada.

## 5. Testes (`tests/blade-jig.test.mjs`, já na branch)

1. **Recolhimento horizontal × diagonal antiga**: Blade a partir de (1400, 900) anda mais de 150 px em 1 s e sobe menos de 0,2 px por px andado. Short do mesmo ponto sobe mais de 0,45 px/px (caminho antigo), e `retrieveRise` é `null` em Short e Slow.
2. **Stop-and-go segura a camada e ainda pousa**: ciclo de 1,5 s recolhendo e 0,8 s parado a partir de (1500, 800). O jig fica abaixo de y 650 até `x <= 560` e depois chega ao `landed` normalmente.
3. **Ritmo**: Blade com 1,2 s de queda + `onRetrieveStart()` dá acerto. 5 s recolhendo contínuo deixam `phase = 0` e o combo em 1. Pausa de 1,3 s + retomar dá combo 2 (`appeal` 1,5). Toque de 0,2 s retorna `null` e não zera. Short e Slow retornam `null` e o marcador segue contando como antes.

```js
// Blade Jig (Makippa 30 g): recolhimento na camada e stop-and-go no ritmo; Short e Slow intactos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JigPhysics, JigState, JIG_PROFILES, TUNING } from '../src/physics-lsj.js';
import { Rhythm } from '../src/rhythm.js';

const dt = 1 / 60;
function retrieving(id, x = 1400, y = 900) {
  const jig = new JigPhysics();
  jig.setProfile(id);
  jig.cast(0.5);
  for (let i = 0; i < 600 && jig.state !== JigState.FALL; i++) jig.update(dt);
  jig.x = x; jig.y = y; jig.vx = jig.vy = 0;
  jig.startRetrieve();
  return jig;
}

test('Blade Jig recolhe quase horizontal subindo de leve; Short e Slow seguem na diagonal antiga', () => {
  assert.equal(JIG_PROFILES.short.retrieveRise, null);
  assert.equal(JIG_PROFILES.slow.retrieveRise, null);
  const blade = retrieving('blade');
  for (let i = 0; i < 60; i++) blade.update(dt);
  const dx = 1400 - blade.x;
  const dy = 900 - blade.y;
  assert.ok(dx > 150, `andou ${dx}`);
  assert.ok(dy > 0 && dy / dx < 0.2, `subiu ${dy} em ${dx}`);
  // Short: mesma direção do alvo antigo junto ao costão (430, waterY+6)
  const short = retrieving('short');
  for (let i = 0; i < 60; i++) short.update(dt);
  assert.ok((900 - short.y) / (1400 - short.x) > 0.45, 'short sobe em diagonal');
});

test('Blade Jig: stop-and-go segura a camada e chega à vara depois de x <= autoRetrieveX', () => {
  const jig = retrieving('blade', 1500, 800);
  let minYBeforeCoast = Infinity;
  let landed = false;
  jig.onEvent = (n) => { if (n === 'landed') landed = true; };
  for (let i = 0; i < 60 * 40 && !landed; i++) {
    if (jig.x > TUNING.autoRetrieveX) {
      // 1,5 s recolhendo, 0,8 s parado
      const t = (i * dt) % 2.3;
      if (t < 1.5) jig.startRetrieve(); else jig.stopRetrieve();
      minYBeforeCoast = Math.min(minYBeforeCoast, jig.y);
    }
    jig.update(dt);
  }
  assert.ok(landed, 'saiu da água até a vara');
  assert.ok(minYBeforeCoast > 650, `ficou na camada até o costão (y mín ${minYBeforeCoast.toFixed(0)})`);
});

test('ritmo stop-and-go: recolher no verde soma; contínuo não pune; Short/Slow ignoram', () => {
  const r = new Rhythm('blade');
  r.update(1.2);                       // queda após o splash
  assert.equal(r.onRetrieveStart().hit, true);
  r.update(5);                         // recolhendo contínuo: marcador parado, sem perder a sequência
  assert.equal(r.phase, 0);
  assert.equal(r.combo, 1);
  r.onRetrieveStop();
  r.update(1.3);                       // pausa curta
  assert.equal(r.onRetrieveStart().hit, true);
  assert.equal(r.appeal, 1.5);
  r.onRetrieveStop();
  r.update(0.2);                       // toque rápido não conta nem zera
  assert.equal(r.onRetrieveStart(), null);
  assert.equal(r.combo, 2);
  for (const id of ['short', 'slow']) {
    const q = new Rhythm(id);
    q.update(1);
    assert.equal(q.onRetrieveStart(), null);
    q.onRetrieveStop();
    q.update(1);
    assert.equal(q.t, 2, `${id}: marcador segue como antes`);
  }
});
```
