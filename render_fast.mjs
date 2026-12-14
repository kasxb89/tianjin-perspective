// node render_fast.mjs <page.html> out.mp4 [--preview] [--fps=60] [--from=0 --to=24] [--step=2] [--mink=4]
// Same look as render_smooth.mjs (gapless 360-degree motion blur, speed-adaptive, sub-pixel jitter anti-aliasing),
// but every frame's renders are averaged on the GPU inside the page (window.renderMany), so ONE image per output frame
// leaves the browser instead of up to 32. --preview: half resolution, 30 fps, light AA, JPEG frames: minutes, not an hour.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process";
const { chromium } = await import(process.env.PLAYWRIGHT_ENTRY || "playwright");
const [page, out, ...rest] = process.argv.slice(2), dir = path.dirname(path.resolve(page)), PREVIEW = rest.includes("--preview");
const opt = (k, d) => { const a = rest.find((x) => x.startsWith(`--${k}=`)); return a ? +a.split("=")[1] : d; };
const FPS = opt("fps", PREVIEW ? 30 : 60), FROM = opt("from", 0), TO = opt("to", 24), STEP = opt("step", PREVIEW ? 6 : 2), MINK = opt("mink", PREVIEW ? 1 : 4), MAXK = opt("maxk", PREVIEW ? 8 : 16), SHUT = opt("shutter", 1), SCALE = opt("scale", PREVIEW ? .5 : 1);
const AUDIO = rest.find(x=>x.startsWith("--audio="))?.slice(8);
const mastered = AUDIO && ["riverbeat.wav","downbeat.wav","tide.wav"].includes(path.basename(AUDIO));
const JIT = [[-.4375,-.05556],[.0625,.27778],[-.1875,-.38889],[.3125,-.16667],[-.3125,.16667],[.1875,.38889],[-.0625,-.27778],[.4375,.05556]], FF = process.env.FFMPEG || "ffmpeg";
const ctype = (f) => f.endsWith(".html") ? "text/html" : /\.m?js$/.test(f) ? "text/javascript" : f.endsWith(".png") ? "image/png" : f.endsWith(".jpg") ? "image/jpeg" : "application/octet-stream";

const base = fs.realpathSync(dir);
const srv = http.createServer((q, res) => {
  try {
    const f = fs.realpathSync(path.join(dir, decodeURIComponent(q.url.split("?")[0])));
    const ext = path.extname(f);
    if (!f.startsWith(base + path.sep) || ![".html", ".js", ".mjs", ".png"].includes(ext)) {
      res.writeHead(403).end(); return;
    }
    const type = ext === ".html" ? "text/html; charset=utf-8" : ext === ".png" ? "image/png" : "text/javascript";
    res.writeHead(200, {"content-type":type});
    fs.createReadStream(f).on("error",()=>res.destroy()).pipe(res);
  } catch {res.writeHead(404).end();}
});
await new Promise((resolve,reject)=>srv.once("error",reject).listen(0,"127.0.0.1",resolve));
srv.unref();
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: process.platform === "darwin" ? ["--use-angle=metal"] : [] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
let ff;
try {
p.on("pageerror", (e) => { console.error("[page]", e.message); process.exitCode = 1; });
await p.goto(`http://127.0.0.1:${srv.address().port}/${path.basename(page)}?scale=${SCALE}`); await p.waitForFunction(() => window.renderMany && window.READY && window.probe);
const n = Math.round((TO - FROM) * FPS), dt = 1000 / FPS, t0 = FROM * 1000;
const move = async (a, c) => { const [P, Q] = await p.evaluate(([a, c]) => [window.probe(a), window.probe(c)], [a, c]);
  if(P[0]?.[3]!==Q[0]?.[3] || P.length!==Q.length) return 0; /* The dual-scene compositor samples both sides of each edit. */
  let m = 0; P.forEach((u, i) => { const v = Q[i]; if (Math.abs(u[2]) < 1 && Math.abs(v[2]) < 1 && Math.abs(u[0]) < 1400 && Math.abs(v[0]) < 1400) m = Math.max(m, Math.hypot(u[0] - v[0], u[1] - v[1])); }); return m; };
const size = PREVIEW ? "960:540" : "1920:1080";
ff = spawn(FF, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", ...(AUDIO ? ["-ss", String(FROM), "-i", path.resolve(AUDIO)] : []), "-map", "0:v:0", ...(AUDIO ? ["-map", "1:a:0", ...(mastered ? [] : ["-af", "loudnorm=I=-14:TP=-1.2:LRA=9"]), "-c:a", "aac", "-b:a", path.basename(AUDIO)==="tide.wav" ? "320k" : mastered ? "272k" : "192k", "-ar", "48000"] : []), "-vf", `scale=${size}:flags=lanczos:out_color_matrix=bt709:out_range=tv`, "-r", String(FPS),
  "-c:v", "libx264", "-preset", PREVIEW ? "veryfast" : "medium", "-crf", PREVIEW ? "21" : "15", "-pix_fmt", "yuv420p","-color_range","tv","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709", "-movflags", "+faststart", "-t", String(TO-FROM), out], { stdio: ["pipe", "inherit", "inherit"] });
const done = new Promise((r) => ff.on("close", r)); let renders = 0; const T = Date.now();
for (let i = 0; i < n; i++) {
  const mid = t0 + i * dt;
  const a = Math.max(t0, mid - dt * SHUT / 2);
  const c = Math.min(TO * 1000 - .001, mid + dt * SHUT / 2);
  const px = await move(a, c);
  let k = MINK;
  while (k < MAXK && px / k > STEP) k = Math.min(MAXK,k*2);
  const list = [];
  for (let j = 0; j < k; j++) {
    const [jx, jy] = k === 4 ? JIT[[0,5,6,3][j]] : JIT[j % JIT.length];
    list.push(k === 1 ? [mid, 0, 0] : [a + (j + .5) / k * (c - a), jx, jy]);
  }
  const encoded = await p.evaluate(([l,quality])=>{
    window.renderMany(l);
    return document.getElementById("gl").toDataURL('image/jpeg',quality).split(',')[1];
  },[list,PREVIEW?.93:.995]); renders += k;
  const buf = Buffer.from(encoded,'base64'); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  if (i % 60 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - T) / 1000).toFixed(0)}s`); }
ff.stdin.end(); const exitCode = await done;
if (exitCode !== 0) throw new Error(`FFmpeg exited with ${exitCode}`);
console.log("done", out, "renders", renders, "in", ((Date.now() - T) / 60000).toFixed(1), "min");
} finally { if(ff && ff.exitCode===null){ff.stdin.destroy();ff.kill("SIGTERM");} await b.close(); srv.close(); }

