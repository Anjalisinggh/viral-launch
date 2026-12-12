// The "scene" shot: a 3D stage with a keyframed camera and keyframed layers, for showreel-grade
// motion (camera dollies and orbits, parallax, kinetic type, devices floating in space).
//
// Every property is a Track: a fixed number, or keyframes [[t, value, ease?], ...] in seconds from
// the shot's start. Like the rest of the template, a frame is a pure function of t.
// Field docs: references/storyboard-format.md ("scene"). Runs in the browser; erasable TypeScript only.

import type { Ease, SceneLayer, SceneShot, Track } from './types.ts';

// ---------------------------------------------------------------- easing + tracks
const c1 = 1.70158;
export const EASE: Record<Ease, (x: number) => number> = {
  linear: (x) => x,
  in: (x) => x ** 3,
  out: (x) => 1 - (1 - x) ** 3,
  inOut: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  outQuint: (x) => 1 - (1 - x) ** 5,
  inOutQuint: (x) => (x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2),
  outExpo: (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x)),
  inExpo: (x) => (x <= 0 ? 0 : 2 ** (10 * x - 10)),
  inOutExpo: (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 2 ** (20 * x - 10) / 2 : (2 - 2 ** (-20 * x + 10)) / 2),
  outBack: (x) => 1 + (c1 + 1) * (x - 1) ** 3 + c1 * (x - 1) ** 2,
  spring: (x) => (x >= 1 ? 1 : 1 - Math.cos(x * Math.PI * 4.5) * Math.exp(-x * 6)),
  hold: (x) => (x >= 1 ? 1 : 0),
};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;

/** Value of a track at local time t. Each key's ease shapes the move that arrives at it. */
export function track(v: Track | undefined, t: number, def: number): number {
  if (v == null) return def;
  if (typeof v === 'number') return v;
  if (!v.length) return def;
  if (t <= v[0][0]) return v[0][1];
  for (let i = 1; i < v.length; i++) {
    const [t1, v1, e] = v[i];
    if (t <= t1) {
      const [t0, v0] = v[i - 1];
      const x = t1 === t0 ? 1 : (t - t0) / (t1 - t0);
      return lerp(v0, v1, (EASE[e ?? 'inOut'] ?? EASE.inOut)(x));
    }
  }
  return v[v.length - 1][1];
}

// ---------------------------------------------------------------- small helpers
const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);
const isVideo = (src: string) => /\.(mp4|mov|webm|m4v)$/i.test(src);
function div(cls: string, parent: HTMLElement, html = ''): HTMLDivElement {
  const d = document.createElement('div');
  d.className = cls;
  d.innerHTML = html;
  parent.append(d);
  return d;
}
/** Deterministic random numbers, so a field looks the same on every frame and every render. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------------------------------------------------------------- live state
interface Unit { node: HTMLElement; i: number }
interface FieldCard { node: HTMLDivElement; x: number; y: number; z: number; rx: number; ry: number; rz: number; ph: number; media: Element | null; start: number }
interface LiveLayer {
  L: SceneLayer;
  node: HTMLDivElement;
  inner: HTMLDivElement;
  units?: Unit[];
  num?: HTMLElement;
  media?: Element | null;
  kids?: LiveLayer[];
  cards?: FieldCard[];
}
export interface LiveScene {
  persp: HTMLDivElement;
  world: HTMLDivElement;
  layers: LiveLayer[];
  /** layers with fixed: true — above the 3D world, not moved by the camera */
  hud: LiveLayer[];
}

// ---------------------------------------------------------------- build
function mediaInto(parent: HTMLElement, src: string, fit = 'cover') {
  parent.innerHTML = isVideo(src)
    ? `<video src="${esc(src)}" muted playsinline preload="auto" style="object-fit:${fit}"></video>`
    : `<img src="${esc(src)}" style="object-fit:${fit}">`;
  return parent.firstElementChild;
}

/** "Wallpapers for your *mood*." → words (and chars) wrapped for per-unit animation. */
function buildText(L: SceneLayer, box: HTMLElement): Unit[] {
  const split = L.split ?? 'word';
  const units: Unit[] = [];
  let i = 0;
  for (const line of String(L.text ?? '').split('\n')) {
    const ln = div('ln', box);
    // "*Off*screen" stays one word; a space is kept only where the text has one
    for (const [, part, gap] of line.matchAll(/(\*[^*]+\*|[^\s*]+)(\s*)/g)) {
      const accent = part.startsWith('*');
      const word = part.replace(/^\*|\*$/g, '');
      const w = div(`w${accent ? ' acc' : ''}`, ln);
      if (split === 'char') {
        for (const ch of word) {
          const u = document.createElement('span');
          u.className = 'u';
          u.textContent = ch;
          w.append(u);
          units.push({ node: u, i: i++ });
        }
      } else {
        const u = document.createElement('span');
        u.className = 'u';
        u.textContent = word;
        w.append(u);
        units.push({ node: u, i: i++ });
      }
      if (gap) ln.append(' ');
    }
  }
  if (split === 'line') {
    // animate whole lines: one unit per line
    units.length = 0;
    box.querySelectorAll<HTMLElement>('.ln').forEach((ln, k) => units.push({ node: ln, i: k }));
  }
  return units;
}

function buildLayer(L: SceneLayer, parent: HTMLElement): LiveLayer {
  const node = div(`lyr ${L.type} ${L.cls ?? ''}`, parent);
  const inner = div('in', node);
  const live: LiveLayer = { L, node, inner };
  if (L.w != null) inner.style.width = `${L.w}px`;
  if (L.h != null) inner.style.height = `${L.h}px`;
  if (L.radius != null) inner.style.setProperty('--r', `${L.radius}px`);
  if (L.color) inner.style.setProperty('--c', L.color);
  if (L.style) inner.style.cssText += ';' + L.style;
  if (L.shadow) node.classList.add('shadow');
  switch (L.type) {
    case 'media': {
      const frame = L.frame ?? 'none';
      inner.classList.add(`frame-${frame}`);
      if (frame === 'browser') {
        div('bar', inner, `<i></i><i></i><i></i><span>${esc(L.url ?? '')}</span>`);
      }
      const screen = div('screen', inner);
      if (frame === 'phone') div('island', inner);
      live.media = mediaInto(screen, L.src ?? '', L.fit ?? 'cover');
      if (L.focus) (live.media as HTMLElement).style.objectPosition = L.focus;
      break;
    }
    case 'text': {
      inner.style.fontSize = `${L.size ?? 120}px`;
      if (L.weight) inner.style.fontWeight = String(L.weight);
      if (L.font === 'serif') inner.classList.add('serif');
      if (L.tracking != null) inner.style.letterSpacing = `${L.tracking}em`;
      if (L.leading != null) inner.style.lineHeight = String(L.leading);
      if (L.align) inner.style.textAlign = L.align;
      if (['rise', 'fall', 'flip'].includes(L.anim ?? 'rise')) inner.classList.add('masked');
      if (L.count) {
        live.num = div('ln', inner);
        live.units = [{ node: live.num, i: 0 }];
      } else {
        live.units = buildText(L, inner);
      }
      break;
    }
    case 'box':
      break;
    case 'html':
      inner.innerHTML = L.html ?? '';
      break;
    case 'group':
      node.classList.add('p3d');
      inner.classList.add('p3d');
      live.kids = (L.layers ?? []).map((k) => buildLayer(k, inner));
      break;
    case 'field': {
      node.classList.add('p3d');
      inner.classList.add('p3d');
      const r = rng(L.seed ?? 7);
      const [aw, ah, ad] = L.area ?? [3200, 1800, 3000];
      const items = L.items ?? [];
      const n = L.cards ?? items.length;
      const [cw, ch] = [L.w ?? 220, L.h ?? 390];
      live.cards = [];
      for (let k = 0; k < n; k++) {
        const it = items[k % Math.max(1, items.length)];
        const src = typeof it === 'string' ? it : it?.src ?? '';
        const wide = typeof it === 'object' && it?.wide;
        const card = div('card', inner);
        card.style.width = `${wide ? ch * 1.1 : cw}px`;
        card.style.height = `${wide ? ch * 1.1 * 0.5625 : ch}px`;
        const m = mediaInto(card, src);
        // spread evenly in a jittered grid in x/y, random in z, so cards rarely overlap
        const cols = Math.ceil(Math.sqrt(n * (aw / ah)));
        const rows = Math.ceil(n / cols);
        const gx = (k % cols + 0.5 + (r() - 0.5) * 0.8) / cols;
        const gy = (Math.floor(k / cols) + 0.5 + (r() - 0.5) * 0.8) / rows;
        const jit = L.tilt ?? 14;
        live.cards.push({
          node: card, media: m, start: r() * 3,
          x: (gx - 0.5) * aw, y: (gy - 0.5) * ah, z: -r() * ad,
          rx: (r() - 0.5) * jit, ry: (r() - 0.5) * jit * 1.6, rz: (r() - 0.5) * jit * 0.6, ph: r() * Math.PI * 2,
        });
      }
      break;
    }
  }
  return live;
}

export function buildScene(s: SceneShot, d: HTMLDivElement): LiveScene {
  d.classList.add('scene');
  if (s.bg) d.style.background = s.bg;
  const persp = div('persp', d);
  const world = div('world p3d', persp);
  const hudEl = div('hud', d);
  const hudWorld = div('world p3d', hudEl);
  return {
    persp, world,
    layers: s.layers.filter((L) => !L.fixed).map((L) => buildLayer(L, world)),
    hud: s.layers.filter((L) => L.fixed).map((L) => buildLayer(L, hudWorld)),
  };
}

// ---------------------------------------------------------------- animate
function unitStyle(anim: string, x: number, out: boolean, i: number, n: number): [string, number, string] {
  // returns [transform, opacity, filter] for one unit at progress x (1 = fully in place)
  const k = 1 - x;
  const sgn = out ? -1 : 1;
  switch (anim) {
    case 'rise': return [`translateY(${sgn * k * 115}%)`, 1, ''];
    case 'fall': return [`translateY(${-sgn * k * 115}%)`, 1, ''];
    case 'flip': return [`rotateX(${sgn * k * -95}deg)`, clamp01(x * 1.5), ''];
    case 'blur': return [`scale(${lerp(out ? 0.92 : 1.18, 1, x)})`, x, `blur(${k * 24}px)`];
    case 'scale': return [`scale(${lerp(out ? 1.4 : 0, 1, x)})`, clamp01(x * 2), ''];
    case 'track': return [`translateX(${(i - (n - 1) / 2) * k * 0.6}em)`, x, `blur(${k * 10}px)`];
    case 'slide': return [`translateX(${sgn * k * 0.8}em)`, x, ''];
    case 'type': return ['', x > 0 ? 1 : 0, ''];
    default: return ['', x, ''];
  }
}

function fmt(v: number, c: NonNullable<SceneLayer['count']>) {
  const d = c.decimals ?? 0;
  const s = v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  return `${c.prefix ?? ''}${s}${c.suffix ?? ''}`;
}

function animLayer(lv: LiveLayer, t: number, camZ: number, videos: [HTMLVideoElement, number][], po = 1, pb = 0) {
  const L = lv.L;
  const on = !L.on || (t >= L.on[0] && t < L.on[1]);
  lv.node.style.display = on ? '' : 'none';
  if (!on) return;
  const x = track(L.x, t, 0), y = track(L.y, t, 0), z = track(L.z, t, 0);
  const rx = track(L.rx, t, 0), ry = track(L.ry, t, 0), rz = track(L.rz, t, 0);
  const s = track(L.s, t, 1), sx = track(L.sx, t, 1), sy = track(L.sy, t, 1);
  lv.node.style.transform =
    `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale3d(${s * sx}, ${s * sy}, 1)`;
  // opacity or a filter on a 3D container flattens it, so groups and fields hand theirs down
  const o = track(L.o, t, 1) * po;
  const blur = track(L.blur, t, 0) + pb;
  const flat = !lv.kids && !lv.cards;
  if (flat) {
    lv.inner.style.opacity = String(o);
    lv.inner.style.filter = blur > 0.05 ? `blur(${blur}px)` : '';
  }
  // clip: a reveal from 0 (hidden) to 1 (whole), from one edge
  if (L.clip != null) {
    const c = clamp01(track(L.clip, t, 1));
    const h = (1 - c) * 100;
    const r = L.radius != null ? ` round ${L.radius}px` : '';
    const dir = L.clipFrom ?? 'left';
    lv.inner.style.clipPath =
      dir === 'left' ? `inset(0 ${h}% 0 0${r})` : dir === 'right' ? `inset(0 0 0 ${h}%${r})`
        : dir === 'top' ? `inset(0 0 ${h}% 0${r})` : dir === 'bottom' ? `inset(${h}% 0 0 0${r})`
          : `inset(${h / 2}% ${h / 2}% ${h / 2}% ${h / 2}%${r})`;
  }
  lv.inner.style.setProperty('--p', String(t));
  if (L.type === 'media' && lv.media && lv.media.tagName === 'VIDEO') {
    videos.push([lv.media as HTMLVideoElement, (L.start ?? 0) + Math.max(0, t - (L.on?.[0] ?? 0)) * (L.rate ?? 1)]);
  }
  if (L.type === 'text' && lv.units) {
    const anim = L.anim ?? 'rise';
    const at = L.at ?? 0;
    const per = L.dur ?? 0.7;
    const n = lv.units.length;
    const stag = L.stagger ?? (L.split === 'char' ? 0.03 : 0.08);
    const e = EASE[L.ease ?? 'outExpo'];
    const outAt = L.outAt;
    const outAnim = L.outAnim ?? anim;
    if (L.count && lv.num) {
      const c = L.count;
      const k = EASE[c.ease ?? 'outExpo'](clamp01((t - at) / (c.dur ?? 1.2)));
      lv.num.textContent = fmt(lerp(c.from ?? 0, c.to, k), c);
    }
    for (const u of lv.units) {
      const t0 = at + u.i * stag;
      let xin = e(clamp01((t - t0) / per));
      let out = false;
      if (outAt != null && t >= outAt + u.i * stag * 0.5) {
        const xo = EASE.inExpo(clamp01((t - outAt - u.i * stag * 0.5) / (per * 0.6)));
        xin = 1 - xo;
        out = true;
      }
      const [tf, op, fl] = unitStyle(out ? outAnim : anim, xin, out, u.i, n);
      u.node.style.transform = tf;
      u.node.style.opacity = String(op);
      u.node.style.filter = fl;
    }
  }
  if (lv.kids) for (const k of lv.kids) animLayer(k, t, camZ + z, videos, o, blur);
  if (lv.cards) {
    const amp = L.float ?? 18;
    const dof = L.dof ?? 0;
    const focus = L.focusZ ?? 0;
    for (const c of lv.cards) {
      const fy = Math.sin(t * 0.9 + c.ph) * amp;
      const frz = Math.sin(t * 0.6 + c.ph) * 2.5;
      c.node.style.transform =
        `translate3d(${c.x}px, ${c.y + fy}px, ${c.z}px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) rotateZ(${c.rz + frz}deg)`;
      // depth of field: blur grows with distance from the focal plane (world z after the camera dolly)
      const b = blur + (dof ? Math.min(L.dofMax ?? 14, (Math.abs(c.z + z + camZ - focus) / 1000) * dof) : 0);
      c.node.style.filter = b > 0.3 ? `blur(${b.toFixed(1)}px)` : '';
      c.node.style.opacity = o < 1 ? String(o) : '';
      if (c.media && c.media.tagName === 'VIDEO') videos.push([c.media as HTMLVideoElement, c.start + t]);
    }
  }
}

export function animateScene(s: SceneShot, live: LiveScene, t: number, videos: [HTMLVideoElement, number][]) {
  const cam = s.camera ?? {};
  const persp = track(cam.persp, t, 1800);
  const cz = track(cam.z, t, 0);
  live.persp.style.perspective = `${persp}px`;
  live.world.style.transform =
    `translateZ(${cz}px) rotateX(${track(cam.rx, t, 0)}deg) rotateY(${track(cam.ry, t, 0)}deg) ` +
    `rotateZ(${track(cam.rz, t, 0)}deg) translate3d(${-track(cam.x, t, 0)}px, ${-track(cam.y, t, 0)}px, 0)`;
  // a handheld feel: tiny deterministic wobble, scaled by camera.shake
  const sh = track(cam.shake, t, 0);
  if (sh) {
    live.persp.style.transform =
      `translate(${Math.sin(t * 13.1) * sh + Math.sin(t * 29.7) * sh * 0.4}px, ${Math.cos(t * 11.3) * sh + Math.sin(t * 23.9) * sh * 0.4}px)`;
  }
  for (const lv of live.layers) animLayer(lv, t, cz, videos);
  for (const lv of live.hud) animLayer(lv, t, 0, videos);
}
