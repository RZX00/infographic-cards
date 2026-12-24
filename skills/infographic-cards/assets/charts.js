/* infographic-cards 定量图表。第一部分是共享原语：k.num 数字，k.scale 比例尺，k.dodge 和 k.place 避让，k.squarify 分块，k.plot 分层画布，k.axis 坐标轴；
   第二部分是由它们拼成的图型。只依赖 cardkit.js，全部输出纯 SVG。
   约定：主角只有一个，用焦点色；其余用浅墨色。名称和数值直接写在图形旁，不设图例。网格线和参照线在文字处断开，不用色块垫底。 */
(() => {
'use strict';
const X = {}; let k;
const sum = (l) => l.reduce((a, b) => a + b, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ok = (v) => typeof v === 'number' && Number.isFinite(v), f = (n) => Math.round(n * 100) / 100, tidy = (v) => +v.toPrecision(12);
const need = (c, msg) => { if (!c) throw new Error(msg); };

/* ================= 共享原语 ================= */

/* ---------- 数字 ---------- */
/** 数字成文。o：digits 小数位（省略时至多 2 位）、unit 后缀、pre 前缀、sign 正数带加号、fmt 自定义函数。缺失值写「—」 */
const num = (v, o = {}) => {
  if (!ok(v)) return '—'; if (o.fmt) return o.fmt(v);
  const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: o.digits ?? 0, maximumFractionDigits: o.digits ?? 2 }), u = o.unit || '';
  return (v < 0 && /[1-9]/.test(s) ? '−' : o.sign && v > 0 ? '+' : '') + (o.pre || '') + s + (u && !/^[%‰°×]/.test(u) ? ' ' : '') + u;
};
/** 同一组数字取相同的小数位 */
const even = (o, l) => ({ ...o, digits: o.digits ?? Math.min(2, Math.max(0, ...l.flat(9).filter(ok).map((v) => (String(tidy(v)).split('.')[1] || '').length))) });

/* ---------- 比例尺 ---------- */
/** 整洁步长：1、2、5 乘以 10 的幂 */
const nice = (span, n) => { const p = 10 ** Math.floor(Math.log10(span / n)), e = span / n / p; return p * (e >= 7.07 ? 10 : e >= 3.16 ? 5 : e >= 1.41 ? 2 : 1); };
const extent = (o) => { const l = (o.values || []).flat(9).filter(ok); need(l.length || (ok(o.min) && ok(o.max)), '比例尺没有数据：写 values，或同时写 min 和 max'); return [o.min ?? Math.min(...l), o.max ?? Math.max(...l)]; };
/** '2024'、'2024-03'、'2024-03-15'、'2024Q1' 转为 UTC 时间戳；无法识别时为 NaN */
const DATE = /^(\d{4})(?:[-/.](\d{1,2})(?:[-/.](\d{1,2}))?|[ -]?Q([1-4]))?$/;
const parse = (v) => { if (v instanceof Date) return +v; const m = String(v).match(DATE); return m ? Date.UTC(+m[1], m[4] ? (m[4] - 1) * 3 : (m[2] || 1) - 1, +(m[3] || 1)) : NaN; };
const DAY = 864e5, STEPS = [['d', 1], ['d', 2], ['d', 7], ['d', 14], ['m', 1], ['m', 2], ['m', 3], ['m', 6], ['y', 1], ['y', 2], ['y', 5], ['y', 10], ['y', 20]];
/** 每个比例尺都是函数：传入数据，返回像素；并带 domain、range、ticks、label(刻度, 前一个刻度) */
const scale = {
  /** zero 为真时强制含零；用长度或面积表示数值的图应写 zero */
  linear(o) {
    let [a, b] = extent(o); if (o.zero) { need(!(o.min > 0) && !(o.max < 0), '以长度表示数值时，坐标轴应从 0 起算'); a = Math.min(0, a); b = Math.max(0, b); } if (a === b) b = a + (Math.abs(a) || 1);
    const st = o.step || nice(b - a, o.count || 5); if (o.nice !== false) { if (o.min == null) a = tidy(Math.floor(a / st + 1e-9) * st); if (o.max == null) b = tidy(Math.ceil(b / st - 1e-9) * st); }
    const [p, q] = o.range, t = []; for (let i = Math.ceil(a / st - 1e-9); i * st <= b + st * 1e-6; i++) t.push(tidy(i * st));
    return Object.assign((v) => p + (v - a) / (b - a) * (q - p), { kind: 'linear', domain: [a, b], range: o.range, ticks: t, label: (v) => num(v, o.fmt ? { fmt: o.fmt } : even(o, t)) });
  },
  /** 刻度取 1、2、5 乘以 10 的幂；跨度超过两个半数量级时只取 10 的幂 */
  log(o) {
    let [a, b] = extent(o); need(a > 0, '对数轴只接受大于 0 的数'); const g = []; for (let e = Math.floor(Math.log10(a)) - 1; e <= Math.ceil(Math.log10(b)) + 1; e++) [1, 2, 5].forEach((m) => g.push(tidy(m * 10 ** e)));
    a = o.min ?? g.filter((v) => v <= a * (1 + 1e-9)).at(-1); b = o.max ?? g.find((v) => v >= b * (1 - 1e-9) && v > a); const [p, q] = o.range, wide = Math.log10(b / a) > 2.5;
    return Object.assign((v) => p + Math.log(v / a) / Math.log(b / a) * (q - p), { kind: 'log', domain: [a, b], range: o.range, ticks: g.filter((v) => v >= a && v <= b && (!wide || Math.abs(Math.log10(v) - Math.round(Math.log10(v))) < 1e-9)), label: (v) => num(v, o) });
  },
  /** 分类轴。s(i) 为第 i 类的起点，s.mid(i) 为中点，s.w 为宽度；pad 为类间空隙所占比例 */
  band(o) {
    const n = o.keys.length, [p, q] = o.range, st = (q - p) / n, w = st * (1 - (o.pad ?? .3)), at = (v) => (ok(v) ? v : o.keys.indexOf(v));
    return Object.assign((v) => p + at(v) * st + (st - w) / 2, { kind: 'band', range: o.range, step: st, w, mid: (v) => p + (at(v) + .5) * st, ticks: o.keys, label: String });
  },
  /** 等距点，首尾贴边；s 接受名称或序号 */
  point(o) { const n = o.keys.length, [p, q] = o.range, at = (v) => (ok(v) ? v : o.keys.indexOf(v)); return Object.assign((v) => p + (n > 1 ? at(v) / (n - 1) : .5) * (q - p), { kind: 'point', range: o.range, ticks: o.keys, label: String }); },
  /** 时间轴。刻度对齐日历；iso 为真时写 2024-03，否则写「3 月」，并在首个刻度和跨年处另起一行写年份 */
  time(o) {
    const src = (o.values || []).flat(9), l = src.map(parse); need(!l.some(Number.isNaN), `无法识别的日期：${src[l.findIndex(Number.isNaN)]}；可写 2024、2024-03、2024-03-15 或 2024Q1`);
    const a = o.min ? parse(o.min) : Math.min(...l), b = o.max ? parse(o.max) : Math.max(...l), [p, q] = o.range, qtr = src.some((v) => /Q/.test(v)), low = src.every((v) => /^\d{4}$/.test(v)) ? 'y' : qtr ? 'q' : src.some((v) => v instanceof Date || (String(v).match(/[-/.]/g) || []).length === 2) ? 'd' : 'm'; need(b > a, '时间轴至少需要两个不同的日期');
    const [u, n] = STEPS.find(([u, n]) => !(low === 'y' && u !== 'y') && !(low !== 'd' && u === 'd') && !(low === 'q' && u === 'm' && n < 3) && (b - a) / DAY / (n * { d: 1, m: 30.4, y: 365 }[u]) <= (o.count || 8)) || STEPS.at(-1), t = [];
    if (u === 'd') for (let v = a; v <= b; v += n * DAY) t.push(v); else { const mo = (v) => new Date(v).getUTCFullYear() * 12 + new Date(v).getUTCMonth(), m0 = mo(a), st = u === 'y' ? n * 12 : n, on = (u === 'm' || low === 'y') && l.every((v) => (mo(v) - m0) % st === 0); /* 数据等距时刻度落在数据点上，否则对齐日历 */ for (let m = on ? m0 : Math.ceil(m0 / st) * st; ; m += st) { const v = Date.UTC(Math.floor(m / 12), m % 12, 1); if (v > b) break; if (v >= a) t.push(v); } }
    const label = (v, prev) => { const d = new Date(v), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, D = d.getUTCDate(), turn = prev === undefined || new Date(prev).getUTCFullYear() !== y ? `\n${y}` : ''; if (u === 'y') return String(y); if (o.iso) return `${y}-${String(m).padStart(2, '0')}${u === 'd' ? `-${String(D).padStart(2, '0')}` : ''}`; return (qtr ? `Q${Math.ceil(m / 3)}` : u === 'm' ? `${m} 月` : `${m}/${D}`) + turn; };
    return Object.assign((v) => p + ((ok(v) ? v : parse(v)) - a) / (b - a) * (q - p), { kind: 'time', domain: [a, b], range: o.range, ticks: t, label });
  },
};

/* ---------- 避让 ---------- */
/** 一维避让：items [{at, size, w}] 为希望的中心、占用长度和权重，返回互不重叠、总位移最小的中心；o：min、max、gap。
    做法是把相碰的项并成一块，整块放在各项希望位置的加权平均处 */
const dodge = (items, o = {}) => {
  const lo = o.min ?? -Infinity, hi = o.max ?? Infinity, gap = o.gap ?? 0, g = [], out = []; need(sum(items.map((q) => q.size)) + gap * (items.length - 1) <= hi - lo + .5, `${o.name || '标签'}放不下：共 ${items.length} 项，应减少项数或加大画幅`);
  items.map((q, i) => ({ w: 1, ...q, i })).sort((a, b) => a.at - b.at || a.i - b.i).forEach((q) => {
    let c = { m: [q], H: q.size, W: q.w, S: (q.at - q.size / 2) * q.w };
    for (;;) { c.top = clamp(c.S / c.W, lo, hi - c.H); const p = g.at(-1); if (!p || p.top + p.H + gap <= c.top + 1e-9) break; g.pop(); const d = p.H + gap; c = { m: [...p.m, ...c.m], H: d + c.H, W: p.W + c.W, S: p.S + c.S - d * c.W }; }
    g.push(c);
  });
  g.forEach((c) => { let y = c.top; c.m.forEach((q) => { out[q.i] = y + q.size / 2; y += q.size + gap; }); }); return out;
};
const meet = (a, b, g = 0) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + g) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]) + g);
/** 线段与矩形是否相交 */
const cross = ([x0, y0], [x1, y1], b) => { let a = 0, z = 1; for (const [p, q] of [[x0 - x1, x0 - b[0]], [x1 - x0, b[2] - x0], [y0 - y1, y0 - b[1]], [y1 - y0, b[3] - y0]]) { if (!p) { if (q < 0) return false; continue; } const r = q / p; if (p < 0) a = Math.max(a, r); else z = Math.min(z, r); if (a > z) return false; } return true; };
const near = ([x, y], b) => Math.hypot(x - clamp(x, b[0], b[2]), y - clamp(y, b[1], b[3]));
/** 二维避让：items [{x, y, r, w, h, hot}] 为圆点和标签尺寸，返回各标签的 {x, y, an, box, far}。先放主角，再放周围最挤的；o：box 边界，cost(框) 额外代价 */
const place = (items, o = {}) => {
  const B = o.box || [-1e9, -1e9, 1e9, 1e9], res = [], crowd = items.map((p) => sum(items.map((q) => (q === p ? 0 : 1 / (Math.hypot(p.x - q.x, p.y - q.y) + 1))))), order = items.map((_, i) => i).sort((a, b) => (items[b].hot ? 1 : 0) - (items[a].hot ? 1 : 0) || crowd[b] - crowd[a]);
  const spots = ({ x, y, r, w, h }) => [8, 26, 48].flatMap((g, i) => { const d = r + g, e = d * .72; return [[x + d, y, 'start', 0], [x - d, y, 'end', 2], [x, y - d - h / 2, 'middle', 1], [x, y + d + h / 2, 'middle', 3], [x + e, y - e - h / 4, 'start', 4], [x + e, y + e + h / 4, 'start', 5], [x - e, y - e - h / 4, 'end', 6], [x - e, y + e + h / 4, 'end', 7]].map(([a, b, an, c]) => ({ x: a, y: b, an, far: i > 0, cost: c + i * 30, box: [an === 'start' ? a : an === 'end' ? a - w : a - w / 2, b - h / 2, an === 'start' ? a + w : an === 'end' ? a : a + w / 2, b + h / 2] })); });
  for (let pass = 0; pass < 3; pass++) for (const i of order) {
    const cost = (s) => s.cost + (o.cost ? o.cost(s.box) : 0) + (s.box[0] < B[0] || s.box[1] < B[1] || s.box[2] > B[2] || s.box[3] > B[3] ? 1e5 : 0) + sum(items.map((q, j) => (near([q.x, q.y], s.box) < q.r + (j === i ? 2 : 5) ? 4e3 : 0) + (j !== i && res[j] && meet(s.box, res[j].box, 6) ? 9e3 : 0)));
    res[i] = spots(items[i]).map((s) => ({ ...s, total: cost(s) })).sort((a, b) => a.total - b.total)[0];
  }
  return res;
};

/* ---------- 分块 ---------- */
/** 方正分块（Bruls 等 2000）：面积严格正比于 vals；ratio 为希望的宽高比，中文名称横排，默认略宽 */
const squarify = (vals, x, y, w, h, ratio = 1.35) => {
  need(vals.length && vals.every((v) => v > 0), '分块的数值应大于 0；为 0 的项应写进脚注'); const y0 = y; h *= ratio; const s = w * h / sum(vals), out = []; let row = [];
  const area = (r) => sum(r.map((q) => q[0])), worst = (r, L) => { const S = area(r); return Math.max(L * L * r[0][0] / (S * S), S * S / (L * L * r.at(-1)[0])); };
  const lay = (r) => { const S = area(r); if (w >= h) { const d = S / h; let v = y; r.forEach(([q, i]) => { out[i] = [x, v, d, q / d]; v += q / d; }); x += d; w -= d; } else { const d = S / w; let v = x; r.forEach(([q, i]) => { out[i] = [v, y, q / d, d]; v += q / d; }); y += d; h -= d; } };
  vals.map((v, i) => [v * s, i]).sort((a, b) => b[0] - a[0]).forEach((q) => { const L = Math.min(w, h); if (row.length && worst([...row, q], L) > worst(row, L)) { lay(row); row = [q]; } else row.push(q); }); lay(row);
  return out.map(([a, b, c, d]) => [a, y0 + (b - y0) / ratio, c, d / ratio]);
};

/* ---------- 颜色 ---------- */
/** 数据图的配色：n(t) 为浅墨色，t 越大越淡；hot 为主角填充；line 和 text 为主角的线和字。焦点色太浅（如荧光色）时线和字改用墨色，填充加描边 */
const tint = () => { const { C } = k, weak = k.contrast(C.accent, C.bg) < 2; return { weak, hot: C.accent, line: weak ? C.ink : C.accent, text: weak ? C.ink : C.text, edge: weak ? `stroke="${C.ink}" stroke-width="2"` : '', n: (t) => k.mix(C.ink, C.bg, t) }; };
/** 底色和它上面的字色。中等明度的底色上黑字白字都可能不足 4.5，此时把底色朝墨色推一点 */
const solid = (c) => { for (let i = 0; i < 12 && k.contrast(c, k.on(c)) < 4.55; i++) c = k.mix(c, k.C.ink, .03); return [c, k.on(c)]; };
/** 单色阶梯：t 为 0–1，返回 [底色, 字色]；深浅取自同一焦点色 */
X.shade = (t, lo = .92) => solid(k.mix(k.C.accent, k.C.bg, clamp(lo * (1 - t), 0, 1)));

/* ---------- 分层画布 ---------- */
const weight = (cls) => +((cls || '').match(/w(\d)/)?.[1] || 4) * 100;
const attr = (o) => `fill="none" stroke="${o.c}" stroke-width="${o.w ?? 1}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.cap ? ` stroke-linecap="${o.cap}"` : ''}${o.join ? ` stroke-linejoin="${o.join}"` : ''}`;
/** 会被自检检查是否穿字的线 */
const stroke = (d, o) => `<path data-line d="${d}" ${attr(o)}/>`;
/** 分层画布：back 色带和面积 → 网格 → mark 图元 → front 标注。text 与 k.T 参数相同，另登记占位；rule 为水平或垂直线，合成时在文字处断开；
    curve 和 disc 登记障碍，find 从候选中选出不压线、不压字的一个；end(类型, 主角数) 合成 SVG */
X.plot = (w, h) => {
  const lay = { back: [], mark: [], front: [] }, boxes = [], rules = [], curves = [], discs = [], warn = [];
  const p = {
    w, h, boxes, warn: (t) => { warn.push(t); return p; }, back: (...s) => { lay.back.push(...s); return p; }, mark: (...s) => { lay.mark.push(...s); return p; }, front: (...s) => { lay.front.push(...s); return p; },
    /** 文字占用的矩形 */
    box(x, y, str, o = {}) { const size = o.size || 22, l = Array.isArray(str) ? str : String(str).split('\n'), lh = o.lh || size * 1.45, tw = Math.max(...l.map((q) => k.measure(q, size, weight(o.cls), /\bds\b/.test(o.cls) ? '--display' : '--sans'))) + (o.icon ? size * 1.6 : 0), an = o.anchor || 'middle', x0 = an === 'start' ? x : an === 'end' ? x - tw : x - tw / 2, cy = o.top ? y + (l.length - 1) * lh / 2 : y, bh = (l.length - 1) * lh + size; return [x0, cy - bh / 2, x0 + tw, cy + bh / 2]; },
    text(x, y, str, o = {}) { if (str === '' || str == null) return null; const b = p.box(x, y, str, o); boxes.push(b); lay.front.push(k.T(x, y, str, { size: 22, ...o })); return b; },
    rule(x1, y1, x2, y2, o = {}) { rules.push({ x1, y1, x2, y2, o }); return p; },
    curve(l) { curves.push(l); return p; }, disc(x, y, r) { discs.push([x, y, r]); return p; },
    /** 候选框与已有文字、曲线、圆的冲突数 */
    hit(b, g = 8) { const q = [b[0] - g, b[1] - g * .6, b[2] + g, b[3] + g * .6]; return boxes.filter((z) => meet(q, z)).length + curves.filter((l) => l.some((a, i) => i && cross(l[i - 1], a, q))).length + discs.filter(([x, y, r]) => near([x, y], q) < r).length; },
    find(list) { return list.map((c) => ({ ...c, total: (c.cost || 0) + p.hit(c.box, c.gap) * 1000 })).sort((a, b) => a.total - b.total)[0]; },
    end(type, hot = 0) {
      const cut = ({ x1, y1, x2, y2, o }) => { const flat = y1 === y2, [a, b] = flat ? [x1, x2] : [y1, y2], at = flat ? y1 : x1, i = flat ? 0 : 1; let seg = [[Math.min(a, b), Math.max(a, b)]]; for (const q of boxes) { if (at < q[1 - i] - 4 || at > q[3 - i] + 4) continue; const [u, v] = [q[i] - 7, q[i + 2] + 7]; seg = seg.flatMap(([s, e]) => (v <= s || u >= e ? [[s, e]] : [[s, u], [v, e]].filter(([m, n]) => n - m > 1))); } return seg.length ? stroke(seg.map(([s, e]) => (flat ? `M${f(s)} ${f(at)}H${f(e)}` : `M${f(at)} ${f(s)}V${f(e)}`)).join(''), o) : ''; };
      return k.draw(w, h, [...lay.back, ...rules.filter((r) => !r.o.top).map(cut), ...lay.mark, ...rules.filter((r) => r.o.top).map(cut), ...lay.front].join(''), `data-chart="${type}" data-hot="${hot}"${warn.length ? ` data-warn="${k.esc(JSON.stringify(warn))}"` : ''}`);
    },
  };
  return p;
};
/** 刻度文字太挤时隔几个取一个 */
const thin = (at, size, gap) => { const all = at.map((_, i) => i); for (let s = 1; s < at.length; s++) { const l = all.filter((i) => i % s === 0); if (l.every((i, j) => !j || Math.abs(at[i] - at[l[j - 1]]) - (size[i] + size[l[j - 1]]) / 2 >= gap)) return l; } return [0]; };
/** 坐标轴。side 为 'x' 或 'y'；o：at 刻度文字所在的边，from、to 网格线两端，title 轴名（只用于 y 轴，写在左上角），grid:false 关闭网格，base:false 不加粗零基线 */
X.axis = (p, side, s, o = {}) => {
  const c = tint(), { C } = k, num = s.kind === 'linear' || s.kind === 'log', pos = s.ticks.map((t, i) => (s.mid ? s.mid(i) : s(num || s.kind === 'time' ? t : i))), y = side === 'y', first = s.ticks.map((t, i) => s.label(t, i ? s.ticks[i - 1] : undefined).split('\n')), keep = thin(pos, first.map((l) => (y ? 20 : Math.max(...l.map((q) => k.measure(q, 20, 400))))), y ? 12 : 18);
  if (num && o.grid !== false) s.ticks.forEach((t, i) => { const z = t === 0 && s.kind === 'linear' && o.base !== false; if (!keep.includes(i) && !z) return; const l = { c: z ? C.ink : c.n(.84), w: z ? 2 : 1.2 }; y ? p.rule(o.from, pos[i], o.to, pos[i], l) : p.rule(pos[i], o.from, pos[i], o.to, l); });
  keep.forEach((i, j) => { const t = s.label(s.ticks[i], j ? s.ticks[keep[j - 1]] : undefined).split('\n'); y ? p.text(o.at - 14, pos[i], t[0], { size: 20, anchor: 'end', fill: C.mute }) : p.text(pos[i], o.at + 26, t, { size: 20, lh: 26, top: true, fill: C.mute }); });
  if (y && o.title) p.text(0, o.ty ?? 12, o.title, { size: 20, anchor: 'start', fill: C.mute }); return p;
};
/** 刻度文字的最大宽度 */
const gutter = (s) => Math.max(...s.ticks.map((t) => k.measure(s.label(t), 20, 400)));
/** 在 [最大, 最小] 字号之间取一行放得下的字号，放不下时返回 0 */
const fit = (str, w, max, min, wt, icon) => { const z = Math.min(max, max * w / (k.measure(str, max, wt) + (icon ? max * 1.6 : 0))); return z >= min ? z : 0; };
/** 名称的宽度，含名称前的图标 */
const named = (q, size, wt) => k.measure(q.t, size, wt) + (q.icon ? size * 1.6 : 0);
/** 平滑丝带的中线：两端水平 */
const sway = (x0, y0, x1, y1) => `M${f(x0)} ${f(y0)}C${f((x0 + x1) / 2)} ${f(y0)} ${f((x0 + x1) / 2)} ${f(y1)} ${f(x1)} ${f(y1)}`;
const only = (l, n) => { const c = l.filter((q) => q?.hot).length; need(c <= 1, `${n} 中至多一个 hot，当前 ${c} 个`); return l.findIndex((q) => q?.hot); };

/* ================= 图型 ================= */

/** 折线。x 为日期或名称；series [{t, v:[], hot, d}]，缺失写 null；y {title, unit, pre, digits, log, min, max, ref:[{v,t}]}；
    area 给主角铺单色淡出面积；band {t, lo:[], hi:[]} 为区间带；from 之后（日期、名称或序号）画成虚线，表示预测；marks [{at, s, t, d}] 为拐点 */
X.line = ({ w, h, x, series, y = {}, area, band, from, marks = [], iso }) => {
  k.count(series, 1, 8, 'series'); need(x?.length > 1, 'x 至少两项'); series.forEach((q) => need(q.v?.length === x.length, `「${q.t}」的 v 应为 ${x.length} 项，与 x 一致`)); need(!(area && y.log), '对数轴没有零点，不应铺面积'); const hi = only(series, 'series');
  const { C } = k, c = tint(), P = X.plot(w, h), n = x.length, seen = series.map((q) => q.v), all = [seen, band?.lo || [], band?.hi || [], (y.ref || []).map((r) => r.v)], fm = y.log ? y : even(y, seen), idx = (v) => { const i = ok(v) ? v : x.indexOf(v); need(i >= 0 && i < n, `x 中没有「${v}」`); return i; };
  const ends = series.map((q, i) => { const e = q.v.findLastIndex(ok); need(e >= 0, `「${q.t}」没有数据`); return { i, e, hot: i === hi, v: num(q.v[e], fm) }; }), big = ends.filter((q) => q.e === n - 1 || q.hot).map((q) => (q.hot ? Math.max(k.measure(q.v, 48, 900), named(series[q.i], 27, 800)) : named(series[q.i], 21, 600) + k.measure(`  ${q.v}`, 21, 600) + 8));
  const top = y.title ? 52 : 18, tm = x.every((v) => !Number.isNaN(parse(v))), y1 = h - (tm && !/^\d{4}$/.test(x[0]) && !iso ? 66 : 42), ys = scale[y.log ? 'log' : 'linear']({ ...y, values: all, zero: !!area || y.zero, range: [y1, top], count: y.count || 5 }), x0 = gutter(ys) + 26, x1 = w - Math.max(...big) - 48, xs = scale[tm ? 'time' : 'point']({ values: x, keys: x, range: [x0 + 10, x1], count: Math.floor((x1 - x0) / 105), iso }), px = (i) => xs(tm ? x[i] : i);
  X.axis(P, 'y', ys, { at: x0 - 10, from: x0, to: x1, title: y.title && `${y.title}${y.log ? '（对数刻度）' : ''}` }); if (y.log) P.rule(x0, y1, x1, y1, { c: c.n(.4), w: 1.6 }); X.axis(P, 'x', xs, { at: y1 });
  const runs = (v, a = 0, b = n - 1) => { const out = []; let r = []; for (let i = a; i <= b; i++) { if (ok(v[i])) r.push([px(i), ys(v[i])]); else if (r.length) { out.push(r); r = []; } } if (r.length) out.push(r); return out; }, D = (l) => l.map((r) => `M${r.map((q) => q.map(f).join(' ')).join('L')}`).join(''), cut = from === undefined ? n - 1 : idx(from);
  if (band) { const l = x.map((_, i) => i).filter((i) => ok(band.lo[i]) && ok(band.hi[i])); need(l.length > 1, 'band 的 lo 和 hi 至少各有两个数'); const up = l.map((i) => [px(i), ys(band.hi[i])]), dn = l.map((i) => [px(i), ys(band.lo[i])]); P.back(`<path data-mark d="${D([[...up, ...dn.slice().reverse()]])}Z" fill="${c.hot}" fill-opacity="${c.weak ? .4 : .16}"/>`).curve(up).curve(dn); }
  series.map((q, i) => i).sort((a, b) => (a === hi) - (b === hi)).forEach((i) => {
    const q = series[i], hot = i === hi, o = { c: hot ? c.line : c.n(.56), w: hot ? 6 : 2.4, join: 'round', cap: 'round' }, e = ends[i].e, a = runs(q.v, 0, cut), b = cut < n - 1 ? runs(q.v, cut) : [];
    if (hot && area) { const [g, d] = k.grad([[0, c.hot, c.weak ? .6 : .34], [1, c.hot, .02]]); P.back(d, ...runs(q.v).map((r) => `<path data-mark d="${D([r])}L${f(r.at(-1)[0])} ${f(ys(0))}H${f(r[0][0])}Z" fill="url(#${g})"/>`)); }
    if (D(a)) P.mark(stroke(D(a), o)); if (b.length) P.mark(stroke(D(b), { ...o, cap: 'butt', dash: hot ? '13 9' : '7 6' })); [...a, ...b].forEach((r) => P.curve(r));
    const guess = e > cut; P.mark(k.circle(px(e), ys(q.v[e]), hot ? 10 : 5, guess ? `data-cut fill="${C.bg}" stroke="${hot ? c.line : c.n(.56)}" stroke-width="${hot ? 4 : 2.2}"` : `fill="${hot ? c.hot : c.n(.56)}" ${hot ? c.edge : ''}`));
    if (hot && guess && ok(q.v[cut])) P.mark(k.circle(px(cut), ys(q.v[cut]), 10, `fill="${c.hot}" ${c.edge}`));
  });
  // 中途结束的序列在终点旁标名，其余排在右侧
  const last = ends.filter((q) => q.e === n - 1 || q.hot), slot = dodge(last.map((q) => ({ at: ys(series[q.i].v[q.e]), size: q.hot ? 92 : 31, w: q.hot ? 5 : 1 })).map((q, j) => (last[j].hot ? { ...q, at: q.at - 18 } : q)), { min: top - 24, max: y1 + 22, name: '折线末端的标签' });
  ends.filter((q) => !last.includes(q)).forEach((q) => { const t = `${series[q.i].t} ${q.v}`, X0 = px(q.e), Y0 = ys(series[q.i].v[q.e]), z = P.find([[14, 0, 'start'], [0, -26, 'middle'], [0, 26, 'middle'], [12, -22, 'start'], [12, 22, 'start'], [-12, 24, 'end'], [-12, -24, 'end']].map(([dx, dy, an], j) => ({ dx, dy, an, cost: j, gap: 3, box: P.box(X0 + dx, Y0 + dy, t, { size: 21, cls: 'w5', anchor: an }) }))); P.text(X0 + z.dx, Y0 + z.dy, t, { size: 21, cls: 'w5', anchor: z.an, fill: C.body }); });
  last.forEach((q, j) => {
    const s = series[q.i], y0 = ys(s.v[q.e]), v = slot[j], lx = x1 + 44, r = q.hot ? 16 : 9; if (Math.abs((q.hot ? v + 18 : v) - y0) > 4 || q.e < n - 1) P.mark(stroke(`M${f(px(q.e) + r)} ${f(y0)}L${f(lx - 9)} ${f(q.hot ? v + 18 : v)}`, { c: q.hot ? c.line : c.n(.62), w: 1.4 }));
    if (q.hot) { P.text(lx, v - 25, s.t, { size: 27, cls: 'w8', anchor: 'start', fill: c.text, icon: s.icon }); P.text(lx, v + 18, q.v, { size: 48, cls: q.e > cut ? 'w3' : 'w9', anchor: 'start', fill: c.text }); } else { const b = P.text(lx, v, s.t, { size: 21, anchor: 'start', fill: C.body, icon: s.icon }); P.text(b[2] + 10, v, q.v, { size: 21, cls: q.e > cut ? 'w4' : 'w7', anchor: 'start' }); }
  });
  (y.ref || []).forEach((r) => { const v = ys(r.v), t = `${r.t} ${num(r.v, fm)}`; P.rule(x0, v, x1, v, { c: c.n(.3), w: 2, dash: '8 6', top: true }); const q = P.find([0, .15, .3, .45, .6, .75, .9].flatMap((u) => [-20, 20].map((d) => { const a = x0 + 10 + (x1 - x0) * u; return { a, d, cost: u * 40 + (d > 0 ? 6 : 0) + (P.box(a, v + d, t, { size: 20, cls: 'w7', anchor: 'start' })[2] > x1 ? 1e5 : 0), box: P.box(a, v + d, t, { size: 20, cls: 'w7', anchor: 'start' }) }; }))); P.text(q.a, v + q.d, t, { size: 20, cls: 'w7', anchor: 'start' }); });
  if (hi >= 0 && ends[hi].e > cut && ok(series[hi].v[cut])) { const t = num(series[hi].v[cut], fm), Y = ys(series[hi].v[cut]), q = P.find([[0, -36], [0, 36], [-46, -26], [46, -26], [-46, 26], [0, -56], [0, 56]].map(([dx, dy], i) => ({ dx, dy, cost: i, gap: 4, box: P.box(px(cut) + dx, Y + dy, t, { size: 30, cls: 'w9' }) }))); P.text(px(cut) + q.dx, Y + q.dy, t, { size: 30, cls: 'w9', fill: c.text }); }
  // 拐点：点上套环，竖针升到空处，文字靠在针旁
  marks.forEach((m) => {
    const s = series[m.s ?? Math.max(hi, 0)], i = idx(m.at), X0 = px(i), Y0 = ys(s.v[i]); need(ok(s.v[i]), `拐点「${m.t}」处没有数据`); const d = m.d ? String(m.d).split('\n') : [], hot = (m.s ?? hi) === hi, H = 26 + d.length * 28;
    const q = P.find([-1, 1].flatMap((g) => Array.from({ length: 40 }, (_, j) => 30 + j * 12).flatMap((gap) => ['start', 'end'].map((an) => { const yy = g < 0 ? Y0 - gap - H : Y0 + gap, tx = X0 + (an === 'start' ? 14 : -14), W = Math.max(k.measure(m.t, 25, 800), ...d.map((z) => k.measure(z, 20, 400))), box = [an === 'start' ? tx : tx - W, yy, an === 'start' ? tx + W : tx, yy + H], far = g < 0 ? yy : yy + H; return { yy, tx, an, far, gap: 12, box, cost: gap + (an === 'end' ? 10 : 0) + (g > 0 ? 14 : 0) + (box[0] < x0 + 4 || box[2] > x1 + 6 || box[1] < top - 22 || box[3] > y1 - 8 ? 1e5 : 0) + P.hit([X0 - 1, Math.min(far, Y0 + g * 14), X0 + 1, Math.max(far, Y0 + g * 14)], 0) * 70 }; }))));
    P.mark(stroke(`M${f(X0)} ${f(Y0 + (q.far < Y0 ? -11 : 11))}V${f(q.far)}`, { c: C.ink, w: 1.6 }), k.circle(X0, Y0, hot ? 10 : 7, `data-cut fill="${C.bg}" stroke="${hot ? c.line : c.n(.4)}" stroke-width="${hot ? 4 : 2.5}"`)).curve([[X0, Y0], [X0, q.far]]);
    P.text(q.tx, q.yy + 13, m.t, { size: 25, cls: 'w8', anchor: q.an }); if (d.length) P.text(q.tx, q.yy + 26 + 17, d, { size: 20, lh: 28, top: true, anchor: q.an, fill: C.body });
  });
  if (band?.t) { const l = x.map((_, i) => i).filter((i) => ok(band.lo[i]) && ok(band.hi[i])), q = P.find(l.flatMap((i, j) => [-1, 1].flatMap((g) => [22, 34, 48].map((e) => { const yy = ys(g < 0 ? band.hi[i] : band.lo[i]) + g * e, b = P.box(px(i), yy, band.t, { size: 21, cls: 'w7' }), dx = Math.max(0, x0 - b[0]) - Math.max(0, b[2] - x1); return { X: px(i) + dx, yy, cost: Math.abs(j - l.length * .6) * 3 + e + Math.abs(dx) * .1 + (b[3] > y1 - 4 || b[1] < 0 ? 1e5 : 0), gap: 5, box: [b[0] + dx, b[1], b[2] + dx, b[3]] }; })))); P.text(q.X, q.yy, band.t, { size: 21, cls: 'w7', fill: c.text }); }
  return P.end('line', hi >= 0 ? 1 : 0);
};

/** 坡度与排名。periods 2–6 期；rows [{t, v:[], hot}]，每行一个对象，v 与 periods 等长；rank 为真时 v 为名次（1 在最上），画成平滑丝带；
    否则纵轴按数值，不要求从 0 起算，因为读者比较的是位置和斜率 */
X.slope = ({ w, h, periods, rows, rank, ...o }) => {
  k.count(periods, 2, 6, 'periods'); k.count(rows, 2, 14, 'rows'); const { C } = k, c = tint(), P = X.plot(w, h), n = periods.length, hi = only(rows, 'rows'), fm = even(o, rows.map((r) => r.v)), top = 84, V = (r, i) => num(r.v[i], fm); rows.forEach((r) => need(r.v?.length === n && r.v.every(ok), `「${r.t}」的 v 应为 ${n} 个数，与 periods 一致`));
  const N = Math.max(...rows.flatMap((r) => r.v)), row = (h - top) / (rank ? N : rows.length), R = rank ? Math.min(30, row * .36) : 7, z = (hot, end) => (rank ? [hot ? 27 : 23, 0] : hot ? [29, end ? 60 : 34] : [22, 24]), wide = (r, end) => { const hot = r === rows[hi], [a, b] = z(hot, end); const tw = k.measure(r.t, a, hot ? 800 : 400) + (r.icon ? a * 1.6 : 0), v = rank ? 0 : k.measure(V(r, end ? n - 1 : 0), b, hot ? 900 : 700); return hot && end ? Math.max(tw, v) : tw + (rank ? 0 : v + 14); };
  const pad = rank ? R + 18 : 40, x0 = Math.max(...rows.map((r) => wide(r, 0))) + pad, x1 = w - Math.max(...rows.map((r) => wide(r, 1))) - pad; need(x1 - x0 > w * .2, '名称太长，两侧放不下：缩短名称'); const xs = scale.point({ keys: periods, range: [x0, x1] }), ys = rank ? (v) => top + (v - .5) * row : scale.linear({ values: rows.map((r) => r.v), nice: false, range: [h - 26, top + 16] });
  if (rank) rows.forEach((r) => need(r.v.every((v) => v >= 1 && Number.isInteger(v)), `rank 模式下「${r.t}」的 v 应为从 1 开始的名次`));
  periods.forEach((t, i) => { P.text(xs(i), 20, String(t), { size: 27, cls: 'w8' }); if (!rank) P.rule(xs(i), 48, xs(i), h, { c: c.n(.76), w: 1.6 }); });
  rows.map((r, i) => i).sort((a, b) => (a === hi) - (b === hi)).forEach((j) => {
    const r = rows[j], hot = j === hi, col = hot ? c.hot : c.n(rank ? .74 : .58);
    for (let i = 1; i < n; i++) { const a = [xs(i - 1), ys(r.v[i - 1])], b = [xs(i), ys(r.v[i])]; P.mark(rank ? stroke(sway(a[0] + R - 1, a[1], b[0] - R + 1, b[1]), { c: hot ? c.hot : c.n(.84), w: R * (hot ? .8 : .5) }) : stroke(`M${a.map(f).join(' ')}L${b.map(f).join(' ')}`, { c: hot ? c.line : col, w: hot ? 10 : 2.6, cap: 'round' })); if (!rank) P.curve([a, b]); }
  });
  rows.map((r, i) => i).sort((a, b) => (a === hi) - (b === hi)).forEach((j) => { const r = rows[j], hot = j === hi; r.v.forEach((v, i) => { const X0 = xs(i), Y = ys(v); if (rank) { const id = k.id('r'), [bg, ink] = hot ? [c.hot, k.on(c.hot)] : solid(c.n(.74)); P.mark(k.circle(X0, Y, hot ? R + 3 : R, `id="${id}" data-mark fill="${bg}" ${hot ? c.edge : ''}`)); P.text(X0, Y, String(v), { size: Math.max(20, R * .95), cls: hot ? 'w9' : 'w5', fill: ink, inside: id }); } else P.mark(k.circle(X0, Y, hot ? 13 : R, `fill="${hot ? c.hot : c.n(.5)}" ${hot ? c.edge : ''}`)); }); });
  if (!rank && hi >= 0) for (let i = 1; i < n - 1; i++) { const r = rows[hi], q = P.find([[0, -34, 'middle'], [0, 34, 'middle'], [-22, -24, 'end'], [22, 24, 'start'], [22, -24, 'start'], [-22, 24, 'end'], [-26, 0, 'end'], [26, 0, 'start'], [-30, -44, 'end'], [30, 44, 'start']].map(([dx, dy, an], j) => ({ dx, dy, an, cost: j, gap: 5, box: P.box(xs(i) + dx, ys(r.v[i]) + dy, V(r, i), { size: 26, cls: 'w8', anchor: an }) }))); P.text(xs(i) + q.dx, ys(r.v[i]) + q.dy, V(r, i), { size: 26, cls: 'w8', fill: c.text, anchor: q.an }); }
  [0, n - 1].forEach((i, end) => {
    const g = end ? 1 : -1, an = end ? 'start' : 'end', ex = xs(i), slot = dodge(rows.map((r, j) => ({ at: ys(r.v[i]), size: j === hi ? (end && !rank ? 108 : 42) : rank ? 26 : 32, w: j === hi ? 6 : 1 })).map((q, j) => (j === hi && end && !rank ? { ...q, at: q.at + 20 } : q)), { min: top - 28, max: h, name: '坡度图两端的标签' });
    rows.forEach((r, j) => { const hot = j === hi, y = ys(r.v[i]), v = slot[j], [a, b] = z(hot, end), fill = hot ? c.text : undefined; if (hot && end && !rank) { if (Math.abs(v - 20 - y) > 3) P.mark(stroke(`M${f(ex + 17)} ${f(y)}L${f(ex + 32)} ${f(v - 20)}`, { c: c.line, w: 1.4 })); P.text(ex + pad, v - 20, V(r, i), { size: b, cls: 'w9', anchor: 'start', fill }); P.text(ex + pad, v + 32, r.t, { size: a, cls: 'w8', anchor: 'start', fill, icon: r.icon }); return; } if (Math.abs(v - y) > 3) P.mark(stroke(`M${f(ex + g * (hot ? 17 : 11))} ${f(y)}L${f(ex + g * 32)} ${f(v)}`, { c: hot ? c.line : c.n(.62), w: 1.4 })); let tx = ex + g * pad; if (!rank) { const q = P.text(tx, v, V(r, i), { size: b, cls: hot ? 'w9' : 'w7', anchor: an, fill }); tx = end ? q[2] + 14 : q[0] - 14; } P.text(tx, v, r.t, { size: a, cls: hot ? 'w8' : 'w4', anchor: an, fill: fill || C.body, icon: r.icon }); });
  });
  return P.end('slope', hi >= 0 ? 1 : 0);
};

/** 柱与条。rows [{t, d, v, hot}]，v 为一个数或一组数；series [{t, hot}] 与每行的 v 对应；mode：'group' 分组、'stack' 堆叠、'percent' 归一化堆叠；
    dir：'h' 横向、'v' 纵向；数据有负值时自动以 0 为中轴向两侧展开，sides 写两侧的含义 [负侧, 正侧]；ref {v, t} 为目标线；axis 为真时加刻度网格 */
X.bar = ({ w, h, rows, series, mode = 'group', dir = 'h', sides, ref, axis, total = true, ...o }) => {
  k.count(rows, 1, 16, 'rows'); need(['group', 'stack', 'percent'].includes(mode) && ['h', 'v'].includes(dir), "mode 须为 group、stack 或 percent，dir 须为 h 或 v");
  const { C } = k, c = tint(), P = X.plot(w, h), H = dir === 'h', V = rows.map((r) => [r.v].flat()), m = V[0].length, S = (series || [{}]).map((s) => (typeof s === 'string' ? { t: s } : s)), hr = only(rows, 'rows'), hs = only(S, 'series'), pct = mode === 'percent', stack = pct || (mode === 'stack' && m > 1); need(V.every((v) => v.length === m && v.every(ok)), '每行 v 的个数应相同，且都是数；没有数据的行应删去，不应写 0'); need(m === 1 || S.length === m, `series 应为 ${m} 项，与 v 的个数一致`); need(!pct || V.every((v) => v.every((q) => q >= 0) && sum(v) > 0), 'percent 只用于不小于 0 的数');
  const val = pct ? V.map((v) => v.map((q) => q / sum(v) * 100)) : V, fm = pct ? { digits: o.digits ?? 0, unit: '%' } : even(o, V), up = val.map((v) => (stack ? sum(v.filter((q) => q > 0)) : Math.max(0, ...v))), dn = val.map((v) => (stack ? sum(v.filter((q) => q < 0)) : Math.min(0, ...v))), hiV = pct ? 100 : Math.max(...up, ref?.v ?? 0), loV = Math.min(...dn, ref?.v ?? 0), neg = loV < 0, twin = neg && m === 1;
  // 颜色：单序列只有主角行用焦点色；多序列以主角序列为准，再有主角行时其余行的该序列退为浅色
  const rest = S.map((_, j) => j).filter((j) => j !== hs), grey = (j) => c.n([.42, .62, .75, .84, .9, .93][Math.min(5, rest.indexOf(j) + (hs >= 0 ? 1 : 0))]), hue = (i, j) => (m === 1 ? (i === hr ? c.hot : c.n(.62)) : hs < 0 ? (i === hr ? k.mix(c.hot, C.bg, j * .22) : grey(j)) : j === hs ? (hr < 0 || i === hr ? c.hot : k.mix(c.hot, C.bg, .5)) : grey(j)), star = (i, j) => (m === 1 ? i === hr : hs < 0 ? i === hr && !j : j === hs && (hr < 0 || i === hr));
  const vs = (i, j) => (star(i, j) ? (m === 1 ? 40 : 27) : 24), vw = (i, j) => k.measure(num(val[i][j], fm), vs(i, j), 900), ns = (i) => (i === hr ? 27 : 23), nm = rows.map((r, i) => Math.max(k.measure(r.t, ns(i), i === hr ? 800 : 500) + (r.icon ? ns(i) * 1.6 : 0), r.d ? k.measure(r.d, 19, 400) : 0)), ends = val.map((v, i) => (stack ? (total && !pct ? k.measure(num(sum(V[i]), fm), 26, 800) : 0) : Math.max(...v.map((_, j) => vw(i, j) + (m > 1 && !i && H ? k.measure(S[j].t, 21, 800) + 14 : 0))))), g = 16;
  const names = m > 1 || sides || (ref && H), top = names ? 58 : axis || !H ? 34 : 4, bot = H ? (axis ? 44 : 4) : twin ? 40 : 56;
  const seg = (a, b, i, j, u, t) => { const [p, q] = [Math.min(a, b), Math.max(a, b)], id = k.id('b'), at = `id="${id}" data-mark data-v="${val[i][j]}" fill="${hue(i, j)}" ${star(i, j) ? c.edge : ''}`; P.mark(H ? k.rect(p, u, q - p, t, at) : k.rect(u, p, t, q - p, at)); return id; }, zero = (x, y) => P.front(k.circle(x, y, 7, `data-cut fill="${C.bg}" stroke="${C.ink}" stroke-width="3"`));
  const key = (x) => S.forEach((s, j) => { const e = c.hot && j === hs; P.mark(k.rect(x, 9, 16, 16, `fill="${hs < 0 && hr >= 0 ? grey(j) : j === hs ? c.hot : grey(j)}" ${e ? c.edge : ''}`)); x = P.text(x + 25, 17, s.t, { size: 21, cls: e ? 'w8' : 'w4', anchor: 'start', fill: e ? c.text : C.body })[2] + 30; });
  if (H) {
    let x0, x1, z, u; const span = pct ? 100 : hiV - loV;
    if (twin) { // 名称写在零轴的另一侧：由两侧最挤的一行反推单位长度
      const need2 = (q) => rows.reduce(([l, r], _, i) => { const v = val[i][0], e = ends[i] + g + (v ? 0 : 10); return v < 0 ? [Math.max(l, -v * q + e), Math.max(r, nm[i] + 24)] : [Math.max(l, nm[i] + 24), Math.max(r, v * q + e)]; }, [0, 0]); let a = 0, b = w / span; for (let i = 0; i < 40; i++) { const q = (a + b) / 2; sum(need2(q)) <= w ? a = q : b = q; } u = a; const [l, r] = need2(u); z = l + Math.max(0, w - l - r) / 2; x0 = z + loV * u; x1 = z + hiV * u;
    } else { x0 = Math.max(...nm) + 24 + (neg ? Math.max(...ends) + g : 0); x1 = w - Math.max(0, ...ends) - (Math.max(...ends) ? g : 2); }
    const xs = scale.linear({ values: [loV, hiV], range: [x0, x1], zero: true, nice: !!axis && !twin && !pct, unit: fm.unit, pre: fm.pre, count: Math.max(3, Math.floor((x1 - x0) / 170)) }); z = xs(0); if (axis) X.axis(P, 'x', xs, { at: h - bot, from: top - 10, to: h - bot });
    const rh = (h - top - bot) / rows.length, T = Math.min(stack ? 92 : m === 1 ? 74 : 120, rh * (m === 1 ? .56 : .7)), t = stack ? T : T / m;
    rows.forEach((r, i) => {
      const cy = top + rh * (i + .5), flip = twin && val[i][0] < 0, an = twin ? (flip ? 'start' : 'end') : 'start', nx = twin ? z + (flip ? 22 : -22) : 0; P.text(nx, cy - (r.d ? 13 : 0), r.t, { size: ns(i), cls: i === hr ? 'w8' : 'w5', anchor: an, fill: i === hr ? c.text : C.ink, icon: r.icon }); if (r.d) P.text(nx, cy + 17, r.d, { size: 19, cls: 'w4 mi', anchor: an, fill: C.mute });
      let a = 0, b = 0; val[i].forEach((v, j) => {
        const y = stack ? cy - T / 2 : cy - T / 2 + j * t, txt = num(v, fm), o2 = { size: vs(i, j), cls: star(i, j) ? 'w9' : 'w7', fill: star(i, j) ? c.text : C.ink };
        if (!stack) { if (v) seg(z, xs(v), i, j, y, t - (m > 1 ? 4 : 0)); else zero(z, y + t / 2); const e = P.text(xs(v) + (v < 0 ? -g : v ? g : g + 6), y + t / 2 - (m > 1 ? 2 : 0), txt, { ...o2, anchor: v < 0 ? 'end' : 'start' }); if (m > 1 && !i) P.text(v < 0 ? e[0] - 12 : e[2] + 12, y + t / 2 - 2, S[j].t, { size: 21, cls: j === hs ? 'w8' : 'w4', anchor: v < 0 ? 'end' : 'start', fill: j === hs ? c.text : C.body }); return; }
        if (!v) { zero(xs(a), cy); return; } const p = v < 0 ? b : a, q = p + v; if (v < 0) b = q; else a = q; const [l, rr] = [Math.min(xs(p), xs(q)), Math.max(xs(p), xs(q))], id = seg(l, rr - 3, i, j, y, T), fs = fit(txt, rr - l - 20, star(i, j) ? 30 : 23, 20, 800); if (fs && T > fs * 1.3) P.text((l + rr - 3) / 2, cy, txt, { size: fs, cls: star(i, j) ? 'w9' : 'w5', fill: k.on(hue(i, j)), inside: id });
      }); if (stack && total && !pct) P.text(xs(up[i]) + g, cy, num(sum(V[i]), fm), { size: 26, cls: 'w8', anchor: 'start' });
    });
    if (stack) { // 序列名写在首行各段上方，挤的时候横向让开并引线
      let a = 0; const at = val[0].map((v) => { const p = a; a += Math.max(0, v); return (xs(p) + xs(a)) / 2; }), wd = S.map((s, j) => k.measure(s.t, j === hs ? 24 : 21, j === hs ? 800 : 400) + 22), pos = dodge(at.map((v, j) => ({ at: v, size: wd[j] })), { min: x0 - 8, max: w, name: '序列名' }), y0 = top + rh / 2 - T / 2; S.forEach((s, j) => { P.text(pos[j], 16, s.t, { size: j === hs ? 24 : 21, cls: j === hs ? 'w8' : 'w4', fill: j === hs ? c.text : C.body }); if (val[0][j]) P.mark(stroke(`M${f(pos[j])} 34L${f(at[j])} ${f(y0 - 5)}`, { c: c.n(.6), w: 1.4 })); });
    }
    P.rule(z, top - (twin ? 12 : 4), z, h - bot, { c: C.ink, w: 2.5, top: true }); if (sides) sides.forEach((t, i) => P.text(z + (i ? 22 : -22), 18, t, { size: 21, anchor: i ? 'start' : 'end', fill: C.mute }));
    if (ref) { const x = xs(ref.v); P.rule(x, 32, x, h - bot, { c: C.ink, w: 2, dash: '8 6', top: true }); P.text(clamp(x, 90, w - 90), 16, `${ref.t} ${num(ref.v, fm)}`, { size: 21, cls: 'w7' }); }
  } else {
    const x0 = axis ? Math.max(...[loV, hiV].map((v) => k.measure(num(v, fm), 20, 400))) + 40 : 0, gr = stack ? Math.max(...S.map((s, j) => k.measure(s.t, j === hs ? 25 : 21, 800))) + 40 : 0, xs = scale.band({ keys: rows, range: [x0, w - gr], pad: m > 1 && !stack ? .24 : .42 }), room = pct ? 0 : 46, ys = scale.linear({ values: [loV, hiV], range: [h - bot - (neg ? 40 : 0), top + room], zero: true, nice: !!axis && !pct, unit: fm.unit, pre: fm.pre, count: 5 }), z = ys(0), T = Math.min(xs.w, m > 1 && !stack ? 260 : 170), t = stack ? T : T / m; if (axis) X.axis(P, 'y', ys, { at: x0 - 14, from: x0, to: w - gr });
    if (m > 1 && !stack) key(x0); if (sides) sides.forEach((s, i) => P.text(0, i ? top - 8 : h - 12, s, { size: 21, anchor: 'start', fill: C.mute }));
    rows.forEach((r, i) => {
      const cx = xs.mid(i), flip = twin && val[i][0] < 0, l = k.wrap(r.t, xs.step - 14, i === hr ? 25 : 22, i === hr ? 800 : 500), y = twin ? (flip ? z - 24 - (l.length - 1) * 28 : z + 26) : h - bot + 26; need(l.length < 3, `「${r.t}」太长：缩短名称，或改用 dir: 'h'`); P.text(cx, y, l, { size: i === hr ? 25 : 22, lh: 28, top: true, cls: i === hr ? 'w8' : 'w5', fill: i === hr ? c.text : C.ink });
      let a = 0, b = 0; val[i].forEach((v, j) => {
        const x = stack ? cx - T / 2 : cx - T / 2 + j * t, txt = num(v, fm); if (!stack) { if (v) seg(z, ys(v), i, j, x, t - (m > 1 ? 4 : 0)); else zero(x + t / 2, z); const fs = Math.min(vs(i, j), Math.max(20, vs(i, j) * (t + 26) / k.measure(txt, vs(i, j), 900))); P.text(x + t / 2 - (m > 1 ? 2 : 0), ys(v) + (v < 0 ? 1 : -1) * (fs * .55 + (v ? 9 : 16)), txt, { size: f(fs), cls: star(i, j) ? 'w9' : 'w7', fill: star(i, j) ? c.text : C.ink }); return; }
        if (!v) { zero(cx, ys(a)); return; } const p = v < 0 ? b : a, q = p + v; if (v < 0) b = q; else a = q; const [lo2, hi2] = [Math.min(ys(p), ys(q)), Math.max(ys(p), ys(q))], id = seg(lo2 + 3, hi2, i, j, x, T), fs = fit(txt, T - 16, star(i, j) ? 30 : 23, 20, 800); if (fs && hi2 - lo2 > fs * 1.4) P.text(cx, (lo2 + 3 + hi2) / 2, txt, { size: fs, cls: star(i, j) ? 'w9' : 'w5', fill: k.on(hue(i, j)), inside: id });
      }); if (stack && total && !pct) P.text(cx, ys(up[i]) - 24, num(sum(V[i]), fm), { size: 27, cls: 'w8' });
    });
    if (stack) { let a = 0; const L = rows.length - 1, ex = xs.mid(L) + T / 2, at = val[L].map((v) => { const p = a; a += Math.max(0, v); return (ys(p) + ys(a)) / 2; }), pos = dodge(at.map((v) => ({ at: v, size: 32 })), { min: 0, max: h - bot + 10, name: '序列名' }); S.forEach((s, j) => { P.mark(stroke(`M${f(ex + 6)} ${f(at[j])}L${f(ex + 26)} ${f(pos[j])}`, { c: c.n(.6), w: 1.4 })); P.text(ex + 34, pos[j], s.t, { size: j === hs ? 25 : 21, cls: j === hs ? 'w8' : 'w4', anchor: 'start', fill: j === hs ? c.text : C.body }); }); }
    P.rule(x0, z, w - gr, z, { c: C.ink, w: 2.5, top: true }); if (ref) { const y = ys(ref.v), t = `${ref.t} ${num(ref.v, fm)}`; P.rule(x0, y, w - gr, y, { c: C.ink, w: 2, dash: '8 6', top: true }); const q = P.find(rows.flatMap((_, i) => [-18, 18].map((d) => ({ x: xs.mid(i) + xs.step / 2, d, cost: -i + (d > 0 ? 3 : 0) + (i === rows.length - 1 ? 1e5 : 0), box: P.box(xs.mid(i) + xs.step / 2, y + d, t, { size: 20, cls: 'w7' }) })))); P.text(q.x, y + q.d, t, { size: 20, cls: 'w7' }); }
  }
  if (!H && rows.some((r) => r.icon)) P.warn("纵向柱不画图标：改用 dir: 'h'"); return P.end('bar', hr >= 0 || hs >= 0 ? 1 : 0);
};

/** 哑铃与棒棒糖。rows [{t, d, a, b, hot}]：a 起点画空心，b 终点画实心；省略 a 时从 0 画起，即棒棒糖。names [起点名, 终点名]；
    delta：'pct' 变化率、'abs' 差值、false 不写；坐标默认从 0 起算，zero: false 时按数据取值，log 用对数刻度 */
X.dumbbell = ({ w, h, rows, names, delta = 'pct', deltaName, zero = true, log, min, max, ...o }) => {
  k.count(rows, 1, 12, 'rows'); const { C } = k, c = tint(), P = X.plot(w, h), hi = only(rows, 'rows'), pop = rows.every((r) => r.a === undefined), fm = even(o, rows.map((r) => [r.a, r.b])), top = names ? 58 : 6, rh = (h - top - 4) / rows.length; need(rows.every((r) => ok(r.b) && (pop || ok(r.a))), '每行都应有 b；a 应全部填写或全部省略'); need(!(pop && log), '棒棒糖以长度表示数值，不应使用对数刻度'); need(delta !== 'pct' || pop || rows.every((r) => r.a), "起点为 0 时没有变化率：改用 delta: 'abs'");
  const pts = delta === 'abs' && fm.unit === '%'; if (pts) deltaName ??= '百分点'; // 两个百分数相减，单位是百分点，不是 %
  const dt = (r) => (delta === 'pct' ? num((r.b - r.a) / Math.abs(r.a) * 100, { digits: 0, unit: '%', sign: true }) : num(r.b - r.a, { ...fm, sign: true, unit: pts ? '' : fm.unit })), R = (i) => (i === hi ? 17 : 12), nz = (i) => (i === hi ? 29 : 24), dz = (i) => (i === hi ? Math.min(64, rh * .62) : 30), show = delta && !pop, dw = show ? Math.max(...rows.map((r, i) => k.measure(dt(r), dz(i), 900)), deltaName ? k.measure(deltaName, 20, 400) : 0) + 44 : 0;
  // 数值写在杆的外侧，两端各留出最长一个数值的宽度；名称、杆、变化量三栏互不侵入
  const nw = Math.max(...rows.map((r, i) => Math.max(k.measure(r.t, nz(i), i === hi ? 800 : 500) + (r.icon ? nz(i) * 1.6 : 0), r.d ? k.measure(r.d, 19, 400) : 0))), vw = (v, i) => k.measure(num(v, fm), nz(i), 900) + R(i) + 14, wl = pop ? (rows.some((r) => r.b < 0) ? Math.max(...rows.map((r, i) => (r.b < 0 ? vw(r.b, i) : 0))) : 0) : Math.max(...rows.map((r, i) => vw(Math.min(r.a, r.b), i))), wr = Math.max(...rows.map((r, i) => vw(Math.max(r.a ?? 0, r.b), i)));
  const xs = scale[log ? 'log' : 'linear']({ values: rows.map((r) => [r.a ?? 0, r.b]).flat().filter((v) => !log || v), min, max, zero: (zero || pop) && !log, nice: false, range: [nw + 36 + wl, w - dw - wr] }); if (pop) P.rule(xs(0), top - 6, xs(0), h, { c: C.ink, w: 2.5, top: true });
  rows.forEach((r, i) => {
    const y = top + rh * (i + .5), hot = i === hi, a = xs(pop ? 0 : r.a), b = xs(r.b), g = b >= a ? 1 : -1, rad = R(i); if (i) P.rule(0, y - rh / 2, w, y - rh / 2, { c: c.n(.88), w: 1.2 });
    P.text(0, y - (r.d ? 14 : 0), r.t, { size: nz(i), cls: hot ? 'w8' : 'w5', anchor: 'start', fill: hot ? c.text : C.ink, icon: r.icon }); if (r.d) P.text(0, y + 18, r.d, { size: 19, cls: 'w4 mi', anchor: 'start', fill: C.mute });
    if (Math.abs(b - a) > 1) P.mark(k.rect(Math.min(a, b), y - (hot ? 5 : 3), Math.abs(b - a), hot ? 10 : 6, `data-mark data-v="${pop ? r.b : r.b - r.a}" fill="${hot ? k.mix(c.hot, C.bg, c.weak ? 0 : .5) : c.n(.7)}" ${hot ? c.edge : ''}`));
    if (!pop) P.mark(k.circle(a, y, rad - 2, `data-cut fill="${C.bg}" stroke="${hot ? c.line : c.n(.42)}" stroke-width="4"`)); if (pop && !r.b) P.front(k.circle(b, y, 7, `data-cut fill="${C.bg}" stroke="${C.ink}" stroke-width="3"`)); else P.mark(k.circle(b, y, rad, `fill="${hot ? c.hot : c.n(.42)}" ${hot ? c.edge : ''}`));
    const put = (x, s, v, end) => P.text(x + s * (rad + 14), y, num(v, fm), { size: nz(i), cls: end ? (hot ? 'w9' : 'w7') : 'w4', anchor: s > 0 ? 'start' : 'end', fill: end ? (hot ? c.text : C.ink) : C.body }); if (!pop) put(a, -g, r.a, 0); put(b, r.b < 0 && pop ? -1 : g, r.b, 1);
    if (show) P.text(w, y, dt(r), { size: f(dz(i)), cls: hot ? 'w9' : 'w3', anchor: 'end', fill: hot ? c.text : C.ink });
  });
  if (names) { // 两端的名称写在首行两个圆的上方，各自向外对齐，圆靠得再近也不会相碰
    const r = rows[0], y = top + rh / 2, l = pop ? [[xs(r.b), names.at(-1), 1]] : [[xs(r.a), names[0], 0], [xs(r.b), names[1], 1]], mid = sum(l.map((q) => q[0])) / l.length, flip = !pop && l[0][0] > l[1][0]; l.forEach(([x, t, e], j) => { const an = pop ? 'middle' : (j === 0) !== flip ? 'end' : 'start'; P.text(an === 'end' ? Math.min(x + 10, mid - 9) : an === 'start' ? Math.max(x - 10, mid + 9) : x, 18, t, { size: 22, cls: e ? 'w8' : 'w4', anchor: an, fill: e ? C.ink : C.body }); P.mark(stroke(`M${f(x)} 36V${f(y - R(0) - 5)}`, { c: c.n(.6), w: 1.4 })); });
  }
  if (show && deltaName) P.text(w, 18, deltaName, { size: 20, anchor: 'end', fill: C.mute });
  return P.end('dumbbell', hi >= 0 ? 1 : 0);
};

/** 散点与气泡。points [{t, x, y, v, d, hot}]，v 省略时为等大的点；x、y {title, unit, pre, digits, log, min, max}；size {t, unit, pre} 说明面积的含义；
    mid {x, y, tx, ty} 为四象限的分界线，quads 依次写左上、右上、左下、右下的含义。圆的面积正比于 v */
X.scatter = ({ w, h, points, x = {}, y = {}, size, mid, quads, max: big = Math.min(w, h) * .1 }) => {
  k.count(points, 2, 40, 'points'); const { C } = k, c = tint(), P = X.plot(w, h), hi = only(points, 'points'), vm = Math.max(0, ...points.map((p) => p.v || 0)); need(points.every((p) => ok(p.x) && ok(p.y)), '每个点都应有 x 和 y'); need(!vm || points.every((p) => p.v > 0), 'v 应全部大于 0，或全部省略'); need(!vm || size?.t, '写了 v 时应写 size.t，说明面积表示什么');
  const r = points.map((p) => (vm ? Math.max(3, big * Math.sqrt(p.v / vm)) : p.hot ? 13 : 9)), Rm = Math.max(...r), top = 58, y1 = h - 74, mk = (o, vals, range, n) => scale[o.log ? 'log' : 'linear']({ ...o, values: [...vals, ...(o.also || [])], range, count: n }), ys = mk({ ...y, also: [mid?.y].filter(ok) }, points.map((p) => p.y), [y1 - Rm * .8, top + Rm * .8], 4), x0 = gutter(ys) + 26, xs = mk({ ...x, also: [mid?.x].filter(ok) }, points.map((p) => p.x), [x0 + Rm * .8, w - Rm * .8], Math.max(4, Math.floor(w / 330)));
  X.axis(P, 'y', ys, { at: x0 - 10, from: x0, to: w, title: y.title, ty: 20, base: false }); X.axis(P, 'x', xs, { at: y1, from: top, to: y1, base: false }); P.rule(x0, y1, w, y1, { c: C.ink, w: 2 }); P.rule(x0, top, x0, y1, { c: C.ink, w: 2 }); if (x.title) P.text(w, h - 10, x.title, { size: 20, anchor: 'end', fill: C.mute });
  if (vm) { const p = 10 ** Math.floor(Math.log10(vm)), v = [5, 2, 1, .5, .2, .1, .05].map((q) => q * p).find((q) => big * Math.sqrt(q / vm) <= 20) || p * .05, rr = big * Math.sqrt(v / vm), b = P.text(w, 20, `${size.t} ${num(v, size)}`, { size: 20, anchor: 'end', fill: C.mute }); P.mark(k.circle(b[0] - 12 - rr, 20, rr, `fill="none" stroke="${c.n(.4)}" stroke-width="1.6"`)); }
  if (mid) { const l = { c: c.n(.35), w: 1.8, dash: '8 6' }; if (ok(mid.y)) { P.rule(x0, ys(mid.y), w, ys(mid.y), l); if (mid.ty) P.midY = [ys(mid.y), `${mid.ty} ${num(mid.y, even(y, [mid.y]))}`]; } if (ok(mid.x)) { P.rule(xs(mid.x), top, xs(mid.x), y1, l); if (mid.tx) P.midX = [xs(mid.x), `${mid.tx} ${num(mid.x, even(x, [mid.x]))}`]; } }
  points.forEach((p, i) => P.disc(xs(p.x), ys(p.y), r[i]));
  const mx = ok(mid?.x) ? xs(mid.x) : 0, my = ok(mid?.y) ? ys(mid.y) : 0, hq = hi >= 0 && mid ? (points[hi].y >= mid.y ? 0 : 2) + (points[hi].x >= mid.x ? 1 : 0) : -1;
  if (quads) { need(mx && my, 'quads 需要同时写 mid.x 和 mid.y'); if (hq >= 0) { const [a, b, d, e] = [hq % 2 ? mx : x0, hq > 1 ? my : top, hq % 2 ? w : mx, hq > 1 ? y1 : my]; P.back(k.rect(a, b, d - a, e - b, `data-mark fill="${c.hot}" fill-opacity="${c.weak ? .22 : .06}"`)); } quads.forEach((t, i) => { if (!t) return; const R = i % 2, dn = i > 1, hot = i === hq, o = { size: 24, cls: hot ? 'w8' : 'w5', fill: hot ? c.text : C.mute }, q = P.find([0, 1, 2, 3, 4, 5].flatMap((s) => [0, 1].map((u) => { const an = R ? 'end' : 'start', X0 = R ? w - 16 - s * 60 : x0 + 18 + s * 60, Y = dn ? y1 - 24 - u * 34 : top + 24 + u * 34; return { X0, Y, an, cost: s * 5 + u * 3, gap: 8, box: P.box(X0, Y, t, { ...o, anchor: an }) }; }))); P.text(q.X0, q.Y, t, { ...o, anchor: q.an }); }); }
  if (P.midY) { const [v, t] = P.midY, q = P.find([1, 0].flatMap((R) => [-17, 17].flatMap((d) => [0, 80, 160].map((s) => { const an = R ? 'end' : 'start', X0 = R ? w - 8 - s : x0 + 12 + s; return { X0, d, an, cost: (R ? 0 : 4) + (d > 0 ? 2 : 0) + s / 20, box: P.box(X0, v + d, t, { size: 20, anchor: an }) }; })))); P.text(q.X0, v + q.d, t, { size: 20, anchor: q.an, fill: C.body }); }
  if (P.midX) { const [v, t] = P.midX, q = P.find([y1 - 20, top + 16, y1 - 56, top + 56].flatMap((Y, i) => ['start', 'end'].map((an) => ({ Y, an, cost: i * 2 + (an === 'end' ? 1 : 0), box: P.box(v + (an === 'end' ? -12 : 12), Y, t, { size: 20, anchor: an }) })))); P.text(v + (q.an === 'end' ? -12 : 12), q.Y, t, { size: 20, anchor: q.an, fill: C.body }); }
  // 大圆在下，小圆在上，主角最后画
  points.map((_, i) => i).sort((a, b) => (a === hi) - (b === hi) || r[b] - r[a]).forEach((i) => { const p = points[i], hot = i === hi; P.mark(k.circle(xs(p.x), ys(p.y), r[i], hot ? `id="hero" data-mark data-v="${p.v || 0}" fill="${c.hot}" ${c.edge}` : `data-line data-mark data-v="${p.v || 0}" fill="${c.n(.45)}" fill-opacity=".26" stroke="${c.n(.45)}" stroke-width="1.5"`).replace('id="hero"', `id="${P.hero = P.hero || k.id('h')}"`)); });
  const lab = points.map((p, i) => { const hot = i === hi, fs = hot ? 29 : 21, inn = hot && fit(p.t, r[i] * 1.62, 30, 22, 900), dl = hot && p.d ? k.measure(p.d, 20, 400) : 0; return { hot, inn, fs, w: Math.max(k.measure(p.t, fs, hot ? 800 : 400), dl) + 4, h: fs * 1.1 + (dl ? 30 : 0) }; });
  const put = points.map((p, i) => i).filter((i) => !(lab[i].inn && !points[i].d)), spots = place(put.map((i) => ({ x: xs(points[i].x), y: ys(points[i].y), r: r[i], w: lab[i].inn ? k.measure(points[i].d, 20, 400) + 4 : lab[i].w, h: lab[i].inn ? 24 : lab[i].h, hot: i === hi })), { box: [x0 + 6, top + 2, w, y1 - 4], cost: (b) => P.boxes.filter((q) => meet(b, q, 6)).length * 9e3 + (mx && b[0] < mx + 5 && b[2] > mx - 5 ? 500 : 0) + (my && b[1] < my + 5 && b[3] > my - 5 ? 500 : 0) + points.filter((_, j) => !put.includes(j) && near([xs(points[j].x), ys(points[j].y)], b) < r[j] + 5).length * 4e3 });
  points.forEach((p, i) => { const q = lab[i]; if (q.inn) P.text(xs(p.x), ys(p.y), p.t, { size: f(q.inn), cls: 'w9', fill: k.on(c.hot), inside: P.hero }); });
  put.forEach((i, j) => { const p = points[i], q = spots[j], hot = i === hi, X0 = xs(p.x), Y0 = ys(p.y); if (q.far) { const b = q.box, ex = clamp(X0, b[0] - 3, b[2] + 3), ey = clamp(Y0, b[1] - 3, b[3] + 3), L = Math.hypot(ex - X0, ey - Y0); P.mark(stroke(`M${f(X0 + (ex - X0) / L * r[i])} ${f(Y0 + (ey - Y0) / L * r[i])}L${f(ex)} ${f(ey)}`, { c: c.n(.55), w: 1.3 })); } if (lab[i].inn) P.text(q.x, q.y, p.d, { size: 20, anchor: q.an, fill: C.body }); else { const up = hot && p.d ? -14 : 0; P.text(q.x, q.y + up, p.t, { size: lab[i].fs, cls: hot ? 'w8' : 'w4', anchor: q.an, fill: hot ? c.text : C.body }); if (hot && p.d) P.text(q.x, q.y + 17, p.d, { size: 20, anchor: q.an, fill: C.body }); } });
  if (points.some((q) => q.icon)) P.warn('散点图不画图标：用名称区分各点'); return P.end('scatter', hi >= 0 ? 1 : 0);
};

/** 矩形树图。items [{t, s, v, hot, kids:[{t, s, v, hot}]}]，1–2 层；有 kids 时 v 可省略，取子项之和；s 为简称。面积严格正比于数值；
    组与组的缝宽于组内的缝，缝从格内扣除；组名和占比写在组内最大一格的首行。放不下时依次省略占比、改用简称、不写名称，不写的在自检中提醒 */
X.treemap = ({ w, h, items, share = true, ...o }) => {
  k.count(items, 1, 14, 'items'); const { C } = k, c = tint(), P = X.plot(w, h), G = items.map((g) => { const kids = g.kids?.length ? g.kids : null, v = kids ? sum(kids.map((q) => q.v)) : g.v; need(!kids || g.v === undefined || Math.abs(g.v - v) < Math.abs(v) * .005, `「${g.t}」的 v 为 ${g.v}，子项之和为 ${v}，应一致`); return { ...g, kids, v }; }), all = sum(G.map((g) => g.v)), fm = even(o, G.flatMap((g) => [g.v, ...(g.kids || []).map((q) => q.v)])), hots = G.flatMap((g) => [g, ...(g.kids || [])]).filter((q) => q.hot).length; need(hots <= 1, `至多一个 hot，当前 ${hots} 个`);
  const gr = squarify(G.map((g) => g.v), 0, 0, w, h), rank = G.map((g, i) => i).sort((a, b) => G[b].v - G[a].v), miss = [], pc = (v) => num(v / all * 100, { digits: v / all < .1 ? 1 : 0, unit: '%' });
  G.forEach((g, i) => {
    const [x, y, W, H] = gr[i], tiles = g.kids || [g], cell = g.kids ? squarify(tiles.map((q) => q.v), x, y, W, H) : [gr[i]], tone = .66 + Math.min(.22, rank.indexOf(i) * .07), first = tiles.reduce((a, q, j) => (q.v > tiles[a].v ? j : a), 0), by = tiles.map((_, j) => j).sort((a, b) => tiles[b].v - tiles[a].v);
    tiles.forEach((q, j) => {
      const [a, b, cw, ch] = cell[j], out = (p, e) => (Math.abs(p - e) < .5 ? 3 : 1), edge = (p, e, far) => (Math.abs(e - far) < .5 ? 0 : out(p, e)), l = a + edge(a, x, 0), t = b + edge(b, y, 0), r = a + cw - (Math.abs(a + cw - w) < .5 ? 0 : out(a + cw, x + W)), d = b + ch - (Math.abs(b + ch - h) < .5 ? 0 : out(b + ch, y + H)), hot = q.hot, tw = r - l - 32, th = d - t - 28;
      const [bg, ink] = hot || (g.hot && j === first) ? [c.hot, k.on(c.hot)] : solid(g.hot ? k.mix(c.hot, C.bg, Math.min(.72, .2 + by.indexOf(j) * .14)) : c.n(Math.min(.93, tone + by.indexOf(j) * .035))), id = k.id('t'); P.mark(k.rect(l, t, r - l, d - t, `id="${id}" data-mark data-v="${q.v}" data-area="${f(cw * ch)}" fill="${bg}" ${hot || g.hot ? c.edge : ''}`));
      const main = hot || (g.hot && j === first), wt = main ? 'w9' : 'w5', eye = g.kids && j === first ? `${g.t} ${pc(g.v)}` : '', eh = eye && k.measure(eye, 22, 700) <= tw && th > 26 + 30 ? 38 : 0, big = clamp(Math.sqrt(cw * ch) * (main ? .2 : .13), 20, main ? 76 : 40), txt = num(q.v, fm); if (eye && !eh) miss.push(`${g.t}（组名）`);
      const tail = share && (!g.kids || main) ? `${txt} · ${pc(q.v)}` : txt, put = (name, val) => { const z = fit(name, tw, big, 20, main ? 900 : 500, q.icon), vz = clamp(z * .56, 20, 34), n = z ? z * 1.2 + (val ? vz * 1.5 : 0) + eh : 1e9; if (n > th || (val && k.measure(val, vz, 400) > tw)) return false; const at = { anchor: 'start', fill: ink, inside: id }; if (eh) P.text(l + 16, t + 28, eye, { size: 22, cls: 'w7', ...at }); P.text(l + 16, t + 14 + eh + z * .6, name, { size: f(z), cls: wt, icon: q.icon, ...at }); if (val) P.text(l + 16, t + 14 + eh + z * 1.2 + vz * .75, val, { size: f(vz), cls: 'w4', ...at }); return true; };
      if (!(put(q.t, tail) || put(q.t, txt) || (q.s && put(q.s, txt)) || put(q.t, '') || (q.s && put(q.s, '')))) miss.push(q.t);
    });
  });
  if (miss.length) P.warn(`格子太小，未标名称：${miss.join('、')}；可写简称 s，或把小项合并成「其他」`); return P.end('treemap', hots);
};

/** 马赛克图。cols [{t, v, p:[]}]：列宽正比于 v，p 为各细分的数量或占比，列内归一；parts [{t, hot}] 与 p 对应，由下到上；hot 可写在 parts 上，也可写 cols 的 hot 与之相交成一格 */
X.marimekko = ({ w, h, cols, parts, ...o }) => {
  k.count(cols, 2, 8, 'cols'); k.count(parts, 2, 7, 'parts'); const { C } = k, c = tint(), P = X.plot(w, h), Q = parts.map((q) => (typeof q === 'string' ? { t: q } : q)), hp = only(Q, 'parts'), hc = only(cols, 'cols'), all = sum(cols.map((q) => q.v)), fm = even(o, cols.map((q) => q.v)); cols.forEach((q) => need(q.v > 0 && q.p?.length === Q.length && q.p.every((v) => v >= 0) && sum(q.p) > 0, `「${q.t}」应有大于 0 的 v，以及 ${Q.length} 个不小于 0 的 p`));
  const gr = Math.max(...Q.map((q, i) => k.measure(q.t, i === hp ? 27 : 22, i === hp ? 800 : 400))) + 46, gap = 5, W = w - gr - gap * (cols.length - 1), top = 78, H = h - top - 2, rest = Q.map((_, i) => i).filter((i) => i !== hp), tone = (i) => c.n([.5, .66, .78, .87, .92, .95][Math.min(5, rest.indexOf(i) + (hp < 0 ? 0 : 1))]); let x = 0;
  const X0 = cols.map((q) => { const a = x; x += W * q.v / all + gap; return [a, x - gap]; }), head = cols.map((q, i) => { const hot = i === hc, s = `${num(q.v, fm)} · ${num(q.v / all * 100, { digits: 0, unit: '%' })}`; return { s, w: Math.max(named(q, hot ? 27 : 24, 800), k.measure(s, 20, 400)) }; }), hx = dodge(X0.map(([a], i) => ({ at: a + head[i].w / 2, size: head[i].w })), { min: 0, max: w, gap: 18, name: '列名' });
  cols.forEach((q, i) => {
    const [a, b] = X0[i], hot = i === hc, l = hx[i] - head[i].w / 2, S = sum(q.p); P.text(l, 14, q.t, { size: hot ? 27 : 24, cls: hot ? 'w8' : 'w7', anchor: 'start', fill: hot ? c.text : C.ink, icon: q.icon }); P.text(l, 46, head[i].s, { size: 20, anchor: 'start', fill: C.mute }); if (l < a - 3 || l > b - 20) P.mark(stroke(`M${f(l + 6)} 62L${f((a + b) / 2)} ${top - 5}`, { c: c.n(.6), w: 1.4 })); const peak = q.p.findLastIndex((v) => v > 0); let y = h - 2;
    q.p.forEach((v, j) => { const e = H * v / S; if (!v) { P.front(k.circle((a + b) / 2, y, 7, `data-cut fill="${C.bg}" stroke="${C.ink}" stroke-width="3"`)); return; } const main = j === hp && (hc < 0 || hot), bg0 = j === hp ? (main ? c.hot : k.mix(c.hot, C.bg, .56)) : tone(j), [bg, ink] = main ? [bg0, k.on(bg0)] : solid(bg0), id = k.id('m'), gp = j < peak && e > 6 ? 3 : 0; P.mark(k.rect(a, y - e + gp, b - a, e - gp, `id="${id}" data-mark data-v="${v / S * q.v}" fill="${bg}" ${main ? c.edge : ''}`)); const t = num(v / S * 100, { digits: 0, unit: '%' }), z = fit(t, b - a - 18, main ? (hot ? 54 : 34) : 23, 20, 900); if (z && e - gp > z * 1.35) P.text((a + b) / 2, y - (e - gp) / 2, t, { size: f(z), cls: main ? 'w9' : 'w5', fill: ink, inside: id }); y -= e; });
  });
  const L = cols.at(-1), S = sum(L.p); let y = h - 2; const at = L.p.map((v) => { const e = H * v / S; y -= e; return y + e / 2; }), pos = dodge(at.map((v, j) => ({ at: v, size: j === hp ? 40 : 32, w: j === hp ? 4 : 1 })), { min: top - 6, max: h, name: '细分名' }); Q.forEach((q, j) => { const hot = j === hp, ex = X0.at(-1)[1]; P.mark(stroke(`M${f(ex + 5)} ${f(at[j])}L${f(ex + 27)} ${f(pos[j])}`, { c: hot ? c.line : c.n(.6), w: 1.5 })); P.text(ex + 36, pos[j], q.t, { size: hot ? 27 : 22, cls: hot ? 'w8' : 'w4', anchor: 'start', fill: hot ? c.text : C.body }); });
  return P.end('marimekko', hp >= 0 || hc >= 0 ? 1 : 0);
};

/** 桑基图。nodes [{id, t, col, hot, pin}]，col 省略时取离源头的最远步数，pin 为 'top' 或 'bottom' 时固定在该列一端；links [{from, to, v, hot}]；heads 为各列的标题。
    柱高和带宽同用一个比例，严格正比于 v。链路的主角写在 links 上；只写在节点上时，与它相连的流都算主角 */
X.sankey = ({ w, h, nodes, links, heads, ...o }) => {
  k.count(nodes, 3, 24, 'nodes'); k.count(links, 2, 60, 'links'); const { C } = k, c = tint(), P = X.plot(w, h), N = nodes.map((q) => ({ ...q, src: [], dst: [] })), get = (id) => { const q = N.find((n) => n.id === id); need(q, `links 中的「${id}」不在 nodes 里`); return q; }, L = links.map((l) => { const e = { ...l, s: get(l.from), t: get(l.to) }; need(l.v > 0, `「${l.from} → ${l.to}」的 v 应大于 0`); e.s.src.push(e); e.t.dst.push(e); return e; }), fm = even(o, links.map((l) => l.v));
  const deep = (n, seen = []) => { need(!seen.includes(n), `流向成环：${[...seen, n].map((q) => q.t).join(' → ')}；桑基图只画单向流动`); return n.at ??= n.col ?? Math.max(-1, ...n.dst.map((e) => deep(e.s, [...seen, n]))) + 1; }; N.forEach((n) => deep(n)); const K = Math.max(...N.map((n) => n.at)) + 1; need(K >= 2 && K <= 5, `列数须为 2–5，当前 ${K}`); L.forEach((e) => need(e.t.at > e.s.at, `「${e.s.t} → ${e.t.t}」没有从左向右流，检查 col`));
  N.forEach((n) => { const a = sum(n.dst.map((e) => e.v)), b = sum(n.src.map((e) => e.v)); n.v = Math.max(a, b); need(n.v, `「${n.t}」没有任何流`); if (a && b && Math.abs(a - b) > n.v * .005) P.warn(`「${n.t}」流入 ${num(a, fm)}、流出 ${num(b, fm)}，差额没有画出：补一个去向节点，或在脚注说明`); });
  if (!L.some((e) => e.hot)) L.forEach((e) => { e.hot = N.filter((n) => n.hot).length > 1 ? e.s.hot && e.t.hot : e.s.hot || e.t.hot; }); const star = (n) => n.hot || (n.dst.length ? n.dst.some((e) => e.hot) : n.src.every((e) => e.hot)), any = L.some((e) => e.hot);
  const part = sum(L.filter((e) => e.hot).map((e) => e.v)) / sum(L.map((e) => e.v)); if (part > .8) P.warn(`主角流占全部流量的 ${Math.round(part * 100)}%，看不出主次：只在一条链路的 links 上写 hot`);
  // 首列名称在左，末列在右，中间各列写在柱的上方
  const cols = Array.from({ length: K }, (_, i) => N.filter((n) => n.at === i)), z1 = (n) => (star(n) ? 30 : 23), z2 = (n) => (star(n) ? 27 : 21), side = (i) => i === 0 || i === K - 1, tw = (n) => named(n, z1(n), star(n) ? 800 : 500), vw = (n) => k.measure(num(n.v, fm), z2(n), 800), ln = (n) => Math.max(tw(n), vw(n)), hw = (i) => (heads?.[i] ? k.measure(heads[i], 21, 400) : 0), gl = Math.max(hw(0), ...cols[0].map(ln)) + 24, gr = Math.max(hw(K - 1), ...cols[K - 1].map(ln)) + 24, bw = 14, step = (w - gl - gr - bw) / (K - 1), top = heads ? 52 : 0, one = (n) => tw(n) + vw(n) + 12, lead = Math.min(step * .3, Math.max(24, ...N.filter((n) => !side(n.at)).map((n) => one(n) / 2 + 6))), lo = (i) => top + (side(i) ? 0 : 44), pad = (i) => (side(i) ? 30 : 62);
  const ky = Math.min(...cols.map((l, i) => (h - lo(i) - pad(i) * (l.length - 1)) / sum(l.map((n) => n.v)))); need(ky > 0, '节点太多，纵向放不下：合并小节点，或加大画幅'); N.forEach((n) => { n.h = n.v * ky; n.x = gl + n.at * step; }); cols.forEach((l, i) => { let y = lo(i); l.forEach((n) => { n.y = y + n.h / 2; y += n.h + pad(i); }); });
  // 迭代放松：节点移向相邻节点的加权重心，再由 dodge 分开；先后来回扫，次数随之稳定
  const ports = () => N.forEach((n) => { let a = n.y - n.h / 2, b = a; n.src.sort((p, q) => p.t.y - q.t.y).forEach((e) => { e.y0 = a; a += e.v * ky; }); n.dst.sort((p, q) => p.s.y - q.s.y).forEach((e) => { e.y1 = b; b += e.v * ky; }); });
  const settle = (i, want) => { const l = cols[i], y = dodge(l.map((n) => (n.pin ? { at: n.pin === 'top' ? -1e4 : 1e5, size: n.h, w: 1e-7 } : { at: want(n), size: n.h, w: n.v })), { min: lo(i), max: h, gap: pad(i) }); l.forEach((n, j) => { n.y = y[j]; }); }, pull = (n, l, a, b) => (l.length ? n.y + sum(l.map((e) => (e[a] - e[b]) * e.v)) / sum(l.map((e) => e.v)) : n.y);
  for (let r = 0; r < 80; r++) { ports(); for (let i = 1; i < K; i++) { settle(i, (n) => pull(n, n.dst, 'y0', 'y1')); ports(); } for (let i = K - 2; i >= 0; i--) { settle(i, (n) => { const p = pull(n, n.src, 'y1', 'y0'); return i ? (p + pull(n, n.dst, 'y0', 'y1')) / 2 : p; }); ports(); } }
  const slim = L.filter((e) => e.v * ky < 1.5); if (slim.length) P.warn(`${slim.length} 条流细于 1.5px，几乎看不见：合并成「其他」`);
  // 带的两端各有一段水平，中间列的名称正好落在这一段上方，不会被带压住
  L.slice().sort((a, b) => !!a.hot - !!b.hot || b.v - a.v).forEach((e) => { const t = e.v * ky, x0 = e.s.x + bw, x1 = e.t.x, d = Math.min(lead, (x1 - x0) * .3), a = x0 + d, b = x1 - d, m = (a + b) / 2, [p, q] = [e.y0, e.y1], sh = (i) => k.mix(c.hot, C.bg, .5 * (1 - i / (K - 1))); let fill = `fill="${c.n(.55)}" fill-opacity=".3"`; if (e.hot) { const [g, df] = k.grad([[0, sh(e.s.at)], [1, sh(e.t.at)]], { x1: 0, y1: 0, x2: 1, y2: 0 }); P.mark(df); fill = `fill="url(#${g})"`; } P.mark(`<path data-line data-mark data-v="${e.v}" d="M${f(x0)} ${f(p)}H${f(a)}C${f(m)} ${f(p)} ${f(m)} ${f(q)} ${f(b)} ${f(q)}H${f(x1)}V${f(q + t)}H${f(b)}C${f(m)} ${f(q + t)} ${f(m)} ${f(p + t)} ${f(a)} ${f(p + t)}H${f(x0)}Z" ${fill}/>`); });
  N.forEach((n) => { P.mark(k.rect(n.x, n.y - n.h / 2, bw, n.h, `data-mark data-v="${n.v}" fill="${star(n) ? C.ink : c.n(.42)}"`)); });
  cols.forEach((l, i) => {
    if (heads?.[i]) P.text(i === 0 ? gl - 20 : i === K - 1 ? w - gr + 20 : gl + i * step + bw / 2, 16, heads[i], { size: 21, cls: 'w4', anchor: i === 0 ? 'end' : i === K - 1 ? 'start' : 'middle', fill: C.mute });
    if (side(i)) { const g = i ? 1 : -1, an = i ? 'start' : 'end', pos = dodge(l.map((n) => ({ at: n.y, size: star(n) ? 70 : 56, w: star(n) ? 3 : 1 })), { min: top - 14, max: h + 14, name: '两侧的节点名' }); l.forEach((n, j) => { const ex = i ? n.x + bw : n.x, tx = ex + g * 20, hot = star(n), v = pos[j]; if (Math.abs(v - n.y) > 4) P.mark(stroke(`M${f(ex + g * 3)} ${f(n.y)}L${f(ex + g * 14)} ${f(v)}`, { c: c.n(.6), w: 1.4 })); P.text(tx, v - z2(n) * .62, n.t, { size: z1(n), cls: hot ? 'w8' : 'w5', anchor: an, icon: n.icon }); P.text(tx, v + z1(n) * .6, num(n.v, fm), { size: z2(n), cls: hot ? 'w8' : 'w4', anchor: an, fill: hot ? c.text : C.body }); }); } else l.forEach((n) => { const hot = star(n), y = n.y - n.h / 2 - z1(n) * .5 - 11, x = n.x + bw / 2 - one(n) / 2; P.text(x, y, n.t, { size: z1(n), cls: hot ? 'w8' : 'w5', anchor: 'start', icon: n.icon }); P.text(x + tw(n) + 12, y, num(n.v, fm), { size: z2(n), cls: hot ? 'w8' : 'w4', anchor: 'start', fill: hot ? c.text : C.body }); });
  });
  return P.end('sankey', any ? 1 : 0);
};

/** 热力矩阵。rows 为名称或 {t, n}（n 为该行规模），cols 为名称；v[行][列] 为数，null 写「—」表示缺失，行尾不写表示尚未发生，留空；
    domain [低, 高] 指定色阶两端，超出的取端点色；hot {row, col} 用粗框标出一行、一列或一格；
    split {row, t} 在该行上方画一条分界线，t 写在线的右端。色阶只用一种色相的深浅 */
X.heatmap = ({ w, h, rows, cols, v, hot, split, domain, rowTitle, sizeTitle, colTitle, ...o }) => {
  k.count(rows, 2, 16, 'rows'); k.count(cols, 2, 16, 'cols'); need(v?.length === rows.length && v.every((r) => r.length <= cols.length), 'v 的行数应与 rows 一致，每行不超过 cols 的个数'); const { C } = k, c = tint(), P = X.plot(w, h), Rw = rows.map((r) => (typeof r === 'string' ? { t: r } : r)), num2 = v.flat().filter(ok), [lo, hi] = domain || [Math.min(...num2), Math.max(...num2)], fm = even(o, v), at = (q, l) => (q === undefined ? -1 : ok(q) ? q : l.findIndex((z) => (z.t ?? z) === q)), hr = at(hot?.row, rows), hc = at(hot?.col, cols); need(hi > lo, '色阶两端相同，画不出深浅'); need(!hot || (hr >= 0 || hot.row === undefined) && (hc >= 0 || hot.col === undefined), 'hot 的 row 或 col 不在矩阵中');
  const nw = Math.max(...Rw.map((r) => named(r, 23, 800)), rowTitle ? k.measure(rowTitle, 20, 400) : 0), sw = Rw.some((r) => r.n) ? Math.max(...Rw.map((r) => k.measure(String(r.n ?? ''), 21, 400)), sizeTitle ? k.measure(sizeTitle, 20, 400) : 0) + 26 : 0, x0 = nw + sw + 22, top = colTitle ? 78 : 44, cw = (w - x0) / cols.length, ch = (h - top) / rows.length, big = Math.max(...num2.map((q) => k.measure(num(q, fm), 26, 700))), fs = Math.min(26, 26 * (cw - 14) / big, ch * .56); need(fs >= 20, `格子放不下 20px 的数字：减少行列，或去掉单位（当前每格 ${Math.round(cw)}×${Math.round(ch)}）`);
  if (rowTitle) P.text(0, top - 24, rowTitle, { size: 20, anchor: 'start', fill: C.mute }); if (sizeTitle && sw) P.text(nw + sw, top - 24, sizeTitle, { size: 20, anchor: 'end', fill: C.mute }); if (colTitle) P.text(x0 + 2, 12, colTitle, { size: 20, anchor: 'start', fill: C.mute });
  cols.forEach((t, j) => P.text(x0 + cw * (j + .5), top - 24, String(t), { size: j === hc ? 25 : 21, cls: j === hc ? 'w8' : 'w4', fill: j === hc ? c.text : C.body }));
  Rw.forEach((r, i) => {
    const y = top + ch * i, m = y + ch / 2, main = i === hr; P.text(0, m, r.t, { size: 23, cls: main ? 'w8' : 'w5', anchor: 'start', fill: main ? c.text : C.ink, icon: r.icon }); if (r.n !== undefined) P.text(nw + sw, m, String(r.n), { size: 21, anchor: 'end', fill: C.mute });
    v[i].forEach((q, j) => { const x = x0 + cw * j; if (q === undefined) return; if (!ok(q)) { P.text(x + cw / 2, m, '—', { size: 22, fill: C.mute }); return; } const [bg, ink] = X.shade((q - lo) / (hi - lo)), id = k.id('c'), star = (hr < 0 || i === hr) && (hc < 0 || j === hc) && (hr >= 0 || hc >= 0); P.mark(k.rect(x + 2, y + 2, cw - 4, ch - 4, `id="${id}" data-mark data-v="${q}" fill="${bg}"`)); P.text(x + cw / 2, m, num(q, fm), { size: f(fs), cls: star ? 'w8' : 'w4', fill: ink, inside: id }); });
  });
  if (hr >= 0 || hc >= 0) { const n = hr >= 0 ? v[hr].length : cols.length, last = hc >= 0 ? v.findLastIndex((r) => r[hc] !== undefined) + 1 : rows.length, a = hc >= 0 ? hc : 0, b = hc >= 0 ? hc + 1 : n, d = hr >= 0 ? hr : 0, e = hr >= 0 ? hr + 1 : last; P.mark(k.rect(x0 + cw * a, top + ch * d, cw * (b - a), ch * (e - d), `data-mark fill="none" stroke="${C.ink}" stroke-width="4"`)); }
  if (split) { const i = at(split.row, rows); need(i > 0, `split 的 row「${split.row}」应为第二行及以后的某一行`); const y = top + ch * i, e = x0 + cw * Math.max(v[i - 1].length, v[i].length); P.mark(stroke(`M0 ${f(y)}H${f(e + (e < w - 20 ? 10 : 0))}`, { c: C.ink, w: 4 })); if (split.t) { if (w - e > k.measure(split.t, 22, 800) + 24) P.text(e + 22, y, split.t, { size: 22, cls: 'w8', anchor: 'start' }); else P.warn(`分界线右侧没有空位，「${split.t}」未写出：写进脚注`); } }
  return P.end('heatmap', hot ? 1 : 0);
};

/** 雷达。axes [名称或 {t, max}] 4–8 条；series [{t, v:[], hot}] 至多 3 组；各轴同向，越靠外越好，从中心的 0 起算；max 为共同满分 */
X.radar = ({ w, h, axes, series, max = 100, ...o }) => {
  k.count(axes, 4, 8, 'axes'); k.count(series, 1, 3, 'series'); const { C } = k, c = tint(), P = X.plot(w, h), A = axes.map((a) => (typeof a === 'string' ? { t: a } : a)), n = A.length, hi = only(series, 'series'), top = (i) => A[i].max ?? max, fm = even(o, series.map((s) => s.v)), hv = series[Math.max(hi, 0)]; series.forEach((s) => need(s.v?.length === n && s.v.every((v, i) => ok(v) && v >= 0 && v <= top(i)), `「${s.t}」的 v 应为 ${n} 个 0 到满分之间的数`));
  const lw = Math.max(...A.map((a, i) => Math.max(named(a, 24, 600), k.measure(num(hv.v[i], fm), 32, 900)))), ang = (i) => -90 + i * 360 / n, R = Math.min((w - 2 * lw - 70) / 2 / Math.max(...A.map((_, i) => Math.abs(Math.cos(ang(i) * Math.PI / 180)))), (h - 168) / (1 + Math.max(...A.map((_, i) => Math.sin(ang(i) * Math.PI / 180))))), cx = w / 2, cy = 84 + R + Math.max(0, h - 168 - R * (1 + Math.max(...A.map((_, i) => Math.sin(ang(i) * Math.PI / 180))))) / 2, at = (i, u) => k.P(cx, cy, R * u, ang(i)), shape = (l) => `M${l.map((q) => q.map(f).join(' ')).join('L')}Z`;
  [.25, .5, .75, 1].forEach((u) => P.back(stroke(shape(A.map((_, i) => at(i, u))), { c: c.n(u === 1 ? .62 : .84), w: u === 1 ? 1.8 : 1.2 }))); A.forEach((_, i) => { const [x, y] = at(i, 1); P.back(stroke(`M${f(cx)} ${f(cy)}L${f(x)} ${f(y)}`, { c: c.n(.84), w: 1.2 })); });
  const ring = series.map((s) => s.v.map((v, i) => at(i, v / top(i)))); series.map((_, j) => j).sort((a, b) => (a === hi) - (b === hi)).forEach((j) => { const hot = j === hi, l = ring[j]; if (hot) P.mark(`<path data-mark d="${shape(l)}" fill="${c.hot}" fill-opacity="${c.weak ? .5 : .26}"/>`); P.mark(stroke(shape(l), { c: hot ? c.line : c.n(.35), w: hot ? 5 : 2.4, join: 'round', dash: hot ? '' : ['9 7', '3 7'][series.slice(0, j).filter((_, q) => q !== hi).length] })); if (hot) l.forEach(([x, y]) => P.mark(k.circle(x, y, 7, `fill="${c.hot}" ${c.edge}`))); l.forEach((q, i) => P.curve([q, l[(i + 1) % n]])); });
  A.forEach((a, i) => { const [x, y] = at(i, 1), [dx, dy] = [(x - cx) / R, (y - cy) / R], an = dx > .18 ? 'start' : dx < -.18 ? 'end' : 'middle', X0 = x + dx * 24, Y = y + (dy < -.6 ? -58 : dy > .6 ? 30 : -18) + (Math.abs(dy) > .6 ? 0 : dy * 14); P.text(X0, Y, a.t, { size: 24, cls: 'w5', anchor: an, icon: a.icon }); P.text(X0, Y + 36, num(hv.v[i], fm), { size: 32, cls: 'w9', anchor: an, fill: hi >= 0 ? c.text : C.ink }); });
  // 组名用引线从轮廓最突出的一边引到圈外两轴之间的空处
  const mids = A.map((_, i) => ang(i) + 180 / n), rad = (j, i) => { const [p, q] = [series[j].v[i] / top(i), series[j].v[(i + 1) % n] / top((i + 1) % n)], g = 360 / n * Math.PI / 180; return p + q ? p * q * Math.sin(g) / ((p + q) * Math.sin(g / 2)) : 0; }, used = [];
  series.map((_, j) => j).sort((a, b) => (b === hi) - (a === hi)).forEach((j) => {
    const s = series[j], hot = j === hi, size = hot ? 29 : 22, q = P.find(mids.flatMap((m, i) => (used.includes(i) ? [] : [30, 54, 80].map((e) => { const [x, y] = k.P(cx, cy, R * Math.cos(Math.PI / n) + e, m), an = x > cx + R * .12 ? 'start' : x < cx - R * .12 ? 'end' : 'middle', others = Math.max(0, ...series.map((_, z) => (z === j ? 0 : rad(z, i)))), box = P.box(x, y, s.t, { size, cls: 'w8', anchor: an }); return { x, y, an, i, m, box, gap: 10, cost: (others - rad(j, i)) * 200 + e * .4 + (box[0] < 0 || box[2] > w || box[1] < 0 || box[3] > h ? 1e5 : 0) }; })))); used.push(q.i);
    const a = k.P(cx, cy, R * rad(j, q.i) + 4, q.m), t = Math.hypot(q.x - cx, q.y - cy), b = k.P(cx, cy, t - (q.an === 'middle' ? 20 : 10), q.m); P.mark(stroke(`M${a.map(f).join(' ')}L${b.map(f).join(' ')}`, { c: hot ? c.line : c.n(.35), w: 1.6 }), k.circle(...k.P(cx, cy, R * rad(j, q.i), q.m), 4, `fill="${hot ? c.line : c.n(.35)}"`)); P.text(q.x, q.y, s.t, { size, cls: hot ? 'w8' : 'w5', anchor: q.an, fill: hot ? c.text : C.body });
  });
  if (A.every((a) => a.max === undefined)) P.text(w, h - 10, `外圈 = ${num(max, fm)}`, { size: 20, anchor: 'end', fill: C.mute }); return P.end('radar', hi >= 0 ? 1 : 0);
};

/** 分位数：线性插值（Hyndman & Fan 1996 第 7 型，与 Excel QUARTILE.INC 相同） */
const quant = (l, p) => { const i = (l.length - 1) * p, a = Math.floor(i); return l[a] + ((l[a + 1] ?? l[a]) - l[a]) * (i - a); };
/** 箱线加点阵。groups [{t, d, v:[样本], five:[最小, Q1, 中位数, Q3, 最大], hot}]，v 与 five 二选一；须画到最小和最大值，不剔除离群点；
    points 为真时把每个样本画成一个点，上下错开只为避免重叠；x {title, unit, pre, digits, log, min, max} */
X.box = ({ w, h, groups, x = {}, points = true }) => {
  k.count(groups, 1, 10, 'groups'); const { C } = k, c = tint(), P = X.plot(w, h), hi = only(groups, 'groups'), G = groups.map((g) => { if (g.five) { need(g.five.length === 5 && g.five.every((v, i) => ok(v) && (!i || v >= g.five[i - 1])), `「${g.t}」的 five 应为由小到大的 5 个数`); return { ...g, q: g.five }; } const l = (g.v || []).filter(ok).sort((a, b) => a - b); need(l.length >= 5, `「${g.t}」只有 ${l.length} 个样本，不足以画箱线：改用点图，或直接写 five`); return { ...g, l, q: [l[0], quant(l, .25), quant(l, .5), quant(l, .75), l.at(-1)] }; });
  const fm = { ...x, digits: x.digits ?? (Math.max(...G.map((g) => g.q[4])) >= 100 ? 0 : 1) }, nw = Math.max(...G.map((g, i) => Math.max(k.measure(g.t, i === hi ? 29 : 24, i === hi ? 800 : 500) + (g.icon ? 40 : 0), g.d ? k.measure(g.d, 19, 400) : 0))), x0 = nw + 40, bot = 74, top = 40, rh = (h - top - bot) / G.length, xs = scale[x.log ? 'log' : 'linear']({ ...x, values: G.map((g) => g.q), range: [x0, w - 40], count: Math.floor((w - x0) / 230) }), dots = points && G.some((g) => g.l), B = Math.min(dots ? 62 : 84, rh * (dots ? .3 : .42));
  X.axis(P, 'x', xs, { at: h - bot, from: top - 10, to: h - bot, base: false }); P.rule(x0 - 10, h - bot, w, h - bot, { c: C.ink, w: 2 }); if (x.title) P.text(w, h - 10, x.title, { size: 20, anchor: 'end', fill: C.mute });
  G.forEach((g, i) => {
    const hot = i === hi, cy = top + rh * (i + (dots ? .42 : .55)), [a, q1, md, q3, z] = g.q.map(xs), col = hot ? c.hot : c.n(.68), ln = hot ? c.line : c.n(.45), W = hot ? 3 : 2.2, id = k.id('q'); P.text(0, cy - (g.d ? 14 : 0), g.t, { size: hot ? 29 : 24, cls: hot ? 'w8' : 'w5', anchor: 'start', fill: hot ? c.text : C.ink, icon: g.icon }); if (g.d) P.text(0, cy + 18, g.d, { size: 19, cls: 'w4 mi', anchor: 'start', fill: C.mute });
    P.mark(stroke(`M${f(a)} ${f(cy)}H${f(q1)}M${f(q3)} ${f(cy)}H${f(z)}M${f(a)} ${f(cy - B * .28)}v${f(B * .56)}M${f(z)} ${f(cy - B * .28)}v${f(B * .56)}`, { c: ln, w: W })); const gap = Math.min(5, (q3 - q1) * .2); [[q1, md - gap / 2], [md + gap / 2, q3]].forEach(([p, q]) => { if (q > p) P.mark(k.rect(p, cy - B / 2, q - p, B, `data-mark fill="${col}" ${hot ? c.edge : ''}`)); }); P.mark(stroke(`M${f(md)} ${f(cy - B / 2 - 7)}v${f(B + 14)}`, { c: C.ink, w: hot ? 4 : 3 }));
    if (points && g.l) g.l.forEach((v, j) => P.mark(k.circle(xs(v), cy + B / 2 + 22 + ((j * .618034) % 1) * rh * .2, 4.5, `fill="${hot ? c.line : c.n(.35)}" fill-opacity="${hot ? .5 : .32}"`)));
    const up = cy - B / 2 - 24, vs = hot ? 38 : 25, name = !i ? '中位数 ' : '', mv = num(g.q[2], fm), nwid = name ? k.measure(name, 20, 400) + 4 : 0, mw = nwid + k.measure(mv, vs, 900), mx = clamp(md - mw / 2, x0, w - mw); if (name) P.text(mx, up, name.trim(), { size: 20, anchor: 'start', fill: C.body }); P.text(mx + nwid, up, mv, { size: vs, cls: hot ? 'w9' : 'w7', anchor: 'start', fill: hot ? c.text : C.ink });
    if (hot || !i) { const nm = ['最小', 'Q1', '', 'Q3', '最大'], l = [0, 1, 3, 4].map((j) => ({ x: g.q.map(xs)[j], t: `${!i ? `${nm[j]} ` : ''}${num(g.q[j], fm)}` })).map((s) => ({ ...s, w: k.measure(s.t, 20, 400) + 14 })), lf = l.slice(0, 2), rt = l.slice(2), set = (l, o) => { if (sum(l.map((s) => s.w)) > o.max - o.min) l = l.filter((_, j) => (o.min === 0 ? !j : j)); const pos = dodge(l.map((s) => ({ at: s.x, size: s.w })), o); l.forEach((s, j) => P.text(pos[j], up, s.t, { size: 20, fill: C.body })); }; if (mx - 16 - x0 > lf[0].w) set(lf, { min: 0, max: mx - 16, name: '分位数' }); if (w - mx - mw - 16 > rt[1].w) set(rt, { min: mx + mw + 16, max: w + 8, name: '分位数' }); }
  });
  return P.end('box', hi >= 0 ? 1 : 0);
};

/* ================= 注册 ================= */
const lib = { num, scale, dodge, place, squarify, tint() { k = this; return tint(); } };
for (const n in X) lib[n] = function (...a) { k = this; return X[n](...a); };
/** k.line 原是画直线的原语，k.lead 等仍在用：首个参数是数字时照旧画直线 */
const chart = lib.line; lib.line = function (a, ...r) { if (typeof a === 'object') return chart.call(this, a); const [b, x, y, at = '', cls = ''] = r; return this.path(`M${f(a)} ${f(b)}L${f(x)} ${f(y)}`, at, cls); };
Card.lib(lib);
})();
