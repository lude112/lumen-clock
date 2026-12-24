// 冒烟测试（Chrome DevTools Protocol）
// 覆盖：加载无报错 / 2× 背板 / 动画在跑 / 四场景齐备 / 曲线擦除转场 / 键位与按钮 / URL 参数 / 冻结可复现
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9333 + Math.floor(Math.random() * 400);
const proc = spawn(chrome, [
  '--headless=new', `--remote-debugging-port=${port}`, '--disable-gpu', '--no-first-run',
  '--user-data-dir=' + path.join(dir, '.chrome-profile'),
  '--window-size=960,640', 'about:blank'
], { stdio: 'ignore' });

let target;
for (let i = 0; i < 40 && !target; i++) {
  await sleep(250);
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    target = list.find(t => t.type === 'page');
  } catch {}
}
if (!target) { proc.kill(); throw Error('no CDP target'); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map(); let errors = [];
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
};
const send = (method, params = {}) => new Promise(res => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const evalJS = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 960, height: 640, deviceScaleFactor: 1, mobile: false });

const base = 'file:///' + path.join(dir, 'index.html').replace(/\\/g, '/');
async function open(qs = '', wait = 1400) {
  errors = [];
  await send('Page.navigate', { url: base + qs });
  await sleep(wait);
}
const label = () => evalJS(`document.getElementById('next').textContent`);
const theme = () => evalJS('document.documentElement.dataset.theme');
const bg = () => evalJS(`(()=>{const c=document.getElementById('c').getContext('2d');return Array.from(c.getImageData(4,300,1,1).data).join(',')})()`);
const sig = `(()=>{const c=document.getElementById('c');const d=c.getContext('2d').getImageData(0,0,1920,1280).data;let h=0;for(let i=0;i<d.length;i+=311)h=(h*31+d[i])>>>0;return h})()`;
async function key(k, code, vk) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}

const out = { steps: [] };
const note = (k, v) => { out.steps.push(`${k}: ${JSON.stringify(v)}`); return v; };

/* 1. 默认加载 */
await open('');
out.canvas = await evalJS(`(()=>{const c=document.getElementById('c');return c.width+'x'+c.height})()`);
out.theme0 = await note('theme0', await theme());
out.bg0 = await bg();
out.label0 = await note('label0', await label());
const h1 = await evalJS(sig); await sleep(700); const h2 = await evalJS(sig);
out.framesAdvance = note('framesAdvance', h1 !== h2);
out.errorsLoad = errors.slice();

/* 2. 依次点“场景”按钮，轮播里的四个场景标题应各不相同 */
const titles = [];
for (let i = 0; i < 4; i++) { await evalJS(`document.getElementById('next').click()`); await sleep(1500); titles.push(await label()); }
out.titles = titles;
out.rotation = note('rotation', new Set(titles).size === 4);

/* 3. 截转场中间帧：连续两次取样，画面应不同（曲线在扫） */
const mid1 = await evalJS(sig); await sleep(380); const mid2 = await evalJS(sig);
out.transitionAnimates = note('transitionAnimates', mid1 !== mid2);

/* 4. 键位：L 切主题，空格暂停 */
await key('l', 'KeyL', 76); await sleep(250);
out.themeKey = note('themeKey', await theme());
out.bg1 = await bg();
out.contrast = note('contrast', out.bg0 !== out.bg1);
await key('l', 'KeyL', 76); await sleep(200);
out.themeBack = note('themeBack', await theme());

/* 5. URL 参数：浅色启动 + 冻结复现 */
await open('?theme=light&scene=date&t=3.2&freeze', 1200);
out.themeUrl = note('themeUrl', await theme());
out.freezeLabel = await label();
const f1 = await evalJS(sig); await sleep(500); const f2 = await evalJS(sig);
out.freezeStable = note('freezeStable', f1 === f2);
out.errorsFreeze = errors.slice();

/* 6. 强制场景直达 */
for (const s of ['local', 'utc', 'session', 'date']) {
  await open(`?scene=${s}&t=1.5&freeze`, 900);
  out['scene_' + s] = await label();
}

console.log(JSON.stringify(out, null, 2));
ws.close(); proc.kill();

const ok =
  out.canvas === '1920x1280' &&
  out.theme0 === 'dark' && out.themeKey === 'light' && out.themeBack === 'dark' && out.themeUrl === 'light' &&
  out.contrast && out.framesAdvance && out.transitionAnimates && out.freezeStable &&
  out.rotation &&
  out.titles.every(t => /场景 \d\/4/.test(t)) &&
  Object.values(out).filter(v => Array.isArray(v) && v.length && typeof v[0] === 'string' && v[0].includes('Error')).length === 0 &&
  out.errorsLoad.length === 0 && out.errorsFreeze.length === 0;
console.log(ok ? 'SMOKE OK' : 'SMOKE FAIL');
process.exit(ok ? 0 : 1);
