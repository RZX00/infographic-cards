/* infographic-cards 内核：风格令牌、几何原语、卡片外壳、版面自检。零依赖。
   色阶在 tone.js，须先加载；拓扑模块在 blocks.js。角度：0° 向右，顺时针为正。 */
(() => {
'use strict';
const ENV = window.CARD_ENV || {}, TONE = window.CARD_TONE;
if (!TONE) { addEventListener('load', () => { document.body.textContent = '缺少 tone.js：在 cardkit.js 之前加一行 <script src="…/assets/tone.js">，再引用本文件'; }); throw new Error('缺少 tone.js'); }

/* ---------- 颜色运算 ---------- */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const { mix, lch, gap: apart } = TONE;
const lumOf = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lumOf(a), lumOf(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const contrast = (a, b) => ratio(rgb(a), rgb(b));
/** 把 c 朝可读方向推，直到与 bg 的对比度达到 min。只动明度，不混黑白，彩度和色相因此保得住 */
const legible = (c, bg, min = 4.6) => { const [L, q, h] = lch(c), d = lumOf(rgb(bg)) > .3 ? -.012 : .012; for (let i = 1; i < 84 && contrast(c, bg) < min; i++) c = TONE.hex(Math.max(0, Math.min(1, L + d * i)), q, h); return c; };

/* ---------- 风格 ----------
   60% 画布 bg + paper，30% 墨色与结构色，10% 焦点色 accent。
   status 四色只表示状态：ok 已证实 / warn 验证中 / bad 触红灯 / hold 冻结。 */
const STATUS = { ok: '#0E9F6E', warn: '#E2A100', bad: '#D9342B', hold: '#93A1AE' };
const STYLES = {
  'arch-cobalt':       { bg: '#F3F6FB', paper: '#FFFFFF', ink: '#0B1B33', body: '#3A4A63', mute: '#5C6C84', line: '#C3CFE0', accent: '#1546D8', second: '#0A86A8', third: '#8395AF', deep: '#0B1B33' },
  'editorial-ivory':   { bg: '#F6F0E3', paper: '#FFFBF1', ink: '#1E1A15', body: '#4B4339', mute: '#75695A', line: '#D5C9B2', accent: '#B3472A', second: '#2F5D46', third: '#C08A2D', deep: '#1E1A15' },
  'growth-vermilion':  { bg: '#FFFFFF', paper: '#FFF1EC', ink: '#190D0A', body: '#54413C', mute: '#7D6761', line: '#F0D3CA', accent: '#D8321A', second: '#190D0A', third: '#FF8A6B', deep: '#5A1207' },
  'swiss-mono':        { bg: '#FBFBF9', paper: '#FFFFFF', ink: '#0B0B0B', body: '#333333', mute: '#666666', line: '#CFCFCB', accent: '#1546D8', second: '#0B0B0B', third: '#A5A5A0', deep: '#0B0B0B' },
  'system-slate':      { bg: '#E6E8EB', paper: '#F6F7F8', ink: '#14171C', body: '#434A54', mute: '#606874', line: '#C6CBD2', accent: '#CDF000', second: '#14171C', third: '#9AA2AD', deep: '#14171C' },
};
/** 无壳模式的宿主底色：light 面向白底文档和幻灯片，dark 面向暗色页面。只用来推算颜色和遮挡，不会画出来。
    白底写成 #FFFFFE，是为了让导出时能分清「画布色垫底」和有意画的白色；写进文件前换回 #FFFFFF */
const HOST = { light: '#FFFFFE', dark: '#111418' };
/** 把风格换到宿主底色上。深底时画布色反过来当墨色，保留冷暖；焦点色提亮到与底色 3.6:1，上面的白字仍不低于 4.5:1 */
function onHost(s, accent, surface) {
  const bg = HOST[surface]; if (!bg) throw new Error(`surface 须为 ${Object.keys(HOST).join(' 或 ')}`);
  if (surface === 'light') return { ...s, bg };
  const ink = (t) => mix(s.bg, bg, t), a = legible(accent, bg, 3.6);
  return { ...s, bg, accent: a, paper: ink(.9), ink: s.bg, body: ink(.2), mute: ink(.36), line: ink(.72), second: legible(s.second, bg, 3.2), third: mix(s.third, bg, .4), deep: mix(a, bg, .5) };
}
let C = {}, S = '', bare = false, W = {}, light = 'shadow'; const scales = new Map();
/** 任意颜色在任意底色上的色阶，默认为当前画布 */
const toneOf = (c, under = C.bg) => { const q = `${c}${under}${C.ink}`; if (!scales.has(q)) scales.set(q, TONE.scale(c, under, C.ink, { neutral: C.neutral })); return scales.get(q); };
/** paper 为 'neutral' 时，画布换成同明度的中性灰白，灰阶也不带色 */
function applyStyle(name, accent, surface, paper) {
  let s = STYLES[name]; if (!s) throw new Error(`未知风格 ${name}；可用：${Object.keys(STYLES).join(' / ')}`);
  if (accent && !/^#[0-9a-f]{6}$/i.test(accent)) throw new Error('accent 须为 #RRGGBB');
  S = name; scales.clear(); const neutral = paper === 'neutral'; if (neutral && !bare) s = { ...s, bg: TONE.hex(lch(s.bg)[0], .002, lch(s.bg)[2]) }; let a = accent || (STYLES[name].accent); if (bare) { s = onHost(s, a, surface); if (surface === 'dark') a = s.accent; } const dark = lumOf(rgb(s.bg)) < .2;
  C = { ...s, neutral }; const tone = toneOf(a, s.bg);
  C = { ...s, neutral, accent: a, shade: a === s.accent || name === 'system-slate' ? s.deep : tone.down(.86), dark, text: legible(a, s.bg), text2: legible(s.second, s.bg, 5.6), at: tone.at, down: tone.down, grey: tone.grey, r: tone.r, n: tone.n, t1: tone.at(.74), t2: tone.at(.5), t3: tone.at(.26), t4: tone.at(.1), status: STATUS };
  const v = { ...Object.fromEntries(['bg', 'paper', 'ink', 'body', 'mute', 'line', 'accent', 'second', 'third', 'deep', 'text', 'text2', 't1', 't2', 't3', 't4'].map((k) => [k, C[k]])), ...Object.fromEntries(C.r.map((q, i) => [`r${i}`, q])), ...Object.fromEntries(C.n.map((q, i) => [`n${i + 1}`, q])), 'on-accent': on(a), 'on-second': on(s.second), 'on-deep': on(s.deep) };
  for (const k in STATUS) { v[k] = STATUS[k]; v[`${k}-text`] = legible(STATUS[k], s.paper); }
  for (const k in v) document.documentElement.style.setProperty(`--${k}`, v[k]);
}
const LIGHT = '#FFFFFF', DARK = '#0B0D12';
/** 色块上的文字色：白字对比度达到 4.5 用白字，否则取黑白中较清楚的一个 */
const on = (bg) => (contrast(bg, LIGHT) >= 4.5 || contrast(bg, LIGHT) > contrast(bg, DARK) ? LIGHT : DARK);
/** 模块画在整块底色 bg 上时的 [墨色, 主角色, 底色]。无壳模式没有整块底色：墨色和底色退回宿主配色，主角改用焦点色 */
const ground = (bg, ink) => { if (bare && bg !== C.bg) return [C.ink, C.accent, C.bg]; const i = ink ?? (!bare && on(bg) === LIGHT ? C.bg : C.ink); return [i, i, bg]; };

/* ---------- 文字 ---------- */
let uid = 0;
const id = (p = 'x') => `${p}${++uid}`;
/** 内容哈希（FNV-1a，8 位十六进制）：渐变和路径的 id 由内容决定，同一张卡画多少遍都不变，逐帧重画时不会漂移 */
const hash = (s) => { let a = 0x811c9dc5; for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 0x01000193); return (a >>> 0).toString(16).padStart(8, '0'); };
/** 语义分组。只加 <g> 和 data-*，不改外观，供动效技能按步骤入场，也供 --keep-groups 导出。
    step：0 底和坐标轴，1 起按因果或空间顺序，最后是主角；role、tier 取下面两组词；origin 不写时由 stamp 取外框中心；v 为原始数值 */
const ROLES = ['panel', 'axis', 'node', 'edge', 'series', 'bar', 'mark', 'label', 'annot', 'counter'], TIERS = ['hero', 'context', 'support'];
const ROOT = { pre: '', step: 0, hero: true }, taken = new Map(); let scope = ROOT, asked = false;
const tag = (name, step, role, tier = 'context', o = {}) => {
  const q = scope.pre + String(name).trim().replace(/["&<>\s]+/g, '-'), n = (taken.get(q) || 0) + 1, t = tier === 'hero' && !scope.hero ? 'context' : tier; taken.set(q, n);
  return `data-id="${n > 1 ? `${q}-${n}` : q}" data-step="${Math.max(0, Math.round(step)) + scope.step}" data-role="${role}" data-tier="${t}" data-z="${o.z ?? { hero: 2, context: 1, support: 0 }[t]}"${o.origin ? ` data-origin="${o.origin.map(f).join(' ')}"` : ''}${o.v === undefined ? '' : ` data-v="${o.v}"`}${o.attr ? ` ${o.attr}` : ''}`;
};
const hook = (name, step, role, tier, body, o) => (body ? `<g ${tag(name, step, role, tier, o)}>${body}</g>` : '');
/** 顺序分组器：const G = k.grouper()；每画完一个对象写 s = G(s, 名称, step, role, tier, o)，把上次之后新增的图形收成一组。绘制顺序不变 */
const grouper = () => { let z = 0; return (s, name, step, role, tier, o) => { const t = s.slice(0, z) + hook(name, step, role, tier, s.slice(z), o); z = t.length; return t; }; };
/** 从读数里取原始数值，写进 data-v；没有数字时为 undefined。whole：读数只有一个整数时可以跳数，用 counter，否则用 label */
const val = (t) => { const m = String(t ?? '').replace(/(\d),(?=\d{3})/g, '$1').match(/[−-]?\d+(?:\.\d+)?/); return m ? +m[0].replace('−', '-') : undefined; }, whole = (t) => (/^[−-]?\d{1,3}$/.test(String(t)) ? 'counter' : 'label');
/** 出图前统一整理分组：步骤号压成连续（某一步没有内容时，后面的往前补，动效不会空等一拍）；没写 origin 的取外框中心，缩放时不会飞向画布左上角 */
const stamp = (bd) => { const all = [...bd.querySelectorAll('[data-id][data-step]')], st = [...new Set(all.map((e) => +e.dataset.step))].sort((a, b) => a - b), at = Math.min(st[0] ?? 0, 1); if (st.some((s, i) => s !== i + at)) all.forEach((e) => { e.dataset.step = st.indexOf(+e.dataset.step) + at; }); bd.querySelectorAll('g[data-id]:not([data-origin])').forEach((e) => { const b = e.getBBox(); e.setAttribute('data-origin', `${f(b.x + b.width / 2)} ${f(b.y + b.height / 2)}`); }); };
const f = (n) => Math.round(n * 100) / 100;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const seg = 'Segmenter' in Intl ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
const TAIL = /^[，。、；：！？）》」”…·%]/, HEADC = /[（《「“]$/;
/** 分词器会把「付费」这类双字词切成两个单字。相邻的单个汉字都不是虚词、量词时粘成一个词：两三个字的粘成一个，四个字以上的两字一组，单出来的一个字并入末组。「在线」的「在」也在虚词表里，单独合并 */
const HAN = /^\p{Script=Han}$/u, LOOSE = '的了在是和与把被就都也不没再又还而或及等从到对向为以于由让给跟比按将要会能可有无很更最太只才已曾正每各某该此这那哪其之所你我他她它谁几多少一二三四五六七八九十百千万亿两个位条张次种类名家年月日时分秒上下中内外前后里层步段项件则但并且即若如当因故至';
const glue = (l) => l.reduce((a, w) => { const p = a.at(-1), one = HAN.test(w) && !LOOSE.includes(w); if (one && p?.on) p.s += w; else if (w === '线' && p?.s === '在') p.s += w; else a.push({ s: w, on: one }); return a; }, []).flatMap((q) => { if (!q.on || q.s.length < 4) return [q.s]; const c = [...q.s], n = c.length >> 1; return Array.from({ length: n }, (_, i) => c.slice(i * 2, i === n - 1 ? c.length : i * 2 + 2).join('')); });
/** 切成不可再拆的词：标点跟随前词，拉丁词组中的连字符与数字单位不拆 */
const words = (s) => (seg ? glue([...seg.segment(s)].map((w) => w.segment)) : [...s]).reduce((a, w) => { const p = a.at(-1); if (p !== undefined && (TAIL.test(w) || HEADC.test(p) || (/[\w.\/@≤≥+\-]$/.test(p) && /^[\w.\/%+\-]/.test(w)))) a[a.length - 1] += w; else a.push(w); return a; }, []);
/** HTML 文字：按词断行；**强调**；`等宽`；\n 换行 */
const rich = (s) => String(s ?? '').split(/(\*\*|`|\n)/).reduce((st, w) => {
  if (w === '**') { st.o += st.b ? '</em>' : '<em>'; st.b = !st.b; } else if (w === '`') { st.o += st.c ? '</code>' : '<code>'; st.c = !st.c; } else if (w === '\n') st.o += '<br>';
  else st.o += st.c ? esc(w) : words(w).map(esc).join('<wbr>');
  return st; }, { o: '', b: false, c: false }).o;
const meter = document.createElement('canvas').getContext('2d');
const cssVar = (n) => (n === '--display' ? cssVar(S === 'editorial-ivory' ? '--serif' : '--sans') : getComputedStyle(document.documentElement).getPropertyValue(n).trim()); // --display 只定义在卡片上，按风格取根节点的字体
/** 细字只用于大字：300 及以下须 ≥36px，200 及以下须 ≥72px，否则自动加重 */
const heft = (w, size) => (w <= 300 && size < 36 ? 400 : w <= 200 && size < 72 ? 300 : w);
/** 标点挤压。中文句逗和后引号的字形只占左半格，前引号只占右半格：大字（≥40px）一律收成半格，小字只收相邻的一对。
    逐字写进 dx，不靠 CSS，因此画布量宽、SVG 文字和导出文件三处一致。返回 { dx 每个字前的位移（em）, lead 行首空白, tail 行尾空白, sum 总收缩 } */
const PT = '，。、；：！？」』）》】', PH = '「『（《【', PALL = new RegExp(`[${PT}${PH}]`, 'g');
function squeeze(s, size) {
  const a = [...s], big = size >= 40, dx = a.map(() => 0); if (a.length !== s.length) return { dx, lead: 0, tail: 0, sum: 0, any: false };
  for (let i = 0; i < a.length - 1; i++) { const p = PT.includes(a[i]), q = PH.includes(a[i]), x = PT.includes(a[i + 1]), y = PH.includes(a[i + 1]); if (big) dx[i + 1] = -((p ? .5 : 0) + (y ? .5 : 0)); else if ((p && (x || y)) || (q && y)) dx[i + 1] = -.5; }
  return { dx, lead: big && PH.includes(a[0]) ? .5 : 0, tail: big && PT.includes(a.at(-1)) ? .5 : 0, sum: dx.reduce((p, q) => p + q, 0), any: dx.some(Boolean) };
}
/** 含中文的大字收紧字距；纯西文和数字不收，否则粗体数字会粘在一起 */
const track = (size, s) => (size >= 40 && /[\u2E80-\uFFEF]/.test(s) ? -.025 * size : 0);
/** 黑体的逗号和分号在半格里偏右，粗字尤其明显，看着像前面空了一格。量出字形左侧的空白，多出 .07em 的部分往左挪；只挪字形，不改字宽 */
const nudges = new Map(), nudge = (ch, w, face) => { if (ch !== '，' && ch !== '；') return 0; const k = ch + w + face; if (!nudges.has(k)) { meter.font = `${w} 1000px ${face}`; nudges.set(k, Math.min(0, .07 + meter.measureText(ch).actualBoundingBoxLeft / 1000)); } return nudges.get(k); };
/** 与 T 的画法一致的宽度。标点换成等宽的「国」再量，避开浏览器自带的标点收缩 */
const measure = (s, size, weight = 400, font = '--sans') => { s = String(s); meter.font = `${heft(weight, size)} ${size}px ${cssVar(font)}`; const q = squeeze(s, size); return meter.measureText(s.replace(PALL, '国')).width + (q.sum - q.lead - q.tail) * size + track(size, s) * s.length; };
function wrap(str, width, size, weight, font) {
  const out = [];
  for (const para of String(str).split('\n')) { let cur = ''; for (const w of words(para)) { if (cur && measure(cur + w, size, weight, font) > width) { out.push(cur.trimEnd()); cur = w.trimStart(); } else cur += w; } out.push(cur); }
  return out;
}

/* ---------- 几何原语 ---------- */
const P = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];
const pts = (l) => l.map((p) => p.map(f).join(',')).join(' ');
const poly = (l, a = '') => `<polygon points="${pts(l)}" ${a}/>`;
const circle = (cx, cy, r, a = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" ${a}/>`;
const rect = (x, y, w, h, a = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" ${a}/>`;
/** 任意路径线；data-line 使自检检查它是否穿过文字 */
const path = (d, a = '', cls = '') => `<path data-line class="lk ${cls}" d="${d}" ${a}/>`;
const line = (x1, y1, x2, y2, a = '', cls = '') => path(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, a, cls);
function arcD(cx, cy, r, a0, a1) { const [x0, y0] = P(cx, cy, r, a0), [x1, y1] = P(cx, cy, r, a1); return `M${f(x0)} ${f(y0)}A${f(r)} ${f(r)} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${f(x1)} ${f(y1)}`; }
function tip(x, y, deg, s = 15, color = C.accent) { return poly([[x, y], P(x, y, s * 1.12, deg + 156), P(x, y, s * .72, deg + 180), P(x, y, s * 1.12, deg + 204)], `fill="${color}"`); }
/** 四级线宽在 W 中：air 辅助线、line 普通线、mid 连线、hero 主角。箭头长度为线宽的 4.5 倍，最短 10px */
const LK = { 'growth-vermilion': 3.25 }, head = (o) => o.head ?? Math.max(10, 4.5 * (o.width || LK[S] || 2));
const paint = (o) => `style="${o.color ? `stroke:${o.color};` : ''}${o.width ? `stroke-width:${o.width}` : ''}"`;
function arcArrow(cx, cy, r, a0, a1, o = {}) {
  const s = head(o), dir = a1 > a0 ? 1 : -1, d = s * .7 / r * 180 / Math.PI * dir, [x, y] = P(cx, cy, r, a1);
  return path(arcD(cx, cy, r, a0, a1 - d), paint(o), o.cls) + tip(x, y, a1 + 90 * dir - d / 2, s, o.color);
}
/** 直线箭头；o.both 为双向 */
function arrow(x1, y1, x2, y2, o = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, s = head(o), [bx, by] = P(x2, y2, s * .7, a + 180), [ax, ay] = o.both ? P(x1, y1, s * .7, a) : [x1, y1];
  return line(ax, ay, bx, by, paint(o), o.cls) + tip(x2, y2, a, s, o.color) + (o.both ? tip(x1, y1, a + 180, s, o.color) : '');
}
/** 折线箭头，拐角带圆角 */
function elbow(p, o = {}) {
  const r = o.r ?? 12, n = p.length; let d = `M${pts([p[0]])}`;
  for (let i = 1; i < n - 1; i++) { const u = (a, b, t) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(t, L / 2) / L; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }; d += `L${pts([u(p[i], p[i - 1], r)])}Q${pts([p[i], u(p[i], p[i + 1], r)])}`; }
  const e = p[n - 1], q = p[n - 2], a = Math.atan2(e[1] - q[1], e[0] - q[0]) * 180 / Math.PI, s = head(o), b = s ? P(e[0], e[1], s * .7, a + 180) : e;
  return path(`${d}L${pts([b])}`, paint(o), o.cls) + (s ? tip(e[0], e[1], a, s, o.color) : '');
}
/** 沿弧文字；下半圈自动反向，保持正立 */
function arcText(cx, cy, r, mid, str, o = {}) {
  const size = o.size || 24, m = ((mid % 360) + 360) % 360, low = m > 10 && m < 170, sp = o.span || 60, rr = low ? r + size * .36 : r - size * .36, d = low ? arcD(cx, cy, rr, mid + sp / 2, mid - sp / 2) : arcD(cx, cy, rr, mid - sp / 2, mid + sp / 2), k = `p_${hash(d)}`;
  return `<path id="${k}" d="${d}" fill="none"/><text class="${o.cls || 'w4'}" font-size="${size}" text-anchor="middle" letter-spacing="${o.ls ?? 1}" style="fill:${o.fill || C.body}"><textPath href="#${k}" startOffset="50%">${esc(str)}</textPath></text>`;
}
function sector(cx, cy, r0, r1, a0, a1, attr = '') {
  const big = a1 - a0 > 180 ? 1 : 0, [a, b, c, d] = [P(cx, cy, r1, a0), P(cx, cy, r1, a1), P(cx, cy, r0, a1), P(cx, cy, r0, a0)];
  return `<path d="M${pts([a])}A${r1} ${r1} 0 ${big} 1 ${pts([b])}L${pts([c])}A${r0} ${r0} 0 ${big} 0 ${pts([d])}Z" ${attr}/>`;
}
/* ---------- 图标 ---------- */
const lightInk = (c) => /^#/.test(c || '') && lumOf(rgb(c)) > .5;
/** 图标，(x,y) 为中心。src：内联 '<svg…>'、同目录相对路径，或 { light, dark, plate }（light 用于浅底，dark 用于深底）。
    内联图标的 currentColor 取文字色；深底上只有单一版本的图片自动加圆形白底托盘，plate 可强制开关 */
function icon(src, x, y, size, o = {}) {
  if (!src) return ''; const q = typeof src === 'object' ? src : { light: src }, dark = o.dark ?? lightInk(C.ink), s = (dark && q.dark) || q.light || q.dark, inline = /^\s*<svg/i.test(s), plate = q.plate ?? (dark && !q.dark && !inline), z = plate ? size * .66 : size, at = `x="${f(x - z / 2)}" y="${f(y - z / 2)}" width="${f(z)}" height="${f(z)}"`; let g;
  if (inline) { const p = id('n'); g = s.trim().replace(/<svg\b([^>]*)>/i, (_, a) => `<svg ${a.replace(/\s(x|y|width|height|class|style)="[^"]*"/gi, '')} ${at}>`).replace(/\bid="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#/g, `url(#${p}`).replace(/href="#/g, `href="#${p}`); }
  else g = `<image href="${esc(s)}" ${at} onload="this.dataset.ok=1" onerror="this.dataset.bad=1"/>`;
  return `<g data-icon ${o.inside ? `data-in="${o.inside}"` : ''} style="color:${plate ? DARK : dark ? LIGHT : C.ink}">${plate ? circle(x, y, size / 2, 'fill="#FFFFFF"') : ''}${g}</g>`;
}
/** 图标单独成行内元素，供 HTML 模块使用 */
const ico = (src, size = 32, o = {}) => `<span class="ic">${draw(size, size, icon(src, size / 2, size / 2, size, o))}</span>`;
/** 多行文字，(x,y) 为整块的垂直中心；o.top 时 y 为首行中线。inside 填图形 id，由自检判断是否越出。
    icon 画在首行之前，与文字一起按 anchor 对齐 */
function T(x, y, str, o = {}) {
  const size = o.size || 24, lh = o.lh || size * 1.45, w0 = +(o.cls?.match(/w(\d)/)?.[1] || 4) * 100, w = heft(w0, size), cls = (o.cls || 'w4').replace(/w\d/, `w${w / 100}`), face = /\bds\b/.test(cls) ? '--display' : /\bmono\b/.test(cls) ? '--mono' : '--sans', an = o.anchor || 'middle', ls = Array.isArray(str) ? str : o.width ? wrap(str, o.width, size, w) : String(str).split('\n');
  const y0 = (o.top ? y : y - (ls.length - 1) * lh / 2) + size * .36, sp = o.ls ?? track(size, ls.join(''));
  let ic = ''; if (o.icon) { const z = o.iconSize || size * 1.2, gap = size * .4, tw = Math.max(...ls.map((l) => measure(l, size, w, face))), x0 = an === 'start' ? x : an === 'end' ? x - tw - gap - z : x - (tw + gap + z) / 2; ic = icon(o.icon, x0 + z / 2, y0 - size * .36, z, { dark: lightInk(o.fill || C.ink), inside: o.inside }); x += an === 'start' ? z + gap : an === 'end' ? 0 : (z + gap) / 2; }
  /** 行尾标点的右半格是空的，靠右和居中时把它让到外面，字才对得齐。有收缩的行自己算出起点、按左对齐写：不同软件算居中时，有的计入 dx，有的不计 */
  const row = (l, i) => { const q = squeeze(l, size), y1 = f(y0 + i * lh), hang = q.tail || !PT.includes(l.at(-1) || ' ') ? 0 : an === 'end' ? size / 2 : an === 'middle' ? size / 4 : 0; if (!q.any && !q.lead && !q.tail) return `<tspan x="${f(x + hang)}" y="${y1}">${esc(l)}</tspan>`; if (size >= 40) [...l].forEach((ch, j) => { const n = nudge(ch, w, cssVar(face)); if (!n || !j) return; q.dx[j] += n; q.any = true; if (j < q.dx.length - 1) q.dx[j + 1] -= n; }); const u = measure(l, size, w, face), x1 = (an === 'start' ? x : an === 'end' ? x - u : x - u / 2) - q.lead * size + hang; return `<tspan x="${f(x1)}" y="${y1}" ${an === 'start' ? '' : 'text-anchor="start"'} ${q.any ? `dx="${q.dx.map((v) => f(v * size)).join(' ')}"` : ''}>${esc(l)}</tspan>`; };
  return ic + `<text class="${cls}" font-size="${f(size)}" text-anchor="${an}" ${sp ? `letter-spacing="${f(sp)}"` : ''} ${o.inside ? `data-in="${o.inside}"` : ''} ${o.fill ? `style="fill:${o.fill}"` : ''} ${o.rot ? `transform="rotate(${f(o.rot)} ${f(x)} ${f(y)})"` : ''}>${ls.map(row).join('')}</text>`;
}
/** 能放进 width 的最大字号，按字阶取整；字阶里没有合适的就取原值，保证放得下 */
const STEPS = [20, 24, 30, 40, 54, 72, 96, 128], fit = (s, max, width, weight = 900, font) => { const t = [].concat(s), z = Math.min(max, ...t.map((q) => max * width / measure(q, max, weight, font))), n = STEPS.filter((v) => v <= z + .5).at(-1); return n && n >= z * .84 ? n : Math.floor(z); };
/** stops 为 [[位置, 颜色, 不透明度]] */
const grad = (stops, o = {}) => { const n = (v) => Math.round(v * 1e4) / 1e4, st = stops.map(([p, c, a = 1]) => `<stop offset="${n(p)}" stop-color="${c}" stop-opacity="${n(a)}"/>`).join(''), put = (body) => { const k = `g_${hash(body)}`; return [k, body.replace('@', k)]; }; if (o.radial) return put(`<radialGradient id="@" ${o.user ? 'gradientUnits="userSpaceOnUse"' : ''} cx="${f(o.cx ?? .5)}" cy="${f(o.cy ?? .5)}" r="${f(o.r ?? .5)}"${o.fx === undefined ? '' : ` fx="${f(o.fx)}" fy="${f(o.fy)}"`}${o.m ? ` gradientTransform="${o.m}"` : ''}>${st}</radialGradient>`); return put(`<linearGradient id="@" ${o.user ? 'gradientUnits="userSpaceOnUse"' : ''} x1="${o.x1 ?? 0}" y1="${o.y1 ?? 0}" x2="${o.x2 ?? 0}" y2="${o.y2 ?? 1}">${st}</linearGradient>`); };
const MID = 4; // 两个色标之间补的段数
/** 浓度换成 [颜色, 不透明度]：大于 1 走暗面；air、无壳或与底色太近时用叠色 */
const shade = (t, x, o) => (x > 1 ? [t.down(x - 1), 1] : o.air || bare || t.near ? t.veil(x) : [t.at(x), 1]);
/** 单一浓度的填充或描边属性；浓度和选项同 ramp */
const fillAt = (v, o = {}) => { const [c, a] = shade(toneOf(o.c || C.accent, o.under), v, o), p = o.as || 'fill'; return `${p}="${c}"${a < 1 ? ` ${p}-opacity="${a}"` : ''}`; };
/** 主角表面的受光端和背光端：在主色两侧尽量拉开，但两端都不低于上面文字 4.7:1 的对比度 */
const hero = (c = C.accent) => { if (lch(c)[0] > .93) return [1, 1.03]; const t = toneOf(c), w = on(c), ok = (v) => contrast(v > 1 ? t.down(v - 1) : t.at(v), w) >= 4.7; let lo = 1, hi = 1; while (lo > .84 && ok(lo - .02)) lo -= .02; while (hi < 1.22 && ok(hi + .02)) hi += .02; return [lo, hi]; };
/** 沿色阶的渐变。stops 为 [[位置, 浓度]]：0 是底色，1 是主色，1–2 是主色往下的暗面。中间自动补色标，颜色沿色阶走，不走 sRGB 直线。
    air 为真时用叠色，t=0 处全透明，给光束、光晕、轨道这类要淡出到底色里的东西；默认为物体表面，卡片里不透明，无壳时改用叠色。
    o.c 换主色，o.under 换底色，o.radial 画径向渐变（圆心和半径为 0–1） */
function ramp(stops, o = {}) {
  const t = toneOf(o.c || C.accent, o.under), v = (x) => shade(t, x, o), out = [];
  stops.forEach(([p, x], i) => { if (i) { const [q, y] = stops[i - 1], n = Math.abs(x - y) < .03 ? 1 : MID; for (let j = 1; j < n; j++) out.push([q + (p - q) * j / n, ...v(y + (x - y) * j / n)]); } out.push([p, ...v(x)]); });
  const [i, d] = grad(out, o); return [`url(#${i})`, d];
}
/** 无壳时给叠色的表面垫底：把后面的图形裁掉同样一块；卡片里表面不透明，不需要 */
const under = (shape) => (bare ? shape(`fill="${C.bg}" data-cut`) : '');
/** 两圆的重叠面积占较小圆的比例 */
const lens = (a, b, d) => { const r = Math.min(a, b), R = Math.max(a, b); if (d >= a + b) return 0; if (d <= R - r) return 1; const u = Math.acos((d * d + r * r - R * R) / (2 * d * r)), v = Math.acos((d * d + R * R - r * r) / (2 * d * R)); return (r * r * (u - Math.sin(2 * u) / 2) + R * R * (v - Math.sin(2 * v) / 2)) / (Math.PI * r * r); };
/* ---------- 光与相机 ---------- */
const INK = () => (C.dark ? '#000000' : mix(C.accent, C.ink, .82));
/** 落影：光从左上方来。接触影窄而深，环境影宽而淡，两层都是渐变，不用滤镜。(x,y) 为物体底边中心，rx 为底边半宽；
    flat 用于直边物体（平板），两端各取一段圆角，影子因此贴住整条底边；oval 用于圆盘，值为底面椭圆的短半轴，影子只在前沿露出一弯 */
function cast(x, y, rx, o = {}) {
  const c = INK(), q = o.k ?? 1, soft = o.oval ? [[0, 1], [.8, 1], [.88, .6], [.95, .2], [1, 0]] : [[0, 1], [.3, .86], [.55, .5], [.78, .16], [1, 0]], one = (X, Y, RX, RY, a) => {
    const st = soft.map(([p, v]) => [p, c, v * a * q]), [r, rd] = grad(st, { radial: 1 }); if (!o.flat) return `${rd}<path d="M${f(X - RX)} ${f(Y)}A${f(RX)} ${f(RY)} 0 1 1 ${f(X + RX)} ${f(Y)}A${f(RX)} ${f(RY)} 0 1 1 ${f(X - RX)} ${f(Y)}Z" fill="url(#${r})"/>`;
    const e = Math.min(RY * 1.6, RX), [v, vd] = grad([...st.slice().reverse().map(([p, k, b]) => [.5 - p / 2, k, b]), ...st.slice(1).map(([p, k, b]) => [.5 + p / 2, k, b])]), L = Math.round(X - RX + e), R = Math.round(X + RX - e), end = (cx, g) => { const [i, d] = grad(st, { radial: 1, user: true, cx, cy: Y, r: RY, m: `matrix(${f(e / RY)} 0 0 1 ${f(cx - cx * e / RY)} 0)` }); return `${d}<path d="M${cx} ${f(Y - RY)}A${f(e)} ${f(RY)} 0 0 ${g > 0 ? 1 : 0} ${cx} ${f(Y + RY)}Z" fill="url(#${i})"/>`; };
    return vd + rect(L, Y - RY, R - L, RY * 2, `fill="url(#${v})"`) + end(L, -1) + end(R, 1);
  };
  if (o.oval) return `<g data-shadow>${one(x + 5, y + 9, rx * 1.05 + 8, o.oval * 1.06 + 12, C.dark ? .42 : .17)}${one(x + 1.5, y + 3, rx + 3, o.oval + 4, C.dark ? .6 : .36)}</g>`;
  return `<g data-shadow>${one(x + 4, y + (o.dy ?? 10), rx * 1.03, o.ry ?? 22, C.dark ? .4 : .13)}${one(x + 1.5, y + 2, rx, Math.min(7, (o.ry ?? 22) / 2), C.dark ? .6 : .34)}</g>`;
}
/** 凸多边形裁剪（Sutherland–Hodgman） */
const clip = (sub, by) => { const o = Math.sign(by.reduce((s, a, i) => { const b = by[(i + 1) % by.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)); return by.reduce((poly, a, i) => { const b = by[(i + 1) % by.length], side = (p) => o * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), out = []; poly.forEach((p, j) => { const q = poly[(j + 1) % poly.length], u = side(p), v = side(q); if (u >= 0) out.push(p); if (u * v < 0) out.push([p[0] + (q[0] - p[0]) * u / (u - v), p[1] + (q[1] - p[1]) * u / (u - v)]); }); return out; }, sub); };
/** 遮挡带：上面的物体压在下面的台面上，交界处最暗，两端从物体的下角起、顺着光向右下斜出去，不留方头。(x0,x1) 为上方物体底边的左右端，y 为底边，face 为下方台面的多边形 */
function ao(x0, x1, y, face, o = {}) {
  const h = o.h || 26, p = clip([[x0, y - 1], [x1, y - 1], [x1 + h * .8, y + h], [x0 + h * .3, y + h]], face); if (p.length < 3) return '';
  const [g, d] = grad([[0, INK(), o.a ?? .24], [.35, INK(), (o.a ?? .24) * .5], [1, INK(), 0]], { user: true, x1: 0, x2: 0, y1: y, y2: y + h }); return `<g data-shadow>${d}${poly(p, `fill="url(#${g})"`)}</g>`;
}
/** 单灭点相机：一张图里所有水平台面共用一个灭点和一个俯角，台面侧边都指向 (cx, vy)，圆台的扁度只随高度变化。
    y 为脚下那块台面前沿的高度，foot 为那里的半宽，tilt 为那里的椭圆扁度 */
const camera = ({ cx = 0, vy = -2600, y = 1000, foot = 500, tilt = .24 } = {}) => { const s = (v) => (v - vy) / (y - vy); return { cx, scale: s, half: (v, base = foot) => base * s(v), ry: (rx, v) => rx * tilt * s(v), top: (y0, y1, base = foot) => [[cx - base * s(y0), y0], [cx + base * s(y0), y0], [cx + base * s(y1), y1], [cx - base * s(y1), y1]] }; };
/** 直棱受光亮线：只用于平板和菱形板的前上棱，不用于圆盘、圆球和气泡。light 为 'edge' 时才画 */
const rim = (p, hero) => (light === 'edge' ? `<path data-shadow d="M${p.map((q) => q.map(f).join(' ')).join('L')}" fill="none" stroke="#FFFFFF" stroke-opacity="${hero ? .55 : .9}" stroke-width="1.25"/>` : '');
/** 按像素绘制，1 个单位 = 1px，不缩放，字号即成品字号 */
const draw = (w, h, body, attr = '') => `<svg class="px" width="${f(w)}" height="${f(h)}" viewBox="0 0 ${f(w)} ${f(h)}" ${attr}>${body}</svg>`;
const need = (c, msg) => { if (!c) throw new Error(msg); };
const count = (l, lo, hi, n) => need(Array.isArray(l) && l.length >= lo && l.length <= hi, `${n} 须为 ${lo}–${hi} 项，当前 ${l?.length}`);

/* ---------- 避让 ---------- */
/** 一维避让：items [{at, size, w}] 为希望的中心、占用长度和权重，返回互不重叠、总位移最小的中心；o：min、max、gap。
    做法是把相碰的项并成一块，整块放在各项希望位置的加权平均处 */
const dodge = (items, o = {}) => {
  const lo = o.min ?? -Infinity, hi = o.max ?? Infinity, gap = o.gap ?? 0, g = [], out = []; need(items.reduce((a, q) => a + q.size, 0) + gap * (items.length - 1) <= hi - lo + .5, `${o.name || '标签'}放不下：共 ${items.length} 项，应减少项数或加大画幅`);
  items.map((q, i) => ({ w: 1, ...q, i })).sort((a, b) => a.at - b.at || a.i - b.i).forEach((q) => {
    let c = { m: [q], H: q.size, W: q.w, S: (q.at - q.size / 2) * q.w };
    for (;;) { c.top = Math.max(lo, Math.min(hi - c.H, c.S / c.W)); const p = g.at(-1); if (!p || p.top + p.H + gap <= c.top + 1e-9) break; g.pop(); const d = p.H + gap; c = { m: [...p.m, ...c.m], H: d + c.H, W: p.W + c.W, S: p.S + c.S - d * c.W }; }
    g.push(c);
  });
  g.forEach((c) => { let y = c.top; c.m.forEach((q) => { out[q.i] = y + q.size / 2; y += q.size + gap; }); }); return out;
};

/* ---------- 外壳 ---------- */
/** 也可直接写像素，如 '2560x1440' */
const SIZES = { '3x4': [1080, 1440], '1x1': [1080, 1080], '16x9': [1920, 1080] };
const LIB = {};
let ANNO = null; // 标注层由 annotate.js 登记
/** 支撑面板的配色：焦点色换成同一套灰阶里的深灰，整块因此不可能出现第二个主角 */
const quiet = (c) => { const g = c.n[4], t = TONE.scale(g, c.bg, c.ink, { neutral: true }); return { ...c, accent: g, text: c.ink, text2: c.ink, shade: c.n[5], at: t.at, down: t.down, r: t.r, t1: t.at(.74), t2: t.at(.5), t3: t.at(.26), t4: t.at(.1) }; };
/** 在面板作用域里画图：分组名加前缀，步骤整体后移；hero 为 false 时换成支撑配色 */
const scoped = (o, fn) => { const s = scope, c = C; scope = { pre: s.pre + (o.pre || ''), step: s.step + (o.step || 0), hero: s.hero && o.hero !== false }; if (s.hero && !scope.hero) C = quiet(c); try { return fn(); } finally { scope = s; C = c; } };
/** 每次重画主图前清空分组名；sub 用于面板，沿用外层的分组名 */
const kit = (...a) => { taken.clear(); scope = ROOT; asked = false; return sub(...a); };
const sub = (w, h, auto = false) => { const o = { w, h, auto, hook, tag, grouper, val, whole, hash, scoped, sub, get calm() { return !scope.hero; }, ask: () => { asked = true; }, style: S, C, bare, ground, P, T, f, esc, rich, pts, poly, circle, rect, path, line, arcD, arcArrow, arrow, elbow, arcText, sector, tip, icon, ico, grad, draw, wrap, measure, fit, mix, lch, on, contrast, legible, shift: TONE.hex, lens, toneOf, ramp, fillAt, hero, under, cast, clip, ao, INK, camera, rim, W, light, id, need, count, dodge }; Object.assign(o, LIB); for (const n in LIB) if (LIB[n]?.group) o[n] = Object.fromEntries(Object.entries(LIB[n]).filter(([, q]) => typeof q === 'function').map(([m, q]) => [m, q.bind(o)])); o.annotate = ANNO?.(o); return o; };
let failed = false;
function render(spec) {
  try {
    uid = 0; bare = !!(ENV.bare || spec.bare); light = ENV.light || spec.light || 'shadow'; latin(); applyStyle(ENV.style || spec.style, ENV.accent || spec.accent, ENV.surface || spec.surface || 'light', ENV.paper || spec.paper);
    const fine = bare || (ENV.scale ?? devicePixelRatio) < 2; W = { air: fine ? 1 : .85, line: 1.35, mid: 2, hero: 3.25 };
    const size = ENV.size || spec.size || '3x4', auto = size === 'auto' && !(ENV.w && ENV.h);
    if (ENV.font) ['--sans', '--serif'].forEach((n) => document.documentElement.style.setProperty(n, ENV.font));
    const own = auto && natural(spec), [w, h] = ENV.w && ENV.h ? [ENV.w, ENV.h] : auto ? ratio3(spec, own) : SIZES[size] || (/^\d{3,}x\d{3,}$/.test(size) && size.split('x').map(Number)) || need(0, `未知画幅 ${size}`);
    const el = shell(spec, w, h), bd = el.querySelector('.bd'); let box = auto && bare ? new DOMRect(0, 0, ...own) : bd.getBoundingClientRect(), plain = false; // 先排好页眉页脚，再把剩余的真实像素交给主图
    const body = (b) => { const k = kit(b.width, b.height); return spec.shellMode === 'margin-notes' ? k.layout.notes({ notes: spec.notes, cols: spec.cols, draw: (_, q) => spec.body(q) }) : spec.body(k); }; let again = false; // margin-notes：右侧旁注由外壳统一排
    if (el.classList.contains('gravity')) { settleInk(el); box = bd.getBoundingClientRect(); } bd.innerHTML = auto && bare ? spec.body(kit(0, 0, true)) : body(box);
    if (asked && !el.classList.contains('gravity')) { again = true; el.classList.add('gravity'); } // 用了网格、布局或新图型的卡，外边距改为 12 栏网格和光学重力边距；旧卡不变
    if (S === 'growth-vermilion' && !bare && bd.querySelector('[data-graph],[data-chart]')) { plain = again = true; el.classList.add('plain'); }
    if (again) { bd.innerHTML = ''; if (asked) settleInk(el); box = bd.getBoundingClientRect(); bd.innerHTML = body(box); } // 图表和拓扑图不用满幅色块页眉：色块比数据还抢眼。改用顶线加色标，并按新页眉重排一次
    if (S === 'growth-vermilion' && !plain && bd.querySelector('[data-graph],[data-free],[data-chart]') && !/--hero/.test(spec.vars || '')) el.style.setProperty('--hero', `${Math.round(box.top - 16)}px`); // extra.js 的图型不压在色块交界上
    settle(bd); stamp(bd); if (bare) strip(el, bd, box);
  } catch (e) { failed = true; document.body.innerHTML = `<pre style="font:28px monospace;padding:40px;white-space:pre-wrap">${esc(e.stack || e)}</pre>`; report({ errors: [`生成失败：${e.message}`], warnings: [] }); throw e; }
}
/** 标题没写换行符又折了行时，优先折在逗号后面：只在行数不增加时采用，否则保持均分 */
function breakTitle(el) {
  const t = el.querySelector('.title'); if (!t || t.querySelector('br')) return; const tall = () => t.getBoundingClientRect().height, h = tall(), n = Math.round(h / parseFloat(getComputedStyle(t).lineHeight)); if (n < 2) return;
  const marks = [...t.querySelectorAll('.pt')], next = (p) => { const r = document.createRange(), w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT); w.currentNode = p.lastChild; const x = w.nextNode(); if (!x) return 0; r.setStart(x, 0); r.setEnd(x, 1); return r.getBoundingClientRect().top; };
  if (marks.some((p) => next(p) > p.getBoundingClientRect().top + h / n / 2)) return; // 已经折在逗号后面
  for (const p of marks) { const b = document.createElement('br'); p.after(b); if (tall() <= h + 1) return; b.remove(); }
}
/** 光学重力边距：视觉中心略高于几何中心，所以底部留白应比顶部多。按墨迹量，不按内边距量；不足 1.15 倍时加底边距 */
function settleInk(el) {
  breakTitle(el);
  el.style.paddingBottom = ''; const R = el.getBoundingClientRect(), box = (e) => e.getBoundingClientRect(), ink = (root) => { const l = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), r = document.createRange(); for (let t; (t = w.nextNode());) { if (!t.data.trim()) continue; r.selectNodeContents(t); const z = parseFloat(getComputedStyle(t.parentElement).fontSize) * .4; [...r.getClientRects()].forEach((b) => l.push([(b.top + b.bottom) / 2 - z, (b.top + b.bottom) / 2 + z])); } root.querySelectorAll('*').forEach((e) => { if (parseFloat(getComputedStyle(e).borderTopWidth)) l.push([box(e).top, box(e).top + 1]); }); if (parseFloat(getComputedStyle(root).borderTopWidth) && box(root).height) l.push([box(root).top, box(root).top + 1]); return l; };
  const a = ink(el.querySelector('.hd')), b = ink(el.querySelector('.ft')); if (!a.length || !b.length) return; const lack = 1.16 * (Math.min(...a.map((q) => q[0])) - R.top) - (R.bottom - Math.max(...b.map((q) => q[1]))); if (lack > 0) el.style.paddingBottom = `${Math.ceil(parseFloat(getComputedStyle(el).paddingBottom) + lack)}px`;
}
/** 一块文字各行的字数。中文标点不算字 */
const rows = (e) => { const m = new Map(), w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), r = document.createRange(); for (let t; (t = w.nextNode());) for (let i = 0; i < t.length; i++) { if (!t.data[i].trim() || PT.includes(t.data[i])) continue; r.setStart(t, i); r.setEnd(t, i + 1); const b = r.getBoundingClientRect(); if (b.width) { const y = Math.round((b.top + b.bottom) / 16); m.set(y, (m.get(y) || 0) + 1); } } return [...m].sort((a, b) => a[0] - b[0]).map((q) => q[1]); };
/** 收孤字：主图区里的 HTML 段落末行只剩一两个词（至多 5 字）时，把字距收紧至多 .025em，让末行并回上一行；收不回来就保持原样，由自检提醒 */
function settle(bd) {
  bd.querySelectorAll('p,li,dd,td,[data-para],.g').forEach((e) => {
    if (e.closest('svg') || getComputedStyle(e).writingMode.startsWith('vertical') || [...e.children].some((c) => getComputedStyle(c).display === 'block')) return; const l = rows(e); if (l.length < 2 || l.at(-1) > 5 || Math.max(...l) < 12) return;
    const old = e.style.letterSpacing; for (let v = .005; v < .0251; v += .005) { e.style.letterSpacing = `${-v}em`; if (rows(e).length < l.length) return; } e.style.letterSpacing = old;
  });
}
/** 西文伴侣字体：由渲染脚本给出二进制数据，加载是同步的，量宽之前就绪。无壳模式不用，导出的 SVG 换到别的电脑上仍按系统字体显示 */
function latin() {
  const base = { ascentOverride: '116%', descentOverride: '28.8%', lineGapOverride: '0%', sizeAdjust: '104%', unicodeRange: 'U+20-7E,U+A0-B6,U+B8-17F' };
  for (const [n, name, weight] of [['sans', 'CardLatinSans', '100 900'], ['serif', 'CardLatinSerif', '200 800']]) { const b = window.CARD_FONTS?.[n]; if (!b || bare || ENV.font) continue; document.fonts.add(new FontFace(name, Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer, { ...base, weight })); document.documentElement.style.setProperty(`--${n}`, `"${name}",${cssVar(`--${n}`)}`); }
}
/** 画布、页眉、页脚；主图区留空 */
function shell(spec, w, h) {
  const kind = w / h > 1.25 ? 'wide' : w / h > .9 ? 'square' : 'tall', el = document.createElement('main');
  const mode = spec.shellMode || 'classic'; need(['classic', 'sidebar-left', 'margin-notes'].includes(mode), `shellMode 须为 classic、sidebar-left 或 margin-notes，当前 ${mode}`); need(mode !== 'sidebar-left' || kind === 'wide', 'sidebar-left 只用于横版'); need(mode !== 'margin-notes' || (LIB.layout && spec.notes?.length), 'margin-notes 须写 notes: [{n, t, d}]');
  el.className = `card ${kind}${spec.back ? ' air' : ''}${mode === 'classic' ? '' : ` gravity ${mode}`}`; if (mode === 'sidebar-left') el.style.setProperty('--side', String(Math.max(3, Math.min(5, Math.round(12 * (spec.sidebarRatio || 1 / 3)))))); el.dataset.style = S; if (spec.dualHue || spec.split) el.dataset.dual = '1'; el.style.cssText += `;width:${w}px;height:${h}px;${spec.vars || ''}`;
  el.innerHTML = `${spec.css ? `<style>${spec.css}</style>` : ''}<div class="ground">${spec.split ? `<div style="position:absolute;inset:0 0 0 50%;background:${spec.split === true ? C.accent : spec.split}"></div>` : ''}${spec.back && !bare ? spec.back(kit(w, h)) : ''}</div>
    ${spec.title || spec.kicker || spec.meta || spec.lede ? '<header class="hd">' : '<header class="hd" style="display:none">'}${spec.kicker || spec.meta ? `<div class="kick"><span>${spec.mark ? `<i class="mark">${spec.mark}</i>` : ''}${esc(spec.kicker || '')}</span>${spec.meta ? `<span class="meta">${esc(spec.meta)}</span>` : ''}</div>` : ''}${spec.title ? `<h1 class="title">${rich(spec.title).replace(/[，；]/g, '<i class="pt">$&</i>')}</h1>` : ''}${spec.lede ? `<p class="lede">${rich(spec.lede)}</p>` : ''}</header>${spec.aside && mode === 'sidebar-left' ? `<aside class="as">${typeof spec.aside === 'function' ? spec.aside(kit(w, h)) : rich(spec.aside)}</aside>` : ''}
    <section class="bd"></section>
    <footer class="ft">${spec.claim ? `<p class="claim">${rich(spec.claim)}</p>` : ''}${spec.note ? `<p class="src">${rich(spec.note)}</p>` : ''}${spec.brand ? `<span class="by">${esc(spec.brand)}</span>` : ''}</footer>`;
  document.body.append(el); el.querySelectorAll('.title .pt').forEach((e) => { const s = getComputedStyle(e); e.style.left = `${f(nudge(e.textContent, s.fontWeight, s.fontFamily))}em`; }); return el;
}
/** size 为 'auto'：先不限宽高画一遍，取图的自然尺寸 */
function natural(spec) {
  const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden'; document.body.append(e); e.innerHTML = spec.body(kit(0, 0, true)); const r = e.querySelector('[data-graph]')?.getBoundingClientRect(); e.remove(); need(r?.width > 1, "size: 'auto' 只用于 k.mermaid，且不写 w 和 h"); return [r.width, r.height];
}
/** 完整卡片取 3:4、1:1、16:9 中最合适的一种；图较大时等比放大画布，不缩小文字；三种都空出一半以上时，把画布收窄到图的比例 */
function ratio3(spec, [nw, nh]) {
  const best = Object.values(SIZES).map(([w, h]) => { const e = shell(spec, w, h), b = e.querySelector('.bd').getBoundingClientRect(); e.remove(); const s = Math.max(1, (w + nw - b.width) / w, (h + nh - b.height) / h), bw = b.width + w * (s - 1), bh = b.height + h * (s - 1), q = Math.min(bw / nw, bh / nh, 1.8); return { fill: nw * nh * q * q / bw / bh / s ** .5, size: [Math.ceil(w * s), Math.ceil(h * s)], spare: [bw - nw * q * 1.1, bh - nh * q * 1.16] }; }).sort((a, b) => b.fill - a.fill)[0], [W, H] = best.size;
  return best.fill > .5 ? best.size : best.spare[1] > best.spare[0] ? [W, Math.ceil(Math.max(W * .3, H - best.spare[1]))] : [Math.ceil(Math.max(H * .5, W - best.spare[0])), H];
}

/** 去壳：主图区钉在原处，尺寸与卡片模式相同，排版因此不变；页眉、页脚、底纹和落在主图区外的 HTML 一并移除 */
const dropped = [];
function strip(el, bd, box) {
  el.classList.add('bare'); for (const [k, v] of Object.entries({ position: 'absolute', margin: '0', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` })) bd.style.setProperty(k, v, 'important');
  el.dataset.title = el.querySelector('.title')?.textContent || ''; el.querySelectorAll('.ground,.hd,.ft').forEach((e) => e.remove());
  [...bd.children].forEach((e) => { const r = e.getBoundingClientRect(); if (e.tagName !== 'svg' && r.height && (r.bottom <= box.top || r.top >= box.bottom || r.right <= box.left || r.left >= box.right)) { if (e.textContent.trim()) dropped.push(e.textContent.replace(/\s+/g, ' ').trim().slice(0, 16)); e.remove(); } });
}

/* ---------- 版面自检 ---------- */
function glyphs(card) {
  const out = [], push = (el, ch, q, fs) => out.push({ el, ch, q, fs, x: q.reduce((s, p) => s + p[0], 0) / 4, y: q.reduce((s, p) => s + p[1], 0) / 4 });
  card.querySelectorAll('svg text').forEach((el) => {
    const m = el.getScreenCTM(), k = Math.hypot(m.a, m.b), fs = parseFloat(getComputedStyle(el).fontSize), str = el.textContent;
    for (let i = 0; i < el.getNumberOfChars(); i++) {
      if (!(str[i] || '').trim()) continue;
      const a = el.getStartPositionOfChar(i), b = el.getEndPositionOfChar(i), len = Math.hypot(b.x - a.x, b.y - a.y) || fs, u = [(b.x - a.x) / len, (b.y - a.y) / len], up = [u[1], -u[0]];
      const c = (t, v) => { const x = a.x + u[0] * len * t + up[0] * fs * v, y = a.y + u[1] * len * t + up[1] * fs * v; return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
      push(el, str[i], [c(.06, -.06), c(.94, -.06), c(.94, .8), c(.06, .8)], fs * k);
    }
  });
  const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  for (let t; (t = walk.nextNode());) {
    const own = t.parentElement, el = own.className === 'pt' ? own.parentElement : own; if (own.closest('svg,style') || !t.data.trim()) continue;
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), vertical = cs.writingMode.startsWith('vertical'), r = document.createRange();
    for (let i = 0; i < t.length; i++) {
      if (!t.data[i].trim()) continue;
      r.setStart(t, i); r.setEnd(t, i + 1); const b = r.getBoundingClientRect(), cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2, hh = fs * .43;
      if (!b.width) continue;
      const [x0, x1, y0, y1] = vertical ? [cx - hh, cx + hh, b.top + 1, b.bottom - 1] : [b.left + 1, b.right - 1, cy - hh, cy + hh];
      push(el, t.data[i], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fs);
    }
  }
  return out;
}
const inQuad = (x, y, q) => { let s = 0; for (let i = 0; i < 4; i++) { const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4], c = (bx - ax) * (y - ay) - (by - ay) * (x - ax); if (Math.abs(c) < 1e-6) continue; if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } return true; };
function hit(a, b) { // 分离轴定理：两个旋转矩形是否相交
  for (const q of [a, b]) for (let i = 0; i < 2; i++) { const nx = q[i + 1][1] - q[i][1], ny = q[i][0] - q[i + 1][0], pr = (r) => r.map((p) => p[0] * nx + p[1] * ny), pa = pr(a), pb = pr(b), eps = Math.hypot(nx, ny) * 1.5; if (Math.max(...pa) - eps <= Math.min(...pb) || Math.max(...pb) - eps <= Math.min(...pa)) return false; }
  return true;
}
const px = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), cache = new Map();
const parse = (c) => { if (!cache.has(c)) { px.clearRect(0, 0, 1, 1); px.fillStyle = '#000'; px.fillStyle = c; px.fillRect(0, 0, 1, 1); const d = px.getImageData(0, 0, 1, 1).data; cache.set(c, [d[0], d[1], d[2], d[3] / 255]); } return cache.get(c); };
/** 逐块文字取它脚下的真实背景（色块、SVG 填充、渐变取最不利的一端），计算对比度 */
function legibility(card, g, errors, name, hints) {
  const ext = new Map(); for (const c of g) { const e = ext.get(c.el) || [1e9, -1e9]; ext.set(c.el, [Math.min(e[0], c.x - c.fs / 2), Math.max(e[1], c.x + c.fs / 2)]); }
  /** 单层横向渐变（90deg）：按文字左右两端的位置插值，其余渐变取全部色标 */
  const along = (e, im, el) => {
    const m = im.match(/^linear-gradient\(90deg, (.*)\)$/), st = m && [...m[1].matchAll(/(rgba?\([^)]*\)) ([\d.]+)%/g)].map((x) => [parse(x[1]), +x[2] / 100]); if (!st || st.length < 2 || im.split('linear-gradient').length > 2) return null;
    const r = e.getBoundingClientRect(), at = (x) => { const t = Math.max(0, Math.min(1, (x - scrollX - r.left) / r.width)); let i = 1; while (i < st.length - 1 && st[i][1] < t) i++; const [a, p] = st[i - 1], [b, q] = st[i], f = Math.max(0, Math.min(1, (t - p) / (q - p || 1))); return a.map((v, j) => v + (b[j] - v) * f); }, [x0, x1] = ext.get(el);
    return [0, .25, .5, .75, 1].map((f) => at(x0 + (x1 - x0) * f));
  };
  const over = (top, under) => top.slice(0, 3).map((v, i) => v * top[3] + under[i] * (1 - top[3]));
  /** SVG 渐变：在文字所在的点上插值颜色和不透明度 */
  const atPoint = (e, n, x, y) => {
    const m = e.getScreenCTM().inverse(), p = new DOMPoint(x, y).matrixTransform(m), bb = e.getBBox(), user = n.getAttribute('gradientUnits') === 'userSpaceOnUse', v = (k, d) => parseFloat(n.getAttribute(k) ?? d);
    const [ux, uy] = user ? [p.x, p.y] : [(p.x - bb.x) / (bb.width || 1), (p.y - bb.y) / (bb.height || 1)]; let t;
    if (n.tagName === 'radialGradient') t = Math.hypot(ux - v('cx', .5), uy - v('cy', .5)) / v('r', .5);
    else { const x1 = v('x1', 0), y1 = v('y1', 0), dx = v('x2', 1) - x1, dy = v('y2', 0) - y1; t = ((ux - x1) * dx + (uy - y1) * dy) / (dx * dx + dy * dy || 1); }
    const st = [...n.children].map((q) => { const c = parse(q.getAttribute('stop-color')); return [parseFloat(q.getAttribute('offset')), [...c.slice(0, 3), +(q.getAttribute('stop-opacity') ?? 1)]]; });
    let i = 1; while (i < st.length - 1 && st[i][0] < t) i++; const [a, b] = [st[i - 1], st[i]], f = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1))); return a[1].map((q, j) => q + (b[1][j] - q) * f);
  };
  const by = new Map(); g.forEach((c) => { if (!by.has(c.el)) by.set(c.el, []); by.get(c.el).push(c); });
  by.forEach((all, el) => { const cs = getComputedStyle(el), n = all.length, picks = [...new Set([0, n >> 2, n >> 1, (3 * n) >> 2, n - 1])].map((i) => all[i]); let low = 99, min = 4.5, soft = 1;
    for (const c of picks) {
      scrollTo(Math.max(0, c.x - innerWidth / 2), Math.max(0, c.y - innerHeight / 2));
      const X = c.x - scrollX, Y = c.y - scrollY, stack = document.elementsFromPoint(X, Y), at = stack.findIndex((e) => e === el || el.contains(e)); if (at < 0) continue;
      const layers = [], fillOf = (e) => { const s = getComputedStyle(e), u = s.fill.match(/url\("?#([^")]+)/), q = u && document.getElementById(u[1]); if (q) { const v = atPoint(e, q, X, Y); return [...v.slice(0, 3), v[3] * +s.fillOpacity]; } if (s.fill === 'none') return null; const v = parse(s.fill); return [...v.slice(0, 3), v[3] * +s.fillOpacity]; };
      const cover = stack.slice(0, at).find((e) => !el.contains(e) && !e.contains(el) && !e.closest('text') && (e instanceof SVGGeometryElement ? (fillOf(e)?.[3] || 0) > .5 : parse(getComputedStyle(e).backgroundColor)[3] > .5));
      if (cover) errors.add(`文字被遮挡：${name(el)}`);
      for (const e of stack.slice(at)) {
        const s = getComputedStyle(e); let opts = [];
        if (e instanceof SVGGeometryElement) { const v = fillOf(e); if (v) opts = [v]; } else if (!(e instanceof SVGElement)) { const im = s.backgroundImage; if (im.includes('linear-gradient')) opts = along(e, im, el) || (im.match(/(rgba?|color)\([^)]*\)/g) || []).map(parse); if (parse(s.backgroundColor)[3]) opts.push(parse(s.backgroundColor)); }
        opts = opts.filter((o) => o[3] > .02); if (!opts.length) continue; layers.push(opts); if (opts.every((o) => o[3] > .98)) break;
      }
      let bgs = [parse(C.bg)]; for (const l of layers.reverse()) bgs = l.flatMap((o) => bgs.map((b) => over(o, b))).slice(0, 24);
      const fg = parse(el.closest('svg') ? cs.fill : cs.color); min = +cs.fontWeight >= 400 && (c.fs >= 32 || (c.fs >= 24 && +cs.fontWeight >= 700)) ? 3 : 4.5; low = Math.min(low, ...bgs.map((b) => ratio(over(fg, b), b))); soft = Math.min(soft, ...bgs.map((b) => apart(over(fg, b), b.slice(0, 3))));
    }
    if (low < min) errors.add(`对比度 ${low.toFixed(2)} 低于 ${min}：${name(el)}`); else if (soft < (min < 4 ? .3 : .38)) hints.add(`明暗差偏小（ΔL ${soft.toFixed(2)}）：${name(el)}，对比度虽已达标，看起来仍会发虚`);
  });
  scrollTo(0, 0);
}
/** 自检。opts.visibleOnly 供动效逐拍检查：跳过隐藏和不透明度低于 .02 的元素，只查越界、压字、穿线、字号和对比度；构图和主角要等画面到齐才有意义，这一模式下不查 */
function lint(opts = {}) {
  const card = document.querySelector('.card'), errors = new Set(), warnings = new Set(); if (!card) return { errors: ['页面中没有 .card'], warnings: [] };
  scrollTo(0, 0);
  const B = card.getBoundingClientRect(), W = B.width, H = B.height, safe = bare ? -1e6 : W > 1500 ? 44 : 34, // 无壳模式按内容裁切，没有安全区
     name = (el) => `「${el.textContent.replace(/\s+/g, ' ').trim().slice(0, 16)}」`, live = opts.visibleOnly ? alive(card) : () => 1, g = glyphs(card).filter((c) => live(c.el) >= .02), root = (el) => el.closest('text') || el;
  for (const c of g) {
    if (c.q.some(([x, y]) => x < safe || x > W - safe || y < safe || y > H - safe)) errors.add(`越出安全区：${name(c.el)}`);
    const floor = c.el.closest('.mi') ? 18 : 20; if (c.fs < floor - .5) errors.add(`字号 ${c.fs.toFixed(1)}px 低于 ${floor}px：${name(c.el)}`);
    const key = c.el.dataset?.in;
    if (key) { const s = document.getElementById(key), m = s.getScreenCTM().inverse(); if (c.q.some(([x, y]) => !s.isPointInFill(new DOMPoint(x, y).matrixTransform(m)))) errors.add(`文字越出所属图形：${name(c.el)}`); }
    const p = c.el.closest('[data-box]');
    if (p) { const b = p.getBoundingClientRect(), i = +p.dataset.box || 8; if (c.q.some(([x, y]) => x < b.left + i || x > b.right - i || y < b.top + i * .7 || y > b.bottom - i * .7)) errors.add(`文字越出所属色块：${name(c.el)}`); }
  }
  for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) if (Math.abs(g[i].x - g[j].x) < 140 && Math.abs(g[i].y - g[j].y) < 140 && root(g[i].el) !== root(g[j].el) && hit(g[i].q, g[j].q)) errors.add(`文字重叠：${name(g[i].el)} 与 ${name(g[j].el)}`);
  /** 画在线后面的垫片（data-cut）已把线遮住或裁断，垫片范围内不算穿过文字；拓扑图和数据图按外框算，其余按实际形状算 */
  const patched = (l, p) => { const s = l.closest('[data-graph],[data-chart]'); return [...(s || l.ownerSVGElement).querySelectorAll('[data-cut]')].some((c) => { if (!(l.compareDocumentPosition(c) & 4)) return false; const r = c.getBoundingClientRect(); return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom && (!!s || c.isPointInFill(new DOMPoint(p.x, p.y).matrixTransform(c.getScreenCTM().inverse()))); }); };
  card.querySelectorAll('[data-line]').forEach((l) => { if (live(l) < .02) return; const m = l.getScreenCTM(), L = l.getTotalLength(); for (let d = 0; d <= L; d += 4) { const p = l.getPointAtLength(d).matrixTransform(m), c = g.find((c) => Math.abs(c.x - p.x) < c.fs && Math.abs(c.y - p.y) < c.fs && inQuad(p.x, p.y, c.q)); if (c && !patched(l, p)) { errors.add(`线条穿过文字：${name(c.el)}`); break; } } });
  card.querySelectorAll('textPath').forEach((t) => { if (live(t) < .02) return; const L = document.querySelector(t.getAttribute('href')).getTotalLength(), n = t.parentNode.getComputedTextLength(); if (n > L) errors.add(`弧上文字超长（${Math.round(n)} > ${Math.round(L)}）：${name(t)}`); });
  const boxes = [...card.querySelectorAll('[data-box]')].filter((e) => live(e) >= .02).map((e) => [e, e.getBoundingClientRect()]);
  boxes.forEach(([a, r], i) => { if (r.left < -1 || r.right > W + 1 || r.bottom > H + 1) errors.add(`色块越出画布：${name(a)}`); boxes.slice(i + 1).forEach(([b, q]) => { if (!a.contains(b) && !b.contains(a) && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) errors.add(`色块重叠：${name(a)} 与 ${name(b)}`); }); });
  legibility(card, opts.visibleOnly ? g.filter((c) => live(c.el) > .95) : g, errors, name, warnings); // 淡入到一半的字本来就看不清，等它到位再查对比度
  // 图标：不压字、不出安全区、不越出所属图形、彼此不重叠、必须加载成功
  const ics = [...card.querySelectorAll('[data-icon]')].filter((e) => live(e) >= .02).map((e) => { const c = e.querySelector(':scope>circle'), r = (c || e.firstElementChild).getBoundingClientRect(), i = c ? r.width * .1 : 0; return { e, r, q: [[r.left + i, r.top + i], [r.right - i, r.top + i], [r.right - i, r.bottom - i], [r.left + i, r.bottom - i]] }; });
  ics.forEach((a, i) => {
    const { r, q, e } = a, im = e.querySelector('image'), who = im ? `「${im.getAttribute('href')}」` : `第 ${i + 1} 个`;
    if (im && (im.dataset.bad || !im.dataset.ok)) errors.add(`图标未加载：${who}，应与 HTML 同目录或在其子目录`);
    if (r.left < safe || r.right > W - safe || r.top < safe || r.bottom > H - safe) errors.add(`图标越出安全区：${who}`);
    const on = g.find((c) => hit(q, c.q)); if (on) errors.add(`图标压字：${who} 与 ${name(on.el)}`);
    if (ics.slice(i + 1).some((b) => hit(q, b.q))) errors.add(`图标重叠：${who}`);
    if (e.dataset.in) { const s = document.getElementById(e.dataset.in), m = s.getScreenCTM().inverse(); if (q.some(([x, y]) => !s.isPointInFill(new DOMPoint(x, y).matrixTransform(m)))) errors.add(`图标越出所属图形：${who}`); }
  });
  if (opts.visibleOnly) return { errors: [...errors], warnings: [...warnings], chars: g.length, minFont: g.length ? +Math.min(...g.map((c) => c.fs)).toFixed(1) : 0, w: W, h: H };
  // 孤字：成段文字的末行只剩 1–2 字；三行以内的短段落放宽到 3 字，因为少一行就能看出来
  const lines = new Map();
  for (const c of g) { if (c.el.closest('svg')) continue; const e = c.el.closest('p,li,dd,td,h1,h2,h3,[data-para]') || c.el; if (!lines.has(e)) lines.set(e, new Map()); const k = Math.round(c.y / 8); lines.get(e).set(k, (lines.get(e).get(k) || 0) + 1); }
  lines.forEach((v, e) => { const l = [...v.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (l.length > 1 && l.at(-1) <= (l.length <= 3 ? 3 : 2) && Math.max(...l) > (l.at(-1) > 2 ? 9 : 5)) warnings.add(`末行只剩 ${l.at(-1)} 字：${name(e)}`); });
  card.querySelectorAll('svg text').forEach((t) => { const m = new Map(); [...t.children].forEach((s) => { const y = s.getAttribute('y'), v = s.textContent.replace(PALL, '').trim().length; m.set(y, (m.get(y) || 0) + v); }); const k = [...m.values()]; if (k.length > 1 && ((k.at(-1) === 1 && Math.max(...k) > 3) || (k.length <= 3 && k.at(-1) <= 3 && Math.max(...k) > 9))) warnings.add(`末行只剩 ${k.at(-1)} 字：${name(t)}`); });
  // 留白：主图区内最高的一条空带
  const bd = card.querySelector('.bd').getBoundingClientRect(), spans = [...g.filter((c) => c.y > bd.top && c.y < bd.bottom).map((c) => [c.y - c.fs / 2, c.y + c.fs / 2]), ...[...card.querySelectorAll('.bd [data-box],.bd img,.bd svg *')].filter((e) => !(e instanceof SVGElement) || e instanceof SVGGeometryElement).map((e) => e.getBoundingClientRect()).map((r) => [r.top, r.bottom])].sort((a, b) => a[0] - b[0]);
  let end = bd.top, gap = 0; for (const [a, b] of spans) { gap = Math.max(gap, a - end); end = Math.max(end, b); } gap = Math.max(gap, bd.bottom - end);
  if (gap > H * .1) warnings.add(`主图区有 ${Math.round(gap)}px 高的空带，检查疏密`);
  // 审美红线：阈值由已裁定的图标定，见 references/visual-grammar.md 第 3 章
  const F = form(card, g, W * H);
  if (F.frames > 4) errors.add(`红线·框太多：装文字的浅框 ${F.frames} 个，上限 4；改用间距、细线或实色块分组`);
  const graph = [...card.querySelectorAll('[data-graph]')], stars = graph.reduce((a, e) => a + +e.dataset.graph, 0);
  if (graph.length && !stars) warnings.add('图中没有主角：给判断所指的节点加 :::hot，或在 Mermaid 文本中写「%% hot: 节点」');
  if (stars > 3) warnings.add(`主角有 ${stars} 个，宜只留 1 个`);
  // 数据图的主角由 data-hot 计数：有主角时不再要求实块或大字；没有主角时照旧按红线判
  const charts = [...card.querySelectorAll('[data-chart]')], hots = charts.map((e) => +e.dataset.hot || 0), lead = hots.some(Boolean);
  if (charts.length && !lead) warnings.add('数据图中没有主角：给判断所指的序列、类别或格子加 hot');
  if (Math.max(0, ...hots) > 1) warnings.add(`一张数据图中有 ${Math.max(...hots)} 个主角，宜只留 1 个`);
  charts.forEach((e) => JSON.parse(e.dataset.warn || '[]').forEach((t) => warnings.add(t)));
  if (!bare && !graph.length && !lead && F.block < 10 && F.leap < 4.5) errors.add(`红线·没有主角：最大实块 ${F.block}%（下限 10%），字号跳跃 ${F.leap} 倍（下限 4.5），至少满足一项`);
  F.decor.forEach((d) => errors.add(`红线·装饰：${d}`));
  craft(card, g, { errors, warnings, name, W, H }); compose(card, { errors, warnings, W, H });
  if (!bare && card.classList.contains('air') && (F.tones < 4 || F.pitch < 3)) warnings.add(`景深不足：浓淡 ${F.tones} 种（宜不少于 4），字阶 ${F.pitch}/3（大而轻、浓而重、小而密）`);
  if (dropped.length) warnings.add(`主图区以外的文字不导出：${dropped.map((t) => `「${t}」`).join('、')}`);
  const cap = Math.round(W > H * 1.25 ? 620 * Math.max(1, W * H / 2073600) : 520 * Math.max(1, W * H / 1555200)); if (g.length > cap) warnings.add(`全图 ${g.length} 字，超过上限 ${cap}`);
  return { errors: [...errors], warnings: [...warnings], form: F, chars: g.length, minFont: +Math.min(...g.map((c) => c.fs)).toFixed(1), w: W, h: H };
}
/** 元素连同祖先的实际不透明度；隐藏的记 0 */
const alive = (card) => { const m = new Map(), one = (e) => { if (!e || e === card.parentElement) return 1; if (!m.has(e)) { const s = getComputedStyle(e); m.set(e, s.display === 'none' || s.visibility === 'hidden' ? 0 : +s.opacity * one(e.parentElement)); } return m.get(e); }; return one; };
/** 构图检查：只看用了 k.layout、k.facet 和新图型的卡 */
function compose(card, { errors, warnings }) {
  const all = (q, r = card) => [...r.querySelectorAll(q)], box = (e) => e.getBoundingClientRect(), panels = all('[data-panel]').filter((e) => !e.querySelector('[data-panel]')), size = (e) => box(e).width * box(e).height, hot = (e) => all('[data-chart],[data-graph]', e).some((q) => +q.dataset.hot || +q.dataset.graph);
  // L-1 面板数
  if (panels.length > 3) errors.add(`L-1 panel-cap：逻辑面板 ${panels.length} 个，上限 3 个；删去不直接证明主判断的面板，或拆成两张卡`);
  const heads = panels.filter((e) => e.dataset.panel !== 'peer' && e.hasAttribute('data-headed')); if (heads.length > 1 && heads.every((e) => Math.abs(box(e).width - box(heads[0]).width) < 3 && Math.abs(box(e).height - box(heads[0]).height) < 3)) errors.add(`L-1 panel-cap：${heads.length} 个面板等宽等高、各带标题，像仪表盘；改用 k.facet，或分出主次`);
  all('[data-facet]').forEach((e) => { const n = all('[data-domain]', e).length; if (n > 12) errors.add(`L-1 panel-cap：同尺小多图 ${n} 格，上限 12 格`); });
  // L-4 共用标度
  all('[data-facet]').forEach((e) => { const l = all('[data-domain]', e).map((q) => q.dataset.domain), [lo, hi] = (l[0] || '0 0').split(' ').map(Number); if (new Set(l).size > 1) errors.add(`L-4 shared-domain：各格的数值范围不同（${[...new Set(l)].map((q) => q.replace(' ', ' 至 ')).join('；')}），高低不能相比；去掉单格的 domain，由 k.facet 统一计算`); else if (/bar|area/.test(e.dataset.facet) && (lo > 0 || hi < 0)) errors.add(`L-4 shared-domain：用长度或面积表示数值时须含零基线，当前从 ${lo} 起`); });
  // L-2 主次
  const lead = panels.find((e) => e.dataset.panel === 'lead'), rest = panels.filter((e) => e.dataset.panel === 'support'); if (lead && rest.length) { const s = size(lead) / panels.reduce((a, e) => a + size(e), 0); if (s < .55) warnings.add(`L-2 hero-energy：主面板只占 ${Math.round(s * 100)}%，宜不低于 55%`); }
  rest.forEach((e) => { if (e.dataset.hero !== '1' && hot(e)) warnings.add('L-2 hero-energy：支撑面板里出现了主角；主角只放主面板'); });
  // L-3 栅格：只查面板边和登记过的文字锚点，拓扑连线、曲线和极坐标不查
  const grid = card.querySelector('[data-grid]'); if (grid) { const [off, cw, gut, n] = grid.dataset.grid.split(' ').map(Number), x0 = box(grid).left + off, at = all('[data-snap]').flatMap((e) => { const m = e.getScreenCTM?.(), v = e.dataset.snap.split(' ').map(Number); return m && e.localName !== 'svg' ? v.map((x) => m.a * x + m.e) : [box(e).left, box(e).right]; }), cols = Array.from({ length: n }, (_, i) => [x0 + i * (cw + gut), x0 + i * (cw + gut) + cw]).flat(), ok = at.filter((x) => cols.some((c) => Math.abs(c - x) <= 2) || Math.abs(x - Math.round(x / 4) * 4) < .5).length; if (at.length && ok / at.length < .85) warnings.add(`L-3 grid-snap：只有 ${Math.round(ok / at.length * 100)}% 的面板边和文字锚点落在栅格上，宜不低于 85%；用 k.grid().span() 和 snap4() 定位`); }
  // L-5 语义分组：新图型缺项算错误，旧模块只提醒
  const seen = new Set(); all('.bd [data-id]').forEach((e) => { const d = e.dataset, wave = e.closest('[data-wave]'), bad = []; if (seen.has(d.id)) bad.push('重名'); seen.add(d.id); if (!/^\d+$/.test(d.step || '')) bad.push('data-step 不是非负整数'); if (!ROLES.includes(d.role)) bad.push(`data-role 为 ${d.role}`); if (!TIERS.includes(d.tier)) bad.push(`data-tier 为 ${d.tier}`); if (wave && e.localName === 'g' && !/^-?[\d.]+ -?[\d.]+$/.test(d.origin || '')) bad.push('缺 data-origin'); if (wave && ['bar', 'counter'].includes(d.role) && !Number.isFinite(parseFloat(d.v))) bad.push('缺 data-v'); if (bad.length) (wave ? errors : warnings).add(`L-5 stage2-hooks：${d.id} ${bad.join('、')}`); });
  all('[data-wave]').forEach((e) => { if (!all('[data-id]', e).length) errors.add(`L-5 stage2-hooks：${e.dataset.wave} 没有语义分组`); });
}
/** 工艺检查：连线与标题、数据点叠压为错误；其余为提醒。对比度的硬门槛只有 WCAG 2.2，感知明度差（OKLab ΔL）只作提醒 */
function craft(card, g, { errors, warnings, name, W, H }) {
  const box = (e) => e.getBoundingClientRect(), css = (e) => getComputedStyle(e), all = (q, root = card) => [...root.querySelectorAll(q)], bd = card.querySelector('.bd'), bg = parse(C.bg).slice(0, 3);
  // 连线不进分组标题的禁入区
  all('[data-keep]').forEach((t) => { const r = box(t), G = t.closest('svg'), hits = all('[data-line]', G).some((l) => { const m = l.getScreenCTM(), L = l.getTotalLength(); for (let d = 0; d <= L; d += 3) { const p = l.getPointAtLength(d).matrixTransform(m); if (p.x > r.left - 16 && p.x < r.right + 16 && p.y > r.top - 8 && p.y < r.bottom + 8) return true; } return false; }); if (hits) errors.add(`连线压分组标题：${name(t)}；调换节点次序，或缩短标题`); });
  // 数据点叠压
  all('[data-chart]').forEach((c) => { const q = all('[data-dot]', c).map((e) => { const r = box(e); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2, r.width / 2]; }); let n = 0; q.forEach((a, i) => q.slice(i + 1).forEach((b) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < a[2] + b[2] && lens(a[2], b[2], d) > .3) n++; })); if (n) errors.add(`数据点叠压超过三成：${n} 对；减少点数、放大画幅，或合并相同的值`); });
  // 标点：40px 以上的字，句逗后面不应再空半格
  const loose = new Set(); g.forEach((a, i) => { const b = g[i + 1]; if (!b || b.el !== a.el || a.fs < 39 || !PT.includes(a.ch) || Math.abs(a.y - b.y) > a.fs * .4) return; if (b.x - a.x > a.fs * .86 + b.fs * .1) loose.add(name(a.el)); }); loose.forEach((t) => warnings.add(`大字标点没有收紧：${t}；用 k.T 或 .title 排大字`));
  // 细字：300 及以下须 ≥36px，且对比度 ≥5.5
  const thin = new Set(); g.forEach((a) => { if (thin.has(a.el)) return; const s = css(a.el); if (+s.fontWeight > 300) return; thin.add(a.el); const inside = a.el.dataset?.in || a.el.closest('[data-box]'); if (a.fs < 35.5) warnings.add(`细字太小：${name(a.el)} ${Math.round(a.fs)}px，字重 ${s.fontWeight} 须不小于 36px`); else if (!inside && !dualGround(card) && ratio(parse(a.el.closest('svg') ? s.fill : s.color), bg) < 5.5 && ratio(parse(a.el.closest('svg') ? s.fill : s.color), bg) > 1.6) warnings.add(`细字太淡：${name(a.el)}，对比度须不低于 5.5`); });
  // 字号档数：同一档内允许 1px 的取整误差
  const tiers = [...new Set(g.filter((q) => q.el.closest('.bd')).map((q) => Math.round(q.fs)))].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1); if (tiers.length > 6) warnings.add(`主图用了 ${tiers.length} 档字号（${tiers.join('、')}），宜不超过 6 档`);
  // 引针：最短 32px，最长不超过最短的 2.5 倍
  const lead = all('[data-lead]').map((l) => l.getTotalLength()), lo = Math.min(...lead), hi = Math.max(...lead); if (lead.length && lo < 32) warnings.add(`引针太短：最短 ${Math.round(lo)}px，宜不小于 32px`); if (lead.length > 2 && hi / lo > 2.5) warnings.add(`引针长短不齐：${Math.round(lo)}–${Math.round(hi)}px，宜不超过 2.5 倍`);
  if (all('[data-halo]').length > 1) warnings.add(`空气层用了 ${all('[data-halo]').length} 处，宜只用 1 处`);
  // 离谱的颜色：不在焦点色、纸色色相附近，也不是风格自带的颜色
  const own = [C.accent, C.second, C.third, C.deep, C.ink, C.bg, C.paper, ...Object.values(C.status)].map(lch).filter((q) => q[1] >= .04).map((q) => q[2]), far = new Map(), off = (h) => Math.min(...own.map((o) => Math.abs(((h - o + 540) % 360) - 180))) > 32;
  const marks = all('svg *', bd).filter((e) => e instanceof SVGGeometryElement && !e.closest('[data-icon],[data-shadow],defs')); marks.forEach((e) => { const s = css(e); for (const v of [s.fill, s.stroke]) { if (v === 'none' || v.includes('url')) continue; const q = parse(v); if (q[3] < .1) continue; const [, c, h] = lch(q.slice(0, 3)); if (c >= .06 && off(h)) far.set(v, (far.get(v) || 0) + 1); } }); if (far.size) warnings.add(`${far.size} 种颜色不在色阶上：${[...far.keys()].slice(0, 3).join('、')}；用 k.fillAt、k.ramp 或风格自带的颜色`);
  // 主角够不够显眼：面积、与底色的明度差、彩度三项，至少一项要明显胜过陪衬
  const A = lch(C.accent), near = (q) => { const [L, c, h] = lch(q); return A[1] < .04 ? Math.abs(L - A[0]) < .06 && c < .04 : c > A[1] * .35 && Math.abs(((h - A[2] + 540) % 360) - 180) < 20; };
  all('[data-chart],[data-graph]').forEach((c) => {
    if (!(+c.dataset.hot || +c.dataset.graph)) return; const star = [], rest = []; all('path,rect,circle,polygon,ellipse', c).forEach((e) => { if (e.closest('[data-icon],[data-shadow],defs') || e.hasAttribute('data-cut')) return; const bare = c.dataset.chart && !e.hasAttribute('data-mark'); const s = css(e), r = box(e), one = (v, area, op, edge) => { let q; if (v.includes('url')) { const n = document.getElementById(v.match(/#([^")]+)/)[1]), st = n && [...n.children]; if (!st?.length) return; q = st.map((z) => [...parse(z.getAttribute('stop-color')).slice(0, 3), +(z.getAttribute('stop-opacity') ?? 1)]).sort((x, y) => lch(y.slice(0, 3))[1] * y[3] - lch(x.slice(0, 3))[1] * x[3])[0]; } else q = parse(v); const a = q[3] * op; if (a < .05 || !area) return; const col = q.slice(0, 3).map((x, i) => x * a + bg[i] * (1 - a)), dl = apart(col, C.bg), ch = lch(col)[1]; if (dl < .02 && ch < .02) return; if (bare && edge && !near(col)) return; (near(col) ? star : rest).push({ area, dl, ch, e: area * (dl + ch) }); };
      if (s.fill !== 'none' && (!e.hasAttribute('data-line') || e.hasAttribute('data-mark'))) one(s.fill, r.width * r.height * (/circle|ellipse/.test(e.localName) ? .785 : 1), +s.fillOpacity); if (s.stroke !== 'none') one(s.stroke, e.getTotalLength() * parseFloat(s.strokeWidth), +s.strokeOpacity, true); });
    if (!star.length) { if (c.dataset.chart && contrast(C.accent, C.bg) >= 2) warnings.add('图里标了主角，却没有一处用焦点色'); return; } if (!rest.length) return; const top = (l, k) => Math.max(...l.map((q) => q[k])), big = top(star, 'area') >= top(rest, 'area') * .8, deep = top(star, 'dl') >= top(rest, 'dl') * 1.1, rich = top(star, 'ch') >= top(rest, 'ch') + .05; if (!big && !deep && !rich) warnings.add('主角不够显眼：面积、明度差、彩度都没有明显胜过陪衬；把陪衬调淡，或放大主角');
    const e = (l) => l.reduce((a, q) => a + q.e, 0), share = e(star) / (e(star) + e(rest)); if (share < .04) warnings.add(`主角只占全图视觉能量的 ${(share * 100).toFixed(1)}%，宜不低于 4%：把陪衬调淡`);
  });
}
const dualGround = (card) => card.dataset.dual === '1' || !!card.querySelector('.ground')?.style.height || (card.dataset.style === 'growth-vermilion' && !card.classList.contains('plain'));
/** 构图读数：frames 为装文字的浅框或描边框个数（开口弧线和前浓后淡的椭圆边是透视轨道，不算框），solids 为装文字的实色块个数，block 为最大实色块占画布的百分比，leap 为最大字号与正文字号（字数最多的一档）之比 */
function form(card, g, area) {
  let frames = 0, solids = 0, block = 0; const bg = parse(C.bg), dual = card.dataset.dual === '1', main = card.querySelector('.bd').getBoundingClientRect();
  /** 祖先的不透明度连乘，算到卡片为止 */
  const fades = new Map(), fade = (e) => { if (!e || e === card) return 1; if (!fades.has(e)) fades.set(e, +getComputedStyle(e).opacity * fade(e.parentElement)); return fades.get(e); };
  card.querySelectorAll('.bd *,.ground,.ground *').forEach((e) => {
    const s = getComputedStyle(e), vec = e instanceof SVGGeometryElement; if ((e instanceof SVGElement && !vec) || e.hasAttribute('data-line') || e.closest('[data-icon]')) return;
    const r = e.getBoundingClientRect(), a = r.width * r.height / area; if (a < .003) return;
    const op = fade(e) * (vec ? +s.fillOpacity : 1), gn = vec && s.fill.includes('url') && document.getElementById(s.fill.match(/#([^")]+)/)[1]), grad = !!gn, dens = gn ? [...gn.children].filter((q) => { const v = parse(q.getAttribute('stop-color')), o = +(q.getAttribute('stop-opacity') ?? 1) * op; return ratio(v.slice(0, 3).map((x, i) => x * o + bg[i] * (1 - o)), bg) >= 1.5; }).length / gn.children.length : 1, c = (vec ? (s.fill === 'none' || grad ? [0, 0, 0, 0] : parse(s.fill)) : parse(s.backgroundColor)).map((v, i) => (i === 3 ? v * op : v)), edge = vec ? s.stroke !== 'none' && !(/^(path|ellipse|circle)$/.test(e.tagName) && (s.stroke.includes('url') || (e.tagName === 'path' && !/z/i.test(e.getAttribute('d'))))) : parseFloat(s.borderLeftWidth) > .5 && parseFloat(s.borderTopWidth) > .5 && s.borderLeftStyle !== 'none', solid = (grad && dens >= .5) || (c[3] > .5 && (ratio(c, bg) >= 1.5 || Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) > 110));
    if (grad && !solid) return; if (!solid && !edge && !(c[3] > .5 && ratio(c, bg) > 1.02)) return;
    let m = 1; if (vec) { const n = 24; let k = 0; const inv = e.getScreenCTM().inverse(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (e.isPointInFill(new DOMPoint(r.left + r.width * (i + .5) / n, r.top + r.height * (j + .5) / n).matrixTransform(inv))) k++; m = k / n / n; }
    if (solid) block = Math.max(block, e.matches('.ground') ? Math.max(0, Math.min(r.bottom, main.bottom) - main.top) * r.width / area : a * m); // 满幅页眉色块只算压在主图区里的那一段，单纯的页眉不是主角
    if (g.filter((q) => q.x > r.left && q.x < r.right && q.y > r.top && q.y < r.bottom).length < 2) return;
    solid ? solids++ : e.closest('[data-graph]') || e.hasAttribute('data-plane') || e.hasAttribute('data-mark') ? 0 : frames++; // 拓扑图的节点、k.iso 的层面和数据图的图元（data-mark：柱、格、块、带）是内容本身，不算装饰框；数据图里另加的框照常计数
  });
  /* 装饰：投影、模糊、跨色相渐变 */
  const hue = (q) => { const [, c, h] = lch(q.slice(0, 3).map((v, i) => v * (q[3] ?? 1) + bg[i] * (1 - (q[3] ?? 1)))); return c < .05 ? null : h; }, decor = new Set(); // 按叠到底色以后的实际颜色算，灰和近白不算色相
  const wide = (cs) => { const h = cs.map(hue).filter((v) => v !== null); return h.some((a) => h.some((b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b)) > 40)); };
  card.querySelectorAll('*').forEach((e) => { const s = getComputedStyle(e); if (s.boxShadow !== 'none' || s.textShadow !== 'none' || s.filter !== 'none' || s.backdropFilter !== 'none') decor.add('投影或模糊'); const m = s.backgroundImage.includes('linear-gradient') && s.backgroundImage.match(/(rgba?|color)\([^)]*\)/g); if (m && wide(m.map(parse))) decor.add('跨色相渐变'); });
  const gs = [...card.querySelectorAll('linearGradient,radialGradient')].filter((n) => !n.closest('[data-icon],[data-shadow]')), hues = gs.map((n) => [...n.children].map((q) => [...parse(q.getAttribute('stop-color')).slice(0, 3), +(q.getAttribute('stop-opacity') ?? 1)]));
  if (hues.some(wide)) decor.add('跨色相渐变'); else if (!dual && wide(hues.flat())) decor.add('一页用了两种焦点色；正反对照的双栏图应写 dualHue: true');
  const t = {}; g.forEach((q) => { const k = Math.round(q.fs); t[k] = (t[k] || 0) + 1; }); const base = +Object.entries(t).filter((q) => q[1] >= g.length * .2).map((q) => +q[0]).concat(Object.entries(t).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 24).sort((a, b) => a - b)[0]; // 正文字号：占到两成字数的各档里最小的一档
  /* 字阶：大而轻、浓而重、小而密是否同时出现 */
  const w = (q) => +getComputedStyle(q.el).fontWeight, big = g.filter((q) => q.fs >= base * 1.3), pitch = { light: big.some((q) => w(q) <= 300), heavy: big.some((q) => w(q) >= 800), micro: g.some((q) => q.fs <= 20.5) };
  return { frames, solids, tones: new Set(hues.flat().map((q) => Math.round(lch(q.slice(0, 3).map((v, i) => v * q[3] + bg[i] * (1 - q[3])))[0] * 14))).size, pitch: Object.values(pitch).filter(Boolean).length, decor: [...decor], block: +(block * 100).toFixed(1), leap: +(Math.max(base, ...g.map((q) => q.fs)) / base).toFixed(1) };
}
function report(r) {
  window.CARD_LINT = r;
  if (!ENV.report) { if (r.errors.length || r.warnings.length) console.warn('[infographic-cards]', r); return; }
  if (bare && !failed) { let b; try { b = window.CARD_BARE({ ...ENV, bg: C.bg.toUpperCase() }); } catch (e) { b = { w: 0, h: 0, errors: [`导出中断：${e.message}`] }; } if (ENV.shot) return; const none = !(b.w > 24 && b.h > 24); r = { ...r, errors: [...r.errors, ...b.errors, ...(none && !b.errors.length ? ['主图区没有可导出的图形'] : [])], bare: none ? null : b }; }
  const dom = document.documentElement.cloneNode(true); dom.querySelectorAll('script').forEach((s) => s.remove());
  const x = new XMLHttpRequest(); x.open('POST', ENV.report, false); // 同步：保证截图前已回传
  x.send(JSON.stringify({ ...r, dom: '<!doctype html>\n' + dom.outerHTML }));
}
addEventListener('load', () => { if (failed) return; let r; try { r = lint(); } catch (e) { r = { errors: [`自检中断：${e.message}`], warnings: [] }; } report(r); });
window.Card = { render, lib: (o) => Object.assign(LIB, o), annotate: (f) => { ANNO = f; }, styles: STYLES, lint };
})();
