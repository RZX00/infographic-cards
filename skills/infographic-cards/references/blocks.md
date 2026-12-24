# 组件：拓扑模块

## 1 范围

本文件列出 `assets/blocks.js`（平涂模块）、`assets/depth.js`（景深模块）、`assets/forms.js` 和 `assets/extra.js`（通用图型），给出字段、用途和上限。选哪一种拓扑，应先按 `meta-logic.md` 第 5 章推导。流程图、时序图等由 Mermaid 文本生成的图见 `mermaid.md`；折线、桑基、树图等由数值计算的图在 `assets/charts.js` 中，见 `charts.md`。

## 2 页面骨架

```html
<link rel="stylesheet" href="assets/base.css">
<script src="assets/cardkit.js"></script>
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

原语：`k.halo` 空气层，`k.glow` 径向光晕，`k.disc` 透视托盘，`k.ring` 轨道的前半或后半，`k.beam` 收腰光束，`k.slab` 透视平板，`k.bull` 环心节点，`k.lead` 点线引针。参数写在 `assets/depth.js` 各函数的注释中。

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

5.3 四种图型的主角面积随层数减少。自检报「没有主角」时，应把标题加大到正文的 5 倍以上，或减少层数。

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
