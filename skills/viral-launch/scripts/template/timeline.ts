// Turns the project's storyboard.json into a video. Everything on screen is a pure function of t:
// renderAt(t) poses every element, so a frame can be rendered in any order and ?t=12.5 shows
// exactly what frame 12.5 s will be. render.ts steps renderAt through every frame.
//
// Shot kinds: card, chat, media, grid, montage, logo, html, scene (3D camera + keyframed layers,
// in scene.ts). Transitions in: cut, fade, push, slide, scale-up, circle, whip, zoom, wipe.
// Every field: references/storyboard-format.md.
//
// Runs in the browser. render.ts strips the types before serving it, so only erasable
// TypeScript is used here (no enums, namespaces or parameter properties).

import { animateScene, buildScene, type LiveScene } from './scene.ts';
import { STYLES } from './styles.ts';
import type { Cue, Item, Shot, Storyboard, VoTiming } from './types.ts';

declare global {
  interface Window {
    DURATION: number;
    FPS: number;
    SIZE: [number, number];
    CUES: Cue[];
    renderAt: (t: number) => Promise<void>;
    videoReady: boolean;
    MBLUR: number;
    SHUTTER: number;
  }
}

const sb: Storyboard = await (await fetch('/storyboard.json', { cache: 'no-store' })).json();
let vo: VoTiming[] = [];
try {
  const r = await fetch('/out/vo.json', { cache: 'no-store' });
  if (r.ok) vo = await r.json();
} catch {}

const [W, H] = sb.size ?? [1920, 1080];
const DURATION = sb.duration ?? 30;
const BEAT = 60 / (sb.bpm ?? 120);
const TIN = 0.4; // transition length (s)

// ---------------------------------------------------------------- page, styles, brand → CSS variables
const style = document.createElement('style');
style.textContent = STYLES;
document.head.append(style);
document.title = sb.title ?? 'Launch video';
const stage = document.createElement('div');
stage.id = 'stage';
const cam = document.createElement('div');
cam.id = 'cam';
const capEl = document.createElement('div');
capEl.id = 'caption';
stage.append(cam, capEl);
document.body.append(stage);

const brand = {
  bg: '#f7f5f0', dark: '#111111', ink: '#111111', onDark: '#ffffff', accent: '#ff5a1f',
  bubble: '#e9e9eb', font: 'Inter', accentFont: 'Instrument Serif', fontsCss: '', ...sb.brand,
};
const vars: Record<string, string> = {
  '--w': `${W}px`, '--h': `${H}px`, '--u': `${Math.min(W, H) / 100}px`,
  '--bg': brand.bg, '--dark': brand.dark, '--ink': brand.ink, '--on-dark': brand.onDark,
  '--accent': brand.accent, '--bubble': brand.bubble,
  '--font': `"${brand.font}"`, '--accent-font': `"${brand.accentFont}"`,
};
for (const [k, v] of Object.entries(vars)) document.documentElement.style.setProperty(k, v);
if (brand.fontsCss) {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = brand.fontsCss;
  document.head.append(l);
  await new Promise((r) => { l.onload = r; l.onerror = r; });
}

// ---------------------------------------------------------------- helpers
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const p = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const outCubic = (x: number) => 1 - (1 - x) ** 3;
const inOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const outExpo = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
const outBack = (x: number) => { const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);
/** "Never miss a *done* again." → the starred words in the accent style. */
const rich = (s: string, tag = 'em') => esc(s).replace(/\*([^*]+)\*/g, `<${tag}>$1</${tag}>`);
function el(html: string, cls?: string, parent?: HTMLElement): HTMLDivElement {
  const d = document.createElement('div');
  if (cls) d.className = cls;
  d.innerHTML = html;
  parent?.append(d);
  return d;
}
const isVideo = (src: string) => /\.(mp4|mov|webm|m4v)$/i.test(src);
const mediaHTML = (src: string) =>
  isVideo(src) ? `<video src="${esc(src)}" muted playsinline preload="auto"></video>` : `<img src="${esc(src)}">`;
const asItem = (it: string | Item): Item => (typeof it === 'string' ? { src: it } : it);
const isVideoEl = (e: Element | null): e is HTMLVideoElement => e?.tagName === 'VIDEO';

/** Sound cues: [time s, sound name, gain]. sound.py turns these into the effects track. */
const CUES: Cue[] = [];
const cue = (t: number, name: string, gain = 1) => {
  if (t >= 0 && t < DURATION) CUES.push([+t.toFixed(3), name, gain]);
};

const videos: [HTMLVideoElement, number][] = []; // seeked on every frame
async function seekAll(list: [HTMLVideoElement, number][]) {
  await Promise.all(list.map(([v, at]) => new Promise<void>((res) => {
    const target = Math.max(0, Math.min(at, (v.duration || 1e9) - 0.05));
    if (Math.abs(v.currentTime - target) < 1e-3 && v.readyState >= 2) return res();
    const done = () => { v.removeEventListener('seeked', done); res(); };
    v.addEventListener('seeked', done);
    v.currentTime = target;
    setTimeout(done, 3000);
  })));
}

// ---------------------------------------------------------------- shot state
interface Step { st: HTMLDivElement; words: HTMLDivElement[] }
interface Msg { at: number; typing?: number; node: HTMLDivElement; dots: HTMLDivElement | null }
interface Piece { node: HTMLDivElement; m: Element | null; start?: number; at: number; end: number }
type Live = Shot & {
  end: number;
  d: HTMLDivElement;
  stepEls?: Step[];
  msgs?: Msg[];
  thread?: HTMLDivElement;
  media?: Element | null;
  pieces?: Piece[];
  subEl?: HTMLDivElement | null;
  scene?: LiveScene;
};

const shots: Live[] = sb.shots.map((s, i) => ({
  ...s,
  end: sb.shots[i + 1]?.at ?? DURATION,
  d: el('', `shot ${s.kind} ${s.theme ?? ''}`, cam),
}));

function build(s: Live) {
  const d = s.d;
  switch (s.kind) {
    case 'card': {
      // steps: ["This is", "This is *Doki*"] swaps the text in place every stepEvery s
      s.stepEls = (s.steps ?? [s.text ?? '']).map((txt) => {
        const st = el('', 'step', d);
        const lines = el('', 'lines', st);
        const words: HTMLDivElement[] = [];
        for (const line of String(txt).split('\n')) {
          const ln = el('', 'line', lines);
          // *accent phrases* stay together as one word
          for (const part of line.match(/\*[^*]+\*|[^\s*]+/g) ?? []) {
            words.push(el(rich(part), 'word', ln));
            ln.append(' ');
          }
        }
        return { st, words };
      });
      if (!s.silent) cue(s.at, 'pop', 0.8);
      break;
    }
    case 'chat': {
      const th = el('', 'thread', d);
      if (s.name) el(`<span class="av">${esc(s.name[0])}</span>${esc(s.name)}`, 'head', th);
      s.msgs = s.messages.map((m) => {
        const dots = m.typing ? el('<div class="dots"><i></i><i></i><i></i></div>', `msg ${m.from}`, th) : null;
        const node = el(rich(m.text, 'b').replace(/<\/b>/g, '<u></u></b>'), `msg ${m.from}`, th);
        cue(s.at + m.at, m.from === 'me' ? 'click' : 'pop', 0.7);
        if (m.typing) cue(s.at + m.at - m.typing, 'click', 0.3);
        return { at: m.at, typing: m.typing, node, dots };
      });
      s.thread = th;
      break;
    }
    case 'media': {
      d.classList.add(s.window ? 'window' : 'full');
      if (s.fit === 'contain') d.classList.add('contain');
      const f = el(mediaHTML(s.src), 'frame', d);
      if (s.aspect) d.style.setProperty('--ar', s.aspect);
      if (s.focus) d.style.setProperty('--focus', s.focus);
      if (s.label) el(rich(s.label), 'label', d);
      s.media = f.firstElementChild;
      break;
    }
    case 'grid': {
      const cols = s.cols ?? 2;
      const rows = s.rows ?? Math.ceil(s.items.length / cols);
      const g = el('', 'tiles', d);
      g.style.gridTemplate = `repeat(${rows}, 1fr) / repeat(${cols}, 1fr)`;
      if (s.gap != null) d.style.setProperty('--gap', `${s.gap}px`);
      if (s.radius != null) d.style.setProperty('--radius', `${s.radius}px`);
      s.pieces = s.items.map(asItem).map((item) => {
        const node = el(item.src ? mediaHTML(item.src) : `<div class="t">${rich(item.text ?? '')}</div>`, 'tile', g);
        if (item.label) el(rich(item.label), 'label', node);
        return { node, m: item.src ? node.firstElementChild : null, start: item.start, at: 0, end: Infinity };
      });
      break;
    }
    case 'montage': {
      if (s.full) d.classList.add('full');
      const each = s.each ?? BEAT;
      s.pieces = s.items.map(asItem).map((item, i) => {
        const node = el('', 'item', d);
        const box = el(item.src ? mediaHTML(item.src) : `<div class="t">${rich(item.text ?? '')}</div>`, 'box', node);
        if (item.label) el(rich(item.label), 'label', box);
        if (i > 0) cue(s.at + i * each, item.sound ?? 'tick', 0.6);
        return { node, m: item.src ? box.firstElementChild : null, start: item.start, at: i * each, end: (i + 1) * each };
      });
      break;
    }
    case 'logo': {
      const lk = el('', 'lockup', d);
      if (s.src) el(`<img src="${esc(s.src)}">`, '', lk);
      if (s.text) el(rich(s.text), 'mark', lk);
      s.subEl = s.sub ? el(rich(s.sub), 'sub', lk) : null;
      if (!s.silent) cue(s.at, 'boom', 0.8);
      break;
    }
    case 'html':
      d.innerHTML = s.html; // escape hatch: anything custom; animate with the CSS variable --p (0→1 over the shot)
      break;
    case 'scene':
      s.scene = buildScene(s, d);
      break;
  }
}

for (const s of shots) {
  if (s.pixelated) s.d.classList.add('pixelated');
  if (s.background) { s.d.classList.add('image'); s.d.style.backgroundImage = `url("${s.background}")`; }
  build(s);
  if (['slide', 'scale-up', 'circle', 'push', 'whip', 'zoom', 'wipe'].includes(s.in ?? 'cut') && !s.silent) {
    cue(s.at - 0.15, 'whoosh', 0.7);
  }
}
for (const c of sb.cues ?? []) cue(c[0], c[1], c[2] ?? 1);
CUES.sort((a, b) => a[0] - b[0]);

// ---------------------------------------------------------------- animation per kind
function animate(s: Live, lt: number) {
  const dur = s.end - s.at;
  s.d.style.setProperty('--p', String(clamp(lt / dur)));
  switch (s.kind) {
    case 'card': {
      const steps = s.stepEls ?? [];
      const every = s.stepEvery ?? dur / steps.length;
      const cur = Math.min(steps.length - 1, Math.floor(lt / every));
      steps.forEach(({ st, words }, i) => {
        st.style.display = i === cur ? '' : 'none';
        if (i !== cur) return;
        const t0 = i === 0 ? 0 : i * every;
        words.forEach((w, j) => {
          // all words together (default) or one by one (wordEvery); a new step keeps the words already shown still
          const start = t0 + (s.wordEvery ? j * s.wordEvery : 0);
          const already = i > 0 && j < steps[i - 1].words.length;
          const x = already ? 1 : outCubic(p(lt, start, start + 0.28));
          w.style.opacity = String(x);
          w.style.transform = `translateY(${(1 - x) * 0.25}em)`;
        });
      });
      const z = s.zoom ? lerp(s.zoom[0], s.zoom[1], inOut(clamp(lt / dur))) : 1;
      s.d.style.transform = `scale(${z})`;
      break;
    }
    case 'chat': {
      for (const m of s.msgs ?? []) {
        const on = lt >= m.at;
        if (m.dots && m.typing) {
          m.dots.style.display = lt >= m.at - m.typing && !on ? '' : 'none';
          m.dots.querySelectorAll('i').forEach((dot, k) => {
            dot.style.opacity = String(0.35 + 0.5 * Math.max(0, Math.sin(lt * 7 - k * 0.9)));
          });
        }
        m.node.style.display = on ? '' : 'none';
        const x = outBack(p(lt, m.at, m.at + 0.22));
        m.node.style.transform = `scale(${lerp(0.6, 1, x)})`;
        m.node.style.opacity = String(clamp(x * 2));
        m.node.style.setProperty('--ul', String(outCubic(p(lt, m.at + 0.25, m.at + 0.6))));
      }
      const push = s.push ? inOut(p(lt, s.push.at, s.push.at + (s.push.dur ?? 0.8))) : 0;
      s.thread!.style.transform = `scale(${lerp(1, s.push?.scale ?? 1.25, push)}) translateY(${-push * (s.push?.lift ?? 0)}%)`;
      break;
    }
    case 'media': {
      const z = s.zoom ? lerp(s.zoom[0], s.zoom[1], inOut(clamp(lt / dur))) : 1;
      (s.media as HTMLElement).style.transform = `scale(${z})`;
      if (isVideoEl(s.media ?? null)) videos.push([s.media as HTMLVideoElement, (s.start ?? 0) + lt * (s.rate ?? 1)]);
      break;
    }
    case 'grid':
      for (const piece of s.pieces ?? []) if (isVideoEl(piece.m)) videos.push([piece.m, (piece.start ?? 0) + lt]);
      break;
    case 'montage': {
      const pieces = s.pieces ?? [];
      for (const piece of pieces) {
        const on = lt >= piece.at && (lt < piece.end || piece === pieces[pieces.length - 1]);
        piece.node.style.display = on ? 'flex' : 'none';
        if (!on) continue;
        if (isVideoEl(piece.m)) videos.push([piece.m, (piece.start ?? 0) + lt - piece.at]);
        (piece.node.firstElementChild as HTMLElement).style.transform =
          `scale(${lerp(1.04, 1, outCubic(p(lt, piece.at, piece.at + 0.25)))})`;
      }
      break;
    }
    case 'scene':
      animateScene(s, s.scene!, lt, videos);
      break;
    case 'logo': {
      const x = outCubic(p(lt, 0, 0.6));
      const lk = s.d.firstElementChild as HTMLElement;
      lk.style.transform = `scale(${lerp(0.94, 1, x)})`;
      lk.style.opacity = String(x);
      const at = s.subAt ?? 1;
      if (s.subEl) s.subEl.style.opacity = String(outCubic(p(lt, at, at + 0.5)) * 0.7);
      break;
    }
  }
}

function transitionIn(s: Live, lt: number) {
  const kind = s.in ?? 'cut';
  const x = inOut(p(lt, 0, TIN));
  const st = s.d.style;
  const own = s.kind === 'card' ? st.transform : ''; // a card's own slow zoom, set by animate()
  st.opacity = '1';
  st.clipPath = '';
  st.borderRadius = '';
  st.filter = '';
  let tf = '';
  const xo = outExpo(p(lt, 0, TIN));
  if (kind === 'fade') st.opacity = String(x);
  if (kind === 'push') { tf = `scale(${lerp(1.1, 1, outCubic(p(lt, 0, TIN)))})`; st.opacity = String(clamp(lt / 0.12)); }
  if (kind === 'slide') tf = `translateX(${(1 - x) * 100}%)`;
  if (kind === 'scale-up') { tf = `scale(${lerp(0.32, 1, x)})`; st.borderRadius = `${(1 - x) * 60}px`; }
  if (kind === 'circle') st.clipPath = `circle(${x * 75}% at ${s.circleAt ?? '50% 50%'})`;
  // whip: a fast pan in from the right; the outgoing shot is thrown left (see exitFor)
  if (kind === 'whip') { tf = `translateX(${(1 - xo) * 100}%)`; if (xo < 0.98) st.filter = `blur(${(1 - xo) * 26}px)`; }
  // zoom: the outgoing shot rushes past the camera, the new one settles from slightly small
  if (kind === 'zoom') { tf = `scale(${lerp(0.72, 1, xo)})`; st.opacity = String(clamp(lt / 0.16)); if (xo < 0.98) st.filter = `blur(${(1 - xo) * 18}px)`; }
  // wipe: a slanted edge sweeps across
  if (kind === 'wipe') { const a = x * 130; st.clipPath = `polygon(0 0, ${a}% 0, ${a - 30}% 100%, 0 100%)`; }
  // camera shake ("hit") on the first frames of a shot
  if (s.hit) tf += ` translate(${Math.sin(lt * 90) * 10 * (1 - p(lt, 0, 0.25))}px, 0)`;
  st.transform = `${tf} ${own}`.trim();
}

/** What a shot does while the next one transitions in over it. */
function exitFor(s: Live, next: Live, t: number) {
  const x = outExpo(p(t - next.at, 0, TIN));
  const st = s.d.style;
  if (next.in === 'whip') { st.transform = `translateX(${-x * 60}%) ${st.transform}`; st.filter = `blur(${x * 26}px)`; }
  if (next.in === 'zoom') { st.transform = `scale(${lerp(1, 3.2, x)}) ${st.transform}`; st.opacity = String(1 - x); st.filter = `blur(${x * 14}px)`; }
}

// ---------------------------------------------------------------- film look: grain + vignette
const look = sb.look ?? {};
let grainEl: HTMLDivElement | null = null;
if (look.grain || look.vignette) {
  const lk = el('', '', stage);
  lk.id = 'look';
  if (look.grain) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    const img = g.createImageData(256, 256);
    let seed = 12345;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = seed >>> 24;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    grainEl = el('', 'grain', lk);
    grainEl.style.backgroundImage = `url(${c.toDataURL()})`;
    grainEl.style.opacity = String(look.grain);
  }
  if (look.vignette) el('', 'vig', lk).style.opacity = String(look.vignette);
}
function lookAt(t: number) {
  if (!grainEl) return;
  // a new grain position every frame, chosen by the frame number so renders repeat exactly
  const f = Math.floor(t * (sb.fps ?? 30));
  const h = (f * 2654435761) >>> 0;
  grainEl.style.backgroundPosition = `${h % 256}px ${(h >>> 8) % 256}px`;
}

// ---------------------------------------------------------------- captions (voiced cuts)
const lines: VoTiming[] = vo.length
  ? vo
  : (sb.voice ?? []).filter((v) => v.caption !== '').map((v) => ({ start: v.at, dur: v.dur ?? 2, show: v.caption ?? v.say }));
const capNodes = lines.map((l) => {
  const d = el('', '', capEl);
  for (const part of (l.show ?? '').match(/\*[^*]+\*|\S+/g) ?? []) { el(rich(part), 'w', d); d.append(' '); }
  return d;
});
function captions(t: number) {
  lines.forEach((l, i) => {
    const next = lines[i + 1];
    const on = !!l.show && t >= l.start && t < l.start + l.dur + 0.25 && (!next || t < next.start);
    capNodes[i].style.display = on ? '' : 'none';
    if (!on) return;
    const words = capNodes[i].querySelectorAll<HTMLElement>('.w');
    words.forEach((w, k) => {
      const at = l.start + (k / words.length) * l.dur * 0.8;
      const x = outBack(p(t, at, at + 0.15));
      w.style.opacity = String(clamp(x * 2));
      w.style.transform = `scale(${lerp(0.7, 1, x)})`;
    });
  });
}

// ---------------------------------------------------------------- renderAt
async function renderAt(t: number) {
  videos.length = 0;
  shots.forEach((s, i) => {
    const next = shots[i + 1];
    // a shot stays under the next one while that one transitions in
    const under = !!next && t >= next.at && t < next.at + TIN && (next.in ?? 'cut') !== 'cut';
    const on = (t >= s.at && t < s.end) || under;
    s.d.style.display = on ? 'flex' : 'none';
    s.d.style.zIndex = String(t >= s.at ? i : 0);
    if (!on) return;
    animate(s, t - s.at);
    transitionIn(s, t - s.at);
    if (under && next) exitFor(s, next, t);
  });
  lookAt(t);
  // slow camera breathing so nothing is ever perfectly still
  const drift = sb.drift ?? 0.012;
  cam.style.transform = `scale(${1 + drift * (0.5 + 0.5 * Math.sin(t * 0.35))})`;
  captions(t);
  await seekAll(videos);
}

await document.fonts.ready;
await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
window.DURATION = DURATION;
window.FPS = sb.fps ?? 30;
window.SIZE = [W, H];
window.CUES = CUES;
window.MBLUR = Math.max(1, Math.round(sb.motionBlur ?? 1));
window.SHUTTER = sb.shutter ?? 0.5;
window.renderAt = renderAt;

const q = new URLSearchParams(location.search);
if (q.has('play')) {
  const t0 = performance.now();
  const loop = async () => {
    await renderAt(((performance.now() - t0) / 1000) % DURATION);
    requestAnimationFrame(loop);
  };
  loop();
} else {
  await renderAt(Number(q.get('t') ?? 0));
}
window.videoReady = true;
