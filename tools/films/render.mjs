// Renders the project films from 1.html ... 5.html into assets/video.
// Usage: npm install (in tools/), then: node films/render.mjs 2      (no number renders all five)
// Needs Google Chrome and ffmpeg. Edit the sample text inside the numbered .html files.
import puppeteer from 'puppeteer-core'; import { spawn } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url'; import fs from 'fs'; import os from 'os'; import path from 'path';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../../assets/video'), FPS = 30, PARTS = 3;
const FILMS = { 1: ['1-knowledge-assistant', 12, 5.9], 2: ['2-executive-agent', 16, 2.9], 3: ['3-knowledge-chatbot', 13, 5.8], 4: ['4-pipeline-monitor', 13, 8.4], 5: ['5-data-quality', 13, 6.9] };
const ff = (args, stdin) => { const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: [stdin ? 'pipe' : 'ignore', 'inherit', 'inherit'] }); return { p, done: new Promise((ok, no) => p.on('close', c => c ? no(new Error('ffmpeg ' + c)) : ok())) }; };
async function part(n, k, file) {
  const N = FILMS[n][1] * FPS, b = await puppeteer.launch({ channel: 'chrome', headless: true, args: ['--allow-file-access-from-files', '--force-color-profile=srgb', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11', '--force_high_performance_gpu'] : [])] });
  const p = await b.newPage(); await p.setViewport({ width: 1600, height: 900 }); await p.goto(pathToFileURL(path.join(here, n + '.html')).href); await p.waitForFunction('window.isReady');
  const e = ff(['-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', '-pix_fmt', 'yuv420p', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709', file], true);
  for (let i = Math.round(N * k / PARTS); i < Math.round(N * (k + 1) / PARTS); i++) { await p.evaluate(t => seek(t), i / FPS); if (!e.p.stdin.write(await p.screenshot({ type: 'jpeg', quality: 96, optimizeForSpeed: true }))) await new Promise(r => e.p.stdin.once('drain', r)); }
  e.p.stdin.end(); await e.done; await b.close();
}
for (const n of process.argv[2] ? [process.argv[2]] : Object.keys(FILMS)) {
  const [name, , poster] = FILMS[n], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'film-')), f = [...Array(PARTS)].map((_, k) => path.join(tmp, k + '.mp4'));
  await Promise.all(f.map((x, k) => part(n, k, x))); const list = path.join(tmp, 'list.txt'); fs.writeFileSync(list, f.map(x => `file '${x.replace(/\\/g, '/')}'`).join('\n'));
  await ff(['-f', 'concat', '-safe', '0', '-i', list, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '90', '-x264-params', 'aq-mode=3:aq-strength=0.9', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(out, name + '.mp4')]).done;
  await ff(['-ss', poster, '-i', path.join(out, name + '.mp4'), '-frames:v', '1', '-vf', 'scale=1280:-2', '-c:v', 'libwebp', '-quality', '78', path.join(out, name + '.webp')]).done;
  fs.rmSync(tmp, { recursive: true }); console.log('rendered', name);
}
