// 用 Chrome CDP 批量出图：给定 URL 查询串，截 960×640 的 PNG
// 用法：node shots.mjs "scene=flight&t=1" out/flight.png
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9334 + Math.floor(Math.random() * 200);

export async function withChrome(fn) {
  const proc = spawn(chrome, [
    '--headless=new', `--remote-debugging-port=${port}`, '--disable-gpu', '--no-first-run',
    '--hide-scrollbars', '--force-device-scale-factor=1',
    '--user-data-dir=' + path.join(dir, '.chrome-profile'),
    '--window-size=960,640', 'about:blank'
  ], { stdio: 'ignore' });

  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      target = list.find(t => t.type === 'page');
    } catch {}
  }
  if (!target) { proc.kill(); throw Error('no CDP target'); }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map(); const errors = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown')
      errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
      errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
  };
  const send = (method, params = {}) => new Promise(res => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 960, height: 640, deviceScaleFactor: 1, mobile: false });

  const api = {
    send,
    errors,
    async open(query) {
      const url = 'file:///' + path.join(dir, 'index.html').replace(/\\/g, '/') + (query ? '?' + query : '');
      await send('Page.navigate', { url });
      await sleep(1500);
    },
    async shot(file) {
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(r.result.data, 'base64'));
      return file;
    },
    async evalJS(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
      return r.result?.result?.value;
    }
  };

  try { return await fn(api); }
  finally { ws.close(); proc.kill(); }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const query = process.argv[2] || '';
  const out = process.argv[3] || 'shot.png';
  await withChrome(async api => {
    await api.open(query);
    await api.shot(path.resolve(dir, out));
    if (api.errors.length) console.error('页面报错:', api.errors);
    console.log('saved', out);
  });
}
