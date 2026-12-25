/* infographic-cards 景深模块：同一色相内用浓淡、遮挡、透视、受光和字重做出前后。
   规则：越靠近核心越浓，越靠外越淡；光从左上方来，顶面最亮、受光立面次之、背光立面最暗；
   一张图只有一个灭点（k.camera）；影子是两层渐变（k.cast、k.ao），不用滤镜；浓淡一律取自色阶（k.ramp、k.tint）。 */
(() => {
'use strict';
const D = {}; let k;
const H = { x1: 0, y1: 0, x2: 1, y2: 0 }, LIT = { x1: .2, y1: 0, x2: .8, y2: 1 }; // LIT：受光方向，左上到右下
/** 光、雾、轨道这类要淡出到底色里的渐变：stops 为 [[位置, 浓度]]，返回 [填充值, 定义] */
const tone = (c, stops, o) => k.ramp(stops, { ...o, c, air: true });
/** 空气层：淡色大圆，亮处偏向一侧，边缘淡到零，不会切出硬边。每张图至多一个 */
D.halo = (cx, cy, r, c, a = .26, o = { x1: 1, y1: .1 }) => { const [f, d] = tone(c, [[0, a * .9], [.45, a * .52], [.78, a * .22], [.93, a * .06], [1, 0]], { radial: 1, fx: .5 + (o.x1 - .5) * .5, fy: .5 + (o.y1 - .5) * .5 }); return d + k.circle(cx, cy, r, `data-halo fill="${f}"`); };
/** 径向光晕，从中心向外变淡 */
D.glow = (cx, cy, r, c, a = .4, ry = r) => { const [f, d] = tone(c, [[0, a], [.5, a * .4], [1, 0]], { radial: 1 }); return `${d}<ellipse cx="${k.f(cx)}" cy="${k.f(cy)}" rx="${k.f(r)}" ry="${k.f(ry)}" fill="${f}"/>`; };
/** 圆台：顶面受光，立面由左向右变暗，前沿下方一弯接触影。back、front 为顶面后沿和前沿的浓度；solid 为主角，顶面取整段主色；
    wall 为厚度，wv 为立面两端的浓度。圆边不画亮线。cast 为 false 时不画影子 */
D.disc = (cx, cy, rx, ry, o = {}) => {
  const c = o.solid || o.c || k.C.accent, back = o.back ?? .05, front = o.front ?? .26, W = o.wall ?? ((o.rim ?? 3) >= 2.5 ? 9 : 0), top = o.solid ? (([a, b]) => [[0, a], [.5, 1], [1, b]])(k.hero(c)) : [[0, back], [1, front]], at = `cx="${k.f(cx)}" cy="${k.f(cy)}" rx="${k.f(rx)}" ry="${k.f(ry)}"`;
  const [f, d] = k.ramp(top, { c, ...LIT }), lo = Math.min(.62, front + .26), [g, e] = o.wc ? k.ramp([[0, .9], [.3, 1], [1, 1.25]], { ...H, c: o.wc }) : k.ramp(o.wv ? [[0, o.wv[0]], [1, o.wv[1]]] : o.solid ? [[0, 1.42], [.3, 1.5], [1, 1.8]] : [[0, lo], [.3, lo + .04], [1, lo + .22]], { ...H, c });
  const side = `M${k.f(cx - rx)} ${k.f(cy)}A${k.f(rx)} ${k.f(ry)} 0 0 0 ${k.f(cx + rx)} ${k.f(cy)}v${W}A${k.f(rx)} ${k.f(ry)} 0 0 1 ${k.f(cx - rx)} ${k.f(cy + W)}Z`, body = `<ellipse ${at} ${o.id ? `id="${o.id}"` : ''} fill="${f}"/>`;
  return (W && o.cast !== false ? k.cast(cx, cy + W, rx, { oval: ry, k: o.cast }) : '') + d + e + k.under((a) => `<ellipse ${at} ${a}/>${W ? `<path d="${side}" ${a}/>` : ''}`) + (W ? `<path d="${side}" fill="${g}"/>` : '') + body;
};
/** 轨道：half 为 back 或 front，可在两半之间插入主体，形成遮挡。两半同一线宽、共用一条由上到下的渐变，接头处浓度相同 */
D.ring = (cx, cy, rx, ry, half, o = {}) => { const [q, d] = tone(o.c || k.C.accent, [[0, .2], [.5, .46], [1, .96]], { user: true, x1: cx, x2: cx, y1: cy - ry, y2: cy + ry }); return `${d}<path data-line d="M${k.f(cx - rx)} ${k.f(cy)}A${k.f(rx)} ${k.f(ry)} 0 0 ${half === 'back' ? 1 : 0} ${k.f(cx + rx)} ${k.f(cy)}" fill="none" stroke="${q}" stroke-width="${o.width ?? k.W.mid}"/>`; };
/** 汇聚光束：上宽下窄或上窄下宽的收腰面。lip 为上口椭圆的短半轴，写了它，上口按圆台画，不会是一条平切边 */
const neck = (w0, w1) => [w0 * (w0 > w1 ? .62 : 1), w1 * (w1 > w0 ? .62 : 1)];
D.beam = (x0, y0, w0, x1, y1, w1, stops, c = k.C.accent, bend = .5, lip = 0) => { const [f, d] = tone(c, stops), dy = (y1 - y0) * bend, [a, b] = neck(w0, w1), n = k.f; return `${d}<path d="M${n(x0 - w0)} ${n(y0)}C${n(x0 - a)} ${n(y0 + dy)} ${n(x1 - b)} ${n(y1 - dy)} ${n(x1 - w1)} ${n(y1)}H${n(x1 + w1)}C${n(x1 + b)} ${n(y1 - dy)} ${n(x0 + a)} ${n(y0 + dy)} ${n(x0 + w0)} ${n(y0)}${lip ? `A${n(w0)} ${n(lip)} 0 0 1 ${n(x0 - w0)} ${n(y0)}` : ''}Z" fill="${f}"/>`; };
/** 光束在高度 y 处的半宽，参数同 beam；套在光束上的圆环用它定宽，才不会比光束更宽 */
D.beamAt = (y0, w0, y1, w1, y, bend = .5) => { const dy = (y1 - y0) * bend, [a, b] = neck(w0, w1), q = (p, t) => p[0] * (1 - t) ** 3 + 3 * p[1] * (1 - t) ** 2 * t + 3 * p[2] * (1 - t) * t * t + p[3] * t ** 3; let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (q([y0, y0 + dy, y1 - dy, y1], m) < y) lo = m; else hi = m; } return q([w0, a, b, w1], lo); };
/** 环心节点：淡环、细圈、实心。bg 为它所在的底色 */
D.bull = (x, y, r = 16, c = k.C.accent, bg = k.C.bg) => { const o = { c, under: bg }; return k.circle(x, y, r, `fill="${bg}" data-cut`) + k.circle(x, y, r, `${k.fillAt(.2, o)} ${k.fillAt(.6, { ...o, as: 'stroke' })} stroke-width="${k.W.line}"`) + k.circle(x, y, r * .42, `fill="${c}"`); };
/** 点线引针。最短宜 ≥32px，同一张图里最长不宜超过最短的 2.5 倍 */
D.lead = (x1, y1, x2, y2, c = k.C.accent) => k.line(x1, y1, x2, y2, `data-lead style="stroke:${c};stroke-width:${k.W.line}"`, 'dot');
/** 哑光球：受光点偏左上，向右下变浓，没有白色高光点；影子落在脚下。v 为 [受光处, 中间, 背光处] 的浓度 */
D.ball = (x, y, r, o = {}) => { const [a, b, c] = o.v || [.03, .1, .3], [f, d] = k.ramp([[0, a], [.55, b], [1, c]], { c: o.c, under: o.under, radial: 1, cx: .36, cy: .3, r: .82 }); return (o.cast === false ? '' : k.cast(x, y + r * .97, r * .6, { ry: Math.max(8, r * .13), dy: 4, k: o.cast })) + d + k.under((q) => k.circle(x, y, r, q)) + k.circle(x, y, r, `fill="${f}" ${o.id ? `id="${o.id}"` : ''}`); };
/** 透视平板：顶面加前立面。q 为顶面四角（由 k.camera().top 算出），不写时用 w0（后沿宽）、w1（前沿宽）、h（顶面高）。
    back、front 为顶面浓度，front ≥ .95 时按主角受光；wall 为立面高，wv 为立面上下两端的浓度；cast 为影子强度，压在别的平板上时写 false，改用 k.ao */
D.slab = (cx, y, w0, w1, h, o = {}) => {
  const c = o.c || k.C.accent, W = o.wall ?? 9, q = o.q || [[cx - w0 / 2, y], [cx + w0 / 2, y], [cx + w1 / 2, y + h], [cx - w1 / 2, y + h]], yb = q[3][1], L = q[3][0], R = q[2][0], back = o.back ?? .05, front = o.front ?? .24, star = front >= .95, lo = Math.min(.6, front + .28), dash = o.dash ? `stroke="${c}" stroke-width="${k.W.mid}" stroke-dasharray="8 7"` : '';
  const [f, d] = k.ramp(star ? (([a, b]) => [[0, a], [.5, 1], [1, b]])(k.hero(c)) : [[0, back], [1, front]], { c, ...LIT }), [g, e] = o.wc ? k.ramp([[0, 1.02], [1, 1.3]], { c: o.wc }) : k.ramp((o.wv || (o.wa !== undefined && !star ? [o.wa * .92, Math.min(1.3, o.wa * 1.16)] : star ? [1.5, 1.8] : [lo, lo + .2])).map((v, i) => [i, v]), { c }), lap = k.bare || o.dash ? 0 : 1;
  return (W && !o.dash && o.cast !== false ? k.cast((L + R) / 2, yb + W, (R - L) / 2 - 3, { flat: 1, k: o.cast ?? .85, ry: 18, dy: 8 }) : '') + d + e + (o.dash ? k.poly(q, `fill="${o.base || k.C.bg}" data-cut`) + (W ? k.rect(L, yb, R - L, W, `fill="${o.base || k.C.bg}" data-cut`) : '') : k.under((a) => k.poly([...q.slice(0, 3), [R, yb + W], [L, yb + W], q[3]], a)))
    + (W ? k.rect(L, yb - lap, R - L, W + lap, `fill="${g}" ${o.wid ? `id="${o.wid}"` : ''} ${dash}`) : '') + k.poly(q, `fill="${f}" ${o.id ? `id="${o.id}"` : ''} ${o.plane ? 'data-plane' : ''} ${dash}`) + (W && !o.dash ? k.rim([[L, yb], [R, yb]], star) : '');
};
const two = (x, y, t, d, o = {}) => k.T(x, y, t, { size: o.size || 30, cls: o.cls || 'w5', anchor: o.anchor, fill: o.fill, icon: o.icon }) + (d ? k.T(x, y + (o.gap || 34), d, { size: o.sub || 20, lh: 29, top: true, cls: 'w4', anchor: o.anchor, fill: o.dim || o.fill || k.C.body }) : '');

/** 汇聚与沉淀（10）：上层托盘 → 收腰光束 → 实心核心 → 底部承载盘。竖版。
    from:{t,items:[{t,d,icon}]} 2–6 个，gate，via:[名称] 0–5 个，core，wings:[{t,li:[]}] 0–2 个，to:{t,d,pins:[{t,d}]} 2–4 个 */
D.hourglass = ({ w, h, from, gate, via = [], core, wings = [], to }) => {
  const N = from.items?.length, nv = via.length, Z = wings.length, pins = to.pins || [], M = pins.length; k.count(from.items, 2, 6, 'from.items'); k.count(via, 0, 5, 'via'); k.count(wings, 0, 2, 'wings'); k.count(pins, 2, 4, 'to.pins');
  const { C } = k, A = C.accent, cx = w / 2, y1 = h * .172, y2 = h * .405, y3 = h * .575, y4 = h * .885, W = w * .5, sol = k.on(A), cr = Z ? 188 : 250, big = N === 2 ? .4 : N === 3 ? .62 : .74, cam = k.camera({ cx, y: y4, foot: W * .68, tilt: .26 }), r1 = cam.ry(W, y1), r2 = cam.ry(W * .66, y2), r3 = cam.ry(cr, y3), rw = cam.ry(W - 6, y3), r4 = cam.ry(W * .68, y4), G = k.grouper(); let s = '';
  s += D.beam(cx, y1 + r1 * .4, W * .84, cx, y3, 92, [[0, 0], [.35, .22], [.8, .7], [1, .95]]) + (nv ? D.ring(cx, y2, W * .66, r2, 'back') : ''); s = G(s, 'hg-beam', 2, 'mark', 'support');
  s += D.disc(cx, y4, W * .68, r4, { back: .04, front: .4, wall: 14 }) + D.beam(cx, y3, 92, cx, y4 + 30, W * .44, [[0, .95], [.35, .6], [.75, .16], [1, 0]]); s = G(s, 'hg-base', 5, 'mark', 'support');
  // 侧翼：同一椭圆上的扇面，靠近核心处浓；只有一个时另一侧留空
  if (Z) s += D.ring(cx, y3, W - 6, rw, 'back');
  wings.forEach((_, i) => { const g = i ? 1 : -1, v = rw * .862, [f, d] = tone(A, g < 0 ? [[0, 0], [1, .42]] : [[0, .42], [1, 0]], H); s += `${d}<path d="M${k.f(cx + g * 90)} ${k.f(y3 - 20)}L${k.f(cx + g * W * .5)} ${k.f(y3 - v)}A${W - 6} ${k.f(rw)} 0 0 ${g > 0 ? 1 : 0} ${k.f(cx + g * W * .5)} ${k.f(y3 + v)}L${k.f(cx + g * 90)} ${k.f(y3 + 26)}Z" fill="${f}"/>`; });
  if (Z) s += D.ring(cx, y3, W - 6, rw, 'front'); s = G(s, 'hg-wings', 5, 'mark', 'support');
  // 上层：哑光球放在托盘上
  s += D.disc(cx, y1, W, r1, { back: .03, front: .2, wall: 10, cast: .7 }) + k.T(cx, y1 - r1 - 30, from.t, { size: 30, cls: 'w8' }); s = G(s, 'hg-tray', 1, 'panel', 'context');
  const r = Math.min(82, W * 2 / N * .43), fs = Math.min(24, k.fit(from.items.map((q) => q.t), 24, r * 1.74, 700));
  from.items.forEach((q, i) => { const u = (i - (N - 1) / 2) / ((N - 1) / 2), x = cx + u * W * big, y = y1 + 6 - u * u * 30, up = q.icon ? 20 : 0; s += D.ball(x, y, r) + (q.icon ? k.icon(q.icon, x, y - r * .4, r * .5) : '') + two(x, y - 6 + up, q.t, q.d, { size: fs, gap: up ? 29 : 31, cls: 'w7', fill: C.ink }); s = G(s, `hg-from-${i}`, 1, 'node', 'context'); });
  // 箭头整个放在轨道内侧：上沿在轨道后半圈之下，不切断环线；没有轨道时放在托盘与核心之间
  if (gate) { const t = nv ? y2 - r2 * Math.sqrt(1 - (84 / (W * .66)) ** 2) + 10 : y1 + 138; s += k.poly([[cx - 84, t], [cx, t + 22], [cx + 84, t], [cx, t + 68]], `fill="${k.bare ? C.bg : C.paper}" data-cut`) + k.T(cx, t + 37, gate, { size: 24, cls: 'w7' }); s = G(s, 'hg-gate', 2, 'label', 'context'); }
  // 中层轨道
  if (nv) s += D.ring(cx, y2, W * .66, r2, 'front'); s = G(s, 'hg-orbit', 3, 'edge', 'support'); via.forEach((t, i) => { const u = (i - (nv - 1) / 2) / (nv / 2), x = cx + u * W * .66, y = y2 + r2 * Math.sqrt(1 - u * u), q = t.t || t; s += D.bull(x, y, 17) + k.T(x, y - 42, q, { size: 24, cls: 'w4', fill: C.ink, icon: t.icon }); s = G(s, `hg-via-${i}`, 3, 'node', 'context'); });
  // 核心
  const id = k.id('c'); s += D.disc(cx, y3, cr, r3, { solid: A, wall: 20, id }) + k.T(cx, y3, core, { size: k.fit(core, 54, cr * 1.6), cls: 'w9', fill: sol, inside: id }); s = G(s, 'hg-core', 4, 'node', 'hero');
  wings.forEach((q, i) => { const g = i ? 1 : -1, x = cx + g * (W - 6); s += D.bull(x, y3, 17) + k.T(x - g * 32, y3, q.t, { size: 30, cls: 'w8', anchor: i ? 'end' : 'start' }); q.li.forEach((t, j) => { const y = y3 + (j - (q.li.length - 1) / 2) * 28; s += k.T(i ? cx + 206 : cx - W + 116, y, t, { size: 20, cls: 'w4', anchor: 'start', fill: C.ink }); }); s = G(s, `hg-wing-${i}`, 5, 'annot', 'context'); });
  // 底层
  s += k.T(cx, y4 - 8, to.t, { size: 40, cls: 'w9' }) + (to.d ? k.T(cx, y4 + 34, to.d, { size: 24, cls: 'w4', fill: C.ink }) : ''); s = G(s, 'hg-to', 5, 'label', 'context');
  pins.forEach((p, i) => { const g = i % 2 ? 1 : -1, low = i > 1, px = cx + g * W * (M === 2 ? .7 : low ? .5 : .56), py = y4 + (M === 2 ? 0 : low ? 46 : -58), ex = cx + g * W; s += D.lead(ex, py, px + g * 20, py) + D.bull(px, py, 14) + k.T(ex, py - 26, p.t, { size: 24, cls: 'w8', anchor: g > 0 ? 'end' : 'start', icon: p.icon }) + k.T(ex, py + 24, p.d, { size: 20, cls: 'w4', anchor: g > 0 ? 'end' : 'start', fill: C.body }); s = G(s, `hg-pin-${i}`, 6, 'annot', 'context'); });
  return k.draw(w, h, s);
};

/** 悬浮层板（01）：各主体的光束汇入同一块实心平板，下方层板依次被遮挡。横版，共 3–6 层。
    hosts:[{t,d | items:[{t,icon}]}] 1–3 个；gap 仅用于两个主体；access:[{t,d,icon}] 2–5 项，可省略；bus:{t,items} 0–5 项；
    lower:[{items}] 0–3 层；layers 自上而下 [{n,t,guard:{t,d}}]，guard 全部省略时主图居中 */
D.stage = ({ w, h, hosts, gap, access, bus, lower = [], layers = [] }) => {
  const { C } = k, A = C.accent, n = hosts?.length, L = lower.length, acc = access?.length, total = 1 + (acc ? 1 : 0) + 1 + L, items = bus.items || []; k.count(hosts, 1, 3, 'hosts'); k.count(lower, 0, 3, 'lower'); if (acc) k.count(access, 2, 5, 'access'); k.count(items, 0, 5, 'bus.items'); lower.forEach((l) => k.count(l.items, 1, 5, 'lower.items')); k.need(total >= 3, '至少 3 层：补上 access 或 lower'); k.need(!layers.length || layers.length === total, `layers 须为 ${total} 项，与实际层数一致`); k.need(!gap || n === 2, 'gap 只用于两个主体之间');
  const side = layers.some((l) => l.guard), cx = side ? w * .366 : (w + (layers.length ? 90 : 0)) / 2, R = w - 440, thin = Math.max(0, L - 2) * 30 + (side ? 50 : 0), Z = k.grouper(); let s = '';
  // 各层的上沿与高度：总线占比固定，其余按层数分配
  const y3 = h * (acc ? [.47, .47, .45, .385][L] : .26), wt = L > 2 ? [.3, .1, .1, .1] : [.265, .13, .125].slice(0, L + 1), q = (h * .97 - y3) / (h * wt.reduce((a, b) => a + b)), row = []; let y = y3;
  wt.forEach((v, i) => { const f = h * v * q; row.push({ y, f, wall: i ? (i === L ? 18 : 10) : 24 }); y += f - (i ? 8 : 6); });
  lower.forEach((l, j) => k.need(row[j + 1].f >= (j ? 72 : 90) || !l.items.some((q) => q.d), `lower 第 ${j + 1} 层只有 ${Math.round(row[j + 1].f)}px 高，放不下说明行：去掉 d，或减少一层`));
  // 相机：所有台面的侧边指向同一个灭点，下层每级向外多出一道窄沿
  const last = row[L], foot = 625 - thin, cam = k.camera({ cx, y: last.y + last.f, foot, tilt: .075 }), base = (i) => foot - (L - i) * 14, half = (i, v) => cam.half(v, base(i)), top = (i) => cam.top(row[i].y, row[i].y + row[i].f, base(i));
  for (let i = L; i > 0; i--) { const dk = i === L, up = row[i - 1], e = up.y + up.f; s += D.slab(cx, 0, 0, 0, 0, { q: top(i), wall: row[i].wall, cast: dk ? 1 : false, ...(dk ? { c: C.shade, front: 1, wv: [1.2, 1.5] } : { back: .06 + (i - 1) * .06, front: .24 + (i - 1) * .1 }) }) + k.ao(cx - half(i - 1, e), cx + half(i - 1, e), e + up.wall - 2, top(i), { a: dk ? .5 : .26 }); s = Z(s, `stage-layer-${i}`, L - i + 1, 'panel', 'context'); }
  // 主体平台与光束
  const G = [[{ x: 0, b: 0, t: 270, v: 250, w: 640 }], [-1, 1].map((g) => ({ x: g * 284, a: g * 272, b: g * 212, t: 188, v: 188, w: 444 })), [-1, 0, 1].map((g) => ({ x: g * 330, a: g * 330, b: g * 292, t: 130, v: 136, w: 316 }))][n - 1];
  G.forEach((p) => { const [f, d] = tone(A, [[0, .05], [.5, .2], [1, .66]]), a = p.a ?? p.x, m = (124 + y3) / 2, P = (o) => k.f(cx + o); s += `${d}<path d="M${P(a - p.t)} 124C${P(a - p.t)} ${k.f(m)} ${P(p.b - p.v)} ${k.f(m)} ${P(p.b - p.v)} ${k.f(y3 + 4)}H${P(p.b + p.v)}C${P(p.b + p.v)} ${k.f(m)} ${P(a + p.t)} ${k.f(m)} ${P(a + p.t)} 124Z" fill="${f}"/>`; }); s = Z(s, 'stage-beam', L + 2, 'mark', 'support');
  hosts.forEach((q, i) => { const p = G[i], x = cx + p.x, X = (v, g) => cx + (p.x + g * p.w / 2) * cam.scale(v) / cam.scale(120); s += D.slab(x, 0, 0, 0, 0, { q: [[X(12, -1), 12], [X(12, 1), 12], [X(120, 1), 120], [X(120, -1), 120]], back: .04, front: .22, wall: 11, cast: .7 }) + two(x, 50, q.t, q.items ? '' : q.d, { size: n > 2 ? 30 : 40, cls: n > 2 ? 'w5' : 'w3', gap: 38, icon: q.icon }) + (q.items ? chips(x, 90, q.items, p.w - 40) : ''); s = Z(s, `stage-host-${i}`, L + 1, 'node', 'context'); });
  if (gap) s += k.line(cx, 0, cx, 38, `style="stroke:${C.mute};stroke-width:${k.W.line}"`, 'dot') + k.T(cx, 70, gap, { size: 20, lh: 28, cls: 'w7', fill: C.ink }); s = Z(s, 'stage-gap', L + 1, 'label', 'support');
  if (acc) { const sp = [.4, .64, .72, .8][acc - 2], ry = cam.ry(480, 254); s += D.ring(cx, 254, 480, ry, 'back') + D.ring(cx, 254, 480, ry, 'front'); s = Z(s, 'stage-orbit', L + 2, 'edge', 'support'); access.forEach((q, i) => { const u = (i - (acc - 1) / 2) / ((acc - 1) / 2) * sp, x = cx + u * 480, y = 254 + ry * Math.sqrt(1 - u * u); s += D.bull(x, y, 16) + two(x, 168, q.t, q.d, { size: acc > 3 ? 24 : 30, gap: 33, icon: q.icon }); s = Z(s, `stage-access-${i}`, L + 2, 'node', 'context'); }); }
  const b = row[0], m = items.length, bw = half(0, b.y) * 2 - 90; s += D.slab(cx, 0, 0, 0, 0, { q: top(0), front: 1, wall: b.wall, cast: L ? false : 1 });
  s += k.T(cx, b.y + b.f * (m ? .34 : .5), bus.t, { size: k.fit(bus.t, 72, bw), cls: 'w9', fill: k.on(A), icon: bus.icon }); items.forEach((q, i) => { s += two(cx + (i - (m - 1) / 2) * [0, 330, 300, 248, 200][Math.max(m, 1) - 1], b.y + b.f * .69, q.t, q.d, { size: 24, gap: 31, fill: k.on(A), icon: q.icon }); }); s = Z(s, 'stage-bus', L + 3, 'panel', 'hero');
  lower.forEach((l, j) => { const r = row[j + 1], c = l.items.length; l.items.forEach((q, i) => { s += two(cx + (i - (c - 1) / 2) * [0, 420, 350, 268, 212][c - 1], r.y + r.f * .42 + (j ? 8 : 12) + (q.d ? 0 : 11), q.t, q.d, { size: 24, gap: 28, fill: j === L - 1 ? k.on(C.shade) : C.ink, icon: q.icon }); }); s = Z(s, `stage-text-${j + 1}`, L - j, 'label', 'context'); });
  const ys = [66, ...(acc ? [196] : []), b.y + b.f * .53, ...row.slice(1).map((r) => r.y + r.f * .64)], edge = (i, v) => i === 0 ? G.at(-1).x + G.at(-1).w / 2 - 10 : acc && i === 1 ? 480 : half(i - (acc ? 2 : 1), v) + 4;
  layers.forEach((l, i) => { const y = ys[i], e = cx + edge(i, y - 12), hot = i === (acc ? 2 : 1); s += k.T(0, y - 12, l.n, { size: 40, cls: 'w3', anchor: 'start', fill: C.ink }) + k.T(0, y + 25, l.t, { size: 24, cls: 'w8', anchor: 'start' }); if (l.guard) s += D.lead(e + 12, y - 12, R - 24, y - 12) + D.bull(e, y - 12, 10) + k.T(R, y - 12, l.guard.t, { size: 24, cls: hot ? 'w8' : 'w5', anchor: 'start', icon: l.guard.icon }) + k.T(R, y + 24, l.guard.d, { size: 20, cls: 'w4', anchor: 'start', fill: C.body }); s = Z(s, `stage-note-${i}`, L + 4, 'annot', hot ? 'hero' : 'context'); });
  return k.draw(w, h, s);
};
/** 一行「图标 + 名称」，整体居中；超宽时等比缩小间距 */
const chips = (x, y, list, max, o = {}) => { const z = o.size || 20, iw = (q) => (q.icon ? z * 1.25 + 7 : 0) + k.measure(q.t, z, 500), ws = list.map(iw), sum = ws.reduce((a, b) => a + b, 0), gap = Math.min(o.gap || 24, (max - sum) / Math.max(1, list.length - 1)); k.need(gap >= 8 || list.length < 2, `一行放不下：${list.map((q) => q.t).join('、')}`); let p = x - (sum + gap * (list.length - 1)) / 2, s = ''; list.forEach((q, i) => { s += (q.icon ? k.icon(q.icon, p + z * .625, y, z * 1.25, { dark: k.on(o.fill || k.C.ink) !== '#FFFFFF' }) : '') + k.T(p + (q.icon ? z * 1.25 + 7 : 0), y, q.t, { size: z, cls: 'w5', anchor: 'start', fill: o.fill || k.C.ink }); p += ws[i] + gap; }); return s; };
D.chips = (o) => chips(o.x, o.y, o.items, o.w, o);

/** 远去的球（02）：2–4 个圆共用一对切线，越远越小越淡，表示范围收窄。竖版。
    steps 由近到远：第一个 {t,li:[],d,icon}，其余 {n,u,t,d,icon}（n、u 写在球内，t、d 写在旁边）；aside:{t,d} 可省略。也可写成 near、mid、far */
D.recede = ({ w, h, near, mid, far, steps = [near, mid, far].filter(Boolean), aside }) => {
  const { C } = k, A = C.accent, N = steps.length, ax = w * .31, ay = h * .585, ar = 318, bx = w * .914, by = h * .1, br = 60, ts = { 2: [0, .8], 3: [0, .62, 1], 4: [0, .52, .8, 1] }[N], L = Math.hypot(bx - ax, by - ay), th = Math.atan2(by - ay, bx - ax) * 180 / Math.PI, be = Math.acos((ar - br) / L) * 180 / Math.PI; k.count(steps, 2, 4, 'steps'); const G = k.grouper(); let s = '';
  const B = ts.map((t) => [ax + (bx - ax) * t, ay + (by - ay) * t, ar + (br - ar) * t]), end = B[N - 1], arc = (r, a0, a1, v) => `<path d="${k.arcD(ax, ay, r, a0, a1)}" fill="none" ${k.fillAt(v, { c: C.ink, as: 'stroke', air: 1 })} stroke-width="${k.W.line}"/>`;
  s += arc(L * ts[1], N > 3 ? -44 : -84, -6, .3) + (N > 2 ? k.bare ? arc(L, -52, -22, .2) : arc(L, -62, -14, .2) : '') + (k.bare ? '' : arc(L * 1.22, -58, -18, .1)); s = G(s, 'recede-arc', 0, 'axis', 'support'); // 最外一道弧靠画布边缘收尾，无壳时不画
  const [cone, cd] = tone(A, [[0, .5], [.6, .2], [1, .05]], { user: true, x1: ax, y1: ay, x2: bx, y2: by }); s += cd + k.poly([k.P(ax, ay, ar, th - be), k.P(end[0], end[1], end[2], th - be), k.P(end[0], end[1], end[2], th + be), k.P(ax, ay, ar, th + be)], `fill="${cone}"`); s = G(s, 'recede-cone', 1, 'mark', 'support');
  // 由远到近绘制，近处遮住远处
  for (let i = N - 1; i >= 0; i--) {
    const [x, y, r] = B[i], q = steps[i], pale = i === N - 1 && N > 2, i0 = k.id('b'), c = i ? A : C.ink, [lo, hi] = k.hero(c), ink = pale ? C.ink : k.on(c);
    s += D.ball(x, y, r, { c, id: i0, cast: false, v: pale ? [.08, .2, .42] : [lo, 1, hi] });
    if (!i) { const paper = k.on(C.ink), li = q.li || [], cols = li.length > 3 ? 2 : 1, rows = Math.ceil(li.length / cols), fs = rows > 2 ? 30 : 40, st = rows > 2 ? 48 : 58, up = Math.max(0, rows - 2) * 24; s += k.T(x, y - 96 - up, q.t, { size: k.fit(q.t, 128, 410), cls: 'w9', fill: paper, inside: i0, icon: q.icon }); li.forEach((t, j) => { s += k.T(x + (cols > 1 ? (j % 2 ? 108 : -108) : 0), y + 32 - up + Math.floor(j / cols) * st, t, { size: fs, cls: 'w3', fill: paper, inside: i0 }); }); s += k.T(x, y + 32 - up + rows * st + 20, q.d, { size: 20, lh: 32, cls: 'w4', fill: paper, inside: i0 }); }
    else if (q.u) { const z = r * .367 > 47 ? 54 : r * .367 > 35 ? 40 : 30, ox = i === 1 ? 14 : N > 3 ? 18 : 5; s += k.T(x + ox, y - r * .165, q.n, { size: z, cls: 'w3', fill: ink, inside: i0, icon: q.icon }) + k.T(x + ox, y + r * .215, q.u, { size: z > 50 ? 30 : z > 35 ? 24 : 20, cls: 'w8', fill: ink, inside: i0 }); }
    else s += k.T(x, y, q.n, { size: Math.min(30, r * .5), cls: 'w8', fill: ink, inside: i0, icon: q.icon });
    s = G(s, `recede-ball-${i}`, i + 1, 'node', i ? 'context' : 'hero');
  }
  // 说明：最远的在左上，第二个在右下，四级时第三个在更左
  const lab = (x, y, q, an) => k.T(x, y - 42, q.t, { size: 40, cls: 'w3', anchor: an }) + k.T(x, y, q.d, { size: 20, lh: 30, cls: 'w4', anchor: an, fill: C.body, top: true });
  if (N > 2) { const [x, y, r] = end; const v = y - (N > 3 ? 34 : 0), u = N > 3 ? x - 60 : x - r; s += D.lead(u - 8, v, u - 60, v) + lab(u - 76, v, steps[N - 1], 'end'); s = G(s, `recede-note-${N - 1}`, N + 1, 'annot', 'context'); }
  if (N > 3) { const [x, y, r] = B[2], v = y + 18, u = B[1][0] - Math.sqrt(Math.max(0, B[1][2] ** 2 - (v - B[1][1]) ** 2)); s += D.lead(u - 10, v, u - 60, v) + lab(u - 76, v, steps[2], 'end'); s = G(s, 'recede-note-2', N + 1, 'annot', 'context'); }
  const lx = w * .725, ly = h * .565, [, y1, r1] = B[1]; s += D.lead(lx + 8, y1 + Math.sqrt(Math.max(0, r1 ** 2 - (lx + 8 - B[1][0]) ** 2)) + (N === 3 ? 12 : 8), lx + 8, ly - 44) + lab(lx, ly + 42, steps[1], 'start'); s = G(s, 'recede-note-1', N + 1, 'annot', 'context');
  if (aside) s += `<path d="M${lx} ${h * .815}H${w}" stroke="${C.ink}" stroke-width="${k.W.hero}"/>` + k.T(lx, h * .85, aside.t, { size: 24, cls: 'w8', anchor: 'start' }) + k.T(lx, h * .85 + 38, aside.d, { size: 20, lh: 31, cls: 'w4', anchor: 'start', fill: C.body, top: true }); s = G(s, 'recede-aside', N + 2, 'label', 'context');
  return k.draw(w, h, s);
};

/** 衰减拱与直达束（03）：mode arch 时浓度沿拱递减，表示每转述一次少一层；direct 时浓度不变。ends:[{t,d}×2] */
D.decay = ({ w, h, mode, bg: under, ends, segs = [], big = [], small, bar }) => {
  const { C } = k, [ink, hot, bg] = k.ground(under), I = { c: ink, under: bg }, base = h - 96, R = Math.min(w / 2 - 8, base - 34), th = 116, r = R - th / 2, cx = w / 2, G = k.grouper(); let s = '';
  const half = (q, a, wd) => `<path d="${k.arcD(cx, base, q, 180, 360)}" fill="none" ${k.fillAt(a, { ...I, as: 'stroke', air: 1 })} stroke-width="${wd}"/>`;
  const [ff, fd] = mode === 'arch' ? k.ramp([[0, .1], [1, 0]], { ...I, air: 1 }) : k.ramp([[0, 0], [1, .2]], { c: hot, under: bg, air: 1 });
  s += fd + `<path d="${k.arcD(cx, base, mode === 'arch' ? R - th - 14 : r, 180, 360)}Z" fill="${ff}"/>` + half(R + 16, .34, k.W.line) + half(R + 32, .16, k.W.air);
  const foot = (x, a) => { const [f, d] = k.ramp([[0, a], [.5, a * .4], [1, 0]], { ...I, air: 1, radial: 1 }); return `${d}<ellipse cx="${k.f(x)}" cy="${k.f(base + 4)}" rx="150" ry="26" fill="${f}"/>`; }; s += foot(cx - R + th / 2, mode === 'arch' ? .4 : .28) + foot(cx + R - th / 2, mode === 'arch' ? .14 : .28); s = G(s, 'decay-field', 0, 'mark', 'support');
  if (mode === 'arch') {
    const [f, d] = k.ramp([[0, 1], [.35, .8], [.7, .36], [1, .1]], { ...I, user: true, x1: cx - R, y1: 0, x2: cx + R, y2: 0 }), n = segs.length, a = 180 / n; s += d;
    segs.forEach((t, i) => { const a0 = 180 + i * a + (i ? 1 : 0), a1 = 180 + (i + 1) * a - (i < n - 1 ? 1 : 0), dark = i < n * .5; s += k.sector(cx, base, R - th, R, a0, a1, `fill="${f}"`) + k.arcText(cx, base, r, (a0 + a1) / 2, t, { size: 30, cls: 'w9 ds', fill: dark ? bg : C.ink, span: a * .9, ls: 3 }); s = G(s, `decay-seg-${i}`, i + 1, 'mark', i ? 'context' : 'hero'); });
  } else {
    const id = k.id('b'), y = base - th / 2, e = th * .55; s += half(r, .9, k.W.mid) + k.poly([[cx - R, y], [cx - R + e, base - th], [cx + R - e, base - th], [cx + R, y], [cx + R - e, base], [cx - R + e, base]], `id="${id}" fill="${hot}"`) + k.T(cx, y, bar, { size: 54, cls: 'w9 ds', fill: hot === ink ? C.text : k.on(hot), inside: id });
    s += D.bull(cx, base - r, 26, hot, bg); s = G(s, 'decay-bar', 1, 'mark', 'hero');
  }
  const y0 = mode === 'arch' ? base - 158 : base - r + 116; big.forEach((t, i) => { s += k.T(cx, y0 + i * 66, t, { size: mode === 'arch' ? 54 : 40, cls: 'w3 ds', fill: ink }); }); s += k.T(cx, y0 + big.length * 66 - (mode === 'arch' ? 2 : 12), small, { size: 24, cls: 'w4', fill: ink }); s = G(s, 'decay-text', segs.length + 1, 'label', 'context');
  ends.forEach((e, i) => { const x = i ? cx + R : cx - R, an = i ? 'end' : 'start'; s += k.T(x, base + 42, e.t, { size: 30, cls: 'w8', anchor: an, fill: ink, icon: e.icon }) + k.T(x, base + 80, e.d, { size: 20, cls: 'w4', anchor: an, fill: ink }); s = G(s, `decay-end-${i}`, 0, 'node', 'context'); });
  return k.draw(w, h, s);
};

/** 光场定位（07）：主角在自己的象限里发光并带轨道，其余为远处的淡点。字段同 k.plane，另用 mark 放标识正本 */
D.field = ({ w, h, x, y, hero, points, ink: on, bg: under }) => {
  const [ink, hot, bg] = k.ground(under, on), O = { c: hot, under: bg, air: 1 }, I = { c: ink, under: bg, air: 1, user: true }, sol = hot === ink ? k.C.text : k.on(hot), X = (v) => v * w, Y = (v) => 36 + (1 - v) * (h - 72), cx = X(hero.x), cy = Y(hero.y), r = hero.r || 108, G = k.grouper(); let s = '';
  const [gf, gd] = k.ramp([[0, .4], [.5, .16], [1, 0]], { ...O, radial: 1 }); s += gd + k.circle(cx, cy, r * 3.3, `fill="${gf}"`);
  s += [1.5, 2.05, 2.7].map((q, i) => { const [f, d] = k.ramp([[0, 0], [.55, .06], [1, [.8, .6, .4][i]]], { ...O, x1: .2, y1: .9, x2: .8, y2: .1 }); return d + k.circle(cx, cy, r * q, `${k.fillAt(.05, O)} stroke="${f}" stroke-width="${k.W.line}"`); }).join(''); s = G(s, 'field-orbit', points.length + 1, 'mark', 'support', { origin: [cx, cy] });
  const [hx, d1] = k.ramp([[0, .15], [.5, .6], [1, 1]], { ...I, x1: 0, y1: 0, x2: w, y2: 0 }), [vy, d2] = k.ramp([[0, 1], [1, .15]], { ...I, x1: 0, y1: 36, x2: 0, y2: h - 36 });
  s += d1 + d2 + `<path d="M0 ${k.f(Y(.5))}H${w}" stroke="${hx}" stroke-width="${k.W.mid}"/><path d="M${w / 2} 36V${h - 36}" stroke="${vy}" stroke-width="${k.W.mid}"/>`;
  s += k.T(w / 2, 12, y[1], { size: 24, cls: 'w8', fill: ink }) + k.T(w / 2, h - 12, y[0], { size: 24, cls: 'w4', fill: ink }) + k.T(0, Y(.5) + 26, x[0], { size: 24, cls: 'w4', anchor: 'start', fill: ink }) + k.T(w, Y(.5) + 26, x[1], { size: 24, cls: 'w8', anchor: 'end', fill: ink }); s = G(s, 'field-axis', 0, 'axis', 'support');
  const a = k.id('h'); s += k.circle(cx, cy, r, `id="${a}" fill="${hot}"`) + (hero.mark ? `<g transform="translate(${k.f(cx - r * .72)} ${k.f(cy - r * .16 - r * .72 * hero.mark.h / hero.mark.w)}) scale(${k.f(r * 1.44 / hero.mark.w * 1000) / 1000})" style="color:${sol}">${hero.mark.svg}</g>` : k.T(cx, cy - 20, hero.t, { size: 54, cls: 'w9', fill: sol, inside: a })) + k.T(cx, cy + r * .36, hero.d, { size: 24, cls: 'w5', fill: sol, inside: a }); s = G(s, 'field-hero', points.length + 1, 'node', 'hero', { origin: [cx, cy] });
  points.forEach((p, i) => { const px = X(p.x), py = Y(p.y); s += D.bull(px, py, 11, ink, bg) + k.T(px + 26, py, p.t, { size: 30, cls: 'w5', anchor: 'start', fill: ink, icon: p.icon }) + k.T(px + 26, py + 38, p.d, { size: 20, lh: 28, cls: 'w4', top: true, anchor: 'start', fill: ink }); s = G(s, `field-point-${i}`, i + 1, 'node', 'context', { origin: [px, py] }); });
  return k.draw(w, h, s);
};
/** 立体台阶（07）：底层最宽最实，越往上越淡；open 为虚框。tiers 自下而上 [{t,d,state,tag}] */
D.plinth = ({ w, h, tiers, face = 26, step = 74 }) => {
  const { C } = k, n = tiers.length, H1 = h / n, cx = w / 2, deep = 18, cam = k.camera({ cx, y: h, foot: w / 2 }); const G = k.grouper(), star = tiers.findLastIndex((t) => t.state !== 'open' && t.state !== 'half'); let s = k.cast(cx, h - 2, w / 2 - 4, { flat: 1, ry: 20, dy: 6 }); s = G(s, 'plinth-shadow', 0, 'mark', 'support');
  tiers.forEach((t, i) => { const y = h - (i + 1) * H1, foot = w / 2 - i * step, open = t.state === 'open', half = t.state === 'half', id = k.id('p'), wall = H1 - face, ink = half || open ? C.ink : k.on(C.accent), yf = y + face, q = cam.top(y - (i < n - 1 ? deep : 0), yf, foot * cam.scale(h) / cam.scale(yf)), up = i < n - 1 ? foot - step : 0;
    // 台面向后多画一截：上一级比它窄，两侧会露出台面的后半部分
    s += D.slab(cx, 0, 0, 0, 0, { q, wall: open ? wall - 2 : wall, cast: false, wid: id, dash: open, ...(open ? { back: 0, front: .04, wa: .03 } : half ? { back: .05, front: .12, wv: [.2, .32] } : { back: .3, front: .5, wv: [1, 1.16] }) }) + (up && !open ? k.ao(cx - up, cx + up, y, q, { h: 20, a: tiers[i + 1].state === 'open' ? .1 : .3 }) : '');
    const yy = yf + wall / 2, x0 = cx - foot + 30; s += k.T(x0, yy - 15, t.t, { size: 30, cls: open ? 'w4' : 'w8', anchor: 'start', fill: ink, inside: id, icon: t.icon }) + k.T(x0, yy + 21, t.d, { size: 20, cls: 'w4', anchor: 'start', fill: ink, inside: id }) + k.T(cx + foot - 30, yy, t.tag, { size: 24, cls: i ? 'w5' : 'w8', anchor: 'end', fill: ink, inside: id }); s = G(s, `plinth-${i}`, i + 1, 'panel', i === star ? 'hero' : 'context'); });
  return k.draw(w, h, s);
};
/** 解剖爆炸图：3–8 层平板沿竖直方向拉开，共用一个灭点；说明写在两侧，用引线对齐，不塞进薄板。layers 自上而下 [{n, t, d, hot, thickness, widthRatio, cutaway, parts:[{t, hot, span}], side}]：
    thickness 为相对厚度，widthRatio 为相对宽度，cutaway 为真时在板面右侧挖一个三级剖槽，露出分层截面，parts 为板面上的 1–4 个子部件（宽度默认随名称长短分配，可用 span 指定比例），side 为说明放在哪一侧（left、right、auto）；
    pierce [{fromLayer, toLayer, xFrac, label, dir, hot}] 至多两条，画贯穿各层的通道；camera {vy, tilt}。别名 k.anatomy */
D.exploded = (spec) => { k.ask(); const scene = explodeScene(spec), svg = explodePaint(scene); return spec._returnScene ? { scene, svg } : svg; };
/** 折行后末行不足 4 字时，在行数不变的前提下收窄再折，避免孤字 */
const neat = (t, w, z, b) => { const l = k.wrap(t, w, z, b), n = (q) => [...q.at(-1)].length; if (l.length < 2 || n(l) > 3) return l; for (const v of [.94, .88, .82, .76, .7]) { const q = k.wrap(t, w * v, z, b); if (q.length === l.length && n(q) > 3) return q; } return l; };
const explodeScene = ({ w = k.w, h = k.h, layers, pierce = [], camera = {} }) => {
  const N = layers?.length; k.count(layers, 3, 8, 'layers'); k.count(pierce, 0, 2, 'pierce'); k.need(layers.filter((l) => l.hot).length <= 1, 'layers 中至多一层 hot'); layers.forEach((l) => k.count(l.parts || [], 0, 4, `「${l.t}」的 parts`)); pierce.forEach((p) => k.need(layers[p.fromLayer] && layers[p.toLayer] && p.fromLayer !== p.toLayer, `pierce 的 fromLayer、toLayer 须为 0–${N - 1} 的两个不同序号`));
  // 横向：两侧各 3 栏说明、中间 6 栏；层数少且说明都在右侧时，改为 7 栏加 5 栏
  const col = (w - 264) / 12, span = (a, n) => ({ x: a * (col + 24), w: n * col + (n - 1) * 24 }), lone = N <= 4 && layers.every((l) => (l.side || 'auto') !== 'left'), stage = lone ? span(0, 7) : span(3, 6), L = lone ? null : span(0, 3), R = lone ? span(7, 5) : span(9, 3); let turn = 0; const side = layers.map((l) => (lone ? 'right' : l.side && l.side !== 'auto' ? l.side : turn++ % 2 ? 'right' : 'left'));
  const cx = stage.x + stage.w / 2, half = stage.w * .46, cam = k.camera({ cx, y: h - 44, foot: half, vy: camera.vy ?? -2600, tilt: camera.tilt ?? .36 }), wall = layers.map((l) => (N <= 3 ? 24 : N <= 5 ? 17 : 9) * Math.max(.7, Math.min(1.8, l.thickness ?? 1))), heft = layers.map((l) => (l.parts?.length || l.cutaway ? 1.75 : 1)), all = (l) => l.reduce((a, b) => a + b, 0), H = h - 48 - all(wall), F = Math.min(half * (camera.tilt ?? .36) * .92, H / (all(heft) + (N > 5 ? .6 : .66) * (N - 1))), gap = Math.min(F * 1.5, (H - all(heft) * F) / (N - 1)); let y = (h - 48 - all(wall) - all(heft) * F - gap * (N - 1)) / 2; k.need(gap >= 26, `层间只剩 ${Math.round(gap)}px：减少层数或加大画幅`);
  const S = layers.map((l, i) => { const y0 = y, y1 = y + F * heft[i], W = wall[i]; y = y1 + W + gap; const r = half * Math.max(.65, Math.min(1, l.widthRatio ?? 1)); return { ...l, i, id: l.id || String(i), y0, y1, W, r, side: side[i], at: (u, v) => { const Y = y0 + (y1 - y0) * v; return [cx + u * cam.half(Y, r), Y]; } }; });
  // 说明块：上方小号层号，下方名称和说明；一维避让后，引线走水平、折角、水平
  S.forEach((s) => { const c = s.side === 'left' ? L : R, z = lone ? 30 : 24; s.z = z; s.tl = neat(s.t, c.w, z, s.hot ? 900 : 700); s.dl = s.d ? neat(s.d, c.w, lone ? 24 : 20, 400) : []; s.top = s.n ? 30 : 0; s.bh = s.top + s.tl.length * z * 1.34 + s.dl.length * (lone ? 36 : 29); s.edge = s.at(s.side === 'left' ? -1 : 1, .6); });
  ['left', 'right'].forEach((g) => { const l = S.filter((s) => s.side === g); if (!l.length) return; const pos = k.dodge(l.map((s) => ({ at: s.edge[1] - 14 + s.bh / 2, size: s.bh, w: s.hot ? 3 : 1 })), { min: 0, max: h, gap: N > 5 ? 14 : 20, name: `${g === 'left' ? '左' : '右'}侧的层说明` }); l.forEach((s, j) => { s.ty = pos[j] - s.bh / 2; }); });
  const q = (s) => (s.side === 'left' ? [L.x + L.w, 1] : [R.x, -1]), len = (s, inset = 0) => { const [tx, g] = q(s), [ex, ey] = s.edge; return Math.abs(tx + g * 14 - ex) - 8 + inset + Math.abs(s.ty + 14 - ey); }, far = Math.max(...S.map((s) => len(s))); S.forEach((s) => { s.inset = Math.max(0, 34 - len(s), far / 2.4 - len(s)); [s.tx, s.g] = q(s); if (s.cutaway && s.side === 'right' && s.inset) s.edge = s.at(1, .16); }); // 锚点内移时让开剖槽
  return { kind: 'exploded', w, h, S, N, cx, half, cam, gap, lone, pierce, hooks: true };
};
/** 剖槽：在板面上往下挖的三级阶梯坑。站在正前上方看，后壁和外侧壁露出来，前壁被前沿挡住；每一级口沿都收在上一级里面，整个槽不越过板的外沿和前立面 */
const pit = (l, hot) => {
  const h = l.y1 - l.y0, U = [.585, .92], [v0, v1] = l.parts?.length ? [.4, Math.min(.93, .84 + 7 / h)] : [.3, .86], H = (v1 - v0) * h, n = 3, d = Math.min(l.W * .3, H * .1), back = d + H * .1, front = Math.max(1.6, H * .035), side = H * .13 / (l.at(1, .6)[0] - l.at(0, .6)[0]), tone = hot ? [[1.62, 1.26], [1.8, 1.44], [2, 1.62]] : [[.62, .36], [.8, .5], [.98, .64]], fill = (p, v) => k.under((q) => k.poly(p, q)) + k.poly(p, `${k.fillAt(v)} data-plane`); let s = '';
  for (let j = 0; j < n; j++) { const a = l.y0 + v0 * h + j * back, b = l.y0 + v1 * h - j * front, u0 = U[0] + j * side, u1 = U[1] - j * side, at = (u, y, z) => [l.at(u, (y - z * d - l.y0) / h)[0], y]; s += fill([at(u0, a, j), at(u1, a, j), at(u1, b, j), at(u0, b, j)], tone[j][0]) + fill([at(u0, a + d, j), at(u1, a + d, j + 1), at(u1, b, j + 1), at(u0, b, j)], tone[j][1]); if (!j) s += `<path d="M${k.f(at(u0, b, 0)[0])} ${k.f(b)}H${k.f(at(u1, b, 0)[0])}" fill="none" ${k.fillAt(hot ? .66 : .12, { as: 'stroke' })} stroke-width="${k.W.line}"/>`; } // 前缘受光
  return s;
};
const explodePaint = ({ w, h, S, N, cx, half, gap, pierce, lone }) => {
  const { C } = k, A = C.accent, hi = S.findIndex((s) => s.hot), base = S[N - 1], foot = base.at(1, 1)[0] - cx, V = .22, rx = N <= 3 ? 14 : N <= 5 ? 12 : 10, ry = rx * .45, px = (p) => cx + (Math.max(.12, Math.min(.88, p.xFrac ?? .5)) * 2 - 1) * half * .82;  let s = k.hook('exp-shadow', 0, 'mark', 'support', k.cast(cx, base.y1 + base.W, foot - 3, { flat: 1, k: .9, ry: 20, dy: 9 })), n = 0;
  const pipes = pierce.map((p, j) => ({ ...p, j, a: Math.min(p.fromLayer, p.toLayer), b: Math.max(p.fromLayer, p.toLayer), x: px(p), up: p.dir === 'both' ? 'both' : (p.dir || (p.fromLayer < p.toLayer ? 'down' : 'up')), c: p.hot ? A : C.n[5], w: p.hot ? k.W.hero : k.W.mid })), free = (i) => [S[i].y1 + S[i].W, S[i + 1].y0], taken = new Set();
  // 自下而上画，上面的板盖住下面的通道；层间很近时后沿才有遮挡带，拉开的两层不接触
  for (let i = N - 1; i >= 0; i--) {
    const l = S[i], hot = l.hot, u = i / (N - 1), step = hot ? N : ++n, ink = hot ? k.on(A) : C.ink, q = [l.at(-1, 0), l.at(1, 0), l.at(1, 1), l.at(-1, 1)];
    let b = D.slab(cx, 0, 0, 0, 0, { q, wall: l.W, cast: false, plane: 1, ...(hot ? { front: 1 } : { back: .04 + u * .05, front: .18 + u * .1, wv: [.42 + u * .06, .6 + u * .08] }) }); if (i && gap < 48) { const p = S[i - 1]; b += k.ao(p.at(-1, 1)[0], p.at(1, 1)[0], l.y0, q, { h: Math.min(16, (l.y1 - l.y0) * .4), a: hot ? .2 : .1 }); }
    if (l.cutaway) b += pit(l, hot);
    else if (N > 5 && !hot && !l.parts?.length) { const p = ([x, y]) => `${k.f(x)} ${k.f(y)}`; b += `<path d="${[-5, -3, -1, 1, 3, 5].map((v) => `M${p(l.at(v / 7, 0))}L${p(l.at(v / 7, 1))}`).join('')}M${p(l.at(-1, .5))}L${p(l.at(1, .5))}" fill="none" ${k.fillAt(.2 + u * .1, { as: 'stroke' })} stroke-width="${k.W.line}"/>`; } // 6 层以上板面又窄又密，空白板加浅色板缝，顺着灭点收拢
    if (l.parts?.length) { // 子部件：立在板面上的小块，按 span 分宽
      const u0 = -.92, u1 = l.cutaway ? .55 : .92, sp = l.parts.some((p) => p.span) ? l.parts.map((p) => p.span || 1) : l.parts.map((p) => k.measure(p.t, 20, 700) + 24), g = .035, unit = (u1 - u0 - g * (sp.length - 1)) / sp.reduce((a, c) => a + c, 0); let c = u0; const va = .4, vb = .84, z = [24, 20].find((v) => l.parts.every((p, j) => k.measure(p.t, v, 700) < l.at(unit * sp[j], .5)[0] - cx - 14)); k.need(z, `「${l.t}」的子部件名称太长：缩短名称或减少个数`);
      l.parts.forEach((p, j) => { const e = c + unit * sp[j], r = [l.at(c, va), l.at(e, va), l.at(e, vb), l.at(c, vb)], id = k.id('x'), t = p.hot && hot ? { c: C.bg, front: 1, wv: [1.12, 1.2] } : p.hot ? { front: 1 } : hot ? { back: .2, front: .3, wv: [.5, .62] } : { back: .3, front: .4, wv: [.6, .72] }; c = e + g; const face = p.hot && hot ? k.poly(r, `id="${id}" data-plane fill="${C.bg}"`) + k.poly([r[3], r[2], [r[2][0], r[2][1] + 7], [r[3][0], r[3][1] + 7]], k.fillAt(.34)) : D.slab(cx, 0, 0, 0, 0, { q: r, wall: 7, cast: false, plane: 1, id, ...t });
        b += face + k.T((r[0][0] + r[1][0] + r[2][0] + r[3][0]) / 4, (r[0][1] + r[2][1]) / 2, p.t, { size: z, cls: p.hot ? 'w9' : 'w7', fill: p.hot ? (hot ? C.text : k.on(A)) : C.ink, inside: id }); });
    }
    s += k.hook(`exp-layer-${l.id}`, step, 'panel', hot ? 'hero' : 'context', b, { z: hot ? 2 : Math.min(2, Math.round((1 - u) * 2)) });
    // 穿过这一层的通道：线从上一层板的底边下方露出来，越过本层后沿，落进孔里；孔的前缘后画，压住线端。上一层随后画，盖住线的上端
    pipes.filter((p) => i >= p.a && i <= p.b).forEach((p) => {
      const y = l.at(0, V)[1], rim = hot ? k.on(A) : p.c, x = k.f(p.x), tipDn = i === p.b && p.up !== 'up', tipUp = i - 1 === p.a && p.up !== 'down', hs = 4.5 * p.w + 2, end = tipDn ? y - hs : y + ry - 1, seg = (a, b, c) => k.line(p.x, a, p.x, b, `style="stroke:${c};stroke-width:${p.w}"`);
      let g = `<ellipse cx="${x}" cy="${k.f(y)}" rx="${rx}" ry="${k.f(ry)}" ${hot ? `fill="${C.down(.8)}"` : k.fillAt(C.dark ? 2 : 1.5)}/>`;
      if (i > p.a) { const f0 = free(i - 1)[0], top = tipUp ? f0 + hs : f0 - 2; g += (hot ? seg(l.y0, top, p.c) + seg(end, l.y0, rim) : seg(end, top, p.c)) + (tipDn ? k.tip(p.x, y - 1, 90, hs, rim) : '') + (tipUp ? k.tip(p.x, f0 + 3, -90, hs, p.c) : ''); if (!tipUp) { const [c, d] = k.ramp([[0, 1.7], [1, 1]], { c: p.c }); g += d + k.rect(p.x - p.w / 2, f0, p.w, Math.min(14, (l.y0 - f0) * .5), `fill="${c}"`); } }
      g += `<path d="M${k.f(p.x - rx)} ${k.f(y)}A${rx} ${k.f(ry)} 0 0 0 ${k.f(p.x + rx)} ${k.f(y)}" fill="none" stroke="${rim}" stroke-width="${k.W.line}"/>`; s += k.hook(`exp-pierce-${p.j}`, N + 1, 'edge', p.hot ? 'hero' : 'context', g, { z: 2 }); });
  }
  // 通道的名称写在它经过的一段空隙里，不和另一条通道挤在一起
  pipes.filter((p) => p.label).forEach((p) => { const tw = k.measure(p.label, 20, 700), l = []; for (let i = p.a; i < p.b; i++) [1, -1].forEach((g) => { const [a, b] = free(i), x = p.x + g * 16, box = g > 0 ? [x, x + tw] : [x - tw, x], hit = pipes.some((o) => o !== p && i >= o.a && i < o.b && o.x > box[0] - 14 && o.x < box[1] + 14); l.push({ i, g, x, y: (a + b) / 2, z: (hit ? 1e3 : 0) + (taken.has(i) ? 400 : 0) - (b - a) + (g < 0 ? 4 : 0) + (box[1] > cx + half + 10 || box[0] < cx - half - 10 ? 500 : 0) }); }); const m = l.sort((a, b) => a.z - b.z)[0]; taken.add(m.i); s += k.hook(`exp-pierce-${p.j}-label`, N + 1, 'label', p.hot ? 'hero' : 'context', k.T(m.x, m.y, p.label, { size: 20, cls: 'w7', anchor: m.g > 0 ? 'start' : 'end', fill: p.hot ? C.text : C.ink }), { z: 3 }); });
  S.forEach((l) => {
    const hot = l.hot, an = l.g > 0 ? 'end' : 'start', [ex0, ey] = l.edge, ex = ex0 + l.g * (l.side === 'left' ? 1 : 1) * l.inset, ty = l.ty + 14, c = hot ? A : C.n[4], end = l.tx + l.g * 14, start = ex - l.g * 8, m = l.inset ? ex0 - l.g * 14 : (start + end) / 2, d = Math.abs(ty - ey) < 4 ? `M${k.f(start)} ${k.f(ey)}H${k.f(end)}` : null, line = d ? k.path(d, `data-lead style="stroke:${c};stroke-width:${k.W.line}"`) : k.elbow([[start, ey], [m, ey], [m, ty], [end, ty]], { color: c, width: k.W.line, head: 0, r: 8 }).replace('data-line', 'data-line data-lead');
    const y1 = l.ty + l.top + l.z * .67, body = line + k.circle(ex, ey, 5, `fill="${c}" stroke="${C.bg}" stroke-width="2"`) + (l.n ? k.T(l.tx, l.ty + 14, l.n, { size: 20, cls: 'w5 mono', anchor: an, fill: hot ? C.text : C.mute }) : '') + k.T(l.tx, y1, l.tl, { size: l.z, lh: l.z * 1.34, top: true, cls: hot ? 'w9' : 'w7', anchor: an, fill: hot ? C.text : C.ink }) + (l.dl.length ? k.T(l.tx, l.ty + l.top + l.tl.length * l.z * 1.34 + (lone ? 18 : 15), l.dl, { size: lone ? 24 : 20, lh: lone ? 36 : 29, top: true, anchor: an, fill: C.body }) : ''); s += k.hook(`exp-annot-${l.id}`, N + 2, 'annot', hot ? 'hero' : 'context', body, { z: 3, attr: `data-snap="${k.f(l.tx)}"` });
  });
  return k.draw(w, h, s, `data-free data-wave="exploded" data-chart="exploded" data-hot="${hi >= 0 && !k.calm ? 1 : 0}" data-grid="0 ${k.f((w - 264) / 12)} 24 12"`);
};
D.anatomy = (o) => D.exploded(o);
D.tone = (c, st, o) => tone(c, st, o); D.two = (...a) => two(...a);
const lib = {}; for (const n in D) lib[n] = function (...a) { k = this; return D[n](...a); };
Card.lib(lib);
})();
