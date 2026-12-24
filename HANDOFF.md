# 交接单 · LUMEN 时钟仪表

给接手方（人类或 AI 代理）的自包含说明。**当前状态：可用**，四场景 + 双主题 + 曲线擦除转场，`SMOKE OK`。

想看速查版读 `AGENTS.md`；要动版面和数值，读本文第 5 节。

---

## 1. 一分钟跑起来

```powershell
cd F:\工作区\lumen-clock
node build.mjs                                       # src.html + fonts → index.html（约 706 KB）
start index.html                                     # 直接双击也行
node smoke.mjs                                       # 行为断言，末行必须是 SMOKE OK
node shots.mjs "scene=local&t=6&freeze" _out/x.png    # 单帧截图
```

只改 `src.html`；`index.html` 是产物，手改无效。

---

## 2. 文件地图

| 文件 | 作用 |
| --- | --- |
| `src.html` | **唯一源文件**，951 行，内联 CSS/JS；字体位置是 `__B400__` / `__B500__` / `__B600__` / `__M400__` / `__C500__` 占位符 |
| `build.mjs` | 把 `fonts/` 里五个字体 base64 塞进占位符，输出 `index.html` |
| `index.html` | 产物，双击即开、无需服务器/联网 |
| `shots.mjs` | headless Chrome + CDP 按 URL 参数截一帧；也导出 `withChrome(api)` 供其他脚本用 |
| `stills.mjs` | 一次出四场景 × 双主题 8 张，写进 `shots/` |
| `trans.mjs` | 抓转场中间帧 |
| `probe.mjs` | 字体度量探针（advance / ink / ascent） |
| `rolltest.mjs` | 逐位滚动验证：连拍末位区域，配合像素差确认只动一位 |
| `smoke.mjs` | 行为冒烟：无报错、2× 背板、动画在跑、四场景齐、转场在动、键位、URL 参数、冻结可复现 |
| `README.md` | 面向使用者的说明（中英双语） |
| `AGENTS.md` | 面向编码代理的速查与红线 |
| `shots/` | 8 张对照截图（四场景 × 深浅） |
| `fonts/` | Barlow / Barlow Condensed / Manrope / Inter + 三份 OFL 许可证 |

仓库状态：git，分支 `main`，1 个提交，30 个文件 / 2.36 MB。`.gitignore` 排除 `_out/`、`_ref/`、`.chrome-profile/`（冒烟测试生成的 Chrome 临时目录，**含 Cookie，绝不能提交**）。

---

## 3. 架构

单文件 IIFE。全局绘制目标 `G` 在三块画布之间切换：`mctx`（主画布 1920×1280）、`gA`/`gB`（双缓冲）。

- `SCENES`：`{title, dur, draw:(t, now)=>…}`，四个场景
- `ORDER`：`local / utc / session / date`，可由 `?scenes=` 改
- `tick`：rAF 主循环；到 `dur` 自动切下一个，`AUTO` / `FORCED` 可关
- `renderInto`：先把 `P.bg` 填满再画场景
- `wipe(p)`：抛物线擦除，下为新、上为旧，边缘描 `P.bg` 9px + 信号橙 2.2px，`TRANS_MS = 1150`
- `go`：切场景；`?freeze` 时禁用

**场景签名**：`draw(t, now)`，`t` = 该场景入场年龄（秒），`now` = `performance.now()`。

**入场时序**：`withAlpha(soft(t,a,b), fn)` 分组淡入，顺序固定为 页脚 → 秒尺 → 主读数 → 表头，这样擦除扫到哪段，那段刚好成形，中途不新旧叠字。

**时间源优先级**：`?now=HH:MM[:SS[.ms]]` > `?freeze`（钉在 2026-12-24 21:47:09.6）> 真实系统时间；`?live` 强行覆盖前两者；`F` 键去掉参数重载。大时刻下方徽标会写 `● LIVE` / `● PINNED` / `● FROZEN`。

---

## 4. 绘制原语

| 函数 | 说明 |
| --- | --- |
| `type` | 文字。`px` 是字号，`track` 是字距，`weight`/`font` 可选，`maxW` 会等比压缩 |
| `label` | `type` 的 600 字重包装，所有小标签走它 |
| `radial` | 极坐标画线，**0° 朝上、顺时针** |
| `arc` | 画弧，**0° 朝右**（-90° 才朝上）；和 `radial` 混用会错位半圈 |
| `digitFont` → `digitSlots` → `paintChar` → `paintDigits` → `rollDigits` | 等宽数字系统，`cap` 是墨迹高度不是字号 |
| `Meters` / `meter` / `setMeter` | 滚动读数的状态表 |
| `wallClock` / `clockState` | 时间源与派生量（UTC 时、ISO 周、秒的小数） |
| `header` | 表头三段式：标识 + 名称 + 橙上下文 + 右侧回调 |
| `footerSlot` | 页脚一格：标签 + 滚动数字 + 单位 |

**四条已经踩过的坑，别改回去：**

1. **等宽靠 Barlow Regular（400）**的 tabular 数字。换 Medium 整体变粗：大字号“1”竖笔 21px vs 参考 13px。
2. **冒号有两条规则**：`cap ≥ 60` 不用字形，在冒号槽中心画两个圆点（字形偏左，放大后间距会歪）；`cap < 60` 用 `measureText(':')` 的真实宽度，否则后一位数字压到冒号上。
3. **滚动必须逐位**：只有值真变的那一位上下滑，其余原地不动；位数或总宽变化时自动退回整组滚动。用户原话“只变要变的那个”。
4. **不要放会抖的伪指标**：曾有 `DRIFT ms` 真测 `Date` 与 `performance` 之差，结果 0–3 乱跳像坏了，已被删除，表头改 `TIME / hh:mm:ss`、页脚改 `SEC`。任何读数级元素要么稳定、要么按固定节拍走。

**世界时页必须留在轮播里**，且要自证语义：标题 `CLOCK / WORLD`、`TZ +00:00`、读数下标「本机 hh:mm 慢 N H」、页脚首格 `LOCAL`。它比本地慢 8 小时是正确行为——用户曾因此误判“钟坏了”，不要再用“删掉该页”来“修”。

**时间必须一直是真的**（已实现，别改坏）：`tick` 只负责轮播与转场；空格暂停只停轮播；另有 500ms `setInterval` 兜底（`lastDraw > 600ms` 就把 rAF 拉起来）、`visibilitychange` / `focus` 补帧。`?freeze` 不带 `t` 时默认停在第 3 秒（`BASE_T = 3`），否则会截到入场前的空屏。

**控制面板默认隐藏**：`#ui` 由 `mousemove` / `pointerdown` / `H` 唤出，停手 2.6s 淡出，`H` 常显常隐，`Esc` 收起；用 `transform:scale(--k)`（`fitUI()` 里 `--k = stage.clientWidth / 960`）跟随画板等比缩放。批量截图加 `?noui`。

---

## 5. 版面栅格（960×640，2× 背板，S=2）

| 区域 | y | x | 备注 |
| --- | --- | --- | --- |
| 顶部状态带 | 5–28 | 55–930 | `beatBand` 双侧各 10 段 / 计时页 20 段斜块 |
| 表头文字基线 | 69 | 左起 101 | 斜杠 `slashLine` 在 246 / 639 / 702 |
| 表头数值基线 | 78 | 右对齐 906 | `TIME` 右对齐 690（cap 23），斜杠 701，`hh:mm:ss` 右对齐 906（cap 30） |
| 主读数基线 | 307 | 左 35 | cap 150 |
| 副标签（`TZ +08:00`） | 352 | 35 | |
| 秒尺 / 加力条 | 400 | 152–398 | 60 根 2.3px 竖条 |
| 分隔线 | 465 | 50–910 | |
| 页脚标签 / 数值 | 520 / 586 | 50 / 268 / 483 / 690 | 标签 cap 16、数值 cap 48，数值 x = 标签 x − 4 |
| 表盘 | 圆心 (718, 270) | 半径 159 | 与旧罗盘同框，换主题不跳版 |

这些锚点是**像素扫描量出来的**，不是目测：用 `System.Drawing` 逐行/逐列统计亮像素（阈值 `R+G+B > 420`）反推墨迹边界。结论摘要：大字号墨迹宽 333、cap 155 ⇒ `advF = 0.752 × cap`、字距 `-0.052 cap`；页脚数值 cap 48；窄单位（`ms`、`%`）用 Barlow **Condensed**，直体会过宽。

---

## 6. 四场景要点

| 场景 | 关键实现 |
| --- | --- |
| `local`（时钟） | `HH:MM` 24 小时制、四位定宽、右缘落 520；表头右侧 `TIME / hh:mm:ss`；`BEAT` 1Hz 扫动；钟面 60 格 + 时分秒三针 + 秒扫橙弧（r+4）+ 盘内日期窗；页脚 UTC / DATE / WEEK / SEC |
| `utc`（世界时） | 与上页**同一函数**，`cfg.zone = 'utc'`；标题 WORLD、`TZ +00:00`、读数下标「本机 hh:mm 慢 N H」、页脚首格 LOCAL |
| `session`（计时） | `00:05` 自页面加载起算（冻结时取 `?t`）；外圈底环 28% 橙 + 当前秒 4.2px 亮弧 + 弧头点；底部 `TO HOUR` / 百分比 / 进度条 |
| `date`（日期） | 半轮太阳（r 187→149）+ 条纹 + 斜向车道；96 格刻度画在上半圈且在裁剪区外；`crest()` 地平线 + 97 根刻度；`DECEMBER` 逐字母 `typeOn` 浮现；`THU 24 · 2026` |

---

## 7. 已知问题（按优先级，可直接开工）

**P0 · 语义错位（用户看过两种改法后说“不用改了”，保持原样即可；若重启此话题再动）**
`session` 页仍在用飞行页遗留的 `streaks`（130 条径向线）与 `chevrons`（双侧三连箭头），读起来像“在飞”，与“计时”不搭。两条已验证过的替代方案：① 60 格秒环（走过的秒点亮成橙，每 5 秒加长）——最像秒表；② 射线挪到环外、长度随当前秒增长，去掉箭头——保留仪表在运转的感觉。

**P1 · 观感瑕疵**
- `beatBand`：10 段走完硬归零，秒边界会“闪”一下。可让末段淡出、首段淡入，或改 60 段。
- `clockDial`：时分针压在刻度上发糊。给针先 `stroke(P.bg)` 1.5px 再 fill。
- `sweepBar`：2.3px 竖条浅色下对比偏低。可让每 5 根略高，或已过部分做实心块。
- 6 点位让给日期窗后没有任何强调，视觉上像“刻度缺一格”；可在日期窗上方补一条短格。

**P2 · 能力缺口（做产品必补）**
- 没有 `navigator.wakeLock`：当台钟会熄屏。注意 `file://` 下该 API 不可用，需要 https（GitHub Pages 可以）。
- 没有 `localStorage`：主题 / 场景 / 暂停状态不记忆，刷新回默认。
- 只有 24 小时制、时区只有「本机 + UTC」两条，没有选择器。建议 `?h12=1`、`?tz=`。
- 画板固定 960×640 横版，竖屏手机只是整体缩小，没有竖排布局。
- 计时页 `TO HOUR` 是按当前小时算的进度，不是可设定倒计时，也没有闹铃。
- `SLOTS_LOCAL` / `SLOTS_UTC` 三格重复，可抽 `makeSlots(firstKey, firstUnit)`。
- `sceneArrival` 内重复调了一次 `clockState()`；`tzText()` 每帧拼串，可缓存。
- `smoke.mjs` 只有行为断言，没有像素基线；可拿 `shots/` 八张做容差对比。

**可以扩的方向**：秒表计次 lap 与清零；可设定倒计时/闹钟（到点让 `BEAT` 变红或整屏反色）；世界时扩成三城并排小表盘；日期页加“当年进度”（第 358/365 天细进度弧）。

---

## 8. 硬约束（别踩）

1. **不复制 MERIDIAN 的源码**，也不用它的名称、双峰标志、品牌素材（见其 `TRADEMARK.md`）。标识只能自绘（现在是「地平线 + 日出」），项目名 **LUMEN**，别再叫 HORIZON。
2. 交付必须是**单文件**：字体 base64 内嵌、双击即开、不联网、不起服务、无第三方依赖。
3. 字体只用 `fonts/` 里的 OFL 字体；新增字体要连许可证一起放进去。
4. 版面锚点是量出来的，改字号/字距前先做像素扫描，别目测。
5. 改完 `src.html` 必须 `node build.mjs`，否则 `index.html` 落后一版——上一轮就因此出过“改了没生效”的假象。
6. 不要提交 `.chrome-profile/`（含 Cookie）、`_out/`、`_ref/`。

---

## 9. 验收清单

1. `node build.mjs` → `index.html` 约 706 KB
2. `node smoke.mjs` → 末行 `SMOKE OK`
3. `node stills.mjs` → 八张 `shots/` 与改动前对比：无位移、无重叠、字不压线、深浅都成立
4. 手动：`L` 切主题、`1`–`4` 跳页、空格暂停、`H` 唤出面板、`?now=21:47:09.6&freeze` 连截两次完全一致
5. 时间正确性：不带参数打开，页面 `hh:mm:ss` 与本机系统时间逐秒一致

---

## 10. 参考素材（不在仓库里）

- 视觉参考：MERIDIAN 1.5「HORIZON」（《星际公民》副屏仪表，Apache-2.0，仅作阅读，未复制）
- 浅色主题参考帧：其发布视频每 2 秒抽帧（曾经提议把浅色橙压暗、线宽减细，用户未回应，未执行）
- 上一版工作目录 `F:\工作区\meridian-study` 是同一项目的早期副本，**以本仓库为准**，那边不再更新
