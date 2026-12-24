import { withChrome } from './shots.mjs';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
await withChrome(async api => {
  await api.open('scene=approach&auto=0');
  await api.evalJS(`document.getElementById('next').click()`);
  await sleep(420);
  await api.shot(path.resolve(dir, '_out/w1.png'));
  await sleep(260);
  await api.shot(path.resolve(dir, '_out/w2.png'));
  console.log('errors', api.errors);
});
