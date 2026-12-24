# LUMEN · 时钟仪表

一个**单文件、离线可用、纯 Canvas 绘制**的时钟仪表盘。960×640 原生画板，四场景手动切换（默认不自动轮播），深/浅双主题，等宽大数字逐位滚动。

打开 `index.html` 就是一个走得准的钟：不需要服务器、不需要联网、不需要构建（字体内嵌在文件里，约 700 KB）。

| 深色 | 浅色 |
| --- | --- |
| ![深色时钟](shots/01-local-dark.png) | ![浅色时钟](shots/05-local-light.png) |

---

## 亮点

- **时间是真的**：默认读 `new Date()`，与系统时间逐秒同步；`visibilitychange` / `focus` / 500ms 兜底会补帧，切回窗口不会停在旧秒上。
- **逐位滚动**：只有真正变化的那一位数字滑动换字，其余位原地不动（不是整块上下重排）。
- **导演 + 双缓冲擦除**：四场景共用一套绘制代码，转场用抛物线把「下为新、上为旧」擦出来，边缘描背景色 9px + 信号橙 2.2px。
- **双主题**：同一套绘制逻辑只换调色板，浅色不是另做一套。
- **控制面板按需唤出**：默认藏起，动鼠标或按键才淡入，2.6 秒无操作自动收起，随画板等比缩放，不会压住读数。
- **960×640 原生画板 + 2× 渲染**：逻辑坐标固定，画布 1920×1280 后缩放，线条更锐。

## 快速开始

三种用法，任选：

1. **双击** `index.html`（Chrome / Edge / Firefox 均可，`file://` 下字体已内嵌，无跨域问题）。
2. **托管当网页**：把 `index.html` 丢到 GitHub Pages / Cloudflare Pages / Netlify，得到一个可分发的链接。
3. **当常驻台钟**：Chrome 快捷方式加参数
   ```
   chrome.exe --kiosk --app="file:///路径/index.html"
   ```
   全屏无地址栏，适合旧笔记本或副屏。

## 键位

| 操作 | 说明 |
| --- | --- |
| 移动鼠标 / 点一下 / `H` | 唤出右下角控制面板（`H` 是常显常隐，`Esc` 收起） |
| `N` 或面板「场景」 | 下一个场景（带擦除转场） |
| `1` `2` `3` `4` | 直接跳 时钟 / 世界时 / 计时 / 日期 |
| `L` 或面板「浅色模式」 | 深色 ⇄ 浅色 |
| 空格 | 暂停 / 继续动画与自动推进（时钟照走） |
| `F` | 丢掉地址里的 `now` / `freeze` 参数，回到实时 |

## URL 参数（可组合）

| 参数 | 作用 |
| --- | --- |
| `?theme=light` | 以浅色启动 |
| `?scene=local\|utc\|session\|date` | 从指定场景开始 |
| `?now=21:47:09` | 把时钟钉在某一刻（支持小数秒 `.6`），便于截图对齐 |
| `?t=3.2&freeze` | 冻结动画在第 3.2 秒（不带 `t` 时默认 3 秒） |
| `?auto=1` | 开启自动轮播（默认关，场景靠手动切换） |
| `?scenes=local,utc,session,date` | 自定义场景与顺序 |
| `?live` | 强制跟系统时间走（地址里带着 `now` / `freeze` 也照样实时） |
| `?noui` | 连控制面板一起藏掉（截图用） |

时间到底是不是实的，看大时刻下面那行：`TZ +08:00 ● LIVE` 是实时，`● PINNED` 说明被 `?now` 钉住，`● FROZEN` 是 `?freeze` 定格的演示帧。

## 四个场景

| # | 场景 | 内容 |
| --- | --- | --- |
| 1 | 时钟 `local` | `CLOCK / LOCAL`、表头 `TIME` 精确到秒、大时刻 `HH:MM`、12 点盘面、`SWEEP` 60 格秒尺、页脚 UTC / DATE / WEEK / SEC |
| 2 | 世界时 `utc` | 同一段代码换 `zone`：标题 `CLOCK / WORLD`、`TZ +00:00`，读数下方直接标出「本机 hh:mm 慢 8 H」，页脚首格变 LOCAL |
| 3 | 计时 `session` | `CHRONO`、自页面打开起计时、外圈 60 秒表盘 + 秒扫弧、`TO HOUR` 与整点进度条 |
| 4 | 日期 `date` | 月份大字逐字母浮现、条纹半轮太阳当「日晷」、地平线刻度、`THU 24 · 2026` |

世界时页刻意保留：它显示 UTC，与本地时间差 8 小时是**正确行为**，页面会自己标注差多少，不必怀疑钟坏了。

## 目录

```
index.html      成品：字体 base64 内嵌，双击即用（约 700 KB）
src.html        可读源码，字体位置是 __B400__ 等占位符
build.mjs       把 fonts/ 里的字体塞进占位符 → 生成 index.html
shots/          四场景 × 双主题 对照截图
fonts/          Barlow / Barlow Condensed / Manrope / Inter + OFL 许可证
smoke.mjs       冒烟测试（headless Chrome + CDP）
stills.mjs      批量静帧（四场景 × 双主题 → shots/）
shots.mjs       按 URL 参数截单帧
trans.mjs       转场中间帧
probe.mjs       字体度量探针
rolltest.mjs    逐位滚动验证（连拍末位区域）
```

## 构建与开发

只需要 Node（无第三方依赖）：

```bash
node build.mjs                                   # 重建 index.html
node shots.mjs "scene=local&t=6&freeze" out.png   # 截一帧
node stills.mjs                                  # 重出 shots/ 八张
node smoke.mjs                                   # 冒烟测试，末行应为 SMOKE OK
```

开发脚本通过 CDP 驱动本机 Chrome，默认路径 `C:\Program Files\Google\Chrome\Application\chrome.exe`，其他系统改脚本里的常量即可。

## 设计来源与边界

排版与动效的取法参考了 [MERIDIAN 1.5「HORIZON」](https://github.com/NoctiluxM5/MERIDIAN)（《星际公民》副屏仪表，Apache-2.0）的视觉语言。但：

- **没有复制它的源码**，本项目全部重写；
- **没有使用它的名称、双峰标志与品牌素材**（见其 `TRADEMARK.md`），标识为自绘的「地平线 + 日出」；
- 版本代号也没有沿用，本项目叫 **LUMEN**。

语义也从飞行仪表换成了时钟：大速度位 → 大时刻，罗盘 → 钟面，加力条 → 60 格秒尺，PROX 灯带 → 1Hz 心跳带。

## 已知限制（欢迎 PR）

- 没有 `navigator.wakeLock`：当台钟时系统仍会熄屏（`file://` 下该 API 也不可用，需要 https）。
- 没有 `localStorage`：主题、场景、暂停状态不会记住，刷新回默认。
- 只有 12/24 小时制固定为 24 小时、时区只有「本机 + UTC」两条，没有选择器。
- 画板固定 960×640 横版，竖屏手机会整体缩小，没有专门的竖排布局。
- 计时页 `TO HOUR` 是按当前小时算的进度，不是可设定的倒计时，也没有闹铃。

## 发布到 GitHub Pages

1. 仓库 → **Settings → Pages**；
2. **Source** 选 `Deploy from a branch`，分支 `main`、目录 `/ (root)`，保存；
3. 一分钟后访问 `https://<你的用户名>.github.io/lumen-clock/`。

不需要构建步骤——`index.html` 已经在仓库里，字体也内嵌了。

## 许可

- 代码：**MIT**，见 [LICENSE](LICENSE)。
- 字体：Barlow / Barlow Condensed（SIL OFL 1.1）、Manrope（SIL OFL 1.1）、Inter（SIL OFL 1.1），可随项目分发，许可证原文在 `fonts/` 目录内。

---

## English

**LUMEN** is a single-file, offline, canvas-drawn clock instrument panel: fixed 960×640 layout rendered at 2×, four scenes (local time / UTC / session timer / date), dark & light themes, and digit-by-digit rolling readouts. Open `index.html` — no server, no network, fonts embedded.

Scenes switch manually only by default (`?auto=1` enables auto-rotation). Controls: `N` next scene, `1`–`4` jump, `L` theme, `Space` pause, `H` toggle control panel, `F` back to live time. URL params: `?theme=light`, `?scene=`, `?now=`, `?t=&freeze`, `?auto=1`, `?live`, `?noui`.

Code is MIT. Fonts are SIL OFL 1.1. Visual language is inspired by MERIDIAN (Apache-2.0); no source code, name, logo, or brand assets were copied.
