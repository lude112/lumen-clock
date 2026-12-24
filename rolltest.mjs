// 抓「秒变化」那一瞬间的连续帧，用来检查是不是只有变的那一位在动
// node rolltest.mjs [间隔ms] [帧数]
import path from 'node:path';
import fs from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { withChrome } from './shots.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const gap = Number(process.argv[2] || 90);
const n = Number(process.argv[3] || 10);

await withChrome(async api => {
  await api.open('scene=session&auto=0&theme=dark');
  await sleep(1200);
  const out = path.join(dir, '_out', 'roll');
  fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < n; i++) {
    const r = await api.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 300, y: 205, width: 400, height: 175, scale: 1 },
    });
    fs.writeFileSync(path.join(out, `f${String(i).padStart(2, '0')}.png`), Buffer.from(r.result.data, 'base64'));
    await sleep(gap);
  }
  if (api.errors.length) console.error('页面报错:', api.errors);
  console.log('frames', n, 'gap', gap, '→', out);
});
