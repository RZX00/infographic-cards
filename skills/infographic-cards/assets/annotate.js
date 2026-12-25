/* infographic-cards 通用标注层：在任何主图上补「这里为什么重要」。由 cardkit.js 挂到 k.annotate，坐标用主图自己的像素坐标。
   k.line 和 k.scatter 可写 over: (a, s) => …，s 带该图的比例尺：s.x(数据)、s.y(数据)、x0、x1、y0、y1。
   四种：callout 引注、delta 差值、band 区间、beats 阅读顺序。一张图宜用一到两种，合计不超过四处 */
(() => {
'use strict';
const f = (n) => Math.round(n * 100) / 100, need = (c, m) => { if (!c) throw new Error(m); };
Card.annotate((k) => {
  const { C, W } = k, A = C.accent, seen = [], T = (...q) => { seen.push(q); return k.T(...q); }, col = (o) => (o.quiet ? C.n[4] : A), txt = (o) => (o.quiet ? C.ink : C.text);
  /** 说明块：标题加正文，返回 [图形, 宽, 高]；(x,y) 为标题的中线 */
  const block = (x, y, t, d, an, w = 260) => { const l = d ? k.wrap(d, w, 20, 400) : []; return T(x, y, t, { size: 24, cls: 'w8', anchor: an, fill: C.ink }) + (l.length ? T(x, y + 31, l, { size: 20, lh: 29, top: true, cls: 'w4', anchor: an, fill: C.body }) : ''); };
  return { seen,
    /** 引注：从图上的点 (x,y) 引到 (tx,ty) 处的说明。t 为结论，d 为一句解释；引针至少 32px；quiet 为真时用灰色，不与主角抢 */
    callout(o) {
      const { x, y, tx, ty, t, d } = o, an = o.an || (tx > x ? 'start' : tx < x ? 'end' : 'middle'), g = an === 'start' ? -1 : an === 'end' ? 1 : 0, ex = tx + g * 20, ey = g ? ty : ty + (ty > y ? -20 : (d ? 30 + 29 * k.wrap(d, o.w || 260, 20, 400).length : 20)), L = Math.hypot(ex - x, ey - y); need(L >= 44, `引注「${t}」离它所指的点太近（${Math.round(L)}px）：把 tx、ty 挪远，至少留 44px`);
      const u = [(ex - x) / L, (ey - y) / L]; return `<path data-line data-lead class="lk dot" d="M${f(x + u[0] * 12)} ${f(y + u[1] * 12)}L${f(ex)} ${f(ey)}" style="stroke:${col(o)};stroke-width:${W.line}"/>` + k.circle(x, y, 10, `fill="${C.bg}" data-cut`) + k.circle(x, y, 9, `${k.fillAt(.2, { c: col(o) })} stroke="${col(o)}" stroke-width="${W.line}"`) + k.circle(x, y, 3.6, `fill="${col(o)}"`) + block(tx, ty, t, d, an, o.w);
    },
    /** 差值：两个数值之间的双端尺。竖向写 x、y0、y1，横向写 y、x0、x1；t 为差值，如 '+35%'；d 为单位或口径 */
    delta(o) {
      const v = o.y0 !== undefined, [a, b] = v ? [o.y0, o.y1] : [o.x0, o.x1], c = col(o), g = Math.sign(b - a) || 1, m = (a + b) / 2, z = o.size || 40; need(Math.abs(b - a) >= 40, `差值「${o.t}」的两端只隔 ${Math.round(Math.abs(b - a))}px，画不出尺：改用文字`);
      const h = 4.5 * W.mid + 2, bar = v ? `M${f(o.x - 9)} ${f(a)}h18M${f(o.x)} ${f(a)}V${f(b - g * h * .7)}` : `M${f(a)} ${f(o.y - 9)}v18M${f(a)} ${f(o.y)}H${f(b - g * h * .7)}`;
      return `<path data-line d="${bar}" fill="none" stroke="${c}" stroke-width="${W.mid}"/>` + (v ? k.tip(o.x, b, g > 0 ? 90 : -90, h, c) : k.tip(b, o.y, g > 0 ? 0 : 180, h, c)) + (v ? T(o.x + (o.an === 'end' ? -18 : 18), m - (o.d ? 14 : 0), o.t, { size: z, cls: 'w9', anchor: o.an || 'start', fill: txt(o) }) + (o.d ? T(o.x + (o.an === 'end' ? -18 : 18), m + z * .62, o.d, { size: 20, cls: 'w4', anchor: o.an || 'start', fill: C.body }) : '') : T(m, o.y - z * .72, o.t, { size: z, cls: 'w9', fill: txt(o) }) + (o.d ? T(m, o.y + 26, o.d, { size: 20, cls: 'w4', fill: C.body }) : ''));
    },
    /** 区间：给一段横轴或纵轴铺浅色，两侧细线，名称写在左上角。不画框 */
    band(o) {
      const { x0, x1, y0, y1 } = o, v = o.v ?? .1, flat = o.dir === 'y'; return k.rect(x0, y0, x1 - x0, y1 - y0, `data-mark ${k.fillAt(v, { c: o.quiet ? C.ink : A, air: 1 })}`) + `<path d="${flat ? `M${f(x0)} ${f(y0)}H${f(x1)}M${f(x0)} ${f(y1)}H${f(x1)}` : `M${f(x0)} ${f(y0)}V${f(y1)}M${f(x1)} ${f(y0)}V${f(y1)}`}" fill="none" ${k.fillAt(.4, { c: o.quiet ? C.ink : A, as: 'stroke', air: 1 })} stroke-width="${W.line}" stroke-dasharray="6 6"/>` + (o.t ? T(x0 + 12, y0 + 20, o.t, { size: 20, cls: 'w7', anchor: 'start', fill: C.ink }) : '');
    },
    /** 阅读顺序：在图上依次放编号圆点，图下写对应的说明。at 为各点坐标，items 为 [{t, d}]；(x,y) 为说明区左上角，w 为总宽 */
    beats(o) {
      const n = o.items?.length; need(n >= 2 && n <= 5 && o.at?.length === n, 'beats 的 items 须为 2–5 项，并与 at 一一对应'); const gap = 28, cw = (o.w - gap * (n - 1)) / n;
      const dot = (x, y, i) => k.circle(x, y, 19, `fill="${C.bg}" data-cut`) + k.circle(x, y, 16, `fill="${C.ink}"`) + T(x, y, String(i + 1), { size: 20, cls: 'w8', fill: k.on(C.ink) });
      return o.at.map(([x, y], i) => dot(x, y, i)).join('') + (o.y === undefined ? '' : o.items.map((q, i) => { const x = o.x + i * (cw + gap); return dot(x + 16, o.y + 16, i) + block(x + 44, o.y + 16, q.t, q.d, 'start', cw - 44); }).join(''));
    },
  };
});
})();
