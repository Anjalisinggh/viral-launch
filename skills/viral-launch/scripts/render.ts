// Renders a video project (a folder with storyboard.json + assets/) to an MP4.
// Serves the template (scripts/template/*.ts, types stripped on the fly) with the project folder
// on top of it, steps renderAt(t) through every frame in headless Chromium and pipes the frames
// into ffmpeg. Needs Node 22.13+ (TypeScript runs natively) and Playwright.
//
//   node --experimental-strip-types render.ts <project>                   → out/frames.mp4 + out/cues.json
//   node --experimental-strip-types render.ts <project> --stills 0,2.5,5  → out/still-<t>.png only
//   node --experimental-strip-types render.ts <project> --serve           → live preview in your browser
//   options: --fps 30  --port 4173  --mblur 3 (sub-frames per frame; overrides storyboard motionBlur)
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire, stripTypeScriptTypes } from 'node:module';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
// window.renderAt, SIZE, DURATION, FPS, CUES and videoReady are declared in template/timeline.ts

const args = process.argv.slice(2);
function flag(name: string): string | true | undefined {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const v = args[i + 1];
  const bare = v === undefined || v.startsWith('--');
  args.splice(i, bare ? 1 : 2);
  return bare ? true : v;
}
const serveOnly = flag('--serve') === true;
const stills = flag('--stills');
const port = Number(flag('--port') ?? 4173);
const fpsFlag = flag('--fps');
const mblurFlag = flag('--mblur');
const project = resolve(args[0] ?? '.');
if (!existsSync(join(project, 'storyboard.json'))) {
  console.error(`no storyboard.json in ${project}`);
  process.exit(1);
}
const template = join(dirname(fileURLToPath(import.meta.url)), 'template');
const out = join(project, 'out');
mkdirSync(out, { recursive: true });

// ------------------------------------------------------------- static server: project over template
const TYPES: Record<string, string> = {
  '.ts': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/mp4',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
};
// the whole page: one module script; timeline.ts builds everything else
const PAGE = '<!doctype html><meta charset="utf-8"><body><script type="module" src="/timeline.ts"></script></body>';

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  if (path === '/') return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(PAGE);
  const rel = path.slice(1);
  if (rel.includes('..')) return res.writeHead(400).end();
  const file = [join(project, rel), join(template, rel)].find((f) => existsSync(f) && statSync(f).isFile());
  if (!file && rel === 'out/vo.json') return res.writeHead(200, { 'Content-Type': 'application/json' }).end('[]');
  if (!file) return res.writeHead(404).end();
  const type = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream';
  if (extname(file) === '.ts') {
    const js = stripTypeScriptTypes(readFileSync(file, 'utf8'));
    return res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(js);
  }
  const size = statSync(file).size;
  // range requests so <video> can seek
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Number(range[2]) : size - 1;
    res.writeHead(206, {
      'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
    });
    return createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise<void>((r) => server.listen(port, '127.0.0.1', r));
const url = `http://127.0.0.1:${port}/`;

if (serveOnly) {
  console.log(`preview: ${url}?play   (one moment: ${url}?t=5)   Ctrl+C to stop`);
} else {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch();
  // read the size first, then open a page at exactly that size
  const probe = await browser.newPage();
  await probe.goto(url);
  await probe.waitForFunction(() => window.videoReady === true, null, { timeout: 60000 });
  const [w, h]: [number, number] = await probe.evaluate(() => window.SIZE);
  const duration: number = await probe.evaluate(() => window.DURATION);
  const fps = Number(fpsFlag ?? (await probe.evaluate(() => window.FPS)));
  // motion blur: render N sub-frames inside the shutter of each frame, average them in ffmpeg
  const mb = Math.max(1, Math.round(Number(mblurFlag ?? (await probe.evaluate(() => window.MBLUR)))));
  const shutter: number = await probe.evaluate(() => window.SHUTTER);
  writeFileSync(join(out, 'cues.json'), JSON.stringify(await probe.evaluate(() => window.CUES)));
  await probe.close();

  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  page.on('pageerror', (e: Error) => console.error('page error:', e.message));
  page.on('console', (m: { type(): string; text(): string }) => m.type() === 'error' && console.error('console:', m.text()));
  await page.goto(url);
  await page.waitForFunction(() => window.videoReady === true, null, { timeout: 60000 });
  const stage = await page.$('#stage');
  const frameAt = (t: number) => page.evaluate((x: number) => window.renderAt(x), t);

  if (typeof stills === 'string') {
    for (const t of stills.split(',').map(Number)) {
      await frameAt(t);
      const file = join(out, `still-${t}.png`);
      await stage.screenshot({ path: file });
      console.log(file);
    }
  } else {
    const file = join(out, 'frames.mp4');
    const blend = mb > 1 ? ['-vf', `tmix=frames=${mb},select='not(mod(n+1,${mb}))',setpts=N/(${fps}*TB)`, '-r', String(fps)] : [];
    const ff = spawn('ffmpeg', [
      '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps * mb), '-c:v', 'png', '-i', '-',
      ...blend,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file,
    ], { stdio: ['pipe', 'inherit', 'inherit'] });
    const frames = Math.round(duration * fps);
    if (mb > 1) console.log(`motion blur: ${mb} sub-frames per frame, shutter ${shutter}`);
    for (let i = 0; i < frames; i++) {
      for (let k = 0; k < mb; k++) {
        await frameAt((i + (mb > 1 ? (shutter * k) / mb : 0)) / fps);
        const png: Buffer = await stage.screenshot({ type: 'png' });
        if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
      }
      if (i % (fps * 5) === 0) console.log(`frame ${i}/${frames}`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log(file);
  }
  await browser.close();
  server.close();
}
