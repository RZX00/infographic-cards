/* infographic-cards 拓扑模块。每个模块画一种关系，可在同一张图里并置、嵌套。
   SVG 类模块接收真实像素 w、h，不缩放；HTML 类模块撑满父容器。 */
(() => {
'use strict';
const K = {}; let k; // k 在每次调用时绑定，取当前风格的颜色和原语
const box = (html, w, h, x, y, cls = '') => `<div class="${cls}" style="position:absolute;left:${x}px;top:${y}px;${w ? `width:${w}px;` : ''}${h ? `height:${h}px` : ''}">${html}</div>`;

/** ② 转化：真实计数漏斗，条宽严格正比于 n。stages:[{n,t,d}]；n 为 0 时画虚线空框 */
K.funnel = ({ w, h, stages, unit = '', ink = k.C.ink, fill = k.C.accent, bg = k.C.bg, side = 300 }) => {
  if (k.bare && bg !== k.C.bg) [ink, fill, bg] = k.ground(bg); const G = k.grouper(); k.count(stages, 2, 6, 'stages'); const max = Math.max(...stages.map((s) => s.n)), gap = 34, bh = (h - gap * (stages.length - 1)) / stages.length, W = w - side, cx = W / 2, wd = (n) => Math.max(W * n / max, 0);
  let s = ''; stages.forEach((p, i) => {
    const y = i * (bh + gap), ww = wd(p.n), q = stages[i + 1], i0 = k.id('f');
    if (q) { const v = Math.max(wd(q.n), 2); s += k.poly([[cx - ww / 2, y + bh], [cx + ww / 2, y + bh], [cx + v / 2, y + bh + gap], [cx - v / 2, y + bh + gap]], k.fillAt(.4, { c: fill, under: bg })); s = G(s, `funnel-link-${i}`, i + 2, 'mark', 'support'); }
    if (p.n) s += k.rect(cx - ww / 2, y, ww, bh, `id="${i0}" fill="${fill}"`); else s += k.rect(cx - 62, y, 124, bh, `fill="none" stroke="${ink}" stroke-width="3" stroke-dasharray="9 8"`);
    const last = q ? 'context' : 'hero'; s = G(s, `funnel-bar-${i}`, i + 1, 'bar', last, { v: p.n, origin: [cx, y] }); const fits = ww > 150 || !p.n; s += k.hook(`funnel-value-${i}`, i + 1, k.whole(`${p.n}${unit}`), last, k.T(fits ? cx : cx + ww / 2 + 18, y + bh / 2, `${p.n}${unit}`, { size: Math.min(54, bh * .66), cls: 'w9 ds', fill: p.n && fits ? k.on(fill) : ink, anchor: fits ? 'middle' : 'start' }), { v: p.n });
    s += k.T(W + 34, y + bh / 2 - (p.d ? 19 : 0), p.t, { size: 30, cls: 'w7', anchor: 'start', fill: ink, icon: p.icon }) + (p.d ? k.T(W + 34, y + bh / 2 + 19, p.d, { size: 20, anchor: 'start', fill: ink }) : ''); s = G(s, `funnel-label-${i}`, i + 1, 'label', 'context');
  });
  return k.draw(w, h, s);
};

/** ② 闭环：3–6 个环节排成上下两行，顺时针首尾相接。nodes:[{t,d,hot,icon}]；mid 为中央文字；最后一段画虚线，表示回流 */
K.loop = ({ w, h, nodes, mid = [], nw = 290, nh = 104 }) => {
  const G = k.grouper(), n = nodes?.length, m = Math.ceil(n / 2), g = 12; k.count(nodes, 3, 6, 'nodes'); nw = Math.min(nw, (w - 64 * (m - 1)) / m); let s = '';
  const X = (i) => nw / 2 + i * (w - nw) / (m - 1), at = nodes.map((_, i) => i < m ? [X(i), nh / 2] : [n === 3 ? w / 2 : X((m - 1) * (1 - (i - m) / (n - m - 1))), h - nh / 2]);
  nodes.forEach((_, i) => { const [x, y] = at[i], [u, v] = at[(i + 1) % n], o = { cls: i === n - 1 ? 'dash' : '' }, d = Math.sign(u - x); s += y === v ? k.arrow(x + d * (nw / 2 + g), y, u - d * (nw / 2 + g), y, o) : Math.abs(x - u) < 1 ? k.arrow(x, y + Math.sign(v - y) * (nh / 2 + g), x, v - Math.sign(v - y) * (nh / 2 + g), o) : k.elbow(y < v ? [[x, y + nh / 2 + g], [x, v], [u - d * (nw / 2 + g), v]] : [[x + d * (nw / 2 + g), y], [u, y], [u, v + nh / 2 + g]], o); s = G(s, `loop-edge-${i}`, i + 2, 'edge', 'support'); });
  nodes.forEach((q, i) => { const [x, y] = at[i], a = k.id('l'), fill = q.hot ? k.C.accent : k.C.ink; s += k.rect(x - nw / 2, y - nh / 2, nw, nh, `id="${a}" fill="${fill}"`) + k.T(x, y - (q.d ? 17 : 0), q.t, { size: 30, cls: 'w8', fill: k.on(fill), inside: a, icon: q.icon }) + (q.d ? k.T(x, y + 21, q.d, { size: 20, fill: k.on(fill), inside: a }) : ''); s = G(s, `loop-node-${i}`, i + 1, 'node', q.hot ? 'hero' : 'context'); });
  mid.forEach((q, i) => { s += k.T(w / 2, h / 2 + (i - (mid.length - 1) / 2) * 42, q, { size: i ? 24 : 30, cls: i ? 'w4' : 'w9', fill: i ? k.C.body : k.C.ink }); }); s = G(s, 'loop-mid', n + 1, 'label', 'context');
  return k.draw(w, h, s);
};

/** ⑤ 节奏：竖直时间标尺，段高正比于天数。phases:[{from,to,h,t,when,html,cls}]，from/to 为天；h 指定固定高度的非时间段 */
K.ruler = ({ w, h, phases, days, left = 118, gap = 14, tick = 7 }) => {
  const fixed = phases.reduce((a, p) => a + (p.h || 0), 0), scale = (h - fixed - gap * (phases.length - 1)) / days, G = k.grouper(); let y = 0, s = '', out = '';
  phases.forEach((p, i) => {
    const ph = p.h || (p.to - p.from) * scale, hot = /hot/.test(p.cls || '');
    if (!p.h) { s += k.rect(left - 30, y, 12, ph, `fill="${hot ? k.C.accent : k.C.third}"`); s = G(s, `ruler-span-${i}`, i + 1, 'bar', hot ? 'hero' : 'context', { v: p.to - p.from, origin: [left - 24, y] }); for (let d = p.from; d <= p.to; d++) { if (d === p.to && !p.last) break; const big = d === p.from || d === p.to || d % tick === 0, yy = y + (d - p.from) * scale; s += `<path d="M${left - 30 - (big ? 20 : 10)} ${k.f(yy)}h${big ? 20 : 10}" stroke="${k.C.ink}" stroke-width="${big ? 2.5 : 1.2}"/>`; if (big) s += k.T(left - 58, Math.max(12, yy + (d === p.from && y ? 8 : 0)), d, { size: 24, cls: 'w5 mono', anchor: 'end' }); } }
    else s += k.circle(left - 24, y + ph / 2, 9, `data-cut fill="${k.C.bg}" stroke="${k.C.ink}" stroke-width="3"`);
    s = G(s, `ruler-${p.h ? 'stop' : 'tick'}-${i}`, p.h ? i + 1 : 0, p.h ? 'mark' : 'axis', 'support'); out += `<div class="ph ${p.cls || ''}" ${k.tag(`ruler-phase-${i}`, i + 1, 'label', hot ? 'hero' : 'context')} data-box="14" style="left:${left}px;top:${k.f(y)}px;height:${k.f(ph)}px">${p.when ? `<div class="when">${k.rich(p.when)}</div>` : ''}<h3>${p.icon ? k.ico(p.icon, 40) : ''}${k.rich(p.t)}</h3>${p.html || ''}</div>`; y += ph + gap;
  });
  return `<div class="rul">${k.draw(left, h, s)}${out}</div>`;
};

/** ⑤ 演进：逐级展宽的河道，宽度表示承载面变大。stages 由下到上 [{t,when,d,state}]，state：now / next / vision */
K.river = ({ w, h, stages, rw = 330 }) => {
  k.count(stages, 2, 4, 'stages'); const n = stages.length, sh = h / n, cx = rw / 2, G = k.grouper(), wd = (i) => 54 + (rw - 54) * Math.pow(i / n, 1.5); let s = '', out = '';
  const edge = (sgn) => Array.from({ length: 41 }, (_, j) => { const t = j / 40; return [cx + sgn * wd(t * n) / 2, h - t * h]; });
  const [g, gd] = k.ramp([[0, .12], [.5, .44], [1, 1]]); s += `<defs>${gd}</defs>` + k.poly([...edge(-1), ...edge(1).reverse()], `fill="${g}"`); s = G(s, 'river-bed', 1, 'mark', 'context');
  stages.forEach((p, i) => {
    const y = h - (i + .5) * sh, top = h - (i + 1) * sh; if (i < n - 1) s += k.line(0, top, w, top, `style="stroke:${k.C.ink};stroke-width:1"`); s = G(s, `river-line-${i}`, 0, 'axis', 'support');
    s += k.circle(cx, y, 30, `${p.state === 'now' ? '' : 'data-cut '}fill="${p.state === 'now' ? k.C.ink : k.C.bg}" stroke="${k.C.ink}" stroke-width="3" ${p.state === 'vision' ? 'stroke-dasharray="6 6"' : ''}`) + k.T(cx, y, String(i + 1), { size: 30, cls: 'w7 ds', fill: p.state === 'now' ? k.C.bg : k.C.ink }); s = G(s, `river-node-${i}`, i + 1, 'node', p.state === 'now' ? 'hero' : 'context');
    out += box(`<div class="rv" data-para ${k.tag(`river-text-${i}`, i + 1, 'label', 'context')}>${p.html}</div>`, w - rw - 44, sh, rw + 44, top, 'rvw');
  });
  return `<div style="position:relative;width:${w}px;height:${h}px"><div style="position:absolute;inset:0">${k.draw(w, h, s)}</div>${out}</div>`;
};

/** ⑥ 量化：同一坐标轴的小多图条形。rows:[名称]；panels:[{t,d,v:[..],mark}]；hl 为强调行下标；0 值在基线上画空心圆 */
K.bars = ({ w, h, rows, panels, hl = 0, max = 100, unit = '%', label = 210, gap = 44, head = 96, digits = 1 }) => {
  const pw = (w - label - gap * panels.length) / panels.length, rh = (h - head) / rows.length, bh = Math.min(58, rh * .52), room = 96, G = k.grouper(); let s = '';
  rows.forEach((r, i) => { const y = head + rh * (i + .5); s += k.T(0, y, r.t || r, { icon: r.icon, size: 24, cls: i === hl ? 'w7' : 'w4', anchor: 'start', fill: i === hl ? k.C.text : k.C.body }); s = G(s, `bars-row-${i}`, 1, 'label', i === hl ? 'hero' : 'context'); });
  panels.forEach((p, j) => {
    const x = label + gap + j * (pw + gap); s += k.T(x, 16, p.t, { size: 24, cls: 'w7', anchor: 'start' }) + k.T(x, 52, p.d, { size: 20, anchor: 'start', fill: k.C.mute }); s = G(s, `bars-panel-${j}`, j + 1, 'label', 'support');
    s += `<path d="M${k.f(x)} ${head - 6}V${h}" stroke="${k.C.ink}" stroke-width="2"/>`; s = G(s, `bars-axis-${j}`, 0, 'axis', 'support');
    p.v.forEach((v, i) => { const y = head + rh * (i + .5), bw = (pw - room) * v / max, best = v && v === Math.max(...p.v); s += v ? k.rect(x + 1, y - bh / 2, bw, bh, `fill="${i === hl ? k.C.accent : k.C.third}"`) : k.circle(x, y, 7, `data-cut fill="${k.C.bg}" stroke="${k.C.ink}" stroke-width="3"`); s = G(s, `bars-${j}-${i}`, j + 1, v ? 'bar' : 'mark', i === hl ? 'hero' : 'context', { v, origin: [x, y] }); s += k.T(x + bw + 16, y, v.toFixed(digits) + unit, { size: 24, cls: best || i === hl ? 'w8' : 'w5', anchor: 'start', fill: i === hl ? k.C.text : k.C.ink }); s = G(s, `bars-${j}-${i}-value`, j + 1, 'label', i === hl ? 'hero' : 'context', { v }); });
  });
  return k.draw(w, h, s);
};
/** ⑥ 单一占比条 */
K.share = ({ w, h, v, bg = k.C.line }) => k.draw(w, h, k.hook('share-rest', 0, 'mark', 'support', k.rect(0, 0, w, h, `fill="${bg}"`)) + k.hook('share-bar', 1, 'bar', 'hero', k.rect(0, 0, w * v / 100, h, `fill="${k.C.accent}"`), { v, origin: [0, h / 2] }));
K.stats = (items, cols = 2) => `<div class="sts" style="grid-template-columns:repeat(${cols},1fr);gap:26px 20px">${items.map((i, j) => `<div ${k.tag(`stat-${j}`, j + 1, 'label', 'context', { v: k.val(i.n) })}><b>${k.esc(i.n)}</b><span>${k.rich(i.t)}</span></div>`).join('')}</div>`;

/** ① 分层与边界：两侧主体、贯通总线和底座是实色，其余各层只排文字。总线与两条支柱连成一个 U 形。
    heads:[左,中,右]；rows 自上而下 [{n,t,h,kind,items:[{t,d}],name,gap,guard:{t,d}}]，kind：domains / link / bus / text / slab */
K.strata = ({ w, h, heads, rows, label = 190, side = 400, leg = 92, wall = 128 }) => {
  k.count(rows, 3, 6, 'rows'); const x0 = label, x1 = w - side - 76, fw = x1 - x0, top = heads ? 44 : 0, sum = rows.reduce((a, r) => a + r.h, 0), H = h - top, { C } = k, G = k.grouper(); let y = top, s = '', rules = '';
  const pair = (i, x, cy, ink, o = {}) => k.T(x, cy - (i.d ? 19 : 0), i.t, { size: o.size || 26, cls: 'w7', anchor: 'start', fill: ink, icon: i.icon }) + (i.d ? k.T(x, cy + 21, i.d, { size: 20, anchor: 'start', fill: o.sub || ink }) : '');
  if (heads) heads.forEach((t, i) => { s += k.T([0, x0, x1 + 76][i], 12, t, { size: 20, anchor: 'start', fill: C.mute }); }); s = G(s, 'strata-heads', 0, 'label', 'support');
  rows.forEach((r, n) => {
    const rh = H * r.h / sum, cy = y + rh / 2, line = `<path d="M0 ${k.f(y)}H${w}" stroke="${C.line}" stroke-width="2"/>`; if (r.kind !== 'link') rules += line;
    s += k.T(0, cy - 20, r.n, { size: 20, cls: 'w4 mono', anchor: 'start', fill: C.mute }) + k.T(0, cy + 17, r.t, { size: 30, cls: 'w8', anchor: 'start' });
    if (r.guard) s += k.T(x1 + 76, cy - 20, r.guard.t, { size: 24, cls: 'w7', anchor: 'start' }) + k.T(x1 + 76, cy + 19, r.guard.d, { size: 20, anchor: 'start', fill: C.body });
    if (r.kind === 'domains') { const bw = (fw - wall) / 2; r.items.forEach((d, j) => { const x = x0 + j * (bw + wall); s += k.rect(x, y, bw, rh, `fill="${C.deep}"`) + pair(d, x + 30, cy, k.on(C.deep), { size: 40 }); }); s += k.T(x0 + fw / 2, cy, r.gap, { size: 24, lh: 32, cls: 'w7', fill: C.ink }); }
    if (r.kind === 'link') { const nx = rows[n + 1], bh = H * nx.h / sum; s += k.poly([[x0, y], [x0 + leg, y], [x0 + leg, y + rh], [x1 - leg, y + rh], [x1 - leg, y], [x1, y], [x1, y + rh + bh], [x0, y + rh + bh]], `fill="${C.accent}"`); const cw = (fw - 2 * leg - 60) / r.items.length; r.items.forEach((d, j) => { s += pair(d, x0 + leg + 40 + j * cw, cy, C.ink, { sub: C.body }); }); }
    if (r.kind === 'bus') { const ink = k.on(C.accent), cw = (fw - 34) / r.items.length; s += k.T(x0 + 34, y + rh * .33, r.name, { size: 72, cls: 'w9', anchor: 'start', fill: ink }); r.items.forEach((d, j) => { s += pair(d, x0 + 34 + j * cw, y + rh * .74, ink); }); }
    if (r.kind === 'text') { const cw = (fw - 34) / r.items.length; r.items.forEach((d, j) => { s += pair(d, x0 + 34 + j * cw, cy, C.ink, { sub: C.body }); }); }
    if (r.kind === 'slab') { const cw = (fw - 34) / r.items.length; s += k.rect(x0, y, fw, rh, `fill="${C.deep}"`); r.items.forEach((d, j) => { s += pair(d, x0 + 34 + j * cw, cy, k.on(C.deep)); }); }
    s = G(s, `strata-${n}`, n + 1, 'panel', r.kind === 'bus' ? 'hero' : 'context'); y += rh;
  });
  return k.draw(w, h, k.hook('strata-rules', 0, 'axis', 'support', rules) + s);
};

/** ④ 包含与权限：角对角递减的实心方块，边长表示能触及的范围。steps 由大到小 [{size,in:[..],inSize,t,tag,d}]，第一个说明在右，其余在左 */
K.descent = ({ w, h, steps }) => {
  k.count(steps, 2, 4, 'steps'); let p = 0, s = ''; const { C } = k, G = k.grouper();
  steps.forEach((q, i) => {
    const a = k.id('q'), last = i === steps.length - 1, fill = last ? C.accent : C.ink, z = q.size, pad = q.pad ?? 34, fs = q.inSize || 40;
    s += k.rect(p, p, z, z, `id="${a}" fill="${fill}"`) + k.T(last ? p + z / 2 : p + pad, last ? p + z / 2 : p + pad + fs * .55, q.in, { size: fs, lh: fs * 1.42, cls: 'w8', top: !last, anchor: last ? 'middle' : 'start', fill: k.on(fill), inside: a });
    const nx = i ? 0 : z + 40, nw = i ? p - 40 : w - nx, ny = i ? p + 30 : 0;
    if (i) s += `<path d="M0 ${p}H${p}" stroke="${C.ink}" stroke-width="2"/>`;
    s += k.T(nx, ny + 20, q.t, { size: 40, cls: 'w8', anchor: 'start', icon: q.icon }) + (q.tag ? k.T(nx + k.measure(q.t, 40, 800) + (q.icon ? 79 : 18), ny + 24, q.tag, { size: 24, cls: 'w4 mono', anchor: 'start', fill: C.mute }) : '') + k.T(nx, ny + 72, q.d, { size: 24, lh: 38, top: true, width: nw, anchor: 'start', fill: C.body });
    s = G(s, `descent-${i}`, i + 1, 'node', last ? 'hero' : 'context'); p += z;
  });
  return k.draw(w, h, s);
};

/** ③ 前后对照：同一对端点之间，绕行画成厚拱，直达画成一根通条。mode：'arch' 或 'direct'；ends:[{t,d}×2]；bg 为所在底色 */
K.detour = ({ w, h, mode, ends, segs = [], mid = [], bar, bg: under, th = 112, foot = 92 }) => {
  const [ink, hot, bg] = k.ground(under), base = h - foot, R = Math.min(w / 2, base) - 2, cx = w / 2, r = R - th / 2, G = k.grouper(); let s = '';
  if (mode === 'arch') {
    const n = segs.length, g = 1.1, a = 180 / n; k.count(segs, 2, 4, 'segs');
    segs.forEach((t, i) => { const a0 = 180 + i * a + (i ? g : 0), a1 = 180 + (i + 1) * a - (i < n - 1 ? g : 0); s += k.sector(cx, base, R - th, R, a0, a1, `fill="${ink}"`) + k.arcText(cx, base, r, (a0 + a1) / 2, t, { size: 30, cls: 'w7 ds', fill: k.bare || k.on(ink) === '#FFFFFF' ? k.C.bg : k.C.ink, span: a * .9, ls: 3 }); s = G(s, `detour-seg-${i}`, i + 1, 'mark', 'context'); });
    mid.forEach((t, i) => { s += k.T(cx, base - (mid.length - 1 - i) * 66 - (i === mid.length - 1 ? 18 : 30), t, { size: i === mid.length - 1 && mid.length > 1 ? 24 : 54, cls: i === mid.length - 1 && mid.length > 1 ? 'w4' : 'w7 ds', fill: ink }); }); s = G(s, 'detour-mid', n + 1, 'label', 'context');
  } else {
    const id = k.id('b'), y = base - th / 2, t = th * .62; const cut = Math.asin((th + 4) / r) * 180 / Math.PI; s += k.path(k.arcD(cx, base, r, 180 + cut, 360 - cut), `style="stroke:${ink};stroke-width:2.5"`, 'dash') + k.poly([[cx - R, y], [cx - R + t, base - th], [cx + R - t, base - th], [cx + R, y], [cx + R - t, base], [cx - R + t, base]], `id="${id}" fill="${hot}"`) + k.T(cx, y, bar, { size: 54, cls: 'w7 ds', fill: hot === ink ? bg : k.on(hot), inside: id });
    s += k.circle(cx, base - r, 26, `fill="${hot}"`); mid.forEach((q, i) => { s += k.T(cx, base - r + 76 + i * 48, q, { size: i ? 24 : 30, cls: i ? 'w4' : 'w7 ds', fill: ink }); }); s = G(s, 'detour-bar', 1, 'mark', 'hero');
  }
  ends.forEach((e, i) => { const x = i ? cx + R : cx - R, an = i ? 'end' : 'start'; s += k.T(x, base + 36, e.t, { size: 30, cls: 'w7', anchor: an, fill: ink, icon: e.icon }) + k.T(x, base + 74, e.d, { size: 24, anchor: an, fill: ink }); s = G(s, `detour-end-${i}`, 0, 'node', 'context'); });
  return k.draw(w, h, s);
};

/** ⑦ 诊断：一排大灯，灯内写最要紧的一个事实。state：bad 实心、warn 半满、ok 空心加勾；第一列可设 hot，整列铺底色。
    labels 为各行名称；cols:[{state,fact,id,t,cells:[..],hot}] */
K.lights = ({ w, h, labels, cols, left = 128, d = 196, words = { bad: '触红灯', warn: '验证中', ok: '已证实' } }) => {
  k.count(cols, 3, 6, 'cols'); const { C } = k, cw = (w - left) / cols.length, P = 28, top = 30, y1 = top + d + 34, y2 = y1 + 100, rh = (h - y2) / labels.length, G = k.grouper(); let s = '', out = '';
  labels.forEach((t, i) => { const y = y2 + i * rh; s += `<path d="M0 ${k.f(y)}H${w}" stroke="${C.ink}" stroke-width="${i ? 1 : 3}"/>` + k.T(0, y + 34, t, { size: 24, cls: 'w7', anchor: 'start' }); s = G(s, `lights-row-${i}`, 0, 'axis', 'support'); });
  cols.forEach((c, i) => {
    const x = left + i * cw, cx = x + P + d / 2, cy = top + d / 2, col = C.status[c.state], bg = c.hot ? C.status.bad : C.bg, ink = k.on(bg) === '#FFFFFF' ? '#FFFFFF' : C.ink;
    if (c.hot) { s += k.rect(x, 0, cw - 8, h, `fill="${bg}"`); labels.slice(1).forEach((_, j) => { s += `<path d="M${x + P} ${k.f(y2 + (j + 1) * rh)}H${x + cw - 8 - P}" stroke="#FFFFFF" stroke-width="1"/>`; }); s += `<path d="M${x + P} ${y2}H${x + cw - 8 - P}" stroke="#FFFFFF" stroke-width="3"/>`; }
    if (c.state === 'warn') s += k.circle(cx, cy, d / 2 - 3, `fill="${k.bare ? 'none' : C.paper}" stroke="${C.ink}" stroke-width="6"`) + `<path d="${k.arcD(cx, cy, d / 2 - 6, 0, 180)}Z" fill="${col}"/>`;
    else s += k.circle(cx, cy, d / 2, c.state === 'ok' ? `fill="none" stroke="${col}" stroke-width="8"` : `fill="${c.hot ? '#FFFFFF' : col}"`);
    const fy = c.state === 'warn' ? cy - d * .2 : cy; s += k.T(cx, fy, c.fact, { size: c.fs || (c.state === 'warn' ? 40 : 54), cls: 'w9', fill: c.hot ? C.status.bad : c.state === 'bad' ? '#FFFFFF' : C.ink });
    s += k.T(x + P, y1 + 12, `${c.id} ${words[c.state]}`, { size: 20, cls: 'w4 mono', anchor: 'start', fill: ink }) + k.T(x + P, y1 + 54, c.t, { size: 30, cls: 'w8', anchor: 'start', fill: ink, icon: c.icon });
    s = G(s, `lights-col-${i}`, i + 1, 'node', c.hot ? 'hero' : 'context'); c.cells.forEach((t, j) => { out += box(`<p data-para ${k.tag(`lights-cell-${i}-${j}`, i + 1, 'label', 'context')} style="font-size:20px;line-height:32px;color:${c.hot ? '#FFFFFF' : j ? C.body : C.ink};font-weight:${j ? 400 : 500}">${k.rich(t)}</p>`, cw - P * 2 + 6, 0, x + P, y2 + j * rh + 18); });
  });
  return `<div style="position:relative;width:${w}px;height:${h}px"><div style="position:absolute;inset:0">${k.draw(w, h, s)}</div>${out}</div>`;
};

/** ③ 定位：两条细轴切出四格，主角是唯一的大实心圆，其余为小点；hot 可用 mark:{w,h,svg} 放标识正本。x/y:[低端,高端]；points:[{x,y,t,d,hot,r,ghost,w}]，坐标 0–1 */
K.plane = ({ w, h, x, y, points, ink: over = k.C.ink, bg: under = k.C.bg }) => {
  const [ink, hot, bg] = k.ground(under, over), sol = hot === ink ? bg : k.on(hot), A = 40, X = (v) => v * w, Y = (v) => A + (1 - v) * (h - 2 * A), soft = k.mix(ink, bg, .14), G = k.grouper(); let s = `<path d="M0 ${k.f(Y(.5))}H${w}" stroke="${ink}" stroke-width="2"/><path d="M${w / 2} ${A}V${h - A}" stroke="${ink}" stroke-width="2"/>`;
  s += k.T(w / 2, 14, y[1], { size: 24, cls: 'w7', fill: ink }) + k.T(w / 2, h - 14, y[0], { size: 24, fill: soft }) + k.T(0, Y(.5) + 26, x[0], { size: 24, anchor: 'start', fill: soft }) + k.T(w, Y(.5) + 26, x[1], { size: 24, cls: 'w7', anchor: 'end', fill: ink }); s = G(s, 'plane-axis', 0, 'axis', 'support');
  points.forEach((p, i) => {
    const cx = X(p.x), cy = Y(p.y), a = k.id('p'), r = p.r || 9;
    if (p.hot) { s += k.circle(cx, cy, r, `id="${a}" fill="${hot}"`) + (p.mark ? `<g data-mark transform="translate(${k.f(cx - r * .74)} ${k.f(cy - r * .2 - r * .74 * p.mark.h / p.mark.w)}) scale(${k.f(r * 1.48 / p.mark.w * 1000) / 1000})" style="color:${sol}">${p.mark.svg}</g>` : k.T(cx, cy - (p.d ? 22 : 0), p.t, { size: r * .56, cls: 'w9', fill: sol, inside: a })) + (p.d ? k.T(cx, cy + r * .36, p.d, { size: 24, lh: 32, cls: 'w5', fill: sol, inside: a }) : ''); s = G(s, `plane-point-${i}`, points.length + 1, 'node', 'hero', { origin: [cx, cy] }); return; }
    s += k.circle(cx, cy, r, p.ghost ? `fill="none" stroke="${ink}" stroke-width="2.5"` : `fill="${ink}"`) + k.T(cx + r + 14, cy, p.t, { size: 30, cls: 'w7', anchor: 'start', fill: ink, icon: p.icon }) + (p.d ? k.T(cx + r + 14, cy + 38, p.d, { size: 24, lh: 32, top: true, width: p.w || 300, anchor: 'start', fill: soft }) : ''); s = G(s, `plane-point-${i}`, i + 1, 'node', 'context', { origin: [cx, cy] });
  });
  return k.draw(w, h, s);
};

/** ⑤ 成熟度台阶：底层最宽最实，往上变浅，虚框为待验证。tiers 自下而上 [{t,d,state,tag}]，state：solid / half / open */
K.tiers = ({ w, h, tiers, step = 72, gap = 8 }) => {
  const n = tiers.length, th = (h - gap * (n - 1)) / n, { C } = k, G = k.grouper(), top = tiers.findLastIndex((t) => t.state === 'solid'); let s = '';
  tiers.forEach((t, i) => {
    const y = h - (i + 1) * th - i * gap, x = i * step, ww = w - x, open = t.state === 'open', fill = t.state === 'solid' ? C.accent : t.state === 'half' ? C.t3 : C.bg, ink = open ? C.ink : k.on(fill), a = k.id('t');
    s += k.rect(x + (open ? 1.5 : 0), y + (open ? 1.5 : 0), ww - (open ? 3 : 0), th - (open ? 3 : 0), `id="${a}" fill="${fill}" ${open ? `data-cut stroke="${C.ink}" stroke-width="3" stroke-dasharray="9 8"` : ''}`) + k.T(x + 28, y + th / 2 - 18, t.t, { size: 30, cls: 'w8', anchor: 'start', fill: ink, inside: a, icon: t.icon }) + k.T(x + 28, y + th / 2 + 22, t.d, { size: 24, anchor: 'start', fill: ink, inside: a }) + k.T(w - 28, y + th / 2, t.tag, { size: 24, cls: 'w8', anchor: 'end', fill: ink, inside: a }); s = G(s, `tiers-${i}`, i + 1, 'panel', i === top ? 'hero' : 'context');
  });
  return k.draw(w, h, s);
};

const lib = {};
for (const n in K) lib[n] = function (...a) { k = this; return K[n](...a); };
Card.lib(lib);
})();
