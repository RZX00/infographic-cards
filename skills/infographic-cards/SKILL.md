---
name: infographic-cards
description: 从内容关系推导图形结构，把架构、战略、流程、对比、数据、诊断、方法论做成出版水准的中文信息图，输出高清 PNG 和合订 PDF（3:4、1:1、16:9）。含八种本源拓扑（分层与边界、流向与转化、张力与取舍、包含与权限、演进与节奏、量化与对比、诊断与状态、复合组合）和五套风格（制图纸、黑白网格、期刊、海报、说明书），自检内置审美红线：每图一个主角，不堆方框，用单色景深和轻重字阶做出层次，不用跨色相渐变和投影。适用于用户说「做成信息图」「一图看懂」「图解」「逻辑图」「知识卡片」「小红书图文」「产品架构图」「系统分层图」「安全架构图」「战略图」「护城河」「定位图」「路线图」「漏斗」「金字塔」「飞轮」「趋势曲线」「架构全景图」「对比图」「评测柱状图」「状态灯」「这张图太丑了，重做」「缺层次」「有纵深」，或要求把一段文字、一组数字变成可发布的图。Derives the diagram from the relations in the content, then renders poster-grade infographics, flat or with single-hue depth (hourglass funnel, layered architecture, access descent, before/after detour, funnel, pyramid, flywheel, S-curve, timeline ruler, status lights, positioning plane, benchmark bars) to PNG/PDF with automated geometry, contrast and taste checks. 不适用于 UML 和时序图（用 drawing-architecture-diagrams）、可交互的数据看板、照片或插画生成。
---

# 信息图

## 范围

本技能规定 Agent 把一段内容做成单张或成套信息图的流程：先推导结构，再选风格，最后渲染和验收。几何、配色和文字尺寸由 `assets/` 中的内核计算，渲染和自检由 `scripts/render_card.py` 执行。

运行条件：Python 3.10 以上，本机装有 Chrome 或 Edge。不需要 npm，不联网。`--pdf` 需要 PyMuPDF，`review_sheet.py` 需要 Pillow。

## 术语和定义

- **判断**：一句可以被反驳的话，是整张图要读者相信的结论。
- **拓扑**：内容关系的空间形式，共八种，见 `references/meta-logic.md` 第 5 章。
- **风格**：同时决定画布、字体、线型和页眉骨架的一组变量，共五套，见 `references/visual-grammar.md` 第 5 章。
- **主角**：整张图中视觉重量远大于其他元素的唯一元素。
- **单色景深**：在同一色相内，用浓淡、遮挡、透视和字重表示前后关系，见 `references/visual-grammar.md` 第 4 章。
- **自检**：页面排版后自动执行的几何、对比度和审美红线检查。

## 要求

### 1 推导结构

1.1 应先读取 `references/meta-logic.md`，并写出以下六行，再动手画图：

```text
判断：（可反驳的一句话，将作为标题）
关系：（判断依赖哪一种或两种关系）
主拓扑 / 辅拓扑：（各占哪个方向）
主角：（哪一个元素；它是判断里的哪个词；用面积、字号还是饱和度突出）
编码：（位置、长度、颜色、线型各表示什么）
证据：（每个数字的来源、口径、日期）
```

1.2 不应从模板或颜色开始。用户点名某种图形，而内容关系与该图形不符时，应说明原因并给出相符的拓扑，由用户决定。

1.3 数字、引语和案例应来自用户材料或可核查的来源，不应编造。口径不同的数字不应画在同一坐标轴上。

1.4 未验证、未上线或示意性的内容，应在图中用虚线、浅底或文字标明。

### 2 选风格

2.1 应先读取 `references/visual-grammar.md` 第 3 章的审美基准和红线，再按判断的性质选择风格：

| 判断的性质 | 风格 |
|---|---|
| 系统怎么构成、评测结果 | `arch-cobalt` |
| 权限、范围、安全边界 | `swiss-mono` |
| 观念变化、前后对照、愿景 | `editorial-ivory` |
| 增长诊断、战略定位、号召 | `growth-vermilion` |
| 流程、节奏、状态诊断 | `system-slate` |

2.2 内容有内外、上下、远近或衰减关系时，宜使用景深模块（范例 10–14）；平级比较和读数宜使用平涂模块（范例 01–09）；架构全景、金字塔、飞轮和趋势曲线见范例 15–18，使用条件见 `references/blocks.md` 第 5 章。

2.3 成套出图时，应先列出每张图的判断、拓扑、风格和画幅，确认相邻两张的拓扑不同，再逐张制作。

### 3 制作和渲染

3.1 应按 `references/blocks.md` 选取组件，以 `examples/` 中拓扑相同的 HTML 为起点，复制到用户的工作目录后改写。成品、含私有信息的 HTML 和第三方标识不应放在技能目录中。

3.2 应在技能目录下运行以下命令：

```bash
python scripts/render_card.py card.html -o out/                      # 单张，默认 2 倍
python scripts/render_card.py cards/ -o out/ --scale 3 --pdf set.pdf # 整个目录，并合成 PDF
python scripts/render_card.py card.html -o out/ --style editorial-ivory --accent "#9A5B0B"
python scripts/render_card.py card.html -o out/ --bundle static/     # 另存无脚本的静态 HTML
```

3.3 内容涉及具体产品、公司或角色时，宜给条目加 `icon`，写法见 `references/blocks.md` 第 6 章。标识文件应由用户提供或取自其所有者公布的来源，来源不明时应先询问。

3.4 应按退出码决定下一步：0 为通过；1 为参数、环境或渲染失败，应按报错处理；2 为自检有错误，应修改文案、数据或布局。不应为通过自检而缩小字号、加一块无意义的色块或删除自检项。

### 4 验收

4.1 自检退出码应为 0。每条「提醒」应处理，或说明保留的理由。

4.2 自检通过后，应逐张打开 PNG，先看整图，再看原始分辨率的局部。未经查看的图不应交付。

4.3 查看时应核对：

- a) 三秒内应能说出判断，主角应只有一个，且正是判断的主语或谓语；
- b) 箭头方向、包含关系和先后顺序应与内容一致；
- c) 左右、上下的视觉重量应相当，不应有局部空洞；
- d) 换行应落在词与词之间，图形边缘不应压住文字，彩色图标在底色上应清晰可辨；
- e) 每个数字应与来源逐一相符。

4.4 成套图应拼成一张缩略图，分别以彩色和灰度查看。去掉颜色后，不同关系的图仍应轮廓不同；看起来像同一个外壳时，应回到第 1 章重新推导。总览图还应与 `examples/` 的 04、05、08、09 并排，水准较低的应重做。使用景深的图，还应核对前后关系是否由遮挡和浓淡共同表示。

4.5 交付时应给出 PNG 的绝对路径。

### 5 校准和评审

5.1 用户给出参照图，或要求达到某张图的水准时，应按 `references/calibration.md` 第 3 章测量、复刻并并排比较，再应用到用户的内容。

5.2 一次交付多张图供用户挑选时，应给每张图固定编号，用 `scripts/review_sheet.py` 生成总览图，并建立裁定表。

5.3 用户按编号给出裁定后，应按 `references/calibration.md` 第 5 章记录和修改，再交付下一轮。

## 文件

| 文件 | 何时读取 |
|---|---|
| `references/meta-logic.md` | 每次使用，动手之前 |
| `references/blocks.md` | 选定拓扑之后，查组件字段和上限 |
| `references/visual-grammar.md` | 选风格、调色、自行绘制或处理自检报错时 |
| `references/calibration.md` | 用户给出参照图，或按编号评审时 |
| `examples/*.html` | 十八张范例，覆盖全部模块；01–09 为平涂，其中 04、05、08、09 为黄金基准；10–14 为单色景深；15–18 为通用图型，15 示范图标 |

<examples>
<example>
用户：「画一张我们系统的架构图，给客户看，重点是数据安全。」

处理：先问清哪些数据留在客户一侧。得到判断「原始数据不出你的机房」。关系是隔离加逐层约束，主拓扑用 `k.strata`，风格用 `arch-cobalt`。主角是把两侧机房连起来的总线，因为它是判断里「什么能过去」的载体；安全措施只在右栏排文字，不加框。未上线的能力不画。渲染后自检通过，查看 PNG 时发现右栏某层文字比其他层多一倍，删短后重新渲染，再交付。
</example>
<example>
用户：「把这份季度复盘做成一套图。」

处理：列出四条判断。增长断在第二步，用 `k.funnel`，风格 `growth-vermilion`；三个风险里一个触线，用 `k.lights`，风格 `system-slate`；下季度先做什么，用 `k.ruler`，风格 `system-slate`；和去年相比做法变了什么，用两个 `k.detour`，风格 `editorial-ivory`。四张渲染后拼成缩略图，灰度下轮廓各不相同，再用 `--pdf` 合订。
</example>
</examples>
