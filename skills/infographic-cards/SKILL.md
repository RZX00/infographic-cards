---
name: infographic-cards
description: 从内容的语义推导图形结构，把架构、战略、流程、对比、数据、诊断和工程逻辑做成出版水准的中文信息图：输出高清 PNG、合订 PDF，或透明底的 SVG 和 PNG 插图。两级路由：先判定信息性质，再选图型。概念结构含分层、漏斗、飞轮、矩阵、韦恩图、鱼骨图、轴测分层、爆炸图、前后机制对照等；定量数据含折线图、坡度图、发散柱、哑铃图、气泡图、矩形树图、马赛克图、桑基图、热力图、雷达图、箱线图、瀑布图、华夫图和同尺小多图，图形与数值成比例，标签自动避让；工程拓扑直接读取 Mermaid 文本（.mmd），重新排版为流程图、泳道、时序图、状态机、ER 图、类图、思维导图和甘特图，断网可用。自检内置审美红线：每图一个主角，不堆方框，不用跨色相渐变和投影，文字不重叠，线条不穿字。适用于用户说「做成信息图」「一图看懂」「图解」「逻辑图」「知识卡片」「小红书图文」「产品架构图」「系统分层图」「安全架构图」「架构全景图」「战略图」「护城河」「定位图」「路线图」「漏斗」「金字塔」「飞轮」「趋势曲线」「对比图」「评测柱状图」「折线图」「面积图」「坡度图」「排名图」「堆叠柱」「发散柱」「哑铃图」「散点图」「气泡图」「矩形树图」「马赛克图」「桑基图」「热力图」「留存队列」「雷达图」「箱线图」「瀑布图」「华夫图」「小多图」「爆炸图」「Flourish」「状态灯」「矩阵」「四象限」「韦恩图」「鱼骨图」「根因分析」「轴测分层」「Mermaid」「流程图」「泳道图」「时序图」「状态机」「ER 图」「类图」「思维导图」「甘特图」「透明底」「SVG 插图」「纯净 SVG」「透明 PNG」「缺层次」「有纵深」「这张图太丑了，重做」，或要求把一段文字、一组数字、一段 Mermaid 变成可发布的图。Derives the diagram from meaning, then renders concept infographics, data charts and Mermaid diagrams to PNG, PDF or self-contained SVG, offline. 不适用于可交互的数据看板、地图、照片或插画生成。
---

# 信息图

## 范围

本技能规定 Agent 把一段内容做成单张或成套信息图的流程：先解构语义并判定信息性质，再选图型和风格，最后渲染和验收。几何、配色和文字尺寸由 `assets/` 中的内核计算，渲染和自检由 `scripts/render_card.py` 执行。

运行条件：Python 3.10 以上，本机装有 Chrome 或 Edge。不需要 npm，不联网。`--pdf` 需要 PyMuPDF，`review_sheet.py` 需要 Pillow。

## 术语和定义

- **判断**：一句可以被反驳的话，是整张图要读者相信的结论。
- **信息性质**：内容中元素和关系的来源，分为三个大陆，见 1.2。
- **关系原子**：判断成立所依赖的最小关系，如先后、包含、共有，见 2.2。
- **拓扑**：内容关系的空间形式，共八种，见 `references/meta-logic.md` 第 5 章。
- **风格**：同时决定画布、字体、线型和页眉骨架的一组变量，共五套，见 `references/visual-grammar.md` 第 5 章。
- **主角**：整张图中视觉重量远大于其他元素的唯一元素。
- **单色景深**：在同一色相内，用浓淡、遮挡、透视、受光和字重表示前后关系，见 `references/visual-grammar.md` 第 4 章。
- **完整卡片模式**：输出带画布、页眉和页脚的整张 PNG，可单独发布。默认使用此模式。
- **无壳模式**：只输出主图，去掉画布、页眉、页脚和 `back` 背景，得到透明底的 `.svg` 和同尺寸 `.png`。
- **宿主**：无壳图要放进去的文档、网页或幻灯片。
- **自检**：页面排版后自动执行的几何、对比度和审美红线检查。

## 要求

### 1 第一级路由：解构语义

1.1 应只根据内容写出以下六行，此时不应提及任何图型或组件的名称：

```text
判断：（可反驳的一句话，将作为标题）
信息性质：（大陆 A、B 或 C，并写出依据）
关系原子：（主关系一种；辅关系至多一种）
主角：（哪一个元素；它是判断里的哪个词；用面积、字号还是饱和度突出）
编码：（位置、长度、颜色、线型各表示什么）
证据：（每个数字的来源、口径、日期）
```

1.2 信息性质应按下表判定，从上到下取第一个符合的：

| 大陆 | 判据 | 第二级读取 |
|---|---|---|
| **B 定量数据** | 去掉数值后，判断不再成立 | `references/charts.md`，`references/meta-logic.md` 第 7 章 |
| **C 工程与任意拓扑** | 节点和连线由事实给定，合并或删去一个就不准确；或用户给出 Mermaid 文本 | `references/mermaid.md` |
| **A 概念结构** | 元素和关系由作者提炼，换一个判断，图形随之改变 | `references/meta-logic.md` 和 `references/blocks.md` |

1.3 大陆 B 应使用 `assets/charts.js` 的十四类图型；只有一两个数值时用 `k.stats`，评测分项的小多图用 `k.bars`，没有分流的转化用 `k.funnel`，见 `references/blocks.md`。不应以示意曲线 `k.curve` 代替真实数据。地图和可交互图表不支持，应告知用户；视频和动图见 4.6 d)。

1.4 不应从模板或颜色开始。用户点名某种图形，而内容关系与该图形不符时，应说明原因并给出相符的图型，由用户决定。

1.5 数字、引语和案例应来自用户材料或可核查的来源，不应编造。口径不同的数字不应画在同一坐标轴上。

1.6 未验证、未上线或示意性的内容，应在图中用虚线、浅底或文字标明。

### 2 第二级路由：由关系原子选图型

2.1 应只读取 1.2 中对应大陆的参考文件，再按下表选取图型。

2.2 关系原子与图型的对应：

| 关系原子 | 问句 | 大陆 A | 大陆 B | 大陆 C |
|---|---|---|---|---|
| 支撑、隔离 | 谁压着谁，谁碰不到谁 | `strata`、`stage`、`iso`、`pyramid` | — | `flowchart` 加 `subgraph` |
| 内部构造 | 拆开以后有哪几层，哪一层起作用 | `exploded` | — | — |
| 包含 | 谁在谁里面，能触及多远 | `descent`、`recede` | — | 嵌套 `subgraph` |
| 共有 | 哪些条件同时成立 | `venn` | — | — |
| 先后、流失 | 从哪到哪，少了多少 | `hourglass`、`detour`、`decay` | `funnel`；有分流时 `sankey` | `flowchart` |
| 机制更替 | 换了做法，内部哪几步变了 | `splitCompare`；只比路径长短时 `detour` | — | — |
| 循环 | 末环怎样推动首环 | `flywheel`、`loop`、`archloop` | — | `flowchart` 回边 |
| 取舍 | 两个条件怎样分出做法 | `matrix`、`plane`、`field` | `scatter` 加四象限 | — |
| 时间 | 多久，先做哪件 | `ruler`、`river`、`tiers`、`curve` | `line`；只比两端或名次时 `slope` | `gantt` |
| 量级 | 差多少 | — | `bar`、`dumbbell`、`bars`、`stats` | — |
| 增减 | 起点到终点，每一项加了或减了多少 | — | `waterfall` | — |
| 构成 | 由哪些部分组成，各占多少 | — | `treemap`、`marimekko`、堆叠的 `bar`、`share`；要数得出来时 `units` | — |
| 例外 | 同一规律在几个群体里是否都成立 | — | `facet` | — |
| 分布、相关 | 是否集中；两个量是否同时变化 | — | `box`、`scatter`、`heatmap` | — |
| 均衡 | 各项指标是否都过关 | — | `radar` | — |
| 归因 | 结果由哪几类原因造成 | `fishbone` | — | `mindmap` |
| 状态 | 现在好不好；能变成什么 | `lights` | — | `stateDiagram-v2` |
| 往来 | 谁先对谁说了什么 | — | — | `sequenceDiagram` |
| 引用 | 哪张表、哪个类连着哪个 | — | — | `erDiagram`、`classDiagram` |

2.3 A 与 C 都能画时，应看读者要做什么：要读者相信一个结论时选 A，要读者照着执行或核对时选 C。

2.4 一张图应只有一个主关系。主关系有两种时，应拆成两张，或按 `references/meta-logic.md` 第 6 章作一主一辅。

### 3 选风格

3.1 应先读取 `references/visual-grammar.md` 第 3 章的审美基准和红线，再按判断的性质选择风格：

| 判断的性质 | 风格 |
|---|---|
| 系统怎么构成、评测结果 | `arch-cobalt` |
| 权限、范围、安全边界 | `swiss-mono` |
| 观念变化、前后对照、愿景 | `editorial-ivory` |
| 增长诊断、战略定位、号召 | `growth-vermilion` |
| 流程、节奏、状态诊断 | `system-slate` |

3.2 内容有内外、上下、远近或衰减关系时，宜使用景深模块（范例 10–14）；平级比较和读数宜使用平涂模块（范例 01–09）；架构全景、金字塔、飞轮和趋势曲线见范例 15–18，使用条件见 `references/blocks.md` 第 5 章。

3.3 一个判断需要主图加指标、说明或前后两栏时，应使用 `references/blocks.md` 第 9 章的构图配方，不应自行拼放方框。一张图的面板不应超过 3 个。

3.4 成套出图时，应先列出每张图的判断、拓扑、风格和画幅，确认相邻两张的拓扑不同，再逐张制作。

### 4 制作和渲染

4.1 大陆 A 应按 `references/blocks.md`、大陆 B 应按 `references/charts.md` 选取组件，以 `examples/` 中拓扑相同的 HTML 为起点，复制到用户的工作目录后改写。大陆 C 应写成 `.mmd` 文件直接渲染；需要眉标和脚注时，应以范例 23 为起点。成品、含私有信息的 HTML 和第三方标识不应放在技能目录中。

4.2 应在技能目录下运行以下命令：

```bash
python scripts/render_card.py card.html -o out/                      # 单张，默认 2 倍
python scripts/render_card.py cards/ -o out/ --scale 3 --pdf set.pdf # 整个目录，并合成 PDF
python scripts/render_card.py card.html -o out/ --style editorial-ivory --accent "#9A5B0B"
python scripts/render_card.py card.html -o out/ --light edge --paper neutral # 默认为接触影加冷白纸面，可改为直棱亮线或中性纸面
python scripts/render_card.py card.html -o out/ --bundle static/     # 另存无脚本的静态 HTML
python scripts/render_card.py card.html -o out/ --bare               # 无壳，贴在浅底上，输出 card.svg 和 card.png
python scripts/render_card.py card.html -o out/ --bare --surface dark # 无壳，贴在深底上
python scripts/render_card.py card.html -o out/ --bare --keep-groups # 无壳，SVG 保留语义分组，供动效使用
python scripts/render_card.py flow.mmd -o out/ --bare                # Mermaid 直出，自然尺寸的透明 SVG 和 PNG
python scripts/render_card.py flow.mmd -o out/ --title "先认身份，**再交任务**" --style swiss-mono --size 3x4
```

4.3 内容涉及具体产品、公司或角色时，宜给条目加 `icon`，写法见 `references/blocks.md` 第 6 章。标识文件应由用户提供或取自其所有者公布的来源，来源不明时应先询问。

4.3.1 判断需要指明图上某一处时，宜使用标注层，见 `references/blocks.md` 第 8 章。

4.4 应按退出码决定下一步：0 为通过；1 为参数、环境或渲染失败，应按报错处理；2 为自检有错误，应修改文案、数据或布局。不应为通过自检而缩小字号、加一块无意义的色块或删除自检项。

4.5 应按图的去处选择模式。同一份 HTML 可用于两种模式；自行绘制且写死颜色的图，应先按 `references/visual-grammar.md` 9.5 改为取色。

| 去处 | 模式 | 交付 |
|---|---|---|
| 单独发布：小红书、公众号、海报、合订 PDF | 完整卡片 | `.png` |
| 嵌入正文：官网、Markdown、飞书文档、幻灯片 | 无壳 | 网页优先用 `.svg`，其余优先用 `.png` |

4.6 使用无壳模式时，应符合下列要求：

- a) 宿主为深底时应加 `--surface dark`。浅底文件不应贴在深底上，反之亦然；宿主会切换深浅色时，应各出一份，并用 `-o` 指定不同目录，因为两份文件同名。
- b) 标题和口径不在图内，应写进宿主正文或图注。
- c) 输出没有 `.svg` 时，应按提醒中的原因处理，或只交付 `.png`。可转换的内容见 `references/blocks.md` 第 7 章，配色和自检的差异见 `references/visual-grammar.md` 第 10 章。
- d) 要做成视频或动图时，应把完整的 HTML 交给 `infographic-motion` 技能，分组的约定见 `references/blocks.md` 第 10 章。

### 5 验收

5.1 自检退出码应为 0。每条「提醒」应处理，或说明保留的理由。

5.2 自检通过后，应逐张打开 PNG，先看整图，再看原始分辨率的局部。未经查看的图不应交付。

5.3 查看时应核对：

- a) 三秒内应能说出判断，主角应只有一个，且正是判断的主语或谓语；
- b) 箭头方向、包含关系和先后顺序应与内容一致；
- c) 左右、上下的视觉重量应相当，不应有局部空洞；
- d) 换行应落在词与词之间，图形边缘不应压住文字，彩色图标在底色上应清晰可辨；
- e) 每个数字应与来源逐一相符。

5.4 成套图应拼成一张缩略图，分别以彩色和灰度查看。去掉颜色后，不同关系的图仍应轮廓不同；看起来像同一个外壳时，应回到第 1 章重新推导。总览图还应与 `examples/` 的 04、05、08、09 并排，水准较低的应重做。使用景深的图，还应核对前后关系是否由遮挡和浓淡共同表示。

5.5 交付时应给出 PNG 的绝对路径；无壳模式应同时给出 SVG 的绝对路径。

5.6 无壳图应放在宿主的实际底色上查看，并核对：没有残留的底色补丁，后面的图形没有从前面的图形中透出，边缘没有裁切。

### 6 校准和评审

6.1 用户给出参照图，或要求达到某张图的水准时，应按 `references/calibration.md` 第 3 章测量、复刻并并排比较，再应用到用户的内容。

6.2 一次交付多张图供用户挑选时，应给每张图固定编号，用 `scripts/review_sheet.py` 生成总览图，并建立裁定表。

6.3 用户按编号给出裁定后，应按 `references/calibration.md` 第 5 章记录和修改，再交付下一轮。

## 文件

| 文件 | 何时读取 |
|---|---|
| `references/meta-logic.md` | 动手之前：大陆 A 读全文，大陆 B 读第 7 章，大陆 C 不必读 |
| `references/blocks.md` | 大陆 A，选定图型之后，查组件字段和上限；使用构图配方时读第 9 章 |
| `references/charts.md` | 大陆 B，动手之前；自行拼装坐标轴图表时 |
| `references/mermaid.md` | 大陆 C，动手之前 |
| `references/visual-grammar.md` | 选风格、调色、自行绘制或处理自检报错时 |
| `references/calibration.md` | 用户给出参照图，或按编号评审时 |
| `examples/` | 五十张范例，覆盖全部模块：01–09 平涂，其中 04、05、08、09 为黄金基准；10–14 单色景深；15–18 通用图型，15 示范图标；19–22 矩阵、韦恩图、鱼骨图、轴测分层；23–29 Mermaid 各图类；30–40 数据图，30 示范标注层，41 以原语拼装；42–46 同尺小多图、爆炸图、单位点阵、瀑布桥、双栏对照；47–50 构图配方 |
| `assets/fonts/` | 不必读取；完整卡片中西文和数字所用的字体，由脚本自动内嵌 |
| `THIRD_PARTY_LICENSES.md` | 再分发本技能时 |

<examples>
<example>
用户：「画一张我们系统的架构图，给客户看，重点是数据安全。」

处理：先问清哪些数据留在客户一侧。得到判断「原始数据不出你的机房」。元素由作者提炼，属大陆 A；主关系是隔离，辅关系是逐层约束，图型用 `k.strata`，风格用 `arch-cobalt`。主角是把两侧机房连起来的总线，因为它是判断里「什么能过去」的载体；安全措施只在右栏排文字，不加框。未上线的能力不画。渲染后自检通过，查看 PNG 时发现右栏某层文字比其他层多一倍，删短后重新渲染，再交付。
</example>
<example>
用户：「把这份季度复盘做成一套图。」

处理：列出四条判断。增长断在第二步，用 `k.funnel`，风格 `growth-vermilion`；各渠道的收入有升有降，用发散的 `k.bar`，风格 `arch-cobalt`；下季度先做什么，用 `k.ruler`，风格 `system-slate`；和去年相比做法变了什么，用两个 `k.detour`，风格 `editorial-ivory`。四张渲染后拼成缩略图，灰度下轮廓各不相同，再用 `--pdf` 合订。
</example>
<example>
用户：「把这段 Mermaid 流程图弄好看点，放进官网，官网有深色模式。」

处理：节点和连线由事实给定，属大陆 C，读 `references/mermaid.md`。原文 14 个节点没有主角，先问清读者要看出什么，得到「没通过身份校验的任务进不来」；给校验节点加 `:::hot`，把正常路径改成 `==>`，不增删节点。分别以 `--bare` 和 `--bare --surface dark` 输出到两个目录，放到官网实际底色上查看后，交付两份 `.svg`。
</example>
</examples>
