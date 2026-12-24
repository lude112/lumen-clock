// 一次出四场景 × 双主题 8 张对照图，写进 shots/
// 用法：node stills.mjs        （字体已内嵌，先 node build.mjs）
import { withChrome } from './shots.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const scenes = [['local', '时钟'], ['utc', '世界时'], ['session', '计时'], ['date', '日期']];

fs.mkdirSync(path.join(dir, 'shots'), { recursive: true });

await withChrome(async api => {
  let i = 0;
  for (const theme of ['dark', 'light']) {
    for (const [scene] of scenes) {
      i++;
      const name = `${String(i).padStart(2, '0')}-${scene}-${theme}.png`;
      /* t=5：入场动画播完；noui：连控制面板一起藏掉，留干净画面 */
      await api.open(`scene=${scene}&t=5&freeze&noui&now=21:47:09.6&theme=${theme}`);
      await api.shot(path.join(dir, 'shots', name));
      console.log('saved', name);
    }
  }
  if (api.errors.length) console.error('页面报错:', api.errors);
});
