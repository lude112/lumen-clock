# AGENTS.md

给接手这个仓库的 AI 编码代理看的短说明。想看背景、版面数值与踩坑记录，读 `HANDOFF.md`。

## 这是什么

`LUMEN` 是一个**单文件 Canvas 时钟仪表**：固定 960×640 画板、2× 内部渲染、四场景手动切换（本地时刻 / 世界时 / 计时 / 日期；默认不自动轮播，`?auto=1` 才自动）、深/浅双主题、等宽大数字逐位滚动。

## 三条命令

```powershell
node build.mjs     # src.html + fonts/ → index.html（约 706 KB，字体 base64 内嵌）
node smoke.mjs     # 行为冒烟，末行必须是 SMOKE OK
node stills.mjs    # 重出 shots/ 八张（四场景 × 双主题）
```

**只改 `src.html`**。`index.html` 是 `build.mjs` 的产物，手改会在下次构建时被覆盖。

## 不可破坏的约束

1. **单文件交付**：字体必须内嵌，`index.html` 双击即开、不联网、不起服务、无第三方依赖。
2. **逐位滚动**：只有真正变化的数字位滑动换字；不要退回整组上下重排（验证脚本 `rolltest.mjs`）。
3. **时间必须是真的**：`Date` 直读系统时间；500ms 兜底补帧 + `visibilitychange`/`focus` 补帧不能删；空格只停动画与自动推进、不停表；场景默认不自动切换，点按钮 / `N` / `1`–`4` 才换。
4. **世界时页要留着**，并且要自证语义（`CLOCK / WORLD`、`TZ +00:00`、标注「本机 hh:mm 慢 N H」）。它和本地时间差 8 小时是正确行为，不是 bug。
5. **不要放会抖的伪指标**：读数级元素要么稳定、要么按固定节拍变化。历史教训：曾有个 `DRIFT ms` 真测抖动，被要求删掉。
6. **控制面板默认隐藏**：动鼠标/按键唤出，2.6 秒自动收起，`?noui` 全部藏掉；面板跟随画板等比缩放，不许压到读数。
7. **不复制 MERIDIAN 的源码，不用它的名称/标志/品牌素材**（见其 `TRADEMARK.md`）。标识只能自绘（现在是「地平线 + 日出」）。
8. 新增字体必须放进 `fonts/` 并附 OFL 许可证原文。

## 代码地图（`src.html`，951 行）

| 区域 | 位置 |
| --- | --- |
| 宏与常量 `W=960,H=640,S=2` | 顶部 |
| 文本与颜色 `PALETTES` / `mixCol` / `type` / `label` / `dot` / `line` / `arc` / `radial` / `poly` / `withAlpha` / `stroke` | 约 L100–L200 |
| 数字系统 `digitFont` / `digitSlots` / `paintChar` / `paintDigits` / `rollDigits` / `Meters` / `meter` / `setMeter` | `rollDigits` L225 |
| 时间 `NOW_PARAM` / `FIXED_CLOCK` / `TZ_HOURS` / `wallClock` / `clockState` / `tzText` / `clockBadge` | 约 L270–L320 |
| 绘制 `beatBand` L322 / `clockDial` L338 / `sweepBar` L384 / `footerSlot` / `header` / `sceneClock` / `SLOTS_LOCAL` / `SLOTS_UTC` | L322–L430 |
| 飞行遗留：`streaks` L489 / `chevron` / `chevrons` L524 / `sceneSession` L535 | 计时页仍在用，语义待调整 |
| `stars` / `typeOn` / `crest` / `sceneArrival` L626 | 日期页 |
| 导演：`SCENES` L739 / `ORDER` / `AUTO` / `FORCED` / `bufferOf` / `renderInto` / `wipe` L774 / `go` / `loop` / `tick` / 500ms 兜底 / `applyTheme` / `fitUI` / `updateUI` | L739 之后 |

函数行号随编辑偏移，**用函数名 Grep，不要按行号定位**。

## 版面锚点（960×640 逻辑坐标）

- 顶部状态带 y 5–28
- 表头文字基线 69、数值基线 78（右对齐 906）
- 主读数基线 307、cap 150、左起 x 35
- 秒尺 y 400，条带 x 152→398
- 分隔线 y 465（x 50–910）
- 页脚标签基线 520（cap 16）、数值基线 586（cap 48），数值 x = 标签 x − 4
- 表盘圆心 (718, 270)、半径 159

`cap` 是**墨迹高度不是字号**；字号由 `ascentFor()` 从实测 ascent 反推。改字号前先跑 `probe.mjs` 或做像素扫描，别目测。

## 提交前自检

1. `node build.mjs` → 输出约 706 KB
2. `node smoke.mjs` → `SMOKE OK`
3. `node stills.mjs` → 看 `shots/` 八张：无位移、无重叠、字不压线、深/浅都成立
4. 手动过一遍：`L` 切主题、`1`–`4` 跳页、空格暂停、`H` 面板、`?now=21:47:09.6&freeze` 连截两次应完全一致

## 别做的事

- 不要加 npm 依赖或打包器；项目刻意只有 Node 标准库。
- 不要把 `index.html` 拆成多文件、不要外链字体。
- 不要在 `file://` 下依赖 `navigator.wakeLock`（该 API 需要 https），也别把它写成必需路径。
- 不要提交 `.chrome-profile/`（冒烟测试会生成）、`_out/`、`_ref/`。
- 不要为了“更像参考图”去目测调数值——所有锚点都是像素扫描量出来的。
