/* infographic-cards 内核：风格令牌、几何原语、卡片外壳、版面自检。零依赖。
   拓扑模块在 blocks.js。角度：0° 向右，顺时针为正。 */
(() => {
'use strict';
const ENV = window.CARD_ENV || {};

/* ---------- 颜色运算 ---------- */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
/** t=0 得 a，t=1 得 b */
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lumOf = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lumOf(a), lumOf(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const contrast = (a, b) => ratio(rgb(a), rgb(b));
/** 把 c 朝可读方向推，直到与 bg 的对比度达到 min */
const legible = (c, bg, min = 4.6) => { const to = lumOf(rgb(bg)) > .3 ? '#000000' : '#ffffff'; for (let i = 0; i < 40 && contrast(c, bg) < min; i++) c = mix(c, to, .06); return c; };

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
let C = {}, S = '', bare = false;
function applyStyle(name, accent, surface) {
  let s = STYLES[name]; if (!s) throw new Error(`未知风格 ${name}；可用：${Object.keys(STYLES).join(' / ')}`);
  if (accent && !/^#[0-9a-f]{6}$/i.test(accent)) throw new Error('accent 须为 #RRGGBB');
  S = name; let a = accent || (STYLES[name].accent); if (bare) { s = onHost(s, a, surface); if (surface === 'dark') a = s.accent; } const dark = lumOf(rgb(s.bg)) < .2;
  C = { ...s, accent: a, shade: a === s.accent ? s.deep : mix(a, '#000000', .74), dark, text: legible(a, s.bg), text2: legible(s.second, s.bg, 5.6), t1: mix(a, s.bg, .28), t2: mix(a, s.bg, .52), t3: mix(a, s.bg, .76), t4: mix(a, s.bg, .9), status: STATUS };
  const v = { ...Object.fromEntries(['bg', 'paper', 'ink', 'body', 'mute', 'line', 'accent', 'second', 'third', 'deep', 'text', 'text2', 't1', 't2', 't3', 't4'].map((k) => [k, C[k]])), 'on-accent': on(a), 'on-second': on(s.second), 'on-deep': on(s.deep) };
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
const f = (n) => Math.round(n * 100) / 100;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const seg = 'Segmenter' in Intl ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
const TAIL = /^[，。、；：！？）》」”…·%]/, HEADC = /[（《「“]$/;
/** 切成不可再拆的词：标点跟随前词，拉丁词组中的连字符与数字单位不拆 */
const words = (s) => (seg ? [...seg.segment(s)].map((w) => w.segment) : [...s]).reduce((a, w) => { const p = a.at(-1); if (p !== undefined && (TAIL.test(w) || HEADC.test(p) || (/[\w.\/@≤≥+\-]$/.test(p) && /^[\w.\/%+\-]/.test(w)))) a[a.length - 1] += w; else a.push(w); return a; }, []);
/** HTML 文字：按词断行；**强调**；`等宽`；\n 换行 */
const rich = (s) => String(s ?? '').split(/(\*\*|`|\n)/).reduce((st, w) => {
  if (w === '**') { st.o += st.b ? '</em>' : '<em>'; st.b = !st.b; } else if (w === '`') { st.o += st.c ? '</code>' : '<code>'; st.c = !st.c; } else if (w === '\n') st.o += '<br>';
  else st.o += st.c ? esc(w) : words(w).map(esc).join('<wbr>');
  return st; }, { o: '', b: false, c: false }).o;
const meter = document.createElement('canvas').getContext('2d');
const cssVar = (n) => (n === '--display' ? cssVar(S === 'editorial-ivory' ? '--serif' : '--sans') : getComputedStyle(document.documentElement).getPropertyValue(n).trim()); // --display 只定义在卡片上，按风格取根节点的字体
const measure = (s, size, weight = 400, font = '--sans') => { meter.font = `${weight} ${size}px ${cssVar(font)}`; return meter.measureText(s).width; };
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
const paint = (o) => `style="${o.color ? `stroke:${o.color};` : ''}${o.width ? `stroke-width:${o.width}` : ''}"`;
function arcArrow(cx, cy, r, a0, a1, o = {}) {
  const s = o.head || 15, dir = a1 > a0 ? 1 : -1, d = s * .7 / r * 180 / Math.PI * dir, [x, y] = P(cx, cy, r, a1);
  return path(arcD(cx, cy, r, a0, a1 - d), paint(o), o.cls) + tip(x, y, a1 + 90 * dir - d / 2, s, o.color);
}
/** 直线箭头；o.both 为双向 */
function arrow(x1, y1, x2, y2, o = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, s = o.head || 15, [bx, by] = P(x2, y2, s * .7, a + 180), [ax, ay] = o.both ? P(x1, y1, s * .7, a) : [x1, y1];
  return line(ax, ay, bx, by, paint(o), o.cls) + tip(x2, y2, a, s, o.color) + (o.both ? tip(x1, y1, a + 180, s, o.color) : '');
}
/** 折线箭头，拐角带圆角 */
function elbow(p, o = {}) {
  const r = o.r ?? 12, n = p.length; let d = `M${pts([p[0]])}`;
  for (let i = 1; i < n - 1; i++) { const u = (a, b, t) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(t, L / 2) / L; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }; d += `L${pts([u(p[i], p[i - 1], r)])}Q${pts([p[i], u(p[i], p[i + 1], r)])}`; }
  const e = p[n - 1], q = p[n - 2], a = Math.atan2(e[1] - q[1], e[0] - q[0]) * 180 / Math.PI, s = o.head ?? 15, b = s ? P(e[0], e[1], s * .7, a + 180) : e;
  return path(`${d}L${pts([b])}`, paint(o), o.cls) + (s ? tip(e[0], e[1], a, s, o.color) : '');
}
/** 沿弧文字；下半圈自动反向，保持正立 */
function arcText(cx, cy, r, mid, str, o = {}) {
  const size = o.size || 24, m = ((mid % 360) + 360) % 360, low = m > 10 && m < 170, k = id('p'), sp = o.span || 60, rr = low ? r + size * .36 : r - size * .36;
  return `<path id="${k}" d="${low ? arcD(cx, cy, rr, mid + sp / 2, mid - sp / 2) : arcD(cx, cy, rr, mid - sp / 2, mid + sp / 2)}" fill="none"/><text class="${o.cls || 'w4'}" font-size="${size}" text-anchor="middle" letter-spacing="${o.ls ?? 1}" style="fill:${o.fill || C.body}"><textPath href="#${k}" startOffset="50%">${esc(str)}</textPath></text>`;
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
  const size = o.size || 24, lh = o.lh || size * 1.45, cls = o.cls || 'w4', w = +(cls.match(/w(\d)/)?.[1] || 4) * 100, ls = Array.isArray(str) ? str : o.width ? wrap(str, o.width, size, w) : String(str).split('\n');
  const y0 = (o.top ? y : y - (ls.length - 1) * lh / 2) + size * .36;
  let ic = ''; if (o.icon) { const z = o.iconSize || size * 1.2, gap = size * .4, tw = Math.max(...ls.map((l) => measure(l, size, w, /\bds\b/.test(cls) ? '--display' : '--sans'))), an = o.anchor || 'middle', x0 = an === 'start' ? x : an === 'end' ? x - tw - gap - z : x - (tw + gap + z) / 2; ic = icon(o.icon, x0 + z / 2, y0 - size * .36, z, { dark: lightInk(o.fill || C.ink), inside: o.inside }); x += an === 'start' ? z + gap : an === 'end' ? 0 : (z + gap) / 2; }
  return ic + `<text class="${cls}" font-size="${size}" text-anchor="${o.anchor || 'middle'}" ${o.ls ? `letter-spacing="${o.ls}"` : ''} ${o.inside ? `data-in="${o.inside}"` : ''} ${o.fill ? `style="fill:${o.fill}"` : ''} ${o.rot ? `transform="rotate(${f(o.rot)} ${f(x)} ${f(y)})"` : ''}>${ls.map((l, i) => `<tspan x="${f(x)}" y="${f(y0 + i * lh)}">${esc(l)}</tspan>`).join('')}</text>`;
}
const grad = (stops, o = {}) => { const k = id('g'); return [k, `<linearGradient id="${k}" ${o.user ? 'gradientUnits="userSpaceOnUse"' : ''} x1="${o.x1 ?? 0}" y1="${o.y1 ?? 0}" x2="${o.x2 ?? 0}" y2="${o.y2 ?? 1}">${stops.map(([p, c, a = 1]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`]; };
/** 按像素绘制，1 个单位 = 1px，不缩放，字号即成品字号 */
const draw = (w, h, body, attr = '') => `<svg class="px" width="${f(w)}" height="${f(h)}" viewBox="0 0 ${f(w)} ${f(h)}" ${attr}>${body}</svg>`;
const need = (c, msg) => { if (!c) throw new Error(msg); };
const count = (l, lo, hi, n) => need(Array.isArray(l) && l.length >= lo && l.length <= hi, `${n} 须为 ${lo}–${hi} 项，当前 ${l?.length}`);

/* ---------- 外壳 ---------- */
/** 也可直接写像素，如 '2560x1440' */
const SIZES = { '3x4': [1080, 1440], '1x1': [1080, 1080], '16x9': [1920, 1080] };
const LIB = {};
const kit = (w, h, auto = false) => ({ w, h, auto, style: S, C, bare, ground, P, T, f, esc, rich, pts, poly, circle, rect, path, line, arcD, arcArrow, arrow, elbow, arcText, sector, tip, icon, ico, grad, draw, wrap, measure, mix, on, contrast, legible, id, need, count, ...LIB });
let failed = false;
function render(spec) {
  try {
    bare = !!(ENV.bare || spec.bare); applyStyle(ENV.style || spec.style, ENV.accent || spec.accent, ENV.surface || spec.surface || 'light');
    const size = ENV.size || spec.size || '3x4', auto = size === 'auto' && !(ENV.w && ENV.h);
    if (ENV.font) ['--sans', '--serif'].forEach((n) => document.documentElement.style.setProperty(n, ENV.font));
    const own = auto && natural(spec), [w, h] = ENV.w && ENV.h ? [ENV.w, ENV.h] : auto ? ratio3(spec, own) : SIZES[size] || (/^\d{3,}x\d{3,}$/.test(size) && size.split('x').map(Number)) || need(0, `未知画幅 ${size}`);
    const el = shell(spec, w, h), bd = el.querySelector('.bd'), box = auto && bare ? new DOMRect(0, 0, ...own) : bd.getBoundingClientRect(); // 先排好页眉页脚，再把剩余的真实像素交给主图
    bd.innerHTML = auto && bare ? spec.body(kit(0, 0, true)) : spec.body(kit(box.width, box.height));
    if (S === 'growth-vermilion' && bd.querySelector('[data-graph],[data-free],[data-chart]') && !/--hero/.test(spec.vars || '')) el.style.setProperty('--hero', `${Math.round(box.top - 16)}px`); // 拓扑图、数据图和 extra.js 的图型不压在色块交界上
    if (bare) strip(el, bd, box);
  } catch (e) { failed = true; document.body.innerHTML = `<pre style="font:28px monospace;padding:40px;white-space:pre-wrap">${esc(e.stack || e)}</pre>`; report({ errors: [`生成失败：${e.message}`], warnings: [] }); throw e; }
}
/** 画布、页眉、页脚；主图区留空 */
function shell(spec, w, h) {
  const kind = w / h > 1.25 ? 'wide' : w / h > .9 ? 'square' : 'tall', el = document.createElement('main');
  el.className = `card ${kind}${spec.back ? ' air' : ''}`; el.dataset.style = S; el.style.cssText = `width:${w}px;height:${h}px;${spec.vars || ''}`;
  el.innerHTML = `${spec.css ? `<style>${spec.css}</style>` : ''}<div class="ground">${spec.split ? `<div style="position:absolute;inset:0 0 0 50%;background:${spec.split === true ? C.accent : spec.split}"></div>` : ''}${spec.back && !bare ? spec.back(kit(w, h)) : ''}</div>
    ${spec.title || spec.kicker || spec.meta || spec.lede ? '<header class="hd">' : '<header class="hd" style="display:none">'}${spec.kicker || spec.meta ? `<div class="kick"><span>${spec.mark ? `<i class="mark">${spec.mark}</i>` : ''}${esc(spec.kicker || '')}</span>${spec.meta ? `<span class="meta">${esc(spec.meta)}</span>` : ''}</div>` : ''}${spec.title ? `<h1 class="title">${rich(spec.title)}</h1>` : ''}${spec.lede ? `<p class="lede">${rich(spec.lede)}</p>` : ''}</header>
    <section class="bd"></section>
    <footer class="ft">${spec.claim ? `<p class="claim">${rich(spec.claim)}</p>` : ''}${spec.note ? `<p class="src">${rich(spec.note)}</p>` : ''}${spec.brand ? `<span class="by">${esc(spec.brand)}</span>` : ''}</footer>`;
  document.body.append(el); return el;
}
/** size 为 'auto'：先不限宽高画一遍，取图的自然尺寸 */
function natural(spec) {
  const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden'; document.body.append(e); e.innerHTML = spec.body(kit(0, 0, true)); const r = e.querySelector('[data-graph]')?.getBoundingClientRect(); e.remove(); need(r?.width > 1, "size: 'auto' 只用于 k.mermaid，且不写 w 和 h"); return [r.width, r.height];
}
/** 完整卡片取 3:4、1:1、16:9 中最合适的一种；图较大时等比放大画布，不缩小文字；三种都空出一半以上时，把画布收窄到图的比例 */
function ratio3(spec, [nw, nh]) {
  const best = Object.values(SIZES).map(([w, h]) => { const e = shell(spec, w, h), b = e.querySelector('.bd').getBoundingClientRect(); e.remove(); const s = Math.max(1, (w + nw - b.width) / w, (h + nh - b.height) / h), bw = b.width + w * (s - 1), bh = b.height + h * (s - 1), q = Math.min(bw / nw, bh / nh, 1.5); return { fill: nw * nh * q * q / bw / bh / s ** .5, size: [Math.ceil(w * s), Math.ceil(h * s)], spare: [bw - nw * q * 1.1, bh - nh * q * 1.16] }; }).sort((a, b) => b.fill - a.fill)[0], [W, H] = best.size;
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
    const el = t.parentElement; if (el.closest('svg,style') || !t.data.trim()) continue;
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
function legibility(card, g, errors, name) {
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
  by.forEach((all, el) => { const cs = getComputedStyle(el), n = all.length, picks = [...new Set([0, n >> 2, n >> 1, (3 * n) >> 2, n - 1])].map((i) => all[i]); let low = 99, min = 4.5;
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
      const fg = parse(el.closest('svg') ? cs.fill : cs.color); min = +cs.fontWeight >= 400 && (c.fs >= 32 || (c.fs >= 24 && +cs.fontWeight >= 700)) ? 3 : 4.5; low = Math.min(low, ...bgs.map((b) => ratio(over(fg, b), b)));
    }
    if (low < min) errors.add(`对比度 ${low.toFixed(2)} 低于 ${min}：${name(el)}`);
  });
  scrollTo(0, 0);
}
function lint() {
  const card = document.querySelector('.card'), errors = new Set(), warnings = new Set(); if (!card) return { errors: ['页面中没有 .card'], warnings: [] };
  scrollTo(0, 0);
  const B = card.getBoundingClientRect(), W = B.width, H = B.height, safe = bare ? -1e6 : W > 1500 ? 44 : 34, // 无壳模式按内容裁切，没有安全区
     name = (el) => `「${el.textContent.replace(/\s+/g, ' ').trim().slice(0, 16)}」`, g = glyphs(card), root = (el) => el.closest('text') || el;
  for (const c of g) {
    if (c.q.some(([x, y]) => x < safe || x > W - safe || y < safe || y > H - safe)) errors.add(`越出安全区：${name(c.el)}`);
    const floor = c.el.closest('.mi') ? 18 : 20; if (c.fs < floor - .5) errors.add(`字号 ${c.fs.toFixed(1)}px 低于 ${floor}px：${name(c.el)}`);
    const key = c.el.dataset?.in;
    if (key) { const s = document.getElementById(key), m = s.getScreenCTM().inverse(); if (c.q.some(([x, y]) => !s.isPointInFill(new DOMPoint(x, y).matrixTransform(m)))) errors.add(`文字越出所属图形：${name(c.el)}`); }
    const p = c.el.closest('[data-box]');
    if (p) { const b = p.getBoundingClientRect(), i = +p.dataset.box || 8; if (c.q.some(([x, y]) => x < b.left + i || x > b.right - i || y < b.top + i * .7 || y > b.bottom - i * .7)) errors.add(`文字越出所属色块：${name(c.el)}`); }
  }
  for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) if (Math.abs(g[i].x - g[j].x) < 140 && Math.abs(g[i].y - g[j].y) < 140 && root(g[i].el) !== root(g[j].el) && hit(g[i].q, g[j].q)) errors.add(`文字重叠：${name(g[i].el)} 与 ${name(g[j].el)}`);
  /** 拓扑图和数据图中，线上标签的垫片（data-cut）已把线遮住或裁断，垫片范围内不算穿过文字 */
  const patched = (l, p) => { const s = l.closest('[data-graph],[data-chart]'); return !!s && [...s.querySelectorAll('[data-cut]')].some((c) => { const r = c.getBoundingClientRect(); return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom && l.compareDocumentPosition(c) & 4; }); };
  card.querySelectorAll('[data-line]').forEach((l) => { const m = l.getScreenCTM(), L = l.getTotalLength(); for (let d = 0; d <= L; d += 4) { const p = l.getPointAtLength(d).matrixTransform(m), c = g.find((c) => Math.abs(c.x - p.x) < c.fs && Math.abs(c.y - p.y) < c.fs && inQuad(p.x, p.y, c.q)); if (c && !patched(l, p)) { errors.add(`线条穿过文字：${name(c.el)}`); break; } } });
  card.querySelectorAll('textPath').forEach((t) => { const L = document.querySelector(t.getAttribute('href')).getTotalLength(), n = t.parentNode.getComputedTextLength(); if (n > L) errors.add(`弧上文字超长（${Math.round(n)} > ${Math.round(L)}）：${name(t)}`); });
  const boxes = [...card.querySelectorAll('[data-box]')].map((e) => [e, e.getBoundingClientRect()]);
  boxes.forEach(([a, r], i) => { if (r.left < -1 || r.right > W + 1 || r.bottom > H + 1) errors.add(`色块越出画布：${name(a)}`); boxes.slice(i + 1).forEach(([b, q]) => { if (!a.contains(b) && !b.contains(a) && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) errors.add(`色块重叠：${name(a)} 与 ${name(b)}`); }); });
  legibility(card, g, errors, name);
  // 图标：不压字、不出安全区、不越出所属图形、彼此不重叠、必须加载成功
  const ics = [...card.querySelectorAll('[data-icon]')].map((e) => { const c = e.querySelector(':scope>circle'), r = (c || e.firstElementChild).getBoundingClientRect(), i = c ? r.width * .1 : 0; return { e, r, q: [[r.left + i, r.top + i], [r.right - i, r.top + i], [r.right - i, r.bottom - i], [r.left + i, r.bottom - i]] }; });
  ics.forEach((a, i) => {
    const { r, q, e } = a, im = e.querySelector('image'), who = im ? `「${im.getAttribute('href')}」` : `第 ${i + 1} 个`;
    if (im && (im.dataset.bad || !im.dataset.ok)) errors.add(`图标未加载：${who}，应与 HTML 同目录或在其子目录`);
    if (r.left < safe || r.right > W - safe || r.top < safe || r.bottom > H - safe) errors.add(`图标越出安全区：${who}`);
    const on = g.find((c) => hit(q, c.q)); if (on) errors.add(`图标压字：${who} 与 ${name(on.el)}`);
    if (ics.slice(i + 1).some((b) => hit(q, b.q))) errors.add(`图标重叠：${who}`);
    if (e.dataset.in) { const s = document.getElementById(e.dataset.in), m = s.getScreenCTM().inverse(); if (q.some(([x, y]) => !s.isPointInFill(new DOMPoint(x, y).matrixTransform(m)))) errors.add(`图标越出所属图形：${who}`); }
  });
  // 孤字：成段文字的末行只剩 1–2 字
  const lines = new Map();
  for (const c of g) { if (c.el.closest('svg')) continue; const e = c.el.closest('p,li,dd,td,h1,h2,h3,[data-para]') || c.el; if (!lines.has(e)) lines.set(e, new Map()); const k = Math.round(c.y / 8); lines.get(e).set(k, (lines.get(e).get(k) || 0) + 1); }
  lines.forEach((v, e) => { const l = [...v.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (l.length > 1 && l.at(-1) <= 2 && Math.max(...l) > 5) warnings.add(`末行只剩 ${l.at(-1)} 字：${name(e)}`); });
  card.querySelectorAll('svg text').forEach((t) => { const k = [...t.children].map((s) => s.textContent.length); if (k.length > 1 && k.at(-1) === 1 && Math.max(...k) > 3) warnings.add(`末行只剩 1 字：${name(t)}`); });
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
  if (!bare && !graph.length && !lead && F.block < 10 && F.leap < 5) errors.add(`红线·没有主角：最大实块 ${F.block}%（下限 10%），字号跳跃 ${F.leap} 倍（下限 5），至少满足一项`);
  F.decor.forEach((d) => errors.add(`红线·装饰：${d}`));
  if (!bare && card.classList.contains('air') && (F.tones < 4 || F.pitch < 3)) warnings.add(`景深不足：浓淡 ${F.tones} 种（宜不少于 4），字阶 ${F.pitch}/3（大而轻、浓而重、小而密）`);
  if (dropped.length) warnings.add(`主图区以外的文字不导出：${dropped.map((t) => `「${t}」`).join('、')}`);
  const cap = Math.round(W > H * 1.25 ? 620 * Math.max(1, W * H / 2073600) : 520 * Math.max(1, W * H / 1555200)); if (g.length > cap) warnings.add(`全图 ${g.length} 字，超过上限 ${cap}`);
  return { errors: [...errors], warnings: [...warnings], form: F, chars: g.length, minFont: +Math.min(...g.map((c) => c.fs)).toFixed(1), w: W, h: H };
}
/** 构图读数：frames 为装文字的浅框或描边框个数（开口弧线和前浓后淡的椭圆边是透视轨道，不算框），solids 为装文字的实色块个数，block 为最大实色块占画布的百分比，leap 为最大字号与正文字号（字数最多的一档）之比 */
function form(card, g, area) {
  let frames = 0, solids = 0, block = 0; const bg = parse(C.bg);
  card.querySelectorAll('.bd *,.ground,.ground *').forEach((e) => {
    const s = getComputedStyle(e), vec = e instanceof SVGGeometryElement; if ((e instanceof SVGElement && !vec) || e.hasAttribute('data-line') || e.closest('[data-icon]')) return;
    const r = e.getBoundingClientRect(), a = r.width * r.height / area; if (a < .003) return;
    const gn = vec && s.fill.includes('url') && document.getElementById(s.fill.match(/#([^")]+)/)[1]), grad = !!gn, dens = gn ? [...gn.children].filter((q) => { const v = parse(q.getAttribute('stop-color')), o = +(q.getAttribute('stop-opacity') ?? 1); return ratio(v.slice(0, 3).map((x, i) => x * o + bg[i] * (1 - o)), bg) >= 1.5; }).length / gn.children.length : 1, c = vec ? (s.fill === 'none' || grad ? [0, 0, 0, 0] : parse(s.fill)) : parse(s.backgroundColor), edge = vec ? s.stroke !== 'none' && !(/^(path|ellipse|circle)$/.test(e.tagName) && (s.stroke.includes('url') || (e.tagName === 'path' && !/z/i.test(e.getAttribute('d'))))) : parseFloat(s.borderLeftWidth) > .5 && parseFloat(s.borderTopWidth) > .5 && s.borderLeftStyle !== 'none', solid = (grad && dens >= .5) || (c[3] > .5 && (ratio(c, bg) >= 1.5 || Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) > 110));
    if (grad && !solid) return; if (!solid && !edge && !(c[3] > .5 && ratio(c, bg) > 1.02)) return;
    let m = 1; if (vec) { const n = 24; let k = 0; const inv = e.getScreenCTM().inverse(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (e.isPointInFill(new DOMPoint(r.left + r.width * (i + .5) / n, r.top + r.height * (j + .5) / n).matrixTransform(inv))) k++; m = k / n / n; }
    if (solid) block = Math.max(block, a * m);
    if (g.filter((q) => q.x > r.left && q.x < r.right && q.y > r.top && q.y < r.bottom).length < 2) return;
    solid ? solids++ : e.closest('[data-graph]') || e.hasAttribute('data-plane') || e.hasAttribute('data-mark') ? 0 : frames++; // 拓扑图的节点、k.iso 的层面和数据图的图元（data-mark：柱、格、块、带）是内容本身，不算装饰框；数据图里另加的框照常计数
  });
  /* 装饰：投影、模糊、跨色相渐变 */
  const hue = ([r, g, b]) => { const x = Math.max(r, g, b), d = x - Math.min(r, g, b); return d < 24 ? null : ((x === r ? (g - b) / d : x === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360; }, decor = new Set();
  const wide = (cs) => { const h = cs.map(hue).filter((v) => v !== null); return h.some((a) => h.some((b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b)) > 40)); };
  card.querySelectorAll('*').forEach((e) => { const s = getComputedStyle(e); if (s.boxShadow !== 'none' || s.textShadow !== 'none' || s.filter !== 'none' || s.backdropFilter !== 'none') decor.add('投影或模糊'); const m = s.backgroundImage.includes('linear-gradient') && s.backgroundImage.match(/(rgba?|color)\([^)]*\)/g); if (m && wide(m.map(parse))) decor.add('跨色相渐变'); });
  const gs = [...card.querySelectorAll('linearGradient,radialGradient')].filter((n) => !n.closest('[data-icon]')); if (wide(gs.flatMap((n) => [...n.children].map((q) => parse(q.getAttribute('stop-color')))))) decor.add('跨色相渐变');
  const t = {}; g.forEach((q) => { const k = Math.round(q.fs); t[k] = (t[k] || 0) + 1; }); const base = +Object.entries(t).sort((a, b) => b[1] - a[1])[0][0];
  /* 字阶：大而轻、浓而重、小而密是否同时出现 */
  const w = (q) => +getComputedStyle(q.el).fontWeight, big = g.filter((q) => q.fs >= base * 1.3), pitch = { light: big.some((q) => w(q) <= 300), heavy: big.some((q) => w(q) >= 800), micro: g.some((q) => q.fs <= 20.5) };
  return { frames, solids, tones: new Set(gs.map((n) => [...n.children].map((q) => q.getAttribute('stop-opacity')).join())).size, pitch: Object.values(pitch).filter(Boolean).length, decor: [...decor], block: +(block * 100).toFixed(1), leap: +(Math.max(...g.map((q) => q.fs)) / base).toFixed(1) };
}
function report(r) {
  window.CARD_LINT = r;
  if (!ENV.report) { if (r.errors.length || r.warnings.length) console.warn('[infographic-cards]', r); return; }
  if (bare && !failed) { const b = window.CARD_BARE({ ...ENV, bg: C.bg.toUpperCase() }); if (ENV.shot) return; r = { ...r, errors: [...r.errors, ...b.errors], bare: b }; }
  const dom = document.documentElement.cloneNode(true); dom.querySelectorAll('script').forEach((s) => s.remove());
  const x = new XMLHttpRequest(); x.open('POST', ENV.report, false); // 同步：保证截图前已回传
  x.send(JSON.stringify({ ...r, dom: '<!doctype html>\n' + dom.outerHTML }));
}
addEventListener('load', () => { if (!failed) report(lint()); });
window.Card = { render, lib: (o) => Object.assign(LIB, o), styles: STYLES, lint };
})();
