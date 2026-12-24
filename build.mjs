// 把 OFL 字体以 base64 内嵌进单文件 index.html，保证 file:// 双击也能直接用
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
let html = fs.readFileSync(path.join(dir, 'src.html'), 'utf8');
const b64 = name => fs.readFileSync(path.join(dir, 'fonts', name)).toString('base64');
html = html
  .replace('__B400__', b64('Barlow-Regular.ttf'))
  .replace('__B500__', b64('Barlow-Medium.ttf'))
  .replace('__B600__', b64('Barlow-SemiBold.ttf'))
  .replace('__M400__', b64('Manrope_400Regular.ttf'))
  .replace('__C500__', b64('BarlowCondensed-Medium.ttf'));
fs.writeFileSync(path.join(dir, 'index.html'), html);
console.log('built index.html', (html.length / 1024).toFixed(0) + ' KB');
