/* infographic-cards 概念图型：战略矩阵、韦恩图、鱼骨图、轴测分层。与景深模块同一套规则，依赖 depth.js。 */
(() => {
'use strict';
const X = {}; let k;
const V = { x1: 0, y1: 0, x2: 0, y2: 1 }, H = { x1: 0, y1: 0, x2: 1, y2: 0 };
/** 说明文字按宽度断行 */
const para = (x, y, t, w, size, o = {}) => { if (!t) return ['', 0]; const l = k.wrap(t, w, size, 400), lh = size * 1.5; return [k.T(x, y + lh / 2, l, { size, lh, top: true, cls: `w4${size < 20 ? ' mi' : ''}`, anchor: o.anchor || 'start', fill: o.fill || k.C.body, inside: o.inside }), l.length * lh]; };
/** 引针加说明块：dot 为图上的点，(x,y) 为说明首行的位置；an 为对齐方向 */
const callout = (dot, x, y, t, d, w, an) => { const g = an === 'start' ? -1 : 1; return k.lead(dot[0] + (x + g * 14 > dot[0] ? 13 : -13), dot[1] + (y - dot[1]) * .02, x + g * 14, y) + k.bull(dot[0], dot[1], 11) + k.T(x, y, t, { size: 28, cls: 'w8', anchor: an }) + para(x, y + 22, d, w, 20, { anchor: an })[0]; };

/** 战略矩阵：2×2 或 3×3。cells 从左上起逐行 [{t,d,li:[],n,icon,hot}]，共 4 或 9 格；
    x、y 为 {t,lo,hi}：轴名、低端、高端；上行为 y 的高端，右列为 x 的高端。不画外框，用十字或井字细线分区 */
X.matrix = ({ w, h, x, y, cells }) => {
  const { C } = k, A = C.accent, n = cells?.length === 9 ? 3 : 2; k.need([4, 9].includes(cells?.length), `cells 须为 4 或 9 项，当前 ${cells?.length}`); k.need(cells.filter((q) => q.hot).length === 1, 'cells 中应有且只有一格 hot'); k.need(x?.lo && x.hi && y?.lo && y.hi, 'x 和 y 须写明 lo 与 hi，轴的两端才有含义');
  const gl = 58 + Math.max(k.measure(y.lo, 22, 700), k.measure(y.hi, 22, 700)), gb = 70, gw = w - gl, gh = h - gb - 26, cw = gw / n, ch = gh / n, x0 = gl, y0 = 26, hi = cells.findIndex((q) => q.hot), hr = Math.floor(hi / n), hc = hi % n, line = k.mix(C.ink, C.bg, .72); let s = '';
  // 与主角同行或同列的格子铺一层浅色，离得越远越淡
  cells.forEach((q, i) => { const r = Math.floor(i / n), c = i % n, d = Math.abs(r - hr) + Math.abs(c - hc); if (d && d < n) s += k.rect(x0 + c * cw, y0 + r * ch, cw, ch, `fill="${A}" fill-opacity="${[0, .075, .03][d]}"`); });
  for (let i = 1; i < n; i++) s += `<path d="M${k.f(x0 + i * cw)} ${y0}V${k.f(y0 + gh)}M${k.f(x0)} ${k.f(y0 + i * ch)}H${w}" fill="none" stroke="${line}" stroke-width="1.6"/>`;
  s += `<path d="M${k.f(x0)} ${k.f(y0 + gh)}V16M${k.f(x0)} ${k.f(y0 + gh)}H${w - 10}" fill="none" stroke="${C.ink}" stroke-width="2.5"/>` + k.tip(x0, 4, -90, 17, C.ink) + k.tip(w, y0 + gh, 0, 17, C.ink);
  s += k.T(x0 - 20, y0 + 20, y.hi, { size: 22, cls: 'w7', anchor: 'end' }) + k.T(x0 - 20, y0 + gh - 18, y.lo, { size: 22, cls: 'w4', anchor: 'end', fill: C.body }) + (y.t ? k.T(x0 - 34, y0 + gh / 2, /[^\x00-\x7f]/.test(y.t) ? [...y.t] : y.t, { size: 25, lh: 34, cls: 'w8', ...(/[^\x00-\x7f]/.test(y.t) ? {} : { rot: -90 }) }) : '');
  s += k.T(x0, y0 + gh + 38, x.lo, { size: 22, cls: 'w4', anchor: 'start', fill: C.body }) + k.T(w, y0 + gh + 38, x.hi, { size: 22, cls: 'w7', anchor: 'end' }) + (x.t ? k.T(x0 + gw / 2, y0 + gh + 38, x.t, { size: 25, cls: 'w8' }) : '');
  cells.forEach((q, i) => {
    const r = Math.floor(i / n), c = i % n, id = k.id('q'), ov = q.hot ? 9 : 0, p = n > 2 ? 24 : 34, lx = x0 + c * cw, ly = y0 + r * ch, ink = q.hot ? k.on(A) : C.ink, sub = q.hot ? k.on(A) : C.body, max = cw - p * 2, big = (n > 2 ? 31 : 44) * (q.hot ? 1.22 : 1), size = Math.min(big, big * (max - (q.icon ? big * 1.6 : 0)) / k.measure(q.t, big, 900)), ds = n > 2 ? 20 : 23;
    if (q.hot) s += k.rect(lx - (c ? ov : 0), ly - (r ? ov : 0), cw + (c ? ov : 0) + (c < n - 1 ? ov : 0), ch + (r ? ov : 0) + (r < n - 1 ? ov : 0), `id="${id}" fill="${A}"`); let v = ly + p + (n > 2 ? 0 : 4);
    if (q.n) { s += k.T(lx + p, v + (n > 2 ? 15 : 22), q.n, { size: n > 2 ? 30 : 44, cls: 'w2', anchor: 'start', fill: ink, inside: q.hot && id }); v += n > 2 ? 44 : 66; }
    s += k.T(lx + p, v + size * .6, q.t, { size: k.f(size), cls: q.hot ? 'w9' : 'w3', anchor: 'start', fill: ink, icon: q.icon, inside: q.hot && id }); v += size * 1.2 + (n > 2 ? 8 : 14); const [t, th] = para(lx + p, v, q.d, max, ds, { fill: sub, inside: q.hot && id }); s += t; v += th + (th ? 12 : 0);
    (q.li || []).forEach((t) => { const l = k.wrap(t, max - 26, ds, 400); s += `<path d="M${k.f(lx + p)} ${k.f(v + ds * .75)}h13" stroke="${sub}" stroke-width="2" fill="none"/>` + k.T(lx + p + 26, v + ds * .75, l, { size: ds, lh: ds * 1.45, top: true, cls: 'w4', anchor: 'start', fill: sub, inside: q.hot && id }); v += l.length * ds * 1.45 + 8; });
    k.need(v <= ly + ch + 6, `「${q.t}」一格放不下：减少 li 或缩短说明`);
  });
  return k.draw(w, h, s, 'data-free');
};

/** 韦恩图：2 或 3 个等大的圆，同色半透明叠加，交集核心为实心。sets:[{t,d,icon}]；core:{t,d}；
    pairs:[{of:[0,1],t,d}] 只用于三个圆，写两两相交处的含义。圆内只放名称，说明一律用引针引到图外。圆的大小不表示数量 */
X.venn = ({ w, h, sets, core, pairs = [] }) => {
  const { C } = k, A = C.accent, n = sets?.length; k.count(sets, 2, 3, 'sets'); k.need(core?.t, '缺少 core：韦恩图的主角是交集'); k.need(n === 3 || !pairs.length, 'pairs 只用于三个圆'); const three = n === 3, slim = w / h < 1.15, foot = pairs.some((p) => [...p.of].sort().join() === '1,2') ? (slim ? 96 : 84) : 0;
  const R = three ? Math.min((h - foot - 8) / 2.9, w / (slim ? 3.3 : 5.4)) : Math.min(h / (slim ? 2.9 : 2.1), w / (slim ? 3.05 : 4.6)), D = R * (three ? 1.02 : 1.04), cx = w / 2, cy = three ? (h - foot) / 2 + D * .866 / 2 - D * .2887 : slim ? h * .42 : h / 2, ctr = three ? [-90, 150, 30].map((a) => k.P(cx, cy, D / Math.sqrt(3), a)) : [[cx - D / 2, cy], [cx + D / 2, cy]]; let s = k.glow(cx, cy, R * 1.9, A, .13);
  sets.forEach((_, i) => { const [f, d] = k.tone(A, [[0, .1 + i * .035], [1, .24 + i * .035]], V); s += d + k.circle(...ctr[i], R, `fill="${f}" stroke="${A}" stroke-opacity=".5" stroke-width="1.6"`); });
  /** 圆 i 与圆 j 的两个交点 */
  const meet = (i, j) => { const [a, b] = [ctr[i], ctr[j]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.sqrt(R * R - q * q / 4), u = [-(b[1] - a[1]) / q * t, (b[0] - a[0]) / q * t]; return [[m[0] + u[0], m[1] + u[1]], [m[0] - u[0], m[1] - u[1]]]; }, near = (l, p) => l.sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]))[0];
  const id = k.id('v'), P = (p) => `${k.f(p[0])} ${k.f(p[1])}`, arc = `A${k.f(R)} ${k.f(R)} 0 0 1`; let path; if (three) { const a = near(meet(0, 1), ctr[2]), b = near(meet(0, 2), ctr[1]), c = near(meet(1, 2), ctr[0]); path = `M${P(a)}${arc} ${P(c)}`; path = `M${P(a)}${`A${k.f(R)} ${k.f(R)} 0 0 0`} ${P(c)}${`A${k.f(R)} ${k.f(R)} 0 0 0`} ${P(b)}${`A${k.f(R)} ${k.f(R)} 0 0 0`} ${P(a)}Z`; } else { const [p, q] = meet(0, 1).sort((a, b) => a[1] - b[1]); path = `M${P(p)}${arc} ${P(q)}${arc} ${P(p)}Z`; }
  s += `<path id="${id}" d="${path}" fill="${A}"/>`; const room = three ? R * .74 : R * .82, on = k.on(A), cl = core.d ? k.wrap(core.d, room * .98, 20, 400) : [], z = Math.min(three ? 54 : 58, 54 * room * (.97 - cl.length * .045) / k.measure(core.t, 54, 900)); s += k.T(cx, cy - cl.length * 15, core.t, { size: k.f(z), cls: 'w9', fill: on, inside: id }) + (cl.length ? k.T(cx, cy + z * .62 + (cl.length - 1) * 2, cl, { size: 20, lh: 28, top: true, cls: 'w4', fill: on, inside: id }) : '');
  // 名称和说明写在各圆的独有区域；两圆相交处的说明，横版排在左右两侧，竖版排在上方两角
  const away = sets.map((_, i) => (three ? k.P(...ctr[i], R * .5, [-90, 150, 30][i]) : [ctr[i][0] + (i ? 1 : -1) * R * .5, cy])), side = (w - (R * 2 + D)) / 2 - 56;
  sets.forEach((q, i) => {
    const [px, py] = away[i], fs = Math.min(three ? 36 : 42, 36 * R * 1.02 / k.measure(q.t, 36, 800)), cy1 = three && i ? py - 6 : py, l = k.wrap(q.d || '', R * (three ? .92 : .8), 20, 400);
    s += k.T(px, cy1 - (q.d ? l.length * 14 : 0), q.t, { size: k.f(fs), cls: 'w8', icon: q.icon }) + (q.d ? k.T(px, cy1 + 30 - (l.length - 1) * 5, l, { size: 20, lh: 28, top: true, cls: 'w4', fill: C.body }) : '');
  });
  pairs.forEach((q) => {
    const [i, j] = [...q.of].sort(), o = 3 - i - j, m = [(ctr[i][0] + ctr[j][0]) / 2, (ctr[i][1] + ctr[j][1]) / 2], L = Math.hypot(m[0] - ctr[o][0], m[1] - ctr[o][1]), e = [m[0] + (m[0] - ctr[o][0]) / L * R * .34, m[1] + (m[1] - ctr[o][1]) / L * R * .34]; if (o === 0) { const y = ctr[1][1] + R + 26; s += k.lead(e[0], e[1] + 13, cx, y - 12) + k.bull(...e, 11) + k.T(cx, y + 6, q.t, { size: 28, cls: 'w8' }) + (q.d ? k.T(cx, y + 38, q.d, { size: 20, cls: 'w4', fill: C.body }) : ''); return; }
    const right = o === 1, x = slim ? (right ? w : 0) : right ? w - side : side, y = slim ? ctr[0][1] - R * .55 : e[1], an = slim === right ? 'end' : 'start', tw = slim ? w / 2 - R * .8 : side; if (slim) { const nl = k.wrap(q.d || '', tw, 20, 400).length, bx = right ? w - 30 : 30, y1 = y + 30 + nl * 30; s += k.path(`M${k.f(bx)} ${k.f(y1)}L${k.f(e[0] + (right ? 9 : -9))} ${k.f(e[1] - 9)}`, `style="stroke:${A};stroke-width:1.6"`, 'dot') + k.bull(...e, 11) + k.T(x, y, q.t, { size: 28, cls: 'w8', anchor: an }) + para(x, y + 22, q.d, tw, 20, { anchor: an })[0]; } else s += callout(e, x, y, q.t, q.d, side, right ? 'start' : 'end');
  });
  return k.draw(w, h, s, 'data-free');
};

/** 鱼骨图：主脊由左向右变粗变浓，指向结果。head:{t,d}；bones:[{t,n,items:[],hot}] 4–6 根，奇数位在上、偶数位在下，错开半格；
    斜骨互相平行，子原因的宽度不超过相邻斜骨的间距，因此不会碰到隔壁。横版 */
X.fishbone = ({ w, h, head, bones }) => {
  const { C } = k, A = C.accent; k.count(bones, 4, 6, 'bones'); k.need(w > h * 1.4, '鱼骨图用横版'); k.need(bones.filter((b) => b.hot).length <= 1, 'bones 中至多一根 hot'); const up = bones.filter((_, i) => i % 2 === 0), dn = bones.filter((_, i) => i % 2), cy = h / 2, hh = h * .47, hw = w * .225, hx = w - hw, lab = 62, Hb = cy - lab, tan = 1.9, dx = Hb / tan, gap = (hx - dx - 20) / Math.max(up.length, dn.length + .5), tw = gap - 62, fs = 22, soft = k.mix(C.ink, C.bg, .45), id = k.id('f'); let s = '';
  const [f, d] = k.tone(A, [[0, .12], [.6, .55], [1, 1]], H); s += `${d}<path d="M14 ${k.f(cy)}L${k.f(hx + 4)} ${k.f(cy - 13)}V${k.f(cy + 13)}Z" fill="${f}"/>`;
  s += [-1, 1].map((g) => { const [q, e] = k.tone(A, [[0, .3], [1, .04]], H); return e + `<path d="M14 ${k.f(cy)}L0 ${k.f(cy + g * 44)}L64 ${k.f(cy + g * 3)}Z" fill="${q}"/>`; }).join('');
  [up, dn].forEach((l, side) => l.forEach((b, i) => {
    const g = side ? 1 : -1, x = hx - 26 - (side ? gap / 2 : 0) - i * gap, at = (t) => [x - dx * t, cy + g * (13 + (Hb - 13) * t)], [ex, ey] = at(1), c = b.hot ? A : soft, m = b.items?.length || 0, wide = Math.max(k.measure(b.t, 32, b.hot ? 900 : 500), 60); k.count(b.items, 1, 4, `「${b.t}」的 items`);
    s += `<path data-line d="M${k.f(ex)} ${k.f(ey)}L${k.f(at(0)[0])} ${k.f(at(0)[1])}" fill="none" stroke="${c}" stroke-width="${b.hot ? 7 : 3}" stroke-linecap="round"/>`; const num = b.n ? k.measure(String(b.n), 32, 200) + 12 : 0, lx = Math.max(0, ex - (wide + num) / 2); s += k.T(lx, ey + g * 32, b.t, { size: 32, cls: b.hot ? 'w9' : 'w5', anchor: 'start', fill: b.hot ? C.text : C.ink, icon: b.icon }) + (b.n ? k.T(lx + wide + 12, ey + g * 32, String(b.n), { size: 32, cls: 'w2', anchor: 'start', fill: b.hot ? C.text : C.ink }) : '');
    const lines = b.items.map((t) => k.wrap(t, tw, fs, 400)), hs = lines.map((q) => q.length * 29 + 15), all = hs.reduce((p, q) => p + q, 0), span = Hb - 13 - 30; k.need(all <= span, `「${b.t}」的子原因放不下：减少条目，或把每条缩短到 ${Math.floor(tw / fs)} 字以内`); const pad = (span - all) / (m + .4); let v = 13 + 16 + pad * .5;
    // 从主脊向外排；每条文字坐在自己的横线上
    lines.forEach((q, j) => { const y = g < 0 ? cy - v : cy + v + hs[j] - 8, t = (Math.abs(y - cy) - 13) / (Hb - 13), px = x - dx * t, len = Math.max(...q.map((r) => k.measure(r, fs, b.hot ? 700 : 400))) + 14 + (g < 0 ? (12 + q.length * 29) / tan : 0); s += `<path d="M${k.f(px)} ${k.f(y)}H${k.f(px - len)}" fill="none" stroke="${c}" stroke-width="${b.hot ? 2.5 : 1.6}"/>` + k.T(px - 12 - (g < 0 ? (12 + q.length * 29) / tan : 0), y - 10 - (q.length - 1) * 14.5 - fs * .36, q, { size: fs, lh: 29, cls: b.hot ? 'w7' : 'w4', anchor: 'end', fill: b.hot ? C.ink : C.body }); v += hs[j] + pad; });
  }));
  s += `<path id="${id}" d="M${k.f(hx)} ${k.f(cy - hh)}H${k.f(w - hw * .42)}A${k.f(hw * .42)} ${k.f(hh)} 0 0 1 ${k.f(w - hw * .42)} ${k.f(cy + hh)}H${k.f(hx)}Z" fill="${A}"/>`; const z = Math.min(66, 66 * hw * .74 / Math.max(...head.t.split('\n').map((q) => k.measure(q, 66, 900)))), nl = head.t.split('\n').length, dl = head.d ? k.wrap(head.d, hw * .72, 22, 400) : [], ht = nl * z * 1.2 + (dl.length ? 12 + dl.length * 32 : 0);
  s += k.T(hx + hw * .47, cy - ht / 2 + nl * z * .6, head.t, { size: k.f(z), lh: z * 1.2, cls: 'w9', fill: k.on(A), inside: id }) + (dl.length ? k.T(hx + hw * .47, cy + ht / 2 - dl.length * 32 + 16, dl, { size: 22, lh: 32, top: true, cls: 'w4', fill: k.on(A), inside: id }) : ''); return k.draw(w, h, s, 'data-free');
};

/** 轴测分层：3–5 块菱形层板垂直对齐，虚线定位轴贯穿左右两角，上层真正遮住下层。
    layers 自上而下 [{n,t,items:[{t,icon}],note:{t,d},hot}]；items 2–4 项写在板面上 */
X.iso = ({ w, h, layers }) => {
  const { C } = k, A = C.accent, n = layers?.length; k.count(layers, 3, 5, 'layers'); k.need(layers.filter((l) => l.hot).length === 1, 'layers 中应有且只有一层 hot'); const note = layers.some((l) => l.note), th = 18, left = Math.max(...layers.map((l) => k.measure(l.t, 30, 900))) + 34, right = note ? Math.min(340, w * .26) : 0, a = Math.min(560, (w - left - right - (note ? 60 : 10)) / 2), b = Math.min(a * .56, (h - 40 - th * n) / (2 + .86 * (n - 1))), step = (h - 40 - 2 * b - th) / (n - 1), cx = left + a + 10, Y = (i) => 20 + b + i * step; let s = k.glow(cx, h - 16, a * 1.1, C.shade, .2, 26);
  [cx - a, cx + a].forEach((x) => { s += `<path d="M${k.f(x)} ${k.f(Y(0) - 24)}V${k.f(Y(n - 1) + 40)}" fill="none" stroke="${A}" stroke-opacity=".6" stroke-width="1.8" stroke-dasharray="3 8" stroke-linecap="round"/>`; });
  // 自下而上绘制；垫底（data-cut）盖住下层，无壳模式中裁掉下层被遮的部分
  for (let i = n - 1; i >= 0; i--) {
    const l = layers[i], y = Y(i), hot = l.hot, id = k.id('i'), top = [[cx, y - b], [cx + a, y], [cx, y + b], [cx - a, y]], hull = [[cx, y - b], [cx + a, y], [cx + a, y + th], [cx, y + b + th], [cx - a, y + th], [cx - a, y]], u = i / (n - 1), [f, d] = k.tone(A, hot ? [[0, .88], [1, 1]] : [[0, .05 + u * .1], [1, .24 + u * .14]], V), wc = hot ? k.mix(A, C.shade, .55) : A, wall = (g, o) => k.poly([[cx + g * a, y], [cx, y + b], [cx, y + b + th], [cx + g * a, y + th]], `fill="${wc}" fill-opacity="${o}"`);
    s += k.poly(hull, `fill="${C.bg}" data-cut`) + d + k.poly(top, `id="${id}" fill="${f}"`) + wall(-1, hot ? 1 : .62) + wall(1, hot ? .86 : .42) + k.poly(top, `fill="none" stroke="${hot ? wc : A}" stroke-opacity="${hot ? 1 : .55}" stroke-width="1.4" data-plane`);
    const dy = i ? Math.max(b * .3, b + th - step + 24) : 0, room = 2 * a * (1 - (dy + 18) / b) - 36, ink = hot ? k.on(A) : C.ink; if (l.items?.length) { k.count(l.items, 1, 4, 'layers.items'); s += k.chips({ x: cx, y: y + dy, items: l.items, w: room, size: hot ? 27 : 25, gap: 46, fill: ink }); }
    s += k.T(0, y - 20, l.n || `L${n - i}`, { size: 44, cls: 'w2', anchor: 'start' }) + k.T(0, y + 22, l.t, { size: 30, cls: hot ? 'w9' : 'w8', anchor: 'start', fill: hot ? C.text : C.ink, icon: l.icon });
    if (l.note) { const nx = w - right + 20; s += k.lead(cx + a + 14, y, nx - 16, y) + k.bull(cx + a, y, 10) + k.T(nx, y - 14, l.note.t, { size: 28, cls: hot ? 'w9' : 'w3', anchor: 'start' }) + para(nx, y + 6, l.note.d, right - 20, 19)[0]; }
  }
  return k.draw(w, h, s, 'data-free');
};
const lib = {}; for (const n in X) lib[n] = function (...a) { k = this; return X[n](...a); };
Card.lib(lib);
})();
