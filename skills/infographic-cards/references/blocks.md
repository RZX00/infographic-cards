# 组件：拓扑模块

## 1 范围

本文件列出 `assets/blocks.js`（平涂模块）、`assets/depth.js`（景深模块）、`assets/forms.js` 和 `assets/extra.js`（通用图型）、`assets/annotate.js`（标注层）、`assets/grid.js`（网格和构图配方），给出字段、用途和上限。选哪一种拓扑，应先按 `meta-logic.md` 第 5 章推导。流程图、时序图等由 Mermaid 文本生成的图见 `mermaid.md`；折线、桑基、树图等由数值计算的图在 `assets/charts.js` 中，见 `charts.md`。

## 2 页面骨架

```html
<link rel="stylesheet" href="assets/base.css">
<script src="assets/tone.js"></script> <!-- 色阶，写在 cardkit.js 之前；渲染脚本会自动补上 -->
<script src="assets/cardkit.js"></script>
<script src="assets/grid.js"></script> <!-- 网格和构图，见第 9 章；渲染脚本会自动补上，做动效时应写明 -->
<script src="assets/annotate.js"></script> <!-- 使用第 8 章的标注层时才需要 -->
<script src="assets/blocks.js"></script>
<script src="assets/depth.js"></script> <!-- 使用景深模块时才需要 -->
<script src="assets/forms.js"></script> <!-- 使用 5.1 的图型时才需要，依赖 depth.js -->
<script src="assets/extra.js"></script> <!-- 使用 5.5 的图型时才需要，依赖 depth.js -->
<script src="assets/charts.js"></script> <!-- 使用数据图时才需要，只依赖 cardkit.js -->
<script>
Card.render({
  size: '3x4', style: 'system-slate', accent: '#RRGGBB', vars: '--title:80px',
  kicker: '主题', meta: '编号或日期', title: '一句判断，\n**强调一处**', lede: '导语，可省略',
  mark: '<svg>…</svg>', // 标识正本，可省略
  back: (k) => k.draw(k.w, k.h, k.halo(700, 560, 640, k.C.accent, .16)), // 全画布背景，写了即启用景深字阶
  body: (k) => k.ruler({ w: k.w, h: k.h, days: 21, phases: [] }),
  claim: '页脚主张，可省略', note: '口径、日期、来源', brand: '署名，可省略', css: '', split: false,
  dualHue: false, // 双栏对照需要两种色相时写 true；split: true 时不必写
  light: 'shadow', paper: 'cool', // 受光可选 'edge'，画布可选 'neutral'；命令行的 --light 和 --paper 优先
  shellMode: 'classic', // 外壳可选 'sidebar-left'、'margin-notes'，见 9.4
  bare: false, surface: 'light', // 无壳模式及其宿主底色 'light' 或 'dark'；命令行的 --bare 和 --surface 优先
});
</script>
```

- 渲染脚本按文件名内联上述文件，HTML 可放在任何目录。
- `body` 返回 HTML 或 SVG 字符串；多个模块可在其中拼接。放在底部的模块用 `position:absolute;bottom:0` 的容器包裹。
- `split: true` 使右半幅铺满焦点色，用于前后对照。
- `back` 的 `k.w`、`k.h` 为整张画布的尺寸；`body` 的为主图区尺寸。写了 `back` 时，标题默认字重为 200，`**…**` 内为 900。
- 文案支持 `**强调**`、反引号等宽和 `\n` 换行；SVG 内的文字只支持 `\n`。

## 3 模块

| 模块 | 拓扑 | 主角 | 主要字段 | 上限 | 范例 |
|---|---|---|---|---|---|
| `k.strata` | ① 分层与边界 | 连成 U 形的总线和支柱 | `w,h,heads, rows:[{n,t,h,kind,items:[{t,d}],name,gap,guard:{t,d}}]`；`kind` 依次为 `domains` 两侧主体、`link` 接入、`bus` 总线、`text` 只排文字、`slab` 底座；`link` 之后应紧接 `bus` | 3–6 层，每层 4 项，说明 9 字，约束 18 字 | 01 |
| `k.descent` | ④ 包含与权限 | 角对角递减的方块 | `w,h, steps:[{size,in:[],inSize,pad,t,tag,d}]` | 2–4 级；边长之和不大于 `w` 和 `h` | 02 |
| `k.detour` | ③ 前后对照 | 厚拱与直条 | `w,h,mode,ends:[{t,d}],bg`；`arch` 加 `segs,mid`，`direct` 加 `bar,mid` | 2–4 段，每段 5 字 | 03 |
| `k.funnel` | ② 转化 | 按真实计数收窄的条 | `w,h,side, stages:[{n,t,d}]` | 2–6 级；0 画虚框 | 04 |
| `k.loop` | ② 闭环 | 作辅图，不单独成图 | `w,h,nw,nh, nodes:[{t,d,hot,icon}], mid:[]` | 3–6 个环节 | 04 |
| `k.ruler` | ⑤ 时间节奏 | 唯一的 `hotbox` 段 | `w,h,days, phases:[{from,to,last,when,t,html,cls}]`，非时间段用 `h` | 至多 3 段 `plain` 加 1 段 `hotbox` | 05 |
| `k.lights` | ⑦ 诊断与状态 | 一排大灯和铺底色的一列 | `w,h,labels,left,words, cols:[{state,fact,id,t,cells:[],hot}]`；`state` 为 `bad`、`warn`、`ok` | 3–6 列；`hot` 只给最紧急的一列；`fact` 4 字；每格 22 字 | 06 |
| `k.plane` | ③ 二维定位 | 唯一的大实心圆 | `w,h, x:[低,高], y:[低,高], ink,bg, points:[{x,y,r,t,d,hot,mark,ghost}]` | 6 个点；坐标为 0–1；`mark` 为 `{w,h,svg}`，放标识正本 | 07 |
| `k.tiers` | ⑤ 台阶与成熟度 | 最宽最实的底层 | `w,h,step, tiers:[{t,d,state,tag}]`，由下到上 | 2–4 级；`state` 为 `solid`、`half`、`open` | 07 |
| `k.bars` | ⑥ 小多图条形；只有一组数据时用 `charts.md` 的 `k.bar` | 与超大数字配合 | `w,h,label, rows:[], panels:[{t,d,v:[]}], hl,max,digits` | 6 行 3 栏；从零起算，0 画空心圆 | 08 |
| `k.share`、`k.stats` | ⑥ 占比；指标组 | 作辅图 | `w,h,v`；`[{n,t}], 列数` | 单一数值；4 项 | 08 |
| `k.river` | ⑤ 逐级展宽 | 贯通全图的河道 | `w,h,rw, stages:[{state,html}]`，由下到上；`html` 内用 `p.w` 时期、`h3` 名称、`p` 说明、`p.g` 前提 | 2–4 级；`state` 为 `now`、`next`、`vision` | 09 |

## 4 景深模块

下表模块在单一色相内表示前后，用法见 `visual-grammar.md` 第 4 章。

| 模块 | 拓扑 | 主角 | 主要字段 | 上限 | 范例 |
|---|---|---|---|---|---|
| `k.hourglass` | ② 汇聚与沉淀 | 收腰处的实心圆台 | `w,h, from:{t,items:[{t,d,icon}]}, gate, via:[], core, wings:[{t,li:[]}], to:{t,d,pins:[{t,d,icon}]}` | 来源 2–6 个，名称 11 个字母；`via` 2–5 个或省略；`wings` 0–2 个，每翼 4 行、每行 8 字；`pins` 2–4 个；竖版专用 | 10 |
| `k.stage` | ① 分层与边界 | 中层实心平板 | `w,h, hosts:[{t,d}]`（`d` 可换成 `items:[{t,icon}]`）`, gap, access:[{t,d,icon}], bus:{t,items:[]}, lower:[{items:[]}], layers:[{n,t,guard:{t,d}}]` | 共 3–6 层；主体 1–3 个；`access` 可省略；每层 2–5 项；`layers` 的项数应等于实际层数，`guard` 全部省略时主图居中；下层有 3 层时应省略说明 `d`；横版专用 | 11 |
| `k.recede` | ④ 包含与权限 | 最近的深色大圆 | `w,h, steps:[{t,li:[],d}, {n,u,t,d}, …], aside:{t,d}`，由近到远；也可写成 `near`、`mid`、`far` | 2–4 级；最近一级 `li` 至多 6 项；竖版专用 | 12 |
| `k.decay` | ③ 前后对照 | 逐段变淡的拱，或等浓的直条 | `w,h,mode,ends:[{t,d}×2],bg,big:[],small`；`arch` 加 `segs`，`direct` 加 `bar` | 2–4 段，每段 5 字 | 13 |
| `k.field` | ③ 二维定位 | 带光场的实心圆 | `w,h,x,y,ink,bg, hero:{x,y,r,t,d,mark}, points:[{x,y,t,d}]` | 5 个点 | 14 |
| `k.plinth` | ⑤ 台阶与成熟度 | 最宽最实的底层 | `w,h, tiers:[{t,d,state,tag}]`，由下到上 | 2–4 级；`state` 同 `k.tiers` | 14 |
| `k.exploded` | ① 分层与边界 | `hot` 的一层 | `w,h, layers:[{n,t,d,hot,thickness,widthRatio,cutaway,parts:[{t,hot,span}],side}]`，自上而下；`pierce:[{fromLayer,toLayer,xFrac,label,dir,hot}]` | 3–8 层；每层子部件 4 个；`pierce` 2 条；名称 12 字 | 43 |

4.1 `k.exploded`（别名 `k.anatomy`）用于说明一个整体拆开以后由哪几层构成。说明写在两侧，由内核避让并用引线对齐，不应写进薄板；`parts` 只写短名。`cutaway: true` 在该层板面右侧挖一个三级剖槽，用色阶暗档露出分层截面，不越过板的外沿和前立面；`pierce` 画贯穿各层的通道，线从上一层底边下方露出，落进下一层的孔里，应对应真实的数据流或连接。6 层以上时，没有 `parts` 和 `cutaway` 的非主角层自动画浅色板缝。

4.2 各层之间只有依赖关系、没有「拆开看」的含义时，应改用 `k.iso`；要表示主体之间的隔离时，应改用 `k.strata` 或 `k.stage`。

原语：`k.halo` 空气层，`k.glow` 径向光晕，`k.disc` 透视托盘，`k.ring` 轨道的前半或后半，`k.beam` 收腰光束，`k.slab` 透视平板，`k.bull` 环心节点，`k.lead` 点线引针，`k.ball` 哑光球，`k.beamAt` 光束在某一高度的半宽。参数写在 `assets/depth.js` 各函数的注释中。

内核另有下列原语，自行绘制景深图时应使用：

| 原语 | 用途 |
|---|---|
| `k.camera({ cx, vy, y, foot })` | 单一灭点。`top(后沿 y, 前沿 y)` 返回台面四角，`ry(半宽, y)` 返回椭圆短半轴，`scale(y)` 返回缩放比 |
| `k.cast(x, y, 半宽, o)` | 物体在下方表面上的落影 |
| `k.ao(四角, 深度)` | 上层压住下层时交界处的遮挡带 |
| `k.ramp(色标, o)`、`k.fillAt(浓度, o)` | 沿色阶的渐变和纯色，见 `visual-grammar.md` 6.2 |
| `k.hero(颜色)` | 主角顶面的浓度区间，已保证其上文字的对比度 |
| `k.rim(点列)` | 直棱亮线，只在 `light: 'edge'` 时出现 |

## 5 通用图型

本章的图型有公认的读法，应在内容关系与读法一致时使用；不一致时按 `SKILL.md` 1.4 处理。`assets/forms.js` 含下列四种：

| 模块 | 读法 | 主角 | 主要字段 | 上限 | 范例 |
|---|---|---|---|---|---|
| `k.archloop` | 静态分层加持续循环 | `hot` 的一层 | `w,h, top:{t,items:[{t,icon}]}, trunk:[{t,d,hot,items:[{t,d,icon}]}], flows:[去,回], loop:{t,core,steps:[{t,icon}]}, span:{t,items}, base:{t,items}` | 主干 2–4 层，每层 2–5 项；循环 3–6 环；`top` 至多 5 项，可省略；主干为 4 层时应省略 `top`；横版专用 | 15 |
| `k.pyramid` | 下层支撑上层，越往上越少 | 最浓的一层 | `w,h, levels:[{t,d,icon,left:{t,d},right:{n,d}}]`，由下到上；`deep:'up'` 或 `'down'` 指定哪一端最浓；`center,foot,apex` 调位置和宽度 | 2–5 层；竖版 | 16 |
| `k.flywheel` | 首尾相接的循环 | 中心实心圆 | `w,h, core:{t,d}, nodes:[{t,n,h,d,icon,hot}]`；`n` 为节点内的小字，`h` 为节点外的小标题 | 3–6 个节点；宜用竖版 | 17 |
| `k.curve` | 随时间或投入变化的趋势 | 曲线下的面积 | `w,h, shape:'s'`、`'j'` 或 `'step'`，`zones:[{t,d,span}], marks:[{at,t,d,hot}], axis:[低,高]` | 2–5 段；转折点宜不多于 4 个，`at` 为 0–1 | 18 |

5.1 `k.flywheel` 用于「越转越快」时，内容应写明每一环怎样推动下一环，末环怎样推动首环。来源只说「反复尝试」或只是并列几个要素时，应在脚注写明圆环只表示反复，不表示逐圈加快，或改用其他拓扑。

5.2 `k.pyramid` 的层宽和 `k.curve` 的曲线不由数据计算，应在脚注写明「示意」。有真实数据时，曲线应改用 `k.line`，层宽应改用 `k.bar` 或 `k.funnel`。

5.3 四种图型的主角面积随层数减少。自检报「没有主角」时，应把标题加大到正文的 4.5 倍以上，或减少层数。

5.4 其余经典模型不设专用组件，应先按 `meta-logic.md` 推导出关系，再用本文件的模块或原语绘制。

5.5 `assets/extra.js` 含下列四种，均可用于完整卡片和无壳模式：

| 模块 | 读法 | 主角 | 主要字段 | 上限 | 范例 |
|---|---|---|---|---|---|
| `k.matrix` | 两个独立条件把选项分成几类，每类做法不同 | `hot` 的一格 | `w,h, x:{t,lo,hi}, y:{t,lo,hi}, cells:[{t,d,li:[],n,icon,hot}]`，从左上起逐行 | 4 格或 9 格；`li` 每格 3 项；9 格时只写 `t` 和 `d` | 19 |
| `k.venn` | 几个条件同时成立的部分 | 交集 | `w,h, sets:[{t,d,icon}], core:{t,d}, pairs:[{of:[0,1],t,d}]` | 2–3 个圆；`core.t` 7 字；`pairs` 只用于三个圆 | 20 |
| `k.fishbone` | 一个结果由几类原因造成 | 鱼头写结果，`hot` 的一根为首要原因 | `w,h, head:{t,d}, bones:[{t,n,items:[],icon,hot}]`，由近到远排列 | 4–6 根，每根 3 项，每项 10 字；横版专用 | 21 |
| `k.iso` | 同一系统的几个层面，上层依赖下层 | `hot` 的一层 | `w,h, layers:[{n,t,items:[{t,icon}],note:{t,d},icon,hot}]`，自上而下 | 3–5 层，每层 4 项 | 22 |

5.6 `k.matrix` 的两个轴应相互独立，且两端都写明含义；各项有具体坐标时应改用 `k.plane` 或 `k.field`，坐标为真实数值时应改用 `k.scatter`。

5.7 `k.venn` 的圆大小相同，不表示数量，应在脚注写明。有真实占比时应改用 `k.bar`。

5.8 `k.fishbone` 的原因未经验证时，应在脚注写明「待验证」。只有一条因果链时应改用流程图。

5.9 `k.iso` 只表示层次。需要画主体之间的隔离或总线时，应改用 `k.strata` 或 `k.stage`。

## 6 图标

6.1 各模块的条目均可加 `icon` 字段；`k.river` 的条目为 HTML，应使用 `k.ico`；`k.share` 和 `k.stats` 不支持图标。图标由内核排在名称之前，球形节点内排在名称之上。

6.2 `icon` 应为下列三种之一：

- a) 内联 `<svg viewBox="…">…</svg>`；宜用 `currentColor` 着色，使图标跟随文字色；
- b) 图片的相对路径，如 `'logos/a.svg'`，图片应与 HTML 同目录或在其子目录；
- c) 对象 `{ light, dark, plate }`：`light` 应适合浅底，`dark` 应适合深底，`plate: true` 表示始终加白色圆形衬底。

6.3 只有一个版本的图片不必另备深色版：放在深色块上时，内核自动加白色圆形衬底。

6.4 自行绘制时，图形内应使用 `k.icon(图标, x, y, 边长, { dark, inside })`，HTML 模块内应使用 `k.ico(图标, 边长)`。

6.5 图标应帮助读者认出一个具体对象，如一种产品或一类角色；没有这一作用的装饰图标应删除。同一组并列条目应全部有图标，或全部没有。

6.6 第三方商标应取自其所有者公布的文件，存放在成品目录，不应存入技能目录。技能目录只放中立的几何图形，如范例 15。

6.7 自检不判断彩色图标与底色的对比度，应在看图时核对。

## 7 无壳模式的输出

7.1 第 3 至 5 章的全部模块均可输出 `.svg`。其中 `k.ruler`、`k.lights`、`k.river` 由 HTML 排版，导出时转换为矢量文字和图形。

7.2 `.svg` 为单个独立文件，不含脚本、外部链接、CSS 变量和 `<foreignObject>`，图标已内嵌，不必附带其他文件。文字未转成轮廓，可搜索和复制。同一 HTML 的浅、深两份放进同一页面时，应以 `<img>` 引用，不应内联，因为两份的内部 id 相同，会串用渐变和裁剪。

7.3 需要 `.svg` 时，`body` 中自行编写的 HTML 应只含文字、块级纯色底、实线或虚线边框、内容为空的绝对定位伪元素和 `k.ico` 图标，自行绘制的 SVG 不应含蒙版、滤镜和裁剪路径。含有背景渐变、图片、变换、投影等其他内容时，脚本只输出透明底 `.png`，并在提醒中写明原因。

7.4 主图区以外的内容不导出，自检会提醒。需要保留的文字应移入主图区。

7.5 下列情形应改用 `.png`：

- a) 宿主软件不支持 SVG 渐变，渐变面可能显示为黑块；
- b) 读者的设备没有所列字体，字形和字重可能改变。

注：已在 Chrome、Edge 和 librsvg 中核对；PowerPoint 和飞书的导入效果未核对，首次使用时应先试贴一张。

## 8 标注层

8.1 判断需要指明图上某一处时，应使用标注层。标注层由 `assets/annotate.js` 提供，坐标与主图相同：

| 原语 | 用途 | 主要字段 |
|---|---|---|
| `k.annotate.callout(o)` | 从图上一点引出一句说明 | `x,y` 所指的点，`tx,ty` 说明的位置，`t` 结论，`d` 解释，`quiet` 改用灰色 |
| `k.annotate.delta(o)` | 标出两个数值之间的差 | 竖向写 `x,y0,y1`，横向写 `y,x0,x1`；`t` 差值，`d` 单位或口径 |
| `k.annotate.band(o)` | 标出一段时间或一段数值 | `x0,x1,y0,y1,t`；横向的区间写 `dir: 'y'` |
| `k.annotate.beats(o)` | 编号标出阅读顺序 | `at:[[x,y]]`，`items:[{t,d}]` 2–5 项，`x,y,w` 为说明区的位置和宽度 |

8.2 一张图宜使用一至两种标注，合计不超过四处。每处标注应说明原因或含义，不应重复图上已有的数值。

8.3 `k.line` 和 `k.scatter` 应使用 `over` 字段添加标注，写法见 `charts.md` 6.1。注：`over` 提供该图的比例尺，标注随数据移动，网格线自动在标注文字处断开。

## 9 网格与构图配方

本章由 `assets/grid.js` 提供。使用本章任一函数或外壳时，外边距自动改为光学重力边距，见 `visual-grammar.md` 7.5。

### 9.1 网格

`const g = k.grid({ cols: 12 })` 返回主图区的 12 栏网格，栏距 24px。`g.span(起始栏, 栏数)` 返回 `{x, w, cx, x2}`，`g.snap4(v)` 取到 4px，`g.rhythm(0–5)` 依次为 8、16、24、40、64、104px。自行绘制时，面板的边和文字的左缘应取自 `span`，间距应取自 `rhythm`。注：拓扑连线、曲线和极坐标不必落在网格上。

### 9.2 配方

一张图需要主图加其他内容时，应按判断选取下列一种配方。注：7 栏加 5 栏是 12 栏网格上最接近 62 比 38 的分法。

| 配方 | 何时使用 | 写法 | 范例 |
|---|---|---|---|
| 指标带加主图 | 判断要先看 2–4 个背景数字 | `k.layout.stack({ tracks:['132px','1fr'], gap:64, divider:true, slots })` | 47 |
| 62 比 38 分栏 | 主图之外，还要解释 2–4 个原因 | `k.layout.split({ cols:[7,5], gap:72, divider:'line', slots })` | 48 |
| 50 比 50 前后 | 同一件事的两种机制 | `k.splitCompare`，见 9.5；两侧要放不同图型时用 `k.layout.split({ ratio:[.5,.5], bridge:{label,metric}, slots })` | 46 |
| 分面 | 同一规律在几个群体里是否成立 | `k.facet`，见 `charts.md` 6.12 | 42 |
| 左侧标题栏或右侧旁注 | 主图需要全高，或图上的编号需要逐条说明 | `shellMode`，见 9.4 | 49、50 |

### 9.3 面板

9.3.1 `slots` 的每一项为 `{ id, role, title, allowHero, render: (box, q) => … }`。`render` 内应使用第二个参数 `q` 作图，`q.w`、`q.h` 为面板尺寸，用法与 `k` 相同。

9.3.2 `role` 为 `'lead'` 主面板、`'support'` 支撑面板或 `'peer'` 对等面板；不写时，面积最大的一块为主面板。支撑面板由内核整体换成中性色，因此其中的 `hot` 不显示焦点色。

9.3.3 一张图的面板不应超过 3 个，主面板宜占 55% 以上。支撑面板的内容应直接支持标题的判断，否则应删除。分面算一个面板。

9.3.4 面板之间应以间距和一条细线分开，不应加框。

9.3.5 面板中常用的两种内容：

| 函数 | 用途 | 字段 |
|---|---|---|
| `q.kpis` | 指标带 | `items:[{t, v, d, trend:[], hot}]` 2–4 项；`v` 连同单位写成文字，如 `'186 本'`；`d` 为变化量；`trend` 为只看走向的小折线 |
| `q.notes` | 编号说明 | `items:[文字 或 {n, t, d}]` 1–6 条，`title` 可省略；栏高有余时字大一档 |

### 9.4 外壳

| `shellMode` | 版式 | 另需的字段 |
|---|---|---|
| `'classic'` | 默认，页眉在上、主图居中、页脚在下 | — |
| `'sidebar-left'` | 标题、导语和来源竖排在左栏，主图占右侧全高；横版专用 | `aside` 左栏中部的补充，`**…**` 内为大数字；`sidebarRatio` 左栏占比，默认 1/3 |
| `'margin-notes'` | 主图在左，编号说明在右 | `notes:[{n, t, d}]`；`cols` 默认 `[8, 4]` |

`'margin-notes'` 的编号应与图上的编号一一对应，顺序宜同为自上而下。无壳模式不导出左栏；右侧旁注属于主图区，照常导出。

### 9.5 `k.splitCompare` 双栏机制对照

两套内部结构不同的流程或架构并排，中缝标出变化。

| 字段 | 含义 |
|---|---|
| `before`、`after` | `{tag, verdict, flow, items:[{n, t, d, state}]}`；`tag` 为栏名，`verdict` 为结论；每侧 2–8 项，两侧项数可以不同 |
| `flow` | `'down'`、`'up'`、`'fan'` 一对多、`'cycle'` 循环、`'none'` 不连线 |
| `state` | `'bottleneck'` 卡点，画虚线框；`'removed'` 去掉的步骤，划掉；`'hero'` 新机制的核心，唯一的实块；`'added'` 新增 |
| `bridge` | `{label, metric, pairs:[[左序号, 右序号]]}`；`pairs` 画对应线 |
| `align` | `'paired'` 同行等高，要求两侧项数相同；`'free'` 各排各的 |
| `dir` | `'h'`、`'v'` 或 `'auto'`（默认）；竖版且每侧不超过 4 项时自动改为上下排 |

9.5.1 两侧应写同一件事的两种做法，且内部结构应有差别。只是数值不同时，应改用 `k.dumbbell` 或分组的 `k.bar`。

9.5.2 `hero` 只应写在 `after` 中，至多一项，并应是带来变化的那一步，不是最后的结果。

9.5.3 只画其中一栏时，应使用 `k.mechanism({ after, tag, verdict, flow, items })`。

## 10 语义分组

10.1 全部模块、数据图和 Mermaid 图的图形都按含义分组，供 `infographic-motion` 技能逐组入场。分组不改变静态图的外观。属性应按下表写在 `<g data-id data-step data-role data-tier data-z data-origin data-v>` 上：

| 属性 | 取值 |
|---|---|
| `data-id` | 同一张图中唯一的名称 |
| `data-step` | 不小于 0 的整数，表示第几步出现；0 为坐标轴、底框和落影；出图时由内核压成连续的编号 |
| `data-role` | `panel`、`axis`、`node`、`edge`、`series`、`bar`、`mark`、`label`、`annot`、`counter` |
| `data-tier` | `hero` 主角、`context` 陪衬、`support` 支撑 |
| `data-z` | 0–3，由远到近 |
| `data-origin` | 缩放的中心 `"x y"`；柱取零线一端，其余取几何中心 |
| `data-v` | 原始数值；`bar`、`counter` 必有 |

10.2 自行绘制的图形需要做动效时，应以 `k.hook(名称, 步骤, role, tier, 图形, { z, origin, v })` 包裹；在 `k.plot` 画布上时，应以 `p.as(名称, 步骤, role, tier, () => …)` 包裹。`counter` 组内应只有一个整数，单位和正负号应写在组外；该组应嵌在读数所属的 `label` 或 `panel` 组内。注：动效对 `counter` 只负责跳数，不控制显隐，单独放置时开场会露出 0。

10.3 网格线和坐标轴应逐条画成独立的 `<path>`，不应合并，以便逐条入场。

10.4 渐变和裁剪的 id 由内容计算，同一份输入每次输出的 id 相同。渐变应由 `k.ramp` 或 `k.grad` 生成；自行编写其他 `<defs>` 时，id 应取自 `k.hash(内容)`。注：`k.id('前缀')` 是顺序编号，每次渲染从 1 起，只用于给图形命名，供 `inside` 引用。

10.5 动效应直接驱动完整的 HTML。需要把分组带进静态文件时，使用 `--bare --keep-groups`；不加该选项时，导出的 SVG 是拍平的。

<examples>
<example>
用户：「把这份逾期原因的统计做成一张图，顺便带上每月借出多少本。」

处理：判断为「一半是忘了日子」，主关系是量级，用横向 `k.bar`。借出量只是背景，不另画一张图，用 `k.layout.stack` 在上方放一条 `q.kpis`，三个数字，不写 `hot`。主角只留条形图中的第一根，见范例 47。
</example>
<example>
用户：「做一张图，左上放漏斗，右上放折线，左下放饼图，右下放表格。」

处理：四个等大的面板没有主次，自检会报 L-1。先问清要读者相信哪一句，得到「流失集中在第二步」，只保留漏斗为主面板，把折线中支持该判断的一段改写成右侧两条说明，用 `cols:[7,5]`。饼图和表格与判断无关，删去并说明理由。
</example>
</examples>
