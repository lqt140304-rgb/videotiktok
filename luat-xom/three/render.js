// Dựng tập 1: node render.js [workers] [fps] [from] [to]  → out/frames/f00001.jpg …
const { chromium } = require('playwright');
const W = +process.argv[2] || 4, FPS = +process.argv[3] || 15, DUR = 90;
const from = +process.argv[4] || 0, to = +process.argv[5] || FPS * DUR;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let next = from;
  const run = async (id) => {
    const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 1 });
    await p.goto('http://localhost:8080/episode.html');
    await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
    while (true) {
      const i = next++; if (i >= to) break;
      const f = `out/frames/f${String(i + 1).padStart(5, '0')}.jpg`; if (require('fs').existsSync(f) && require('fs').statSync(f).size > 5000) continue;
      await p.evaluate((t) => window.__seek(t), i / FPS);
      await p.screenshot({ path: `out/frames/f${String(i + 1).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
      if (i % 50 === 0) console.log(new Date().toISOString().slice(11, 19), 'frame', i);
    }
  };
  await Promise.all(Array.from({ length: W }, (_, i) => run(i)));
  await b.close();
})();
