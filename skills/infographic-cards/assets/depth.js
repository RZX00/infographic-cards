/* infographic-cards 景深模块：同一色相内用浓淡、遮挡、透视和字重做出前后。
   规则：越靠近核心越浓，越靠外越淡；椭圆前沿实、后沿虚；不用投影、模糊和高光。 */
(() => {
'use strict';
const D = {}; let k;
/** 单色浓淡：stops 为 [[位置, 不透明度]]，返回 [填充值, 定义] */
const tone = (c, stops, o) => { const [i, d] = k.grad(stops.map(([p, a]) => [p, c, a]), o); return [`url(#${i})`, d]; };
const gr = (stops, o) => { const [i, d] = k.grad(stops, o); return [`url(#${i})`, d]; };
const H = { x1: 0, y1: 0, x2: 1, y2: 0 };
/** 空气层：占满半个画面的淡色大圆 */
D.halo = (cx, cy, r, c, a = .26, o = { x1: 1, y1: .1, x2: .05, y2: .9 }) => { const [f, d] = tone(c, [[0, a], [.55, a * .45], [1, 0]], o); return d + k.circle(cx, cy, r, `fill="${f}"`); };
/** 径向光晕，从中心向外变淡 */
D.glow = (cx, cy, r, c, a = .4, ry = r) => { const i = k.id('r'); return `<radialGradient id="${i}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".5" stop-color="${c}" stop-opacity="${a * .4}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><ellipse cx="${k.f(cx)}" cy="${k.f(cy)}" rx="${r}" ry="${ry}" fill="url(#${i})"/>`; };
/** 透视托盘：后沿淡、前沿浓；wall 为厚度 */
D.disc = (cx, cy, rx, ry, o = {}) => {
  const c = o.c || k.C.accent, [f, d] = tone(c, [[0, o.back ?? .06], [1, o.front ?? .34]]), [q, e] = tone(c, [[0, 0], [.45, .25], [1, o.edge ?? 1]]), [g, w] = tone(o.wc || c, [[0, o.wa ?? 1], [.5, (o.wa ?? 1) * .92], [1, o.wa ?? 1]], H), at = `cx="${k.f(cx)}" cy="${k.f(cy)}" rx="${rx}" ry="${ry}"`;
  return d + e + (o.wall ? `${w}<path d="M${k.f(cx - rx)} ${k.f(cy)}A${rx} ${ry} 0 0 0 ${k.f(cx + rx)} ${k.f(cy)}v${o.wall}A${rx} ${ry} 0 0 1 ${k.f(cx - rx)} ${k.f(cy + o.wall)}Z" fill="${g}"/>` : '') + (o.solid ? `<ellipse ${at} fill="${o.solid}"/>` : '') + `<ellipse ${at} fill="${f}" ${o.id ? `id="${o.id}"` : ''}/><ellipse ${at} fill="none" stroke="${q}" stroke-width="${o.rim ?? 3}"/>`;
};
/** 轨道：half 为 back 或 front，可在两半之间插入主体，形成遮挡 */
D.ring = (cx, cy, rx, ry, half, o = {}) => { const c = o.c || k.C.accent, back = half === 'back', [q, d] = tone(c, back ? [[0, .12], [.5, .3], [1, .12]] : [[0, .3], [.5, 1], [1, .3]], { ...H, user: true, x1: cx - rx, x2: cx + rx }); return `${d}<path d="M${k.f(cx - rx)} ${k.f(cy)}A${rx} ${ry} 0 0 ${back ? 1 : 0} ${k.f(cx + rx)} ${k.f(cy)}" fill="none" stroke="${q}" stroke-width="${o.width ?? (back ? 1.5 : 2.5)}"/>`; };
/** 汇聚光束：上宽下窄或上窄下宽的收腰面 */
D.beam = (x0, y0, w0, x1, y1, w1, stops, c = k.C.accent, bend = .5) => { const [f, d] = tone(c, stops), dy = (y1 - y0) * bend, P = (s) => `${k.f(x0 + s * w0 * (w0 > w1 ? .62 : 1))} ${k.f(y0 + dy)} ${k.f(x1 + s * w1 * (w1 > w0 ? .62 : 1))} ${k.f(y1 - dy)}`; const r = (s) => `${k.f(x1 + s * w1 * (w1 > w0 ? .62 : 1))} ${k.f(y1 - dy)} ${k.f(x0 + s * w0 * (w0 > w1 ? .62 : 1))} ${k.f(y0 + dy)}`; return `${d}<path d="M${k.f(x0 - w0)} ${y0}C${P(-1)} ${k.f(x1 - w1)} ${y1}H${k.f(x1 + w1)}C${r(1)} ${k.f(x0 + w0)} ${y0}Z" fill="${f}"/>`; };
/** 环心节点：淡环、细圈、实心 */
D.bull = (x, y, r = 16, c = k.C.accent, bg = k.C.bg) => k.circle(x, y, r, `fill="${bg}" data-cut`) + k.circle(x, y, r, `fill="${c}" fill-opacity=".22" stroke="${c}" stroke-opacity=".55" stroke-width="1.2"`) + k.circle(x, y, r * .42, `fill="${c}"`);
/** 点线引针 */
D.lead = (x1, y1, x2, y2, c = k.C.accent) => k.line(x1, y1, x2, y2, `style="stroke:${c};stroke-width:1.6"`, 'dot');
/** 透视平板：上边窄、下边宽，带前立面 */
D.slab = (cx, y, w0, w1, h, o = {}) => { const c = o.c || k.C.accent, [f, d] = tone(c, [[0, o.back ?? .1], [1, o.front ?? .4]]), [e, g] = tone(o.wc || c, [[0, o.wa ?? .9], [.5, (o.wa ?? .9) * .9], [1, o.wa ?? .9]], H), a = [[cx - w0 / 2, y], [cx + w0 / 2, y], [cx + w1 / 2, y + h], [cx - w1 / 2, y + h]], W = o.wall ?? 8; return d + g + k.poly(a, `fill="${o.base || k.C.bg}" data-cut`) + k.poly(a, `fill="${f}" ${o.id ? `id="${o.id}"` : ''} ${o.dash ? `stroke="${c}" stroke-width="2" stroke-dasharray="8 7"` : ''}`) + (W ? k.rect(cx - w1 / 2, y + h, w1, W, `fill="${o.base || k.C.bg}" data-cut`) + k.rect(cx - w1 / 2, y + h, w1, W, `fill="${e}" ${o.wid ? `id="${o.wid}"` : ''} ${o.dash ? `stroke="${c}" stroke-width="2" stroke-dasharray="8 7"` : ''}`) : ''); };
const two = (x, y, t, d, o = {}) => k.T(x, y, t, { size: o.size || 30, cls: o.cls || 'w3', anchor: o.anchor, fill: o.fill, icon: o.icon }) + (d ? k.T(x, y + (o.gap || 34), d, { size: o.sub || 19, lh: 29, top: true, cls: 'w4 mi', anchor: o.anchor, fill: o.dim || o.fill || k.C.body }) : '');

/** 汇聚与沉淀（10）：上层托盘 → 收腰光束 → 实心核心 → 底部承载盘。竖版。
    from:{t,items:[{t,d,icon}]} 2–6 个，gate，via:[名称] 0–5 个，core，wings:[{t,li:[]}] 0–2 个，to:{t,d,pins:[{t,d}]} 2–4 个 */
D.hourglass = ({ w, h, from, gate, via = [], core, wings = [], to }) => {
  const N = from.items?.length, V = via.length, Z = wings.length, pins = to.pins || [], M = pins.length; k.count(from.items, 2, 6, 'from.items'); k.count(via, 0, 5, 'via'); k.count(wings, 0, 2, 'wings'); k.count(pins, 2, 4, 'to.pins');
  const { C } = k, A = C.accent, cx = w / 2, y1 = h * .165, y2 = h * .405, y3 = h * .575, y4 = h * .885, W = w * .5, sol = k.on(A), cr = Z ? 188 : 250, big = N === 2 ? .4 : N === 3 ? .62 : .74; let s = '';
  s += D.beam(cx, y1 + 118, W * .74, cx, y3, 92, [[0, 0], [.35, .22], [.8, .72], [1, .95]]) + (V ? D.ring(cx, y2, W * .66, 52, 'back') : '');
  s += D.disc(cx, y4, W * .68, 84, { back: .03, front: .5, rim: 4 }) + D.beam(cx, y3, 92, cx, y4 + 30, W * .44, [[0, .95], [.35, .6], [.75, .16], [1, 0]]);
  // 侧翼：同一椭圆上的扇面，靠近核心处浓；只有一个时另一侧留空
  if (Z) s += D.ring(cx, y3, W - 6, 92, 'back');
  wings.forEach((_, i) => { const g = i ? 1 : -1, [f, d] = gr([[0, A, g < 0 ? 0 : .5], [1, A, g < 0 ? .5 : 0]], { ...H }); s += `${d}<path d="M${k.f(cx + g * 90)} ${y3 - 20}L${k.f(cx + g * W * .5)} ${y3 - 80}A${W - 6} 92 0 0 ${g > 0 ? 1 : 0} ${k.f(cx + g * W * .5)} ${y3 + 80}L${k.f(cx + g * 90)} ${y3 + 26}Z" fill="${f}"/>`; });
  if (Z) s += D.ring(cx, y3, W - 6, 92, 'front', { width: 1.6 });
  // 上层
  s += D.disc(cx, y1, W, 124, { back: .02, front: .24, rim: 4 }) + k.T(cx, y1 - 74, from.t, { size: 34, cls: 'w8' });
  const r = Math.min(82, W * 2 / N * .43), fs = Math.min(23, ...from.items.map((q) => 23 * (r * 1.74) / k.measure(q.t, 23, 700)));
  from.items.forEach((q, i) => { const u = (i - (N - 1) / 2) / ((N - 1) / 2), x = cx + u * W * big, y = y1 + 34 - u * u * 38, g = k.id('o'), up = q.icon ? 20 : 0; s += `<radialGradient id="${g}"><stop offset="0" stop-color="${A}" stop-opacity="0"/><stop offset=".7" stop-color="${A}" stop-opacity=".05"/><stop offset="1" stop-color="${A}" stop-opacity=".46"/></radialGradient>` + k.circle(x, y, r, `fill="url(#${g})"`) + (q.icon ? k.icon(q.icon, x, y - r * .4, r * .5) : '') + two(x, y - 6 + up, q.t, q.d, { size: fs, gap: up ? 29 : 31, cls: 'w7', dim: C.ink }); });
  if (gate) s += k.poly([[cx - 84, y1 + 138], [cx, y1 + 160], [cx + 84, y1 + 138], [cx, y1 + 206]], `fill="${k.bare ? C.bg : C.paper}" data-cut`) + k.T(cx, y1 + 175, gate, { size: 24, cls: 'w7' });
  // 中层轨道
  if (V) s += D.ring(cx, y2, W * .66, 52, 'front'); via.forEach((t, i) => { const u = (i - (V - 1) / 2) / (V / 2), x = cx + u * W * .66, y = y2 + 52 * Math.sqrt(1 - u * u), q = t.t || t; s += D.bull(x, y, 17) + k.T(x, y - 42, q, { size: V > 4 ? 23 : 26, cls: 'w3', fill: C.ink, icon: t.icon }); });
  // 核心
  const id = k.id('c'); s += D.disc(cx, y3, cr, 54, { solid: A, back: 0, front: 0, wall: 16, wc: C.shade, wa: 1, rim: 0 }).replace('<ellipse ', `<ellipse id="${id}" `) + D.ring(cx, y3, cr, 54, 'front', { c: k.bare ? sol : C.paper, width: 2 }) + k.T(cx, y3, core, { size: 46, cls: 'w9', fill: sol, inside: id });
  wings.forEach((q, i) => { const g = i ? 1 : -1, x = cx + g * (W - 6); s += D.bull(x, y3, 17) + k.T(x - g * 32, y3, q.t, { size: 32, cls: 'w8', anchor: i ? 'end' : 'start' }); q.li.forEach((t, j) => { const y = y3 + (j - (q.li.length - 1) / 2) * 27; s += k.T(i ? cx + 206 : cx - W + 116, y, t, { size: 19, cls: 'w4 mi', anchor: 'start', fill: C.ink }); }); });
  // 底层
  s += k.T(cx, y4 - 8, to.t, { size: 40, cls: 'w9' }) + (to.d ? k.T(cx, y4 + 34, to.d, { size: 22, cls: 'w3', fill: C.ink }) : '');
  pins.forEach((p, i) => { const g = i % 2 ? 1 : -1, low = i > 1, px = cx + g * W * (M === 2 ? .7 : low ? .5 : .56), py = y4 + (M === 2 ? 0 : low ? 46 : -58), ex = cx + g * W; s += D.lead(ex, py, px + g * 20, py) + D.bull(px, py, 14) + k.T(ex, py - 26, p.t, { size: 25, cls: 'w8', anchor: g > 0 ? 'end' : 'start', icon: p.icon }) + k.T(ex, py + 24, p.d, { size: 19, cls: 'w4 mi', anchor: g > 0 ? 'end' : 'start', fill: C.body }); });
  return k.draw(w, h, s);
};

/** 悬浮层板（01）：各主体的光束汇入同一块实心平板，下方层板依次被遮挡。横版，共 3–6 层。
    hosts:[{t,d | items:[{t,icon}]}] 1–3 个；gap 仅用于两个主体；access:[{t,d,icon}] 2–5 项，可省略；bus:{t,items} 0–5 项；
    lower:[{items}] 0–3 层；layers 自上而下 [{n,t,guard:{t,d}}]，guard 全部省略时主图居中 */
D.stage = ({ w, h, hosts, gap, access, bus, lower = [], layers = [] }) => {
  const { C } = k, A = C.accent, n = hosts?.length, L = lower.length, acc = access?.length, total = 1 + (acc ? 1 : 0) + 1 + L, items = bus.items || []; k.count(hosts, 1, 3, 'hosts'); k.count(lower, 0, 3, 'lower'); if (acc) k.count(access, 2, 5, 'access'); k.count(items, 0, 5, 'bus.items'); lower.forEach((l) => k.count(l.items, 1, 5, 'lower.items')); k.need(total >= 3, '至少 3 层：补上 access 或 lower'); k.need(!layers.length || layers.length === total, `layers 须为 ${total} 项，与实际层数一致`); k.need(!gap || n === 2, 'gap 只用于两个主体之间');
  const side = layers.some((l) => l.guard), cx = side ? w * .394 : (w + (layers.length ? 90 : 0)) / 2, R = w - 440, thin = Math.max(0, L - 2) * 60; let s = '';
  // 各层的上沿与高度：总线占比固定，其余按层数分配
  const y3 = h * (acc ? [.47, .47, .45, .385][L] : .26), wt = L > 2 ? [.3, .1, .1, .1] : [.265, .13, .125].slice(0, L + 1), q = (h * .97 - y3) / (h * wt.reduce((a, b) => a + b)), row = []; let y = y3;
  wt.forEach((v, i) => { const f = h * v * q; row.push({ y, f, w0: [930, 1060, 1120, 1180][i] - thin, w1: [1060, 1126, 1190, 1250][i] - thin }); y += f - (i ? 8 : 6); });
  lower.forEach((l, j) => k.need(row[j + 1].f >= (j ? 72 : 90) || !l.items.some((q) => q.d), `lower 第 ${j + 1} 层只有 ${Math.round(row[j + 1].f)}px 高，放不下说明行：去掉 d，或减少一层`));
  const half = (r, v) => (r.w0 + (r.w1 - r.w0) * (v - r.y) / r.f) / 2; s += D.glow(cx, h - 6, 640, C.shade, .16, 40);
  for (let i = L; i > 0; i--) { const r = row[i], dk = i === L; s += D.slab(cx, r.y, r.w0, r.w1, r.f, dk ? { c: C.shade, back: .82, front: 1, wall: 16, wc: C.shade, wa: 1 } : { back: .1 + (i - 1) * .08, front: .32 + (i - 1) * .1, wall: 8, wa: .6 }); }
  // 主体平台与光束
  const G = [[{ x: 0, b: 0, t: 270, v: 250, w: 640 }], [-1, 1].map((g) => ({ x: g * 284, a: g * 272, b: g * 212, t: 188, v: 188, w: 444 })), [-1, 0, 1].map((g) => ({ x: g * 330, a: g * 330, b: g * 292, t: 130, v: 136, w: 316 }))][n - 1];
  G.forEach((p) => { const [f, d] = gr([[0, A, .05], [.5, A, .22], [1, A, .7]], { x1: 0, y1: 0, x2: 0, y2: 1 }), a = p.a ?? p.x, m = (124 + y3) / 2, P = (o) => k.f(cx + o); s += `${d}<path d="M${P(a - p.t)} 124C${P(a - p.t)} ${m} ${P(p.b - p.v)} ${m} ${P(p.b - p.v)} ${k.f(y3 + 4)}H${P(p.b + p.v)}C${P(p.b + p.v)} ${m} ${P(a + p.t)} ${m} ${P(a + p.t)} 124Z" fill="${f}"/>`; });
  hosts.forEach((q, i) => { const p = G[i], x = cx + p.x; s += D.slab(x, 12, p.w - 54, p.w, 108, { back: .05, front: .3, wall: 9, wa: .85 }) + two(x, 50, q.t, q.items ? '' : q.d, { size: n > 2 ? 32 : 38, gap: 36, sub: 20, icon: q.icon }) + (q.items ? chips(x, 90, q.items, p.w - 40) : ''); });
  if (gap) s += k.line(cx, 0, cx, 38, `style="stroke:${C.mute};stroke-width:1.6"`, 'dot') + k.T(cx, 70, gap, { size: 20, lh: 28, cls: 'w7', fill: C.ink });
  if (acc) { const sp = [.4, .64, .72, .8][acc - 2]; s += D.ring(cx, 254, 480, 30, 'back') + D.ring(cx, 254, 480, 30, 'front'); access.forEach((q, i) => { const u = (i - (acc - 1) / 2) / ((acc - 1) / 2) * sp, x = cx + u * 480, y = 254 + 30 * Math.sqrt(1 - u * u); s += D.bull(x, y, 16) + two(x, 168, q.t, q.d, { size: acc > 3 ? 26 : 31, gap: 33, icon: q.icon }); }); }
  const b = row[0], m = items.length; s += D.slab(cx, b.y, b.w0, b.w1, b.f, { back: .86, front: 1, wall: 24, wc: k.mix(A, C.shade, .55), wa: 1 });
  s += k.T(cx, b.y + b.f * (m ? .34 : .5), bus.t, { size: Math.min(82, 82 * (b.w0 - 120) / k.measure(bus.t, 82, 900)), cls: 'w9', fill: k.on(A), icon: bus.icon }); items.forEach((q, i) => { s += two(cx + (i - (m - 1) / 2) * [0, 330, 300, 248, 200][Math.max(m, 1) - 1], b.y + b.f * .69, q.t, q.d, { size: 27, gap: 31, fill: k.on(A), icon: q.icon }); });
  lower.forEach((l, j) => { const r = row[j + 1], c = l.items.length; l.items.forEach((q, i) => { s += two(cx + (i - (c - 1) / 2) * [0, 420, 350, 268, 212][c - 1], r.y + r.f * .42 + (j === L - 1 ? 0 : 6) + (q.d ? 0 : 11), q.t, q.d, { size: 26, gap: 29, fill: j === L - 1 ? k.on(C.shade) : C.ink, icon: q.icon }); }); });
  const ys = [66, ...(acc ? [196] : []), b.y + b.f * .53, ...row.slice(1).map((r) => r.y + r.f * .64)], edge = (i, v) => i === 0 ? G.at(-1).x + G.at(-1).w / 2 - 10 : acc && i === 1 ? 480 : half(row[i - (acc ? 2 : 1)], v) + 4;
  layers.forEach((l, i) => { const y = ys[i], e = cx + edge(i, y - 12), hot = i === (acc ? 2 : 1); s += k.T(0, y - 12, l.n, { size: 46, cls: 'w2', anchor: 'start', fill: C.ink }) + k.T(0, y + 25, l.t, { size: 23, cls: 'w8', anchor: 'start' }); if (l.guard) s += D.lead(e + 12, y - 12, R - 24, y - 12) + D.bull(e, y - 12, 9) + k.T(R, y - 12, l.guard.t, { size: 27, cls: hot ? 'w8' : 'w3', anchor: 'start', icon: l.guard.icon }) + k.T(R, y + 24, l.guard.d, { size: 19, cls: 'w4 mi', anchor: 'start', fill: C.body }); });
  return k.draw(w, h, s);
};
/** 一行「图标 + 名称」，整体居中；超宽时等比缩小间距 */
const chips = (x, y, list, max, o = {}) => { const z = o.size || 20, iw = (q) => (q.icon ? z * 1.25 + 7 : 0) + k.measure(q.t, z, 500), ws = list.map(iw), sum = ws.reduce((a, b) => a + b, 0), gap = Math.min(o.gap || 24, (max - sum) / Math.max(1, list.length - 1)); k.need(gap >= 8 || list.length < 2, `一行放不下：${list.map((q) => q.t).join('、')}`); let p = x - (sum + gap * (list.length - 1)) / 2, s = ''; list.forEach((q, i) => { s += (q.icon ? k.icon(q.icon, p + z * .625, y, z * 1.25, { dark: k.on(o.fill || k.C.ink) !== '#FFFFFF' }) : '') + k.T(p + (q.icon ? z * 1.25 + 7 : 0), y, q.t, { size: z, cls: 'w5', anchor: 'start', fill: o.fill || k.C.ink }); p += ws[i] + gap; }); return s; };
D.chips = (o) => chips(o.x, o.y, o.items, o.w, o);

/** 远去的球（02）：2–4 个圆共用一对切线，越远越小越淡，表示范围收窄。竖版。
    steps 由近到远：第一个 {t,li:[],d,icon}，其余 {n,u,t,d,icon}（n、u 写在球内，t、d 写在旁边）；aside:{t,d} 可省略。也可写成 near、mid、far */
D.recede = ({ w, h, near, mid, far, steps = [near, mid, far].filter(Boolean), aside }) => {
  const { C } = k, A = C.accent, N = steps.length, ax = w * .31, ay = h * .585, ar = 318, bx = w * .914, by = h * .1, br = 60, ts = { 2: [0, .8], 3: [0, .62, 1], 4: [0, .52, .8, 1] }[N], L = Math.hypot(bx - ax, by - ay), th = Math.atan2(by - ay, bx - ax) * 180 / Math.PI, be = Math.acos((ar - br) / L) * 180 / Math.PI; k.count(steps, 2, 4, 'steps'); let s = '';
  const B = ts.map((t) => [ax + (bx - ax) * t, ay + (by - ay) * t, ar + (br - ar) * t]), end = B[N - 1], arc = (r, a0, a1, o) => `<path d="${k.arcD(ax, ay, r, a0, a1)}" fill="none" stroke="${C.ink}" stroke-opacity="${o}" stroke-width="1.4"/>`;
  s += arc(L * ts[1], N > 3 ? -44 : -84, -6, .3) + (N > 2 ? k.bare ? arc(L, -52, -22, .2) : arc(L, -62, -14, .2) : '') + (k.bare ? '' : arc(L * 1.22, -58, -18, .1)); // 最外一道弧靠画布边缘收尾，无壳时不画
  const [cone, cd] = gr([[0, A, .5], [.6, A, .2], [1, A, .05]], { user: true, x1: ax, y1: ay, x2: bx, y2: by }); s += cd + k.poly([k.P(ax, ay, ar, th - be), k.P(end[0], end[1], end[2], th - be), k.P(end[0], end[1], end[2], th + be), k.P(ax, ay, ar, th + be)], `fill="${cone}"`);
  // 由远到近绘制，近处遮住远处
  for (let i = N - 1; i >= 0; i--) {
    const [x, y, r] = B[i], q = steps[i], last = i === N - 1 && N > 2, pale = N > 2 ? last : false, i0 = k.id('b'), c = i ? A : C.ink, o = !i ? [.84, 1] : pale ? [.12, .42] : i > 1 ? [.76, .9] : [.76, 1], [f, d] = gr([[0, c, o[0]], [1, c, o[1]]], { x1: .85, y1: .1, x2: .2, y2: .95 }), ink = pale ? C.ink : k.on(c);
    s += d + k.circle(x, y, r, `fill="${C.bg}" data-cut`) + k.circle(x, y, r, `id="${i0}" fill="${f}"`);
    if (!i) { const near = k.on(C.ink), li = q.li || [], cols = li.length > 3 ? 2 : 1, rows = Math.ceil(li.length / cols), fs = rows > 2 ? 30 : 35, st = rows > 2 ? 48 : 58, up = Math.max(0, rows - 2) * 24; s += k.T(x, y - 96 - up, q.t, { size: Math.min(124, 124 * 400 / k.measure(q.t, 124, 900)), cls: 'w9', fill: near, inside: i0, icon: q.icon }); li.forEach((t, j) => { s += k.T(x + (cols > 1 ? (j % 2 ? 108 : -108) : 0), y + 32 - up + Math.floor(j / cols) * st, t, { size: fs, cls: 'w3', fill: near, inside: i0 }); }); s += k.T(x, y + 32 - up + rows * st + 20, q.d, { size: 20, lh: 32, cls: 'w4', fill: near, inside: i0 }); }
    else if (q.u) { const z = Math.min(58, r * .367), ox = i === 1 ? 14 : N > 3 ? 18 : 5; s += k.T(x + ox, y - r * .165, q.n, { size: z, cls: 'w3', fill: ink, inside: i0, icon: q.icon }) + k.T(x + ox, y + r * .215, q.u, { size: Math.max(20, z * .483), cls: 'w8', fill: ink, inside: i0 }); }
    else s += k.T(x, y, q.n, { size: Math.min(30, r * .5), cls: 'w8', fill: ink, inside: i0, icon: q.icon });
  }
  // 说明：最远的在左上，第二个在右下，四级时第三个在更左
  const lab = (x, y, q, an) => k.T(x, y - 42, q.t, { size: 42, cls: 'w3', anchor: an }) + k.T(x, y, q.d, { size: 20, lh: 30, cls: 'w4', anchor: an, fill: C.body, top: true });
  if (N > 2) { const [x, y, r] = end; const v = y - (N > 3 ? 34 : 0), u = N > 3 ? x - 60 : x - r; s += D.lead(u - 8, v, u - 60, v) + lab(u - 76, v, steps[N - 1], 'end'); }
  if (N > 3) { const [x, y, r] = B[2], v = y + 18, u = B[1][0] - Math.sqrt(Math.max(0, B[1][2] ** 2 - (v - B[1][1]) ** 2)); s += D.lead(u - 10, v, u - 60, v) + lab(u - 76, v, steps[2], 'end'); }
  const lx = w * .725, ly = h * .565, [, y1, r1] = B[1]; s += D.lead(lx + 8, y1 + Math.sqrt(Math.max(0, r1 ** 2 - (lx + 8 - B[1][0]) ** 2)) + (N === 3 ? 12 : 8), lx + 8, ly - 44) + lab(lx, ly + 42, steps[1], 'start');
  if (aside) s += `<path d="M${lx} ${h * .815}H${w}" stroke="${C.ink}" stroke-width="3"/>` + k.T(lx, h * .85, aside.t, { size: 25, cls: 'w8', anchor: 'start' }) + k.T(lx, h * .85 + 38, aside.d, { size: 20, lh: 31, cls: 'w4', anchor: 'start', fill: C.body, top: true });
  return k.draw(w, h, s);
};

/** 衰减拱与直达束（03）：mode arch 时浓度沿拱递减，表示每转述一次少一层；direct 时浓度不变。ends:[{t,d}×2] */
D.decay = ({ w, h, mode, bg: under, ends, segs = [], big = [], small, bar }) => {
  const { C } = k, [ink, hot, bg] = k.ground(under), base = h - 96, R = Math.min(w / 2 - 8, base - 34), th = 116, r = R - th / 2, cx = w / 2; let s = '';
  const half = (q, a, wd) => `<path d="${k.arcD(cx, base, q, 180, 360)}" fill="none" stroke="${ink}" stroke-opacity="${a}" stroke-width="${wd}"/>`;
  const [ff, fd] = gr(mode === 'arch' ? [[0, ink, .1], [1, ink, 0]] : [[0, hot, 0], [1, hot, .2]], { x1: 0, y1: 0, x2: 0, y2: 1 });
  s += fd + `<path d="${k.arcD(cx, base, mode === 'arch' ? R - th - 14 : r, 180, 360)}Z" fill="${ff}"/>` + half(R + 16, .34, 1.4) + half(R + 32, .16, 1.2);
  const foot = (x, a) => D.glow(x, base + 4, 150, ink, a, 26); s += foot(cx - R + th / 2, mode === 'arch' ? .4 : .28) + foot(cx + R - th / 2, mode === 'arch' ? .14 : .28);
  if (mode === 'arch') {
    const [f, d] = gr([[0, ink, 1], [.35, ink, .8], [.7, ink, .36], [1, ink, .1]], { user: true, x1: cx - R, y1: 0, x2: cx + R, y2: 0 }), n = segs.length, a = 180 / n; s += d;
    segs.forEach((t, i) => { const a0 = 180 + i * a + (i ? 1 : 0), a1 = 180 + (i + 1) * a - (i < n - 1 ? 1 : 0), dark = i < n * .5; s += k.sector(cx, base, R - th, R, a0, a1, `fill="${f}"`) + k.arcText(cx, base, r, (a0 + a1) / 2, t, { size: 34, cls: 'w9 ds', fill: dark ? bg : C.ink, span: a * .9, ls: 3 }); });
  } else {
    const id = k.id('b'), y = base - th / 2, e = th * .55; s += half(r, .9, 1.8) + k.poly([[cx - R, y], [cx - R + e, base - th], [cx + R - e, base - th], [cx + R, y], [cx + R - e, base], [cx - R + e, base]], `id="${id}" fill="${hot}"`) + k.T(cx, y, bar, { size: 58, cls: 'w9 ds', fill: hot === ink ? C.text : k.on(hot), inside: id });
    s += D.bull(cx, base - r, 26, hot, bg);
  }
  const y0 = mode === 'arch' ? base - 158 : base - r + 116; big.forEach((t, i) => { s += k.T(cx, y0 + i * 66, t, { size: mode === 'arch' ? 54 : 43, cls: 'w2 ds', fill: ink }); }); s += k.T(cx, y0 + big.length * 66 - (mode === 'arch' ? 2 : 12), small, { size: 22, cls: 'w4', fill: ink });
  ends.forEach((e, i) => { const x = i ? cx + R : cx - R, an = i ? 'end' : 'start'; s += k.T(x, base + 42, e.t, { size: 34, cls: 'w8', anchor: an, fill: ink, icon: e.icon }) + k.T(x, base + 80, e.d, { size: 20, cls: 'w4', anchor: an, fill: ink }); });
  return k.draw(w, h, s);
};

/** 光场定位（07）：主角在自己的象限里发光并带轨道，其余为远处的淡点。字段同 k.plane，另用 mark 放标识正本 */
D.field = ({ w, h, x, y, hero, points, ink: on, bg: under }) => {
  const [ink, hot, bg] = k.ground(under, on), sol = hot === ink ? k.C.text : k.on(hot), X = (v) => v * w, Y = (v) => 36 + (1 - v) * (h - 72), cx = X(hero.x), cy = Y(hero.y), r = hero.r || 108; let s = '';
  s += D.glow(cx, cy, r * 3.3, hot, .4) + [1.5, 2.05, 2.7].map((q, i) => { const [f, d] = tone(hot, [[0, 0], [.55, .06], [1, [.8, .6, .4][i]]], { x1: .2, y1: .9, x2: .8, y2: .1 }); return d + k.circle(cx, cy, r * q, `fill="${hot}" fill-opacity=".05" stroke="${f}" stroke-width="1.6"`); }).join('');
  const [hx, d1] = gr([[0, ink, .15], [.5, ink, .6], [1, ink, 1]], { user: true, x1: 0, y1: 0, x2: w, y2: 0 }), [vy, d2] = gr([[0, ink, 1], [1, ink, .15]], { user: true, x1: 0, y1: 36, x2: 0, y2: h - 36 });
  s += d1 + d2 + `<path d="M0 ${k.f(Y(.5))}H${w}" stroke="${hx}" stroke-width="2"/><path d="M${w / 2} 36V${h - 36}" stroke="${vy}" stroke-width="2"/>`;
  s += k.T(w / 2, 12, y[1], { size: 24, cls: 'w8', fill: ink }) + k.T(w / 2, h - 12, y[0], { size: 22, cls: 'w3', fill: ink }) + k.T(0, Y(.5) + 26, x[0], { size: 22, cls: 'w3', anchor: 'start', fill: ink }) + k.T(w, Y(.5) + 26, x[1], { size: 24, cls: 'w8', anchor: 'end', fill: ink });
  const a = k.id('h'); s += k.circle(cx, cy, r, `id="${a}" fill="${hot}"`) + (hero.mark ? `<g transform="translate(${k.f(cx - r * .72)} ${k.f(cy - r * .16 - r * .72 * hero.mark.h / hero.mark.w)}) scale(${k.f(r * 1.44 / hero.mark.w * 1000) / 1000})" style="color:${sol}">${hero.mark.svg}</g>` : k.T(cx, cy - 20, hero.t, { size: r * .5, cls: 'w9', fill: sol, inside: a })) + k.T(cx, cy + r * .36, hero.d, { size: 22, cls: 'w5', fill: sol, inside: a });
  points.forEach((p) => { const px = X(p.x), py = Y(p.y); s += D.bull(px, py, 11, ink, bg) + k.T(px + 26, py, p.t, { size: 33, cls: 'w3', anchor: 'start', fill: ink, icon: p.icon }) + k.T(px + 26, py + 38, p.d, { size: 19, lh: 28, cls: 'w4 mi', top: true, anchor: 'start', fill: ink }); });
  return k.draw(w, h, s);
};
/** 立体台阶（07）：底层最宽最实，越往上越淡；open 为虚框。tiers 自下而上 [{t,d,state,tag}] */
D.plinth = ({ w, h, tiers, face = 26, step = 74 }) => {
  const { C } = k, n = tiers.length, H1 = h / n, cx = w / 2; let s = D.glow(cx, h, w * .56, C.accent, .3, 22);
  tiers.forEach((t, i) => { const y = h - (i + 1) * H1, wd = w - i * step * 2, open = t.state === 'open', half = t.state === 'half', id = k.id('p'), wall = H1 - face, ink = half || open ? C.ink : k.on(C.accent);
    s += open ? D.slab(cx, y + 2, wd - 56, wd, face, { back: 0, front: .06, wall: wall - 2, wa: .04, wid: id, dash: true }) : D.slab(cx, y, wd - 56, wd, face, { back: half ? .08 : .45, front: half ? .22 : .72, wall, wa: half ? .34 : 1, wid: id, base: C.bg });
    const yy = y + face + wall / 2, x0 = cx - wd / 2 + 30; s += k.T(x0, yy - 14, t.t, { size: 29, cls: open ? 'w3' : 'w8', anchor: 'start', fill: ink, inside: id, icon: t.icon }) + k.T(x0, yy + 21, t.d, { size: 20, cls: 'w4', anchor: 'start', fill: ink, inside: id }) + k.T(cx + wd / 2 - 30, yy, t.tag, { size: 26, cls: i ? 'w3' : 'w8', anchor: 'end', fill: ink, inside: id }); });
  return k.draw(w, h, s);
};
D.tone = (c, st, o) => tone(c, st, o); D.two = (...a) => two(...a);
const lib = {}; for (const n in D) lib[n] = function (...a) { k = this; return D[n](...a); };
Card.lib(lib);
})();
