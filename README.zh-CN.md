# Infographic Cards（全能出版级信息图、数据图表与 Mermaid Skill）

[English](./README.md) | **简体中文**

一个零 npm 依赖、断网可用的出版级可视化 Agent Skill（**v3.0 Apex Craft**）：按**「概念结构 + 定量数据 + Mermaid 工程拓扑」三大陆**两级元分析路由，从内容语义推导图形结构（内置 **50 套自包含范例**），同时支持输出**独立发布卡片（2x/3x PNG、合订 PDF）**与**无壳透明插图（自包含可编辑 `.svg` + 同尺寸 RGBA 透明 `.png`，支持浅/深宿主切换）**，并内置几何碰撞、真实底色对比度、Taste-Lint v3 精度自检与 Stage-2 动效语义钩子。

<p align="center">
  <img src="./docs/assets/showcase-v3-wave1.jpg" alt="Infographic Cards v3.0 Wave-1 五大新图型（同尺小多图、解剖爆炸图、单位点阵、瀑布归因桥、机制前后双栏）与五套一级编辑构图配方" width="100%" />
</p>

<p align="center">
  <img src="./docs/assets/showcase-sankey.jpg" alt="v3.0 纸色锚定 OKLCH 桑基流量图" width="48%" />
  <img src="./docs/assets/showcase-line.jpg" alt="v3.0 期刊级对数折线图与推算区间" width="48%" />
</p>

<p align="center">
  <img src="./docs/assets/showcase-charts-grid.jpg" alt="图形语法微内核实测生成的 11 张出版级数据图：桑基流量、对数折线与推算带、坡度图、正负发散柱、哑铃图、四象限气泡、矩形树图、马赛克图、留存热力队列、雷达图与箱线点阵分布" width="100%" />
</p>

<p align="center">
  <img src="./docs/assets/showcase.jpg" alt="基于 First Round Review《Levels of Product-Market Fit》实测生成的 4 张不同拓扑与色系概念信息图" width="100%" />
</p>

---

## v3.0（Apex Craft）核心升级

- **纸色锚定 10 级 OKLCH 色彩引擎（`assets/tone.js`）**：淘汰 sRGB 线性叠色与混黑阴影，按风格纸色锚定亮端不透明色阶，彻底消除蓝色漂紫与暗面发死。
- **单一光源表面与统一灭点相机**：固定 315° 单一光源三面阶、零滤镜纯渐变双层接触影，以及 `k.camera()` 同图统一灭点。
- **CLREQ 中英混排微排版 + 随包 OFL 西文伴侣字**：显式 `dx`/`halt` 全角标点收缩（量宽、SVG 与 `--bare` 导出 1:1 一致）、模数字阶，内置 SIL OFL 1.1 拉丁/等宽数字可变子集（`Inter` 与 `Newsreader`，`--bare` 无壳模式自动跳过确保跨端零偏移）。
- **12 栏瑞士栅格、5 套一级编辑配方与通用标注层（`assets/grid.js`、`assets/annotate.js`）**：打破单槽三明治壳，提供「顶 KPI 带+主图、62/38 双栏、50/50 前后对照、同尺小多图分面、左侧标题栏/右侧编号旁注」5 套一级配方与 `k.annotate.{callout, delta, band, beats}` 通用编辑标注。
- **Wave-1 五大高杠杆新图型（全库扩至 50 范例）**：一等组件支持 `k.facet`（同尺小多图）、`k.exploded`（解剖与爆炸图）、`k.units`（单位点阵/华夫图）、`k.waterfall`（瀑布归因桥）与 `k.splitCompare`（机制级前后双栏对照）。
- **Stage-2 动效零回归预埋**：全三大陆模块统一输出 `data-id` / `data-step` / `data-role` / `data-tier` / `data-z` / `data-origin` / `data-v` 语义分组、内容哈希渐变 ID 与未合并轴网路径，无缝直通 60fps 动态视频引擎。

---

## 两级元分析路由：三块大陆，一套出版级审美与质检

普通 AI 画图容易“套壳堆框”或“Mermaid 丑图”，根源在于先挑模板再硬塞字。本技能强制先解构语义，再按需加载对应子引擎：

```text
可反驳判断 → 信息性质（大陆 A / B / C）→ 关系原子 → 对应数学内核 → 风格与模式 → 自动化硬闸门自检
```

### 1. 大陆 A｜概念与结构信息图（`references/meta-logic.md`、`references/blocks.md`）
- **22 套高审美模块**：分层与总线架构（`k.strata`、`k.stage`、`k.archloop`）、**五层轴测分层拆解**（`k.iso`）、单色景深金字塔（`k.pyramid`）、汇聚沙漏（`k.hourglass`）、远去权限球（`k.recede`、`k.descent`）、动态飞轮与闭环（`k.flywheel`、`k.loop`）、比例漏斗（`k.funnel`）、前后绕行与光场定位（`k.detour`、`k.decay`、`k.plane`、`k.field`）、**2×2/3×3 战略矩阵**（`k.matrix`）、**韦恩交集**（`k.venn`）、**鱼骨归因**（`k.fishbone`）、时间标尺与演进河道（`k.ruler`、`k.river`、`k.tiers`）、大灯台账（`k.lights`），支持为任意节点挂载 SVG/PNG 图标。

### 2. 大陆 B｜定量数据可视化（`references/charts.md`）
- **零依赖图形语法微内核（`assets/charts.js`）**：内置线性/对数/分类/时间比例尺、克制细线坐标轴、阈值参照线以及 1D 防碰撞直接标注器（干掉分离图例），支持自由组合。
- **覆盖 Flourish 与《金融时报视觉词典》10 大高频静态图型**：
  - **流向**：2–5 列比例**桑基流量图**（`k.sankey`）
  - **趋势与排名**：多序列**折线 / 面积 / 置信区间带**（`k.line`）、**坡度图与排名变动图**（`k.slope`）
  - **对比与偏差**：分组 / 堆叠 / 100% / **正负发散偏差柱**（`k.bar`）、**哑铃与棒棒糖图**（`k.dumbbell`）
  - **部分与整体**：Squarified **矩形树图**（`k.treemap`）、不等宽**马赛克占比图**（`k.marimekko`）
  - **关联与分布**：面积严格成比例的**散点/气泡图**（`k.scatter`）、单色阶梯**留存热力矩阵**（`k.heatmap`）、**雷达图**（`k.radar`）、**箱线 + 原始样本点阵分布图**（`k.box`）

### 3. 大陆 C｜出版级 Mermaid 任意拓扑引擎（`references/mermaid.md`）
- **直接读取 `.mmd` 离线渲染**：内置 50 KB 纯 MIT 分层布局核（`@dagrejs/dagre@3.1.5`）与浏览器真实中英文宽度度量，彻底剥掉原生 Mermaid 丑样式，统一接入五套出版风格与单主角高亮，原生支持 **6 大家族**：
  - `flowchart` / `graph`（`subgraph` 泳道、`:::hot` 主角路径、可选节点图标）
  - `sequenceDiagram`（生命线、激活条、`alt`/`opt`/`loop`/`par` 控制框、注释）
  - `stateDiagram-v2`（复合状态、起终态牛眼、选择与分叉节点）
  - `erDiagram` 与 `classDiagram`（瑞士排版数据表、鸦爪基数连线）
  - `mindmap`（紧凑对称/单侧思维导图树、字重逐级递减）
  - `gantt`（真实日历比例轴、分区泳道、`crit` 关键路径与里程碑）

---

## 双模输出：独立发布卡片 & 无壳纯净透明 SVG/PNG

| 模式 | 适用场景 | 产物 |
|---|---|---|
| **完整卡片（默认）** | 小红书、公众号、独立海报、合订 PDF 报告 | 5 套鲜明风格（`arch-cobalt`、`swiss-mono`、`editorial-ivory`、`growth-vermilion`、`system-slate`），输出 2x/3x `.png` 及 `--pdf` |
| **无壳插图（`--bare`）** | 嵌入官网、Markdown、飞书文档、PPT / Keynote | 紧贴边界裁切的**零脚本、零外链、零 `<foreignObject>`、零未解析 CSS 变量自包含 `.svg`** + 同尺寸 **RGBA 透明底 `.png`**，支持 `--surface light` / `dark` 浅深宿主一键切换 |

即使是多层单色景深图，在 `--bare` 模式下也会自动将垫底转为真实矢量 `clipPath` 裁切，在棋盘格、暖米色文档和深海暗黑背景上均真正透明融合、零底色补丁：

<p align="center">
  <img src="./docs/assets/showcase-v3-bare-svg.jpg" alt="v3.0 无壳纯净 SVG 在浅底与深底宿主上的透明融合效果及动效语义钩子校验" width="100%" />
</p>

<p align="center">
  <img src="./docs/assets/showcase-bare-svg.jpg" alt="独立纯净 SVG 直接以图片嵌入棋盘格、暖米色文档与深海暗黑宿主的透明融合效果" width="100%" />
</p>

<p align="center">
  <img src="./docs/assets/showcase-iso.jpg" alt="五层轴测分层拆解图" width="48%" />
  <img src="./docs/assets/showcase-mermaid-sequence.jpg" alt="出版级 Mermaid 时序图" width="48%" />
</p>

---

## 自动化硬闸门自检

`scripts/render_card.py` 仅依赖 Python 3.10+ 标准库 + 本机 Chrome / Edge 无头模式，断网直跑。每次渲染自动检验：
- 零文字重叠、零线条穿字、零图形越界与字号下限；
- 按文字脚下真实像素核算 WCAG 2.2 AA 对比度；
- 审美红线：唯一视觉主角、不堆方框、禁跨色相渐变与乱投影（任一项违规即退出码 `2`）。

*(自检是底线而非终点，交付前仍须逐张肉眼看图复核换行节奏与留白平衡。)*

---

## 安装与使用

```powershell
# Windows PowerShell 一键安装到 ~/.claude/skills、~/.agents/skills、~/.codex/skills
irm https://raw.githubusercontent.com/RZX00/infographic-cards/main/install.ps1 | iex
```

```bash
# macOS / Linux / Git Bash
curl -fsSL https://raw.githubusercontent.com/RZX00/infographic-cards/main/install.sh | bash
```

### 本地渲染命令

```bash
# 完整卡片模式（2x PNG，或 3x + 合订 PDF）
python skills/infographic-cards/scripts/render_card.py card.html -o out/ --scale 2
python skills/infographic-cards/scripts/render_card.py cards/ -o out/ --scale 3 --pdf deck.pdf

# 无壳透明插图模式（同时输出自包含 .svg 与 RGBA 透明 .png）
python skills/infographic-cards/scripts/render_card.py card.html -o out/ --bare
python skills/infographic-cards/scripts/render_card.py card.html -o out-dark/ --bare --surface dark

# 直接渲染任意标准 Mermaid (.mmd) 文件
python skills/infographic-cards/scripts/render_card.py flow.mmd -o out/ --bare
python skills/infographic-cards/scripts/render_card.py flow.mmd -o out/ --title "先认身份，**再交任务**" --style arch-cobalt --size 3x4
```

*(仅 `--pdf` 额外需要 `pymupdf`；PNG/SVG 渲染、Mermaid 排版与自检均零外部依赖。)*

---

## 开源协议

[MIT](./LICENSE) — 内置 MIT 协议的 `@dagrejs/dagre@3.1.5` 与 SIL OFL 1.1 协议的拉丁可变字体子集（`Inter` v4.001、`Newsreader` v1.003；完整声明见 [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md)）。

*(PMF 概念展示图文字内容版权归 First Round Review《[Levels of Product-Market Fit](https://www.firstround.com/levels)》所有；数据图展示均采用已注明口径的示例数据。)*
