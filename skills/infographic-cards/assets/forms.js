/* infographic-cards 通用图型：架构全景、金字塔、飞轮、趋势曲线。与景深模块同一套规则，依赖 depth.js。 */
(() => {
'use strict';
const F = {}; let k;
const V = { x1: 0, y1: 0, x2: 0, y2: 1 }, H = { x1: 0, y1: 0, x2: 1, y2: 0 };
const flat = (a) => k.mix(k.C.bg, k.C.accent, a); // 半透明叠在画布上的实际颜色，用来选文字色

/** 架构全景：上层托盘 → 左侧主干平板 ⇄ 右侧持续循环 → 横穿两者的治理通栏 → 底座。横版。
    top:{t,items:[{t,icon}]} 可省略；trunk:[{t,d,items:[{t,d,icon}],hot}] 2–4 层；loop:{t,core,steps:[{t,icon}]} 3–6 环；
    flows:[去,回]；span:{t,items}；base:{t,items} */
F.archloop = ({ w, h, top, trunk, loop, flows = [], span, base }) => {
  const { C } = k, A = C.accent, n = trunk?.length, m = loop.steps?.length; k.count(trunk, 2, 4, 'trunk'); k.count(loop.steps, 3, 6, 'loop.steps'); let s = '';
  const y0 = top ? 108 : 0, yb = h - 92, ys = yb - 104, T = ys - y0 - 14, x0 = 0, tw = w * .59, cx = w - 296, cy = y0 + T * .53, sol = k.on(A);
  s += k.glow(w / 2, h, w * .5, C.shade, .16, 34);
  if (top) { const [f, d] = k.tone(A, [[0, .04], [1, .2]]); s += `${d}<path d="M46 0H${w - 46}L${w} 78H0Z" fill="${f}"/>` + k.rect(0, 78, w, 6, `fill="${A}" fill-opacity=".55"`) + k.T(56, 40, top.t, { size: 30, cls: 'w8', anchor: 'start' }) + k.chips({ x: 56 + k.measure(top.t, 30, 800) + 40 + (w - 160 - k.measure(top.t, 30, 800)) / 2, y: 40, items: top.items, w: w - 200 - k.measure(top.t, 30, 800), size: 27, gap: 104 }); }
  // 主干与循环之间的光带：一来一回，浓的一端在出发处
  const lx = x0 + tw - 60, rx = cx - 292, fy = [cy - 84, cy + 84];
  flows.forEach((t, i) => { const [f, d] = k.tone(A, i ? [[0, .04], [1, .34]] : [[0, .34], [1, .04]], H), y = fy[i], g = i ? -1 : 1; s += `${d}` + k.rect(lx, y - 30, rx - lx + 22, 60, `fill="${f}"`) + k.tip(i ? x0 + tw + 14 : rx + 10, y, i ? 180 : 0, 24, A) + k.T((x0 + tw + rx) / 2 + (i ? 26 : 4), y, t, { size: 20, lh: 25, cls: 'w7', fill: C.ink }); });
  // 主干：前面的平板盖住后面平板的下沿
  const wt = trunk.map((l) => l.hot ? [1.6, 2.12, 2.15][n - 2] : 1), un = T / wt.reduce((a, b) => a + b); let yy = y0; trunk.forEach((l, i) => {
    const y = yy, hh = un * wt[i] - 20, hot = l.hot, a = hot ? 1 : .26, ink = hot ? sol : C.ink, id = k.id('k'), c = l.items.length, lw = 250;
    yy += un * wt[i]; s += k.slab(x0 + tw / 2, y, tw - 74, tw, hh - 10, hot ? { back: .84, front: 1, wall: 16, wc: k.mix(A, C.shade, .55), wa: 1, id } : { back: .07, front: a, wall: 9, wa: .6, id });
    s += k.T(x0 + 64, y + hh * .5 - (hot ? 30 : 21), l.t, { size: Math.min(hot ? 60 : 34, (hot ? 60 : 34) * (l.icon ? 190 : 246) / k.measure(l.t, hot ? 60 : 34, 900)), cls: 'w9', anchor: 'start', fill: ink, icon: l.icon }) + (l.d ? k.T(x0 + 64, y + hh * .5 + (hot ? 28 : 17), l.d, { size: 20, cls: 'w4', anchor: 'start', fill: ink }) : '');
    l.items.forEach((q, j) => { s += k.two(x0 + 64 + lw + (tw - lw - 130) * (j + .5) / c, y + hh * .5 - (q.d ? 20 : 4), q.t, q.d, { size: c > 4 ? 23 : 27, gap: 33, fill: ink, icon: q.icon }); });
  });
  // 循环：透视轨道，实心核心居中，节点沿轨道顺时针
  const RX = 222, RY = Math.min(150, T * .34); s += k.glow(cx, cy, 330, A, .2, RY * 1.7) + k.disc(cx, cy, RX, RY, { back: .02, front: .22, rim: 0 }) + k.ring(cx, cy, RX, RY, 'back') + k.ring(cx, cy, RX, RY, 'front');
  const at = (d) => [cx + RX * Math.cos(d * Math.PI / 180), cy + RY * Math.sin(d * Math.PI / 180)], deg = (i) => -90 + i * 360 / m;
  loop.steps.forEach((q, i) => {
    const [x, y] = at(deg(i)), mid = deg(i) + 180 / m, [ax, ay] = at(mid), t = Math.atan2(RY * Math.cos(mid * Math.PI / 180), -RX * Math.sin(mid * Math.PI / 180)) * 180 / Math.PI, up = Math.sin(deg(i) * Math.PI / 180) < .1;
    s += k.tip(ax, ay, t, 17, A) + (q.icon ? k.circle(x, y, 26, `data-cut fill="${C.bg}" stroke="${A}" stroke-opacity=".5" stroke-width="1.5"`) + k.icon(q.icon, x, y, 30) : k.bull(x, y, 18)) + k.T(x, y + (up ? -1 : 1) * (q.icon ? 50 : 42), q.t, { size: 25, cls: 'w3', fill: C.ink });
  });
  const id = k.id('c'); s += k.disc(cx, cy, 128, 44, { solid: A, back: 0, front: 0, wall: 14, wc: C.shade, wa: 1, rim: 0 }).replace('<ellipse ', `<ellipse id="${id}" `) + k.T(cx, cy, loop.core, { size: Math.min(34, 34 * 190 / k.measure(loop.core, 34, 900)), cls: 'w9', fill: sol, inside: id });
  if (loop.t) s += k.T(w, y0 + 12, loop.t, { size: 27, cls: 'w8', anchor: 'end' });
  // 治理通栏与底座
  const row = (y, hh, o, dk, q) => { const c = q.items.length, fill = dk ? k.on(C.shade) : C.ink; return k.slab(w / 2, y, w - (dk ? 20 : 90), w - (dk ? 0 : 20), hh, o) + k.T(64, y + hh / 2 + 2, q.t, { size: 30, cls: 'w8', anchor: 'start', fill }) + q.items.map((z, j) => k.two(330 + (w - 360) * (j + .5) / c, y + hh / 2 + (z.d ? -13 : 2), z.t, z.d, { size: 25, gap: 29, fill, icon: z.icon })).join(''); };
  s += row(yb, 72, { c: C.shade, back: .84, front: 1, wall: 14, wc: C.shade, wa: 1 }, 1, base) + row(ys, 84, { back: .34, front: .56, wall: 12, wa: .92 }, 0, span);
  return k.draw(w, h, s);
};

/** 金字塔：2–5 层透视梯形，上层压在下层的顶面上。levels 自下而上 [{t,d,icon,left:{t,d},right:{n,d}}]；
    deep 为 'up'（越高越浓）或 'down'；宽度默认只表示层级 */
F.pyramid = ({ w, h, levels, deep = 'up', apex = .11, foot = .31, center = .42 }) => {
  const { C } = k, n = levels?.length; k.count(levels, 2, 5, 'levels'); const cx = w * center, H1 = h / n, face = 26, step = (foot - apex) * w / n; let s = k.glow(cx, h, w * foot * 1.25, C.accent, .28, 26);
  levels.forEach((l, i) => {
    const y = h - (i + 1) * H1, bot = foot * w - i * step, top = bot - step + 16, u = n > 1 ? i / (n - 1) : 1, id = k.id('y'), wy = y + face, wh = H1 - face + (i ? 12 : 0), my = wy + (H1 - face) / 2, aw = (bot + top) / 2;
    // 中间浓度上黑白字都不够清楚，把这一层往更浓或更淡推一点
    let a = .18 + .82 * (deep === 'up' ? u : 1 - u); const ink = k.on(flat(a)) === '#FFFFFF' ? '#FFFFFF' : C.ink; for (let j = 0; j < 12 && k.contrast(ink, flat(a * .95)) < 4.8; j++) a = Math.max(.1, Math.min(1, a + (ink === '#FFFFFF' ? .02 : -.02)));
    const [f, d] = k.tone(C.accent, [[0, a * .82], [.5, a], [1, a * .82]], H), [g, e] = k.tone(C.accent, [[0, a * .22], [1, a * .6]], V), P = [[cx - top, wy], [cx + top, wy], [cx + bot, wy + wh], [cx - bot, wy + wh]], Q = [[cx - top + 30, y], [cx + top - 30, y], [cx + top, wy], [cx - top, wy]];
    s += d + e + k.poly(Q, `fill="${C.bg}" data-cut`) + k.poly(Q, `fill="${g}"`) + k.poly(P, `fill="${C.bg}" data-cut`) + k.poly(P, `id="${id}" fill="${f}"`);
    const z = Math.min(46, 46 * (top * 2 - 40) / k.measure(l.t, 46, 900)); s += k.T(cx, my - (l.d ? 16 : 0), l.t, { size: z, cls: 'w9', fill: ink, inside: id, icon: l.icon }) + (l.d ? k.T(cx, my + z * .62 + 6, l.d, { size: 20, cls: 'w4', fill: ink, inside: id }) : '');
    const e0 = cx - aw - 12, e1 = cx + aw + 12, rx = cx + foot * w + 46;
    if (l.left) { const lw = Math.max(k.measure(l.left.t, 27, 800), k.measure(l.left.d || '', 19, 400)); if (e0 - lw > 44) s += k.lead(lw + 18, my, e0 - 16, my) + k.bull(e0, my, 9); s += k.T(0, my - (l.left.d ? 14 : 0), l.left.t, { size: 27, cls: 'w8', anchor: 'start' }) + (l.left.d ? k.T(0, my + 18, l.left.d, { size: 19, cls: 'w4 mi', anchor: 'start', fill: C.body }) : ''); }
    if (l.right) s += k.lead(e1 + 16, my, rx - 16, my) + k.bull(e1, my, 9) + k.two(rx, my - String(l.right.d || '').split('\n').length * 14, l.right.n, l.right.d, { size: 40, gap: 38, sub: 19, anchor: 'start', fill: C.ink, dim: C.body });
  });
  return k.draw(w, h, s);
};

/** 循环圆环：3–6 个节点顺时针排布，弧段由淡到浓指示方向，核心居中。nodes:[{t,n,d,icon,hot}]；core:{t,d}。
    「越转越快」只在内容确有自增强关系时使用；一般循环应在脚注说明 */
F.flywheel = ({ w, h, nodes, core, r: nr }) => {
  const { C } = k, A = C.accent, n = nodes?.length; k.count(nodes, 3, 6, 'nodes'); const cx = w / 2, cy = h / 2, low = n === 3 ? .4 : .55, hOf = (q, lw) => (q.d ? k.wrap(q.d, lw, 21, 400).length * 31 : 0) + (q.h ? 46 : 0), nr0 = nr || (n > 4 ? 64 : 76), R = Math.min(w * (n > 4 ? .25 : .285), h * .3, (h / 2 - nr0 - 34 - Math.max(...nodes.map((q) => hOf(q, w / 2 - 20)))) / (n === 4 ? .7072 : 1)), th = 44, start = n === 4 ? -135 : -90; nr = nr0; let s = k.glow(cx, cy, R * 1.7, A, .22);
  s += [1.15].map((q, i) => { const [f, d] = k.tone(A, [[0, 0], [1, [.6][i]]], { x1: .1, y1: .9, x2: .9, y2: .1 }); return d + k.circle(cx, cy, R * q, `fill="none" stroke="${f}" stroke-width="1.5"`); }).join('');
  const cut = Math.asin((nr + 12) / R / 2) * 360 / Math.PI;
  nodes.forEach((_, i) => { const a = start + i * 360 / n + cut, b = start + (i + 1) * 360 / n - cut - 5, p = k.P(cx, cy, R, a), q = k.P(cx, cy, R, b), [f, d] = k.tone(A, [[0, .1], [1, .86]], { user: true, x1: p[0], y1: p[1], x2: q[0], y2: q[1] }); s += d + k.sector(cx, cy, R - th / 2, R + th / 2, a, b, `fill="${f}"`) + k.poly([k.P(cx, cy, R - th * .82, b - .3), k.P(cx, cy, R, b + 9 * 250 / R * .8), k.P(cx, cy, R + th * .82, b - .3)], `fill="${flat(.86)}"`); });
  const id = k.id('c'), cr = R - th - 34, [cf, cd] = k.tone(A, [[0, .8], [1, 1]], { x1: .85, y1: .1, x2: .2, y2: .95 }), z = Math.min(124, 124 * cr * 1.5 / k.measure(core.t, 124, 900));
  s += k.circle(cx, cy, cr, `fill="${C.bg}" data-cut`) + cd + k.circle(cx, cy, cr, `id="${id}" fill="${cf}"`) + k.T(cx, cy - (core.d ? z * .24 : 0), core.t, { size: z, cls: 'w9', fill: k.on(A), inside: id }) + (core.d ? k.T(cx, cy + z * .5, core.d, { size: 23, lh: 33, cls: 'w4', fill: k.on(A), inside: id, top: true }) : '');
  const headH = n === 4 ? Math.max(...nodes.slice(0, 2).map((q) => hOf(q, w / 2 - 20))) : 0; // 上方左右两段说明顶端对齐
  nodes.forEach((q, i) => {
    const a = start + i * 360 / n, [x, y] = k.P(cx, cy, R, a), c = Math.cos(a * Math.PI / 180), v = Math.sin(a * Math.PI / 180), i0 = k.id('n'), ink = q.hot ? k.on(A) : C.ink, [f, d] = k.tone(A, q.hot ? [[0, .84], [1, 1]] : [[0, .06], [1, .3]], { x1: .8, y1: 0, x2: .2, y2: 1 }), up = q.icon || q.n ? 16 : 0;
    s += d + k.circle(x, y, nr, `fill="${C.bg}" data-cut`) + k.circle(x, y, nr, `id="${i0}" fill="${f}" stroke="${A}" stroke-opacity=".5" stroke-width="1.4"`);
    s += (q.icon ? k.icon(q.icon, x, y - nr * .38, nr * .52, { dark: k.on(ink) !== '#FFFFFF' }) : q.n ? k.T(x, y - nr * .4, q.n, { size: 26, cls: 'w3', fill: ink, inside: i0 }) : '') + k.T(x, y + up, q.t, { size: Math.min(34, 34 * nr * 1.6 / k.measure(q.t, 34, 900)), cls: 'w9', fill: ink, inside: i0 });
    // 四个节点：说明放到四角；其余：上下节点的说明跟着节点居中，左右节点的说明放在外侧
    const end = Math.abs(v) > low, side = Math.abs(c) > .3 && (n === 4 || !end), an = !side ? 'middle' : (c < 0) === end ? 'start' : 'end', lx = !side ? x : end ? (c < 0 ? 0 : w) : x + Math.sign(c) * (nr + 16), lw = !side ? (Math.abs(c) > .3 ? Math.min(R * 1.1, 2 * Math.min(x, w - x)) : w * .5) : end ? w / 2 - 20 : (c < 0 ? lx : w - lx), ls = k.wrap(q.d || '', lw, 21, 400), hd = q.h ? 1 : 0, bh = (q.d ? ls.length * 31 : 0) + hd * 46, ty = end ? (v < 0 ? y - nr - 26 - (side ? headH : bh) : n === 3 ? cy + R * 1.15 + 22 : y + nr + 26) : y - bh / 2;
    if (hd) s += k.T(lx, ty + 20, q.h, { size: 30, cls: 'w3', anchor: an }); if (q.d) s += k.T(lx, ty + hd * 46 + 15, ls, { size: 21, lh: 31, top: true, anchor: an, fill: C.body });
  });
  return k.draw(w, h, s);
};

/** 趋势曲线：shape 为 's'、'j' 或 'step'。zones:[{t,d,span}] 2–5 段区间底色，由淡到浓；marks:[{at,t,d,hot}] 为曲线上的转折点，at 为 0–1；
    axis:[低端,高端] 写纵向含义。曲线为示意，应在脚注说明 */
F.curve = ({ w, h, shape = 's', zones, marks = [], axis }) => {
  const { C } = k, A = C.accent, n = zones?.length; k.count(zones, 2, 5, 'zones'); k.need(['s', 'j', 'step'].includes(shape), "shape 须为 's'、'j' 或 'step'"); const fb = 104, B = h - fb, top = 74, sum = zones.reduce((a, z) => a + (z.span || 1), 0), sig = (x) => 1 / (1 + Math.exp(-x)); let s = '', x = 0; const edges = [];
  zones.forEach((z, i) => { const ww = w * (z.span || 1) / sum, a = .04 + .16 * i / (n - 1), [f, d] = k.tone(A, [[0, a * .15], [1, a]], V); s += d + k.rect(x, 0, ww - 4, B, `fill="${f}"`) + k.T(x + 4, B + 34, z.t, { size: 30, cls: i === n - 1 ? 'w9' : 'w3', anchor: 'start', fill: C.ink, icon: z.icon }) + k.T(x + 4, B + 76, z.d, { size: 20, cls: 'w4', anchor: 'start', fill: C.body }); x += ww; edges.push(x / w); });
  const g = { s: (u) => (sig(10 * (u - .52)) - sig(-5.2)) / (sig(4.8) - sig(-5.2)) * .96 + .04, j: (u) => .24 - .86 * u + 1.62 * u ** 2.3, step: (u) => edges.slice(0, -1).reduce((v, e) => v + sig(70 * (u - e)), 0) / (n - 1) * .84 + .08 + u * .06 }[shape], Y = (u) => B - (B - top) * Math.max(.02, Math.min(1, g(u)));
  const pts = Array.from({ length: 121 }, (_, i) => [w * i / 120, Y(i / 120)]), line = `M${pts.map((p) => p.map(k.f).join(' ')).join('L')}`, [af, ad] = k.tone(A, [[0, .5], [1, .04]], V), [lf, ld] = k.tone(A, [[0, .3], [.6, 1], [1, 1]], { user: true, x1: 0, y1: 0, x2: w, y2: 0 });
  s += ad + ld + `<path d="${line}L${w} ${B}L0 ${B}Z" fill="${af}"/><path d="${line}" fill="none" stroke="${lf}" stroke-width="9" stroke-linejoin="round"/><path d="M0 ${B}H${w}" stroke="${C.ink}" stroke-width="2"/>`;
  if (axis) s += k.T(0, 14, axis[1], { size: 21, cls: 'w7', anchor: 'start' }) + k.T(0, Y(0) - 28, axis[0], { size: 20, cls: 'w4', anchor: 'start', fill: C.body });
  marks.forEach((m) => { const mx = w * m.at, left = m.at > .3, my = Y(m.at), nl = String(m.d || '').split('\n').length, tw = Math.max(k.measure(m.t, m.hot ? 46 : 34, m.hot ? 900 : 300), ...String(m.d || '').split('\n').map((q) => k.measure(q, 20, 400))) + 44, dy = Math.min(my, Y(Math.max(0, Math.min(1, m.at + (left ? -tw : tw) / w)))) - 22 - nl * 29; // 整块文字抬到曲线上方
    s += k.lead(mx, my + 24, mx, B - 4) + k.bull(mx, my, m.hot ? 24 : 16) + k.T(mx + (left ? -34 : 30), dy - 22, m.t, { size: m.hot ? 46 : 34, cls: m.hot ? 'w9' : 'w3', anchor: left ? 'end' : 'start', icon: m.icon }) + k.T(mx + (left ? -34 : 30), dy + 16, m.d, { size: 20, lh: 29, top: true, cls: 'w4', anchor: left ? 'end' : 'start', fill: C.body }); });
  return k.draw(w, h, s);
};
const lib = {}; for (const n in F) lib[n] = function (...a) { k = this; return F[n](...a); };
Card.lib(lib);
})();
