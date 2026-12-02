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

/* pixel art stays sharp when scaled: "pixelated": true on a shot */
.pixelated img, .pixelated video, .pixelated.image { image-rendering: pixelated; }
`;
