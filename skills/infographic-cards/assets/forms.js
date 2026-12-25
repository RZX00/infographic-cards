/* infographic-cards 通用图型：架构全景、金字塔、飞轮、趋势曲线。与景深模块同一套规则，依赖 depth.js。 */
(() => {
'use strict';
const F = {}; let k;
const V = { x1: 0, y1: 0, x2: 0, y2: 1 }, H = { x1: 0, y1: 0, x2: 1, y2: 0 };
const flat = (a) => (a > 1 ? k.C.down(a - 1) : k.C.at(a)); // 某一浓度的实际颜色，用来选文字色

/** 架构全景：上层托盘 → 左侧主干平板 ⇄ 右侧持续循环 → 横穿两者的治理通栏 → 底座。横版。
    top:{t,items:[{t,icon}]} 可省略；trunk:[{t,d,items:[{t,d,icon}],hot}] 2–4 层；loop:{t,core,steps:[{t,icon}]} 3–6 环；
    flows:[去,回]；span:{t,items}；base:{t,items} */
F.archloop = ({ w, h, top, trunk, loop, flows = [], span, base }) => {
  const { C } = k, A = C.accent, n = trunk?.length, m = loop.steps?.length; k.count(trunk, 2, 4, 'trunk'); k.count(loop.steps, 3, 6, 'loop.steps'); const G = k.grouper(), star = trunk.some((l) => l.hot); let s = '';
  const y0 = top ? 108 : 0, yb = h - 92, ys = yb - 104, T = ys - y0 - 14, x0 = 0, tw = w * .59, cx = w - 296, cy = y0 + T * .53, sol = k.on(A);
  const cam = k.camera({ cx: w / 2, y: h, foot: w / 2, tilt: .62 });
  if (top) { s += k.slab(0, 0, 0, 0, 0, { q: cam.top(0, 78, w / 2 / cam.scale(78)), back: .04, front: .18, wall: 9 }) + k.T(56, 40, top.t, { size: 30, cls: 'w8', anchor: 'start' }) + k.chips({ x: 56 + k.measure(top.t, 30, 800) + 40 + (w - 160 - k.measure(top.t, 30, 800)) / 2, y: 40, items: top.items, w: w - 200 - k.measure(top.t, 30, 800), size: 24, gap: 104 }); s = G(s, 'arch-top', n + 4, 'panel', 'context'); }
  // 主干与循环之间的光带：一来一回。光带和箭头是同一条路径、同一条渐变，浓的一端在到达处，箭头处没有接缝
  const lx = x0 + tw - 60, rx = cx - 292, fy = [cy - 84, cy + 84];
  const band = flows.map((t, i) => { const y = fy[i], e = i ? x0 + tw + 14 : rx + 20, o = i ? rx + 20 : x0 + tw + 14, g = i ? -1 : 1, b = e - g * 26, [f, d] = k.tone(A, [[0, .1], [1, .42]], { user: true, x1: o, x2: e, y1: y, y2: y }); return `${d}<path d="M${k.f(o)} ${k.f(y - 30)}H${k.f(b)}V${k.f(y - 42)}L${k.f(e)} ${k.f(y)}L${k.f(b)} ${k.f(y + 42)}V${k.f(y + 30)}H${k.f(o)}Z" fill="${f}"/>` + k.T((o + e) / 2 - g * 10, y, t, { size: 20, lh: 25, cls: 'w7', fill: C.ink }); }).join('');
  // 主干：前面的平板盖住后面平板的下沿
  const wt = trunk.map((l) => l.hot ? [1.7, 2.3, 2.35][n - 2] : 1), un = T / wt.reduce((a, b) => a + b); const q0 = (v, g) => w / 2 + (x0 + (g ? tw : 0) - w / 2) * cam.scale(v) / cam.scale(ys), tx = q0(y0 + un * wt[0] * .3, 0) + 34; let yy = y0; trunk.forEach((l, i) => { // tx：文字列取最靠里的那块平板的左沿，各层文字因此对齐
    const y = yy, hh = un * wt[i] - 20, hot = l.hot, a = hot ? 1 : .26, ink = hot ? sol : C.ink, id = k.id('k'), c = l.items.length, lw = 236;
    yy += un * wt[i]; s += k.slab(0, 0, 0, 0, 0, { q: [[q0(y, 0), y], [q0(y, 1), y], [q0(y + hh - 10, 1), y + hh - 10], [q0(y + hh - 10, 0), y + hh - 10]], id, ...(hot ? { front: 1, wall: 18 } : { back: .05, front: a, wall: 10, cast: .7 }) });
    s += k.T(tx, y + hh * .5 - (hot ? 30 : 21), l.t, { size: k.fit(l.t, hot ? 54 : 30, l.icon ? 180 : 232), cls: 'w9', anchor: 'start', fill: ink, icon: l.icon }) + (l.d ? k.T(tx, y + hh * .5 + (hot ? 28 : 17), l.d, { size: 20, cls: 'w4', anchor: 'start', fill: ink }) : '');
    l.items.forEach((q, j) => { s += k.two(tx + lw + (tw - tx - lw - 20) * (j + .5) / c, y + hh * .5 - (q.d ? 20 : 4), q.t, q.d, { size: 24, gap: 33, fill: ink, icon: q.icon }); }); s = G(s, `arch-trunk-${i}`, i + 1, 'panel', hot ? 'hero' : 'context');
  });
  // 循环：透视轨道，实心核心居中，节点沿轨道顺时针
  s += band; s = G(s, 'arch-flow', n + 1, 'mark', 'support'); const RX = 222, RY = Math.min(150, T * .34, cam.ry(RX, cy)); s += k.disc(cx, cy, RX, RY, { back: .04, front: .22, wall: 10, cast: .7 }) + k.ring(cx, cy, RX, RY, 'back') + k.ring(cx, cy, RX, RY, 'front'); s = G(s, 'arch-orbit', n + 1, 'panel', 'support');
  const at = (d) => [cx + RX * Math.cos(d * Math.PI / 180), cy + RY * Math.sin(d * Math.PI / 180)], deg = (i) => -90 + i * 360 / m;
  // 步骤名放在节点外侧；轨道会从字下面穿过时，先往外、再往远处挪，取挪得最少的位置；左右两侧用同一个最大宽度，因此对称
  const orbit = Array.from({ length: 180 }, (_, i) => at(i * 2)), u = Math.max(...loop.steps.map((q) => k.measure(q.t, 24, 500))) / 2, spot = (x, y, g, d0) => { const o = Math.sign(x - cx) * (Math.abs(x - cx) > 40); let best; for (let v = d0; v <= d0 + 44; v += 4) for (let dx = 0; dx <= (o ? 44 : 0); dx += 4) { const X = x + o * dx, Y = y + g * v; if (Math.abs(X - cx) + u > 262 || orbit.some(([a, b]) => Math.abs(a - X) < u + 9 && Math.abs(b - Y) < 21)) continue; const z = dx + (v - d0) * 1.4; if (!best || z < best[0]) best = [z, X, Y]; } return best ? best.slice(1) : [x, y + g * d0]; };
  loop.steps.forEach((q, i) => {
    const [x, y] = at(deg(i)), mid = deg(i) + 180 / m, [ax, ay] = at(mid), t = Math.atan2(RY * Math.cos(mid * Math.PI / 180), -RX * Math.sin(mid * Math.PI / 180)) * 180 / Math.PI, up = Math.sin(deg(i) * Math.PI / 180) < .1;
    s += k.tip(ax, ay, t, 15, A) + (q.icon ? k.circle(x, y, 26, `data-cut fill="${C.bg}" ${k.fillAt(.5, { as: 'stroke' })} stroke-width="${k.W.line}"`) + k.icon(q.icon, x, y, 30) : k.bull(x, y, 18)) + k.T(...spot(x, y, up ? -1 : 1, q.icon ? 50 : 42), q.t, { size: 24, cls: 'w5', fill: C.ink }); s = G(s, `arch-step-${i}`, n + 2, 'node', 'context');
  });
  const id = k.id('c'); s += k.disc(cx, cy, 132, RY * 132 / RX, { solid: A, wall: 18, id }) + k.T(cx, cy, loop.core, { size: k.fit(loop.core, 40, 196), cls: 'w9', fill: sol, inside: id });
  if (loop.t) s += k.T(w, y0 + 12, loop.t, { size: 24, cls: 'w8', anchor: 'end' }); s = G(s, 'arch-core', n + 3, 'node', star ? 'context' : 'hero');
  // 治理通栏与底座
  const row = (y, hh, o, dk, q) => { const c = q.items.length, fill = dk ? k.on(C.shade) : C.ink; return k.slab(0, 0, 0, 0, 0, { q: cam.top(y, y + hh, w / 2 - (dk ? 0 : 14)), ...o }) + k.T(64, y + hh / 2 + 2, q.t, { size: 30, cls: 'w8', anchor: 'start', fill }) + q.items.map((z, j) => k.two(330 + (w - 360) * (j + .5) / c, y + hh / 2 + (z.d ? -13 : 2), z.t, z.d, { size: 24, gap: 29, fill, icon: z.icon })).join(''); };
  s += row(yb, 72, { c: C.shade, front: 1, wall: 16, wv: [1.2, 1.5] }, 1, base); s = G(s, 'arch-base', 0, 'panel', 'context'); s += row(ys, 84, { back: .2, front: .38, wall: 13, wv: [.66, .84], cast: .6 }, 0, span); s = G(s, 'arch-span', n + 4, 'panel', 'context');
  return k.draw(w, h, s);
};

/** 金字塔：2–5 层透视梯形，上层压在下层的顶面上。levels 自下而上 [{t,d,icon,left:{t,d},right:{n,d}}]；
    deep 为 'up'（越高越浓）或 'down'；宽度默认只表示层级 */
F.pyramid = ({ w, h, levels, deep = 'up', apex = .11, foot = .31, center = .42 }) => {
  const { C } = k, n = levels?.length; k.count(levels, 2, 5, 'levels'); const H1 = h / n, face = 26; let cx = w * center;
  const wide = (q, z, b) => (q ? Math.max(k.measure(q.t ?? q.n, z, b), ...String(q.d || '').split('\n').map((t) => k.measure(t, 20, 400))) : 0), gutter = (l) => [l.left ? wide(l.left, 24, 800) + 66 : 0, l.right ? wide(l.right, 40, 300) + 80 : 0];
  // 两侧文字先各留 32px 引针，右侧另留 16px 安全边距；放不下时先左右挪塔身，再收窄底座
  for (let j = 0; j < 6; j++) { const st = (foot - apex) * w / n, at = levels.map((l, i) => { const aw = foot * w - i * st - (st - 16) / 2 + 12, [a, b] = gutter(l); return [a + aw, w - b - aw]; }), lo = Math.max(...at.map((q) => q[0])), hi = Math.min(...at.map((q) => q[1])); cx = lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, w * center)); if (lo - hi < .5) break; foot = Math.max(apex + .06, foot - (lo - hi) / 2 / w); }
  const step = (foot - apex) * w / n, cam = k.camera({ cx, y: h, foot: foot * w }); const G = k.grouper(), star = deep === 'up' ? n - 1 : 0; let s = k.cast(cx, h - 2, foot * w, { flat: 1, ry: 24 }); s = G(s, 'pyramid-shadow', 0, 'mark', 'support');
  // 引针：左栏名称左对齐成一列；右侧由下往上 52–124px，沿塔身轮廓走，说明文字超出右边界时缩短。最长不超过最短的 2.4 倍
  const arm = levels.map((l, i) => { const aw = foot * w - i * step - (step - 16) / 2, e0 = cx - aw - 12, e1 = cx + aw + 12, lw = wide(l.left, 24, 800); return { e0, e1, lw, ra: l.right ? Math.max(32, Math.min(52 + 72 * (n > 1 ? i / (n - 1) : 0), w - wide(l.right, 40, 300) - e1 - 48)) : 0 }; });
  const l0 = Math.max(0, Math.min(...arm.map((q) => q.e0 - q.lw - 80))); arm.forEach((q) => { q.la = q.lw ? q.e0 - 32 - l0 - q.lw : 0; }); const cap = 2.4 * Math.min(...arm.flatMap((q) => [q.la, q.ra]).filter((v) => v >= 32)); arm.forEach((q) => { q.ra = Math.min(q.ra, cap); });
  levels.forEach((l, i) => {
    const y = h - (i + 1) * H1, bot = foot * w - i * step, top = bot - step + 16, u = n > 1 ? i / (n - 1) : 1, id = k.id('y'), wy = y + face, wh = H1 - face, my = wy + (H1 - face) / 2;
    // 中间浓度上黑白字都不够清楚，把这一层往更浓或更淡推一点
    let a = .18 + .82 * (deep === 'up' ? u : 1 - u); const ink = k.on(flat(a)) === '#FFFFFF' ? '#FFFFFF' : C.ink; for (let j = 0; j < 16 && k.contrast(ink, flat(ink === '#FFFFFF' ? a * .94 : a * 1.06 + .03)) < 4.75; j++) a = Math.max(.1, Math.min(1, a + (ink === '#FFFFFF' ? .02 : -.02)));
    // 立面左亮右暗；顶面比立面亮，向后多画一截，被上一层压住，两侧露出后半部分
    const [f, d] = k.ramp([[0, a * .94], [.4, a], [1, Math.min(a * 1.06 + .03, 1.12)]], H), [g, e] = k.ramp([[0, a * .28], [1, a * .62]], V), P = [[cx - top, wy], [cx + top, wy], [cx + bot, wy + wh], [cx - bot, wy + wh]], hw = top * cam.scale(y - 16) / cam.scale(wy), Q = [[cx - hw, y - (i < n - 1 ? 16 : 0)], [cx + hw, y - (i < n - 1 ? 16 : 0)], [cx + top, wy], [cx - top, wy]], up = foot * w - (i + 1) * step;
    s += d + e + k.under((q) => k.poly([Q[0], Q[1], P[1], P[2], P[3], P[0]], q)) + k.poly(P, `id="${id}" fill="${f}"`) + k.poly(Q, `fill="${g}"`) + k.rim([[cx - top, wy], [cx + top, wy]], a > .8) + (i < n - 1 ? k.ao(cx - up, cx + up, y, Q, { h: 22, a: .3 }) : '');
    const z = k.fit(l.t, 40, top * 2 - 40); s += k.T(cx, my - (l.d ? 16 : 0), l.t, { size: z, cls: 'w9', fill: ink, inside: id, icon: l.icon }) + (l.d ? k.T(cx, my + z * .62 + 6, l.d, { size: 20, cls: 'w4', fill: ink, inside: id }) : ''); s = G(s, `pyramid-${i}`, i + 1, 'panel', i === star ? 'hero' : 'context');
    const { e0, e1, lw, la, ra } = arm[i], rx = e1 + ra + 32;
    if (l.left) { if (la >= 32) s += k.lead(Math.max(l0 + lw + 16, e0 - 16 - cap), my, e0 - 16, my); s += k.bull(e0, my, 9) + k.T(l0, my - (l.left.d ? 14 : 0), l.left.t, { size: 24, cls: 'w8', anchor: 'start' }) + (l.left.d ? k.T(l0, my + 18, l.left.d, { size: 20, cls: 'w4', anchor: 'start', fill: C.body }) : ''); }
    if (l.right) s += k.lead(e1 + 16, my, rx - 16, my) + k.bull(e1, my, 9) + k.two(rx, my - String(l.right.d || '').split('\n').length * 14, l.right.n, l.right.d, { size: 40, cls: 'w3', gap: 38, sub: 20, anchor: 'start', fill: C.ink, dim: C.body }); s = G(s, `pyramid-note-${i}`, i + 1, 'annot', 'context');
  });
  return k.draw(w, h, s);
};

/** 循环圆环：3–6 个节点顺时针排布，弧段由淡到浓指示方向，核心居中。nodes:[{t,n,d,icon,hot}]；core:{t,d}。
    「越转越快」只在内容确有自增强关系时使用；一般循环应在脚注说明 */
F.flywheel = ({ w, h, nodes, core, r: nr }) => {
  const { C } = k, A = C.accent, n = nodes?.length; k.count(nodes, 3, 6, 'nodes'); const cx = w / 2, cy = h / 2, low = n === 3 ? .4 : .55, hOf = (q, lw) => (q.d ? k.wrap(q.d, lw, 20, 400).length * 31 : 0) + (q.h ? 46 : 0), nr0 = nr || (n > 4 ? 64 : 76), R = Math.min(w * (n > 4 ? .25 : .285), h * .3, (h / 2 - nr0 - 34 - Math.max(...nodes.map((q) => hOf(q, w / 2 - 20)))) / (n === 4 ? .7072 : 1)), th = 40, start = n === 4 ? -135 : -90; nr = nr0; const G = k.grouper(), star = nodes.some((q) => q.hot); let s = k.glow(cx, cy, R * 1.7, A, .2);
  s += [1.15].map((q, i) => { const [f, d] = k.tone(A, [[0, 0], [1, [.6][i]]], { x1: .1, y1: .9, x2: .9, y2: .1 }); return d + k.circle(cx, cy, R * q, `fill="none" stroke="${f}" stroke-width="${k.W.line}"`); }).join(''); s = G(s, 'fly-halo', 0, 'mark', 'support');
  const cut = Math.asin((nr + 12) / R / 2) * 360 / Math.PI;
  nodes.forEach((_, i) => { const a = start + i * 360 / n + cut, b = start + (i + 1) * 360 / n - cut - 5, p = k.P(cx, cy, R, a), q = k.P(cx, cy, R, b), e = b + 7.4 * 250 / R * .8, tipAt = k.P(cx, cy, R, e), [f, d] = k.tone(A, [[0, .08], [1, .8]], { user: true, x1: p[0], y1: p[1], x2: tipAt[0], y2: tipAt[1] }), U = (r, g) => k.P(cx, cy, r, g).map(k.f).join(' '); // 弧段和箭头是同一条路径，中间没有色缝
    s += `${d}<path d="M${U(R + th / 2, a)}A${k.f(R + th / 2)} ${k.f(R + th / 2)} 0 0 1 ${U(R + th / 2, b)}L${U(R + th * .84, b)}L${U(R, e)}L${U(R - th * .84, b)}L${U(R - th / 2, b)}A${k.f(R - th / 2)} ${k.f(R - th / 2)} 0 0 0 ${U(R - th / 2, a)}Z" fill="${f}"/>`; s = G(s, `fly-arc-${i}`, i + 2, 'edge', 'support', { origin: k.P(cx, cy, R, (a + b) / 2) }); });
  const id = k.id('c'), cr = Math.min(R - th - 26, R - nr0 - 16), [lo, hi] = k.hero(A), z = k.fit(core.t, 128, cr * 1.5); // 核心与环上的小圆至少隔 16px
  s += k.ball(cx, cy, cr, { id, v: [lo, 1, hi], cast: false }) + k.T(cx, cy - (core.d ? z * .3 : 0), core.t, { size: z, cls: 'w9', fill: k.on(A), inside: id }) + (core.d ? k.T(cx, cy + z * .5 + 6, core.d, { size: 24, lh: 33, cls: 'w4', fill: k.on(A), inside: id, top: true }) : ''); s = G(s, 'fly-core', n + 2, 'node', star ? 'context' : 'hero', { origin: [cx, cy] });
  const headH = n === 4 ? Math.max(...nodes.slice(0, 2).map((q) => hOf(q, w / 2 - 20))) : 0; // 上方左右两段说明顶端对齐
  nodes.forEach((q, i) => {
    const a = start + i * 360 / n, [x, y] = k.P(cx, cy, R, a), c = Math.cos(a * Math.PI / 180), v = Math.sin(a * Math.PI / 180), i0 = k.id('n'), ink = q.hot ? k.on(A) : C.ink, up = q.icon || q.n ? 16 : 0;
    s += k.ball(x, y, nr, { id: i0, cast: .8, ...(q.hot ? { v: [lo, 1, hi] } : { v: [.03, .1, .28] }) });
    s += (q.icon ? k.icon(q.icon, x, y - nr * .38, nr * .52, { dark: k.on(ink) !== '#FFFFFF' }) : q.n ? k.T(x, y - nr * .4, q.n, { size: Math.min(24, k.fit(q.n, 24, nr * 1.5, 400)), cls: 'w4', fill: ink, inside: i0 }) : '') + k.T(x, y + up, q.t, { size: k.fit(q.t, 30, nr * 1.6), cls: 'w9', fill: ink, inside: i0 });
    // 四个节点：说明放到四角；其余：上下节点的说明跟着节点居中，左右节点的说明放在外侧
    const end = Math.abs(v) > low, side = Math.abs(c) > .3 && (n === 4 || !end), an = !side ? 'middle' : (c < 0) === end ? 'start' : 'end', lx = !side ? x : end ? (c < 0 ? 0 : w) : x + Math.sign(c) * (nr + 16), lw = !side ? (Math.abs(c) > .3 ? Math.min(R * 1.1, 2 * Math.min(x, w - x)) : w * .5) : end ? w / 2 - 20 : (c < 0 ? lx : w - lx), ls = k.wrap(q.d || '', lw, 20, 400), hd = q.h ? 1 : 0, bh = (q.d ? ls.length * 31 : 0) + hd * 46, ty = end ? (v < 0 ? y - nr - 26 - (side ? headH : bh) : n === 3 ? cy + R * 1.15 + 22 : y + nr + 26) : y - bh / 2;
    if (hd) s += k.T(lx, ty + 20, q.h, { size: 30, cls: 'w5', anchor: an }); if (q.d) s += k.T(lx, ty + hd * 46 + 15, ls, { size: 20, lh: 31, top: true, anchor: an, fill: C.body });
    s = G(s, `fly-node-${i}`, i + 1, 'node', q.hot ? 'hero' : 'context', { origin: [x, y] });
  });
  return k.draw(w, h, s);
};

/** 趋势曲线：shape 为 's'、'j' 或 'step'。zones:[{t,d,span}] 2–5 段区间底色，由淡到浓；marks:[{at,t,d,hot}] 为曲线上的转折点，at 为 0–1；
    axis:[低端,高端] 写纵向含义。曲线为示意，应在脚注说明 */
F.curve = ({ w, h, shape = 's', zones, marks = [], axis }) => {
  const { C } = k, A = C.accent, n = zones?.length; k.count(zones, 2, 5, 'zones'); k.need(['s', 'j', 'step'].includes(shape), "shape 须为 's'、'j' 或 'step'"); const fb = 104, B = h - fb, top = 74, sum = zones.reduce((a, z) => a + (z.span || 1), 0), sig = (x) => 1 / (1 + Math.exp(-x)), G = k.grouper(); let s = '', x = 0; const edges = [];
  zones.forEach((z, i) => { const ww = w * (z.span || 1) / sum, a = .04 + .16 * i / (n - 1), [f, d] = k.tone(A, [[0, a * .15], [1, a]], V); s += d + k.rect(x, 0, ww - 4, B, `fill="${f}"`) + k.T(x + 4, B + 34, z.t, { size: 30, cls: i === n - 1 ? 'w9' : 'w4', anchor: 'start', fill: C.ink, icon: z.icon }) + k.T(x + 4, B + 76, z.d, { size: 20, cls: 'w4', anchor: 'start', fill: C.body }); s = G(s, `curve-zone-${i}`, 0, 'panel', 'support'); x += ww; edges.push(x / w); });
  const g = { s: (u) => (sig(10 * (u - .52)) - sig(-5.2)) / (sig(4.8) - sig(-5.2)) * .96 + .04, j: (u) => .24 - .86 * u + 1.62 * u ** 2.3, step: (u) => edges.slice(0, -1).reduce((v, e) => v + sig(70 * (u - e)), 0) / (n - 1) * .84 + .08 + u * .06 }[shape], Y = (u) => B - (B - top) * Math.max(.02, Math.min(1, g(u)));
  const pts = Array.from({ length: 121 }, (_, i) => [w * i / 120, Y(i / 120)]), line = `M${pts.map((p) => p.map(k.f).join(' ')).join('L')}`, [af, ad] = k.tone(A, [[0, .5], [1, .04]], V), [lf, ld] = k.tone(A, [[0, .3], [.6, 1], [1, 1]], { user: true, x1: 0, y1: 0, x2: w, y2: 0 });
  s += ad + ld + `<path d="${line}L${w} ${B}L0 ${B}Z" fill="${af}"/><path d="${line}" fill="none" stroke="${lf}" stroke-width="8" stroke-linejoin="round"/>`; s = G(s, 'curve-line', 1, 'series', 'hero'); s += `<path d="M0 ${B}H${w}" stroke="${C.ink}" stroke-width="${k.W.mid}"/>`;
  if (axis) s += k.T(0, 14, axis[1], { size: 20, cls: 'w7', anchor: 'start' }) + k.T(0, Y(0) - 28, axis[0], { size: 20, cls: 'w4', anchor: 'start', fill: C.body }); s = G(s, 'curve-axis', 0, 'axis', 'support');
  marks.forEach((m, i) => { const mx = w * m.at, left = m.at > .3, my = Y(m.at), nl = String(m.d || '').split('\n').length, tw = Math.max(k.measure(m.t, m.hot ? 40 : 30, m.hot ? 900 : 500), ...String(m.d || '').split('\n').map((q) => k.measure(q, 20, 400))) + 44, dy = Math.min(my, Y(Math.max(0, Math.min(1, m.at + (left ? -tw : tw) / w)))) - 22 - nl * 29; // 整块文字抬到曲线上方
    s += (B - my > 72 ? k.lead(mx, my + 24, mx, B - 4) : '') + k.bull(mx, my, m.hot ? 24 : 16) + k.T(mx + (left ? -34 : 30), dy - 22, m.t, { size: m.hot ? 40 : 30, cls: m.hot ? 'w9' : 'w5', anchor: left ? 'end' : 'start', icon: m.icon }) + k.T(mx + (left ? -34 : 30), dy + 16, m.d, { size: 20, lh: 29, top: true, cls: 'w4', anchor: left ? 'end' : 'start', fill: C.body }); s = G(s, `curve-mark-${i}`, i + 2, 'annot', m.hot ? 'hero' : 'context', { origin: [mx, my] }); });
  return k.draw(w, h, s);
};
const lib = {}; for (const n in F) lib[n] = function (...a) { k = this; return F[n](...a); };
Card.lib(lib);
})();
