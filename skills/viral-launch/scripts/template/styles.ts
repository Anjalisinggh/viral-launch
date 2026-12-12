// The look of every shot kind. Brand values arrive as CSS variables (set in timeline.ts).
export const STYLES = `
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #000; overflow: hidden; }
#stage {
  position: relative; overflow: hidden;
  width: var(--w); height: var(--h);
  background: var(--bg);
  font-family: var(--font), system-ui, sans-serif;
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
}
#cam { position: absolute; inset: 0; transform-origin: 50% 50%; }
.shot {
  position: absolute; inset: 0; display: none;
  align-items: center; justify-content: center;
  background: var(--bg); color: var(--ink);
  will-change: transform, opacity, clip-path;
}
.shot.dark { background: var(--dark); color: var(--on-dark); }
.shot.image { background-size: cover; background-position: center; }
.shot em {
  font-family: var(--accent-font), Georgia, serif;
  font-style: italic; font-weight: 400;
  color: var(--accent);
  letter-spacing: -0.01em;
}

/* ---------------- card: 1–5 words, centred, lots of space */
.card .lines { text-align: center; padding: 0 8%; }
.card .line {
  display: block; font-weight: 500; letter-spacing: -0.035em; line-height: 1.02;
  font-size: calc(var(--u) * 9.5);
}
.card.big .line { font-size: calc(var(--u) * 13); }
.card.huge .line { font-size: calc(var(--u) * 19); font-weight: 700; }
.card.small .line { font-size: calc(var(--u) * 6); }
.card .word { display: inline-block; white-space: pre; }
.card .step { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }

/* ---------------- chat: a story told in message bubbles */
.chat .thread {
  width: min(86%, calc(var(--u) * 96)); display: flex; flex-direction: column; gap: calc(var(--u) * 1.8);
  transform-origin: 50% 80%;
}
.chat .head {
  display: flex; align-items: center; gap: calc(var(--u) * 1.4); justify-content: center;
  font-weight: 600; font-size: calc(var(--u) * 3.8); opacity: .8; margin-bottom: calc(var(--u) * 2);
}
.chat .av {
  width: calc(var(--u) * 7); height: calc(var(--u) * 7); border-radius: 50%;
  background: var(--accent); color: #fff; display: grid; place-items: center;
}
.chat .msg {
  max-width: 80%; padding: calc(var(--u) * 2) calc(var(--u) * 3.2);
  border-radius: calc(var(--u) * 4.4); font-size: calc(var(--u) * 5.6); line-height: 1.2;
  font-weight: 500; transform-origin: 0 100%;
}
.chat .them { align-self: flex-start; background: var(--bubble); color: var(--ink); }
.chat.dark .them { background: #2a2a2e; color: #fff; }
.chat .me { align-self: flex-end; background: var(--accent); color: #fff; transform-origin: 100% 100%; }
.chat .msg em { color: inherit; font-size: 1.08em; }
.chat .msg b { position: relative; }
.chat .msg b u {
  position: absolute; left: 0; right: 0; bottom: -0.1em; height: 0.12em; background: currentColor;
  transform-origin: 0 50%; transform: scaleX(var(--ul, 0)); border-radius: 1em;
}
.chat .dots { display: flex; gap: .3em; padding: .35em .1em; }
.chat .dots i { width: .45em; height: .45em; border-radius: 50%; background: currentColor; opacity: .5; }

/* ---------------- media: a screenshot or screen recording, full frame or in a window */
.media .frame { position: relative; overflow: hidden; width: 100%; height: 100%; }
.media.window .frame {
  width: 78%; height: auto; aspect-ratio: var(--ar, 16 / 10);
  border-radius: calc(var(--u) * 1.6);
  box-shadow: 0 calc(var(--u) * 3) calc(var(--u) * 8) rgba(0,0,0,.28), 0 0 0 1px rgba(0,0,0,.08);
}
.media img, .media video { width: 100%; height: 100%; object-fit: cover; display: block; transform-origin: var(--focus, 50% 50%); }
.media.contain img, .media.contain video { object-fit: contain; }
.media .label, .grid .label, .montage .label {
  position: absolute; left: 50%; bottom: 7%; transform: translateX(-50%);
  background: rgba(255,255,255,.92); color: #111; border-radius: 99px;
  padding: calc(var(--u) * .9) calc(var(--u) * 2.2); font-weight: 600; font-size: calc(var(--u) * 3.4);
  white-space: nowrap;
}

/* ---------------- grid: N tiles all moving from frame 0 */
.grid .tiles { display: grid; width: 100%; height: 100%; gap: var(--gap, 0px); padding: var(--gap, 0px); }
.grid .tile { position: relative; overflow: hidden; border-radius: var(--radius, 0px); background: var(--dark); }
.grid .tile img, .grid .tile video { width: 100%; height: 100%; object-fit: cover; display: block; }
.grid .tile .t { position: absolute; inset: 0; display: grid; place-items: center; text-align: center;
  font-weight: 600; font-size: calc(var(--u) * 4); color: #fff; padding: 8%; }

/* ---------------- montage: one tile per beat */
.montage .item { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; }
.montage .item .box { position: relative; width: 70%; height: 74%; border-radius: calc(var(--u) * 2); overflow: hidden; background: var(--dark); }
.montage.full .item .box { width: 100%; height: 100%; border-radius: 0; }
.montage .item img, .montage .item video { width: 100%; height: 100%; object-fit: cover; display: block; }

/* ---------------- logo end card */
.logo .lockup { display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 2); }
.logo img { height: calc(var(--u) * 16); image-rendering: auto; }
.logo .mark { font-weight: 700; letter-spacing: -0.05em; font-size: calc(var(--u) * 11); line-height: 1; }
.logo .sub { font-size: calc(var(--u) * 3.6); opacity: .7; font-weight: 500; }

/* ---------------- captions for voiced cuts */
#caption {
  position: absolute; left: 6%; right: 6%; bottom: 14%; text-align: center; pointer-events: none;
  font-weight: 700; font-size: calc(var(--u) * 5.2); line-height: 1.1; letter-spacing: -0.02em;
  color: #fff; text-shadow: 0 .06em .3em rgba(0,0,0,.45);
}
#caption em { color: var(--accent); font-style: normal; font-family: inherit; }
#caption .w { display: inline-block; white-space: pre; }

/* ---------------- scene: 3D camera + keyframed layers (scene.ts) */
.scene { overflow: hidden; }
.scene .persp { position: absolute; inset: 0; perspective-origin: 50% 50%; }
.p3d { transform-style: preserve-3d; }
.scene .world { position: absolute; left: 50%; top: 50%; width: 0; height: 0; }
.scene .hud { position: absolute; inset: 0; perspective: 1600px; pointer-events: none; }
.scene .lyr { position: absolute; left: 0; top: 0; width: 0; height: 0; display: flex; align-items: center; justify-content: center; }
.scene .lyr > .in { position: absolute; flex: none; transform: translate(-50%, -50%); left: 0; top: 0; border-radius: var(--r, 0); }
.scene .lyr.group > .in, .scene .lyr.field > .in { width: 0; height: 0; transform: none; }
.scene .lyr.shadow > .in { box-shadow: 0 40px 90px -30px rgba(40, 10, 25, .45), 0 18px 36px -18px rgba(40, 10, 25, .35); }
.scene .box > .in { background: var(--c, var(--accent)); }
.scene .text > .in {
  white-space: nowrap; text-align: center; line-height: 1; font-weight: 700;
  letter-spacing: -0.035em; color: var(--c, currentColor);
}
.scene .text > .in.serif { font-family: var(--accent-font), Georgia, serif; font-weight: 400; letter-spacing: -0.01em; }
.scene .text .ln { display: block; }
.scene .text .w { display: inline-block; white-space: pre; }
.scene .text .in.masked .w { overflow: hidden; padding: 0.1em 0.18em 0.2em; margin: -0.1em -0.18em -0.2em; vertical-align: top; }
.scene .text .u { display: inline-block; white-space: pre; transform-origin: 50% 100%; will-change: transform, opacity, filter; }
.scene .text .acc { font-family: var(--accent-font), Georgia, serif; font-style: italic; font-weight: 400; color: var(--accent); letter-spacing: -0.01em; }
.scene .media > .in { overflow: hidden; background: #111; }
.scene .media .screen { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; }
.scene .media img, .scene .media video { width: 100%; height: 100%; display: block; object-fit: cover; }
/* device frames */
.scene .frame-phone { border-radius: var(--r, 64px); padding: 12px; background: #0d0b0c; box-shadow: inset 0 0 0 2px #2c2629; }
.scene .frame-phone .screen { inset: 12px; border-radius: calc(var(--r, 64px) - 12px); }
.scene .frame-phone .island { position: absolute; top: 26px; left: 50%; width: 27%; height: 30px; transform: translateX(-50%); background: #000; border-radius: 20px; }
.scene .frame-browser { border-radius: var(--r, 18px); background: #fff; }
.scene .frame-browser .bar {
  position: absolute; left: 0; right: 0; top: 0; height: 52px; display: flex; align-items: center; gap: 9px; padding: 0 22px;
  background: #f4ecea; border-bottom: 1px solid rgba(0, 0, 0, .06); font-size: 17px; color: #7a6670; z-index: 1;
}
.scene .frame-browser .bar i { width: 13px; height: 13px; border-radius: 50%; background: #e3cfd4; }
.scene .frame-browser .bar span { margin: 0 auto; padding: 6px 60px; background: #fff; border-radius: 9px; letter-spacing: 0; }
.scene .frame-browser .screen { top: 52px; border-radius: 0 0 var(--r, 18px) var(--r, 18px); }
.scene .frame-laptop { border-radius: 22px 22px 0 0; padding: 16px 16px 0; background: #1a1517; overflow: visible; }
.scene .frame-laptop .screen { inset: 16px 16px 0; border-radius: 8px 8px 0 0; }
/* field cards */
.scene .field .card {
  position: absolute; left: 0; top: 0; transform-origin: 50% 50%; margin: 0; border-radius: 14px; overflow: hidden;
  translate: -50% -50%; box-shadow: 0 30px 60px -24px rgba(40, 10, 25, .45); backface-visibility: hidden;
}
.scene .field .card img, .scene .field .card video { width: 100%; height: 100%; object-fit: cover; display: block; }

/* ---------------- film look over the whole frame */
#look { position: absolute; inset: 0; pointer-events: none; z-index: 1000; }
#look .grain { position: absolute; inset: -50%; mix-blend-mode: overlay; }
#look .vig { position: absolute; inset: 0; background: radial-gradient(ellipse at center, transparent 55%, rgba(0, 0, 0, .9) 140%); }

/* pixel art stays sharp when scaled: "pixelated": true on a shot */
.pixelated img, .pixelated video, .pixelated.image { image-rendering: pixelated; }
`;
