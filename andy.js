/* Easter egg: add a player named "Andy" (the player is still added).
   "DJ Andy": the andy.mp3 clip is remixed live with Web Audio, and everything on screen
   reacts to how loud the clip is at that instant (an AnalyserNode reads the sound).
     intro   record scratch
     1       the clip, normal           purple stage, giant ANDY pumping with the voice
     2       CHIPMUNK MODE (×1.7 speed) yellow/pink, squashed bouncing letters
     3       DEMON MODE (×0.62 speed)   blood red, upside-down, fire rising
     4       DJ REMIX                   stutter "an-an-an-an" on a kick drum, rising pitch
     5       DROP                       spinning disco lights, beat + hi-hats, page shakes
     end     👑 ANDY                    gold
   Tap anywhere or press Escape to stop. */
(() => {
  const SRC = 'andy.mp3';
  let busy = false, AC = null;
  // fetch the (small) clip once up front so the show starts instantly
  const bytes = fetch(SRC).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => null);

  const css = `
.an-ov{position:fixed;inset:0;z-index:99999;overflow:hidden;cursor:pointer;background:#000;animation:an-in .25s both;transition:opacity .7s;font-family:Rubik,system-ui,sans-serif}
.an-ov.an-out{opacity:0}
.an-bg{position:absolute;left:50%;top:50%;width:250vmax;height:250vmax;margin:-125vmax 0 0 -125vmax;background:#000;transition:background .25s}
.an-ov::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,transparent 30%,rgb(0 0 0/.55));pointer-events:none}
.an-ov canvas{position:absolute;inset:0;z-index:2}
.an-stage{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-align:center;padding:16px}
.an-tag{font-weight:900;font-size:clamp(20px,5vw,44px);line-height:1.1;color:#fff;background:rgb(0 0 0/.5);padding:.25em .75em;border-radius:999px;margin-bottom:.35em;white-space:nowrap}
.an-tag.slam{animation:an-slam .45s cubic-bezier(.2,1.6,.4,1)}
.an-name{font-weight:900;font-size:clamp(64px,19vw,240px);line-height:1;color:#fff;letter-spacing:.02em;text-shadow:0 8px 0 rgb(0 0 0/.35),0 0 40px rgb(255 255 255/.45);will-change:transform;opacity:0;transition:opacity .2s}
.an-hint{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:#fff;opacity:.7;font-size:14px;z-index:3}
.an-normal .an-bg{background:radial-gradient(circle,#4a22b8 0%,#12082f 45%)}
.an-chip .an-bg{background:radial-gradient(circle,#ffe14d 0%,#ff4fa0 40%)}
.an-chip .an-name{text-shadow:0 7px 0 #b0125b,0 0 30px #fff}
.an-demon .an-bg{background:radial-gradient(circle,#6b0000 0%,#000 40%)}
.an-demon .an-name{color:#ff2a2a;text-shadow:0 0 24px #f00,0 0 70px #900,0 6px 0 #300}
.an-remix .an-bg,.an-drop .an-bg{background:repeating-conic-gradient(#ff2d95 0 15deg,#2de2ff 15deg 30deg,#ffe12d 30deg 45deg,#7a2dff 45deg 60deg);animation:an-spin 4s linear infinite}
.an-drop .an-bg{animation:an-spin 1.2s linear infinite,an-strobe .25s steps(2) infinite}
.an-remix .an-name,.an-drop .an-name{background:linear-gradient(90deg,#fff,#ffe12d,#2de2ff,#ff2d95,#fff);background-size:400% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 7px 0 rgb(0 0 0/.6));animation:an-hue .8s linear infinite}
.an-end .an-bg{background:radial-gradient(circle,#ffd85a 0%,#9a5c00 45%)}
.an-end .an-name{color:#fff8e1;text-shadow:0 8px 0 #6e4300,0 0 60px #fff}
.an-shaking>*:not(.an-ov){animation:an-shake .35s}
@keyframes an-in{from{opacity:0}}
@keyframes an-slam{0%{transform:scale(3) rotate(-8deg);opacity:0}100%{transform:none}}
@keyframes an-spin{to{transform:rotate(1turn)}}
@keyframes an-strobe{50%{filter:brightness(1.6) saturate(1.4)}}
@keyframes an-hue{to{background-position:100% 0}}
@keyframes an-shake{25%{transform:translate(-10px,6px)}50%{transform:translate(9px,-7px)}75%{transform:translate(-5px,3px)}}
`;

  const THEMES = {
    intro: { emoji: ['🎧'], bar: '#ffffff' },
    normal: { emoji: ['♪', '♫', '🎵', '🎤'], bar: '#b69cff' },
    chip: { emoji: ['🐿️', '🥜', '♪'], bar: '#ffffff' },
    demon: { emoji: ['🔥', '💀', '😈', '🔥'], bar: '#ff2a2a' },
    remix: { emoji: ['🎛️', '♫', '🎶'], bar: '#ffffff' },
    drop: { emoji: ['🪩', '💥', '🎶', '🔊', '🕺'], bar: '#ffffff' },
    end: { emoji: ['👑', '⭐', '✨', '🏆'], bar: '#fff1b8' },
  };

  function audio() {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function decode(a) {
    return bytes.then(b => {
      if (!b) throw new Error('no audio');
      // decode a copy: decodeAudioData consumes the buffer it is given
      return new Promise((res, rej) => a.decodeAudioData(b.slice(0), res, rej));
    });
  }
  function noise(a, dur) {
    const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  window.andyEgg = async function () {
    if (busy) return;
    busy = true;
    const a = audio(); // created inside the click, so the browser lets it play sound
    if (!document.getElementById('an-css')) {
      const s = document.createElement('style'); s.id = 'an-css'; s.textContent = css; document.head.appendChild(s);
    }
    const ov = document.createElement('div');
    ov.className = 'an-ov an-intro';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'DJ Andy');
    ov.innerHTML = `<div class="an-bg"></div><canvas></canvas>
      <div class="an-stage" aria-hidden="true"><div class="an-tag slam">🎧 incoming…</div><div class="an-name">ANDY</div></div>
      <div class="an-hint">tap anywhere to stop</div>`;
    document.body.appendChild(ov);
    const tag = ov.querySelector('.an-tag'), name = ov.querySelector('.an-name');

    const srcs = [];
    let closing = false, raf = 0, endTimer = 0, out = null;
    const onKey = e => { if (e.key === 'Escape') close(); };
    function close() {
      if (closing) return;
      closing = true;
      clearTimeout(endTimer);
      srcs.forEach(s => { try { s.stop(); } catch (e) { } });
      if (out) { try { out.gain.setTargetAtTime(0, a.currentTime, .05); } catch (e) { } }
      ov.classList.add('an-out');
      setTimeout(() => {
        cancelAnimationFrame(raf);
        ov.remove();
        removeEventListener('keydown', onKey);
        removeEventListener('resize', size);
        if (out) try { out.disconnect(); } catch (e) { }
        busy = false;
      }, 700);
    }
    const t0 = performance.now();
    ov.addEventListener('click', () => { if (performance.now() - t0 > 400) close(); });
    addEventListener('keydown', onKey);

    // Fallback (no Web Audio, file missing, or reduced motion): play the clip once over a still title.
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let buf = null;
    if (a && !reduce) { try { buf = await decode(a); } catch (e) { buf = null; } }
    if (!buf) {
      tag.textContent = '🎤'; name.style.opacity = 1; ov.className = 'an-ov an-normal';
      try { const el = new Audio(SRC); el.play().catch(() => { }); srcs.push({ stop: () => el.pause() }); } catch (e) { }
      endTimer = setTimeout(close, 4000);
      return;
    }
    if (closing) return;

    /* ---------- build the remix on the audio clock ---------- */
    out = a.createGain(); out.gain.value = .95;
    const an = a.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .6;
    out.connect(an); an.connect(a.destination);

    const play = (when, rate = 1, off = 0, dur) => {
      const s = a.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.connect(out);
      if (dur == null) s.start(when, off); else s.start(when, off, dur);
      srcs.push(s);
      return (dur == null ? buf.duration - off : dur) / rate;
    };
    const kick = when => {
      const o = a.createOscillator(), g = a.createGain();
      o.frequency.setValueAtTime(150, when); o.frequency.exponentialRampToValueAtTime(42, when + .14);
      g.gain.setValueAtTime(.9, when); g.gain.exponentialRampToValueAtTime(.001, when + .3);
      o.connect(g).connect(out); o.start(when); o.stop(when + .32); srcs.push(o);
    };
    const hat = when => {
      const n = a.createBufferSource(); n.buffer = noise(a, .06);
      const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
      const g = a.createGain(); g.gain.setValueAtTime(.18, when); g.gain.exponentialRampToValueAtTime(.001, when + .05);
      n.connect(f).connect(g).connect(out); n.start(when); srcs.push(n);
    };
    const scratch = when => { // record scratch: a fast filtered noise sweep up then down
      const n = a.createBufferSource(); n.buffer = noise(a, .5);
      const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3;
      f.frequency.setValueAtTime(300, when); f.frequency.exponentialRampToValueAtTime(3500, when + .18); f.frequency.exponentialRampToValueAtTime(250, when + .45);
      const g = a.createGain(); g.gain.setValueAtTime(.0001, when); g.gain.exponentialRampToValueAtTime(.7, when + .05); g.gain.exponentialRampToValueAtTime(.001, when + .48);
      n.connect(f).connect(g).connect(out); n.start(when); srcs.push(n);
    };

    const now0 = a.currentTime + .05, D = buf.duration;
    const segs = [{ t: now0, theme: 'intro', label: '🎧 incoming…' }];
    scratch(now0);
    let t = now0 + .6;
    segs.push({ t, theme: 'normal', label: '🎤 ANDY' }); t += play(t, 1) + .35;
    segs.push({ t, theme: 'chip', label: '🐿️ CHIPMUNK MODE' }); t += play(t, 1.7) + .35;
    segs.push({ t, theme: 'demon', label: '😈 DEMON MODE' }); t += play(t, .62) + .4;
    segs.push({ t, theme: 'remix', label: '🎛️ DJ ANDY REMIX' });
    const chunk = Math.min(.32, D / 4);
    for (let i = 0; i < 4; i++) { play(t, 1, 0, chunk); kick(t); t += .27; }          // an- an- an- an-
    for (let i = 0; i < 6; i++) { play(t, 1 + i * .14, 0, chunk * .55); hat(t); t += .13; } // rising stutter
    scratch(t); t += .45;
    segs.push({ t, theme: 'drop', label: '💥 DROP' });
    const dropLen = play(t, 1);
    for (let b = 0; b * .5 < dropLen + .5; b++) { kick(t + b * .5); hat(t + b * .5 + .25); }
    t += dropLen + .6;
    segs.push({ t, theme: 'end', label: '👑 LEGEND' });
    const END = t + 2;
    endTimer = setTimeout(close, (END - a.currentTime) * 1000);

    /* ---------- visuals ---------- */
    const cv = ov.querySelector('canvas'), ctx = cv.getContext('2d');
    let W, H, dpr;
    function size() {
      dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    }
    size(); addEventListener('resize', size);

    const freq = new Uint8Array(an.frequencyBinCount), wave = new Uint8Array(an.fftSize);
    const parts = [], rings = [];
    const R = (x, y) => x + Math.random() * (y - x);
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    let segI = 0, level = 0, prev = 0, theme = 'intro', lastBeatShake = 0;

    function setSeg(s) {
      theme = s.theme;
      ov.className = 'an-ov an-' + theme;
      tag.textContent = s.label;
      tag.classList.remove('slam'); void tag.offsetWidth; tag.classList.add('slam');
      name.style.opacity = theme === 'intro' ? 0 : 1;
      name.textContent = theme === 'end' ? '👑ANDY' : 'ANDY';
      if (theme !== 'intro') for (let i = 0; i < 3; i++) rings.push({ r: 10 + i * 40, v: 900, life: .6, max: .6, c: '#fff' });
    }

    function frame() {
      const now = a.currentTime;
      while (segI + 1 < segs.length && now >= segs[segI + 1].t) setSeg(segs[++segI]);

      an.getByteFrequencyData(freq); an.getByteTimeDomainData(wave);
      let sum = 0;
      for (let i = 0; i < wave.length; i++) { const v = (wave[i] - 128) / 128; sum += v * v; }
      const rms = Math.sqrt(sum / wave.length);
      prev = level;
      level = Math.max(Math.min(1, rms * 3.2), level * .86);

      // the giant name: pumps with the voice; each mode bends it differently
      let sc = .9 + level * .55, rot = R(-1, 1) * level * 10, sx = 1, sy = 1, jx = R(-1, 1) * level * 14, jy = R(-1, 1) * level * 14;
      if (theme === 'chip') { sx = .72; sy = 1.3; rot += Math.sin(now * 38) * 9; jy -= Math.abs(Math.sin(now * 19)) * 40 * (.3 + level); }
      if (theme === 'demon') { rot += 180; sc *= 1.08; jx *= 2; jy *= 2; }
      if (theme === 'drop') { rot += Math.sin(now * 8) * 12; }
      if (theme === 'end') { sc = 1 + Math.sin(now * 5) * .05; rot = Math.sin(now * 3) * 4; }
      name.style.transform = `translate(${jx}px,${jy}px) rotate(${rot}deg) scale(${sc * sx},${sc * sy})`;

      // a peak in the sound: shockwave ring (+ a page shake during the drop)
      if (level - prev > .16) {
        rings.push({ r: 30, v: 700 + level * 900, life: .55, max: .55, c: THEMES[theme].bar });
        if (theme === 'drop' && now - lastBeatShake > .3) {
          lastBeatShake = now;
          document.body.classList.remove('an-shaking'); void document.body.offsetWidth; document.body.classList.add('an-shaking');
        }
      }

      // emoji particles, more when it's louder
      const th = THEMES[theme], emit = theme === 'end' ? .5 : level * 1.4;
      for (let k = 0; k < 3; k++) if (Math.random() < emit && parts.length < 260) {
        if (theme === 'demon') parts.push({ x: R(0, W), y: H + 20, vx: R(-30, 30), vy: R(-420, -220), g: -60, e: pick(th.emoji), s: R(24, 52), life: 2.2, max: 2.2, rot: 0, vr: R(-1, 1) });
        else if (theme === 'end') parts.push({ x: R(0, W), y: -30, vx: R(-40, 40), vy: R(120, 300), g: 120, e: pick(th.emoji), s: R(22, 48), life: 3, max: 3, rot: R(0, 6), vr: R(-3, 3) });
        else { const ang = R(0, 6.283), v = R(250, 650); parts.push({ x: W / 2, y: H / 2, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, g: 500, e: pick(th.emoji), s: R(22, 50), life: 1.6, max: 1.6, rot: R(0, 6), vr: R(-6, 6) }); }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // equaliser bars along the bottom (and the top during the drop), mirrored from the centre
      const N = 40, bw = W / (N * 2), bars = theme === 'drop' ? 2 : 1;
      ctx.fillStyle = th.bar; ctx.globalAlpha = .85;
      for (let i = 0; i < N; i++) {
        const v = freq[Math.floor(i * freq.length * .7 / N)] / 255, h = v * v * H * .38;
        for (const x of [W / 2 + i * bw, W / 2 - (i + 1) * bw]) {
          ctx.fillRect(x + 1, H - h, bw - 2, h);
          if (bars === 2) ctx.fillRect(x + 1, 0, bw - 2, h);
        }
      }
      ctx.globalAlpha = 1;

      const dt = 1 / 60;
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]; r.life -= dt;
        if (r.life <= 0) { rings.splice(i, 1); continue; }
        r.r += r.v * dt; r.v *= .93;
        ctx.globalAlpha = r.life / r.max; ctx.strokeStyle = r.c; ctx.lineWidth = 8 * r.life / r.max;
        ctx.beginPath(); ctx.arc(W / 2, H / 2, r.r, 0, 6.283); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.life -= dt;
        if (p.life <= 0 || p.y > H + 80 || p.y < -120) { parts.splice(i, 1); continue; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        ctx.globalAlpha = Math.min(1, p.life / p.max * 2);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.font = `${p.s}px system-ui,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.fillStyle = theme === 'demon' ? '#ff5a3a' : '#fff';
        ctx.fillText(p.e, 0, 0); ctx.restore();
      }
      ctx.globalAlpha = 1;

      if (!closing) raf = requestAnimationFrame(frame);
    }
    setSeg(segs[0]);
    raf = requestAnimationFrame(frame);
  };
})();
