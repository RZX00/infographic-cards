/* infographic-cards 网格与构图。k.grid 给出 12 栏网格；k.layout 把主图区分成面板：stack 上下、split 主辅或对半、sidebar 边栏、facet 同尺小多图；
   k.splitCompare 是机制级的双栏对照；k.kpis 和 k.notes 是面板里常用的指标带和编号说明。随内核注入，HTML 中写不写都可以。
   每个面板画在自己的作用域里：分组名带面板前缀，步骤接着上一个面板往后排；支撑面板整体换成中性配色，不会出现第二个主角。 */
(() => {
'use strict';
const X = {}; let k;
const need = (c, m) => { if (!c) throw new Error(m); }, snap4 = (v) => Math.round(v / 4) * 4, sum = (l) => l.reduce((a, b) => a + b, 0), RHYTHM = [8, 16, 24, 40, 64, 104];

/* ================= 网格 ================= */
/** 栏宽由宽度、边距和栏距算出。1080 宽的版心为 960：12 × 58 + 11 × 24；1920 宽的版心为 1776：12 × 126 + 11 × 24，都是整数。
    算不成整数时，栏的左缘取到 4px，最后一栏的右缘仍等于版心右缘。span(起始栏, 栏数) 返回 {x, w, cx, x2}；rhythm(0–5) 为 8、16、24、40、64、104 */
X.grid = (o = {}) => {
  k.ask(); const w = o.w ?? k.w, h = o.h ?? k.h, cols = o.cols ?? 12, gutter = o.gutter ?? 24, margin = o.margin ?? 0, colW = (w - 2 * margin - (cols - 1) * gutter) / cols; need([4, 6, 8, 12].includes(cols), `cols 须为 4、6、8 或 12，当前 ${cols}`); need(colW > 0, `${Math.round(w)}px 宽放不下 ${cols} 栏`);
  const whole = Math.abs(colW - Math.round(colW)) < 1e-6, x = (i) => (i >= cols ? w - margin + gutter : whole ? margin + i * (colW + gutter) : snap4(margin + i * (colW + gutter)));
  const span = (a, n) => { need(a >= 0 && n > 0 && a + n <= cols, `span(${a}, ${n}) 超出 ${cols} 栏`); const l = x(a), r = a + n === cols ? w - margin : x(a + n) - gutter; return { x: l, w: r - l, cx: (l + r) / 2, x2: r }; };
  return { w, h, cols, colW, gutter, margin, baseline: o.baseline ?? 8, x, cx: (i) => span(i, 1).cx, span, snap4, rhythm: (i) => RHYTHM[i] };
};

/* ================= 面板 ================= */
const last = (html) => Math.max(0, ...[...html.matchAll(/data-step="(\d+)"/g)].map((m) => +m[1]));
/** 把各面板按次序画出来。areas 为 [{x, y, w, h}]，slots 为 [{id, role, allowHero, title, render(box, k)}] 或直接写函数；frame 为分隔线 */
const place = (areas, slots, frame, w, h) => {
  const g = X.grid({ w, h }), K = k; let base = 1, out = '';
  slots.forEach((q, i) => {
    const s = typeof q === 'function' ? { render: q } : q, b = areas[i], role = s.role || (slots.length > 1 && i !== slots.lead ? 'support' : 'lead'), hero = s.allowHero ?? (role === 'lead' || (role === 'peer' && i === slots.length - 1)), id = s.id || `panel-${role}-${i + 1}`, th = s.title ? 48 : 0;
    const inner = b.h - th > 0 ? K.scoped({ pre: `${id}-`, step: base, hero }, () => { const kk = K.sub(b.w, b.h - th), box = { w: b.w, h: b.h - th, x: b.x, y: b.y + th, id, role, allowHero: hero, stepBase: base, grid: kk.grid() }; return (s.render ? s.render(box, kk) : s.html) ?? ''; }) : '';
    out += `<div data-panel="${role}" data-hero="${hero ? 1 : 0}" data-snap="" ${s.title ? 'data-headed' : ''} ${K.tag(id, base, 'panel', hero && role !== 'support' ? 'hero' : role === 'support' ? 'support' : 'context')} style="position:absolute;left:${K.f(b.x)}px;top:${K.f(b.y)}px;width:${K.f(b.w)}px;height:${K.f(b.h)}px">${s.title ? `<h3 class="pt3">${K.rich(s.title)}</h3><div style="position:absolute;left:0;top:${th}px;width:${K.f(b.w)}px;height:${K.f(b.h - th)}px">${inner}</div>` : inner}</div>`;
    base = Math.max(base, last(inner)) + 1;
  });
  return `<div data-grid="0 ${K.f(g.colW)} ${g.gutter} ${g.cols}" style="position:relative;width:${K.f(w)}px;height:${K.f(h)}px">${frame ? `<div style="position:absolute;inset:0">${K.draw(w, h, frame)}</div>` : ''}${out}</div>`;
};
const hair = (d) => k.hook('layout-frame', 0, 'axis', 'support', `<path d="${d}" fill="none" stroke="${k.C.n[2]}" stroke-width="${k.W.line}"/>`);
const L = {};
/** 上下分区。tracks 每项写 '120px'、'22%'、'1fr' 或数字；gap 取自节拍；divider 在间隙中画一条细线。最高的一块默认为主面板 */
L.stack = ({ w = k.w, h = k.h, tracks, gap = 32, divider, slots }) => {
  need(slots?.length, 'layout.stack 须写 slots'); const T = tracks || slots.map(() => '1fr'); need(T.length === slots.length, `tracks 应为 ${slots.length} 项，与 slots 一致`); const free = h - gap * (T.length - 1), px = T.map((t) => (typeof t === 'number' ? t : /px$/.test(t) ? parseFloat(t) : /%$/.test(t) ? free * parseFloat(t) / 100 : null)), fr = T.map((t, i) => (px[i] === null ? parseFloat(t) || 1 : 0)), left = free - sum(px.map((v) => v || 0)); need(left >= 0 && (sum(fr) || Math.abs(left) < 5), 'tracks 与可用高度不符：至少留一项 1fr');
  let y = 0; const at = T.map((_, i) => { const hh = i === T.length - 1 ? h - y : snap4(px[i] ?? left * fr[i] / sum(fr)), b = { x: 0, y, w, h: hh }; y += hh + gap; return b; }), big = at.reduce((a, b, i) => (b.h > at[a].h ? i : a), 0); slots = Object.assign([...slots], { lead: big });
  return place(at, slots, divider ? hair(at.slice(1).map((b) => `M0 ${k.f(b.y - gap / 2)}H${k.f(w)}`).join('')) : '', w, h);
};
/** 左右或上下两栏。cols 按栏数分（如 [7, 5]），ratio 按比例分（默认 [.62, .38]）；divider 为 'line' 时在间隙中画细线；
    bridge {label, metric} 用于对半对照：中缝画转换箭头，中缝随文字加宽 */
L.split = ({ w = k.w, h = k.h, dir = 'h', ratio = [.62, .38], cols, gap, divider = 'none', bridge, slots }) => {
  need(slots?.length === 2, 'layout.split 须有 2 个 slots'); need(['h', 'v'].includes(dir), "dir 须为 'h' 或 'v'"); const flat = dir === 'h', all = flat ? w : h; if (bridge) gap = Math.max(gap ?? 48, flat ? lane(bridge) : 120); gap ??= 40;
  let a; if (cols && flat) { const g = X.grid({ w, h }); need(sum(cols) === g.cols, `cols 之和须为 ${g.cols}`); a = snap4(g.span(0, cols[0]).x2 - (gap - g.gutter) / 2); } else a = snap4((all - gap) * ratio[0] / sum(ratio)); const at = flat ? [{ x: 0, y: 0, w: a, h }, { x: a + gap, y: 0, w: w - a - gap, h }] : [{ x: 0, y: 0, w, h: a }, { x: 0, y: a + gap, w, h: h - a - gap }];
  const even = bridge || Math.abs(ratio[0] - ratio[1]) < .02 && !cols; slots = Object.assign(slots.map((s) => { const q = typeof s === 'function' ? { render: s } : s; return even ? { role: 'peer', ...q } : q; }), { lead: a >= all / 2 ? 0 : 1 });
  const m = a + gap / 2, line = divider === 'line' || divider === true ? hair(flat ? `M${k.f(m)} 16V${k.f(h - 16)}` : `M16 ${k.f(m)}H${k.f(w - 16)}`) : ''; return place(at, slots, bridge ? leap(flat ? { x: a, w: gap, y0: 0, y1: h, ...bridge } : { x: 0, w, y0: a, y1: a + gap, flat: 1, ...bridge }) : line, w, h);
};
/** 边栏。cols 默认 [4, 8]；side 为 'right' 时边栏在右，cols 写 [8, 4]。边栏放摘要、注释或指标，主图放 8 栏一侧 */
L.sidebar = ({ side = 'left', cols = side === 'left' ? [4, 8] : [8, 4], gap = 56, slots, ...o }) => { const s = slots?.map((q) => (typeof q === 'function' ? { render: q } : q)); need(s?.length === 2, 'layout.sidebar 须有 2 个 slots'); const m = side === 'left' ? 1 : 0; return L.split({ ...o, cols, gap, slots: s.map((q, i) => ({ role: i === m ? 'lead' : 'support', ...q })) }); };
/** 旁注式外壳用：左侧主图，右侧编号说明 */
L.notes = ({ notes, draw, cols = [8, 4], ...o }) => L.sidebar({ side: 'right', cols, gap: 56, divider: 'line', ...o, slots: [{ id: 'figure', role: 'lead', render: draw }, { id: 'notes', role: 'support', render: (_, q) => q.notes({ items: notes }) }] });
L.facet = (o) => k.facet({ w: k.w, h: k.h, ...o });

/* ================= 面板里的常用件 ================= */
/** 读数拆成 [前缀, 数字, 后缀, 数值]，整数才让动效跳数 */
const figure = (v) => { const m = String(v).match(/^([^\d−-]*)([−-]?[\d,]+(?:\.\d+)?)(.*)$/); return m ? [m[1], m[2].replace('-', '−'), m[3], parseFloat(m[2].replace('−', '-').replace(/,/g, ''))] : ['', String(v), '', NaN]; };
/** 大读数：数字单独成组，单位和前缀另写，跳数时单位不会丢 */
const reading = (x, y, v, o) => { const [p, n, u, val] = figure(v), T = (at, t, q = {}) => (t.trim() ? k.T(at, y, t.trim(), { anchor: 'start', ...o, ...q }) : ''), wt = +((o.cls || '').match(/w(\d)/)?.[1] || 4) * 100, w1 = p.trim() ? k.measure(p.trim(), o.size, wt) + 4 : 0, w2 = k.measure(n, o.size, wt), word = /^[A-Za-z\u4e00-\u9fff]/.test(u.trim()), us = word ? Math.max(20, Math.round(o.size * .5)) : o.size, uc = word ? 'w5' : o.cls, uw = word ? 500 : wt; return { svg: T(x, p) + k.hook(`${o.name}-value`, o.step ?? 1, Number.isInteger(val) ? 'counter' : 'label', o.tier || 'context', T(x + w1, n), { v: Number.isFinite(val) ? val : undefined }) + (u.trim() ? k.T(x + w1 + w2 + (word ? 8 : 2), y + (o.size - us) * .3, u.trim(), { anchor: 'start', ...o, size: us, cls: uc }) : ''), w: w1 + w2 + (u.trim() ? k.measure(u.trim(), us, uw) + 8 : 0) }; };
/** 指标带。items [{t, v, d, trend:[…], hot}] 2–4 项，也认 label、val、delta；左侧一道竖线，不画框；trend 画成没有坐标轴的小折线，纵向各自取值，只看走向 */
X.kpis = ({ w = k.w, h = k.h, items }) => {
  k.count(items, 2, 4, 'items'); const { C } = k, n = items.length, gap = 40, cw = (w - gap * (n - 1)) / n; let s = '';
  const big = Math.min(...items.map((q) => k.fit(String(q.v ?? q.val), Math.min(72, h * .5), cw * .5, 800))); // 几个读数用同一字号，大小不表示轻重
  items.map((q) => ({ t: q.t ?? q.label, v: q.v ?? q.val, ...q, d: String(q.d ?? q.delta ?? '').replace(/^-(?=\d)/, '−') })).forEach((q, i) => {
    const x = snap4(i * (cw + gap)), hot = q.hot && !k.calm, tier = hot ? 'hero' : 'support', r = reading(x + 24, h * .58, q.v, { size: big, cls: 'w8', fill: hot ? C.text : C.ink, name: `kpi-${i}`, step: hot ? 2 : 1, tier }); let b = k.rect(x, 4, 3, h - 8, `fill="${hot ? C.accent : C.n[3]}"`) + k.T(x + 24, 18, q.t, { size: 20, anchor: 'start', fill: C.body }) + r.svg + (q.d ? k.T(x + 24 + r.w + 14, h * .58 + big * .14, q.d, { size: 24, cls: 'w5', anchor: 'start', fill: C.body }) : '');
    if (q.trend?.length > 1) { const x0 = x + cw * .64, x1 = x + cw - 10, lo = Math.min(...q.trend), hi = Math.max(...q.trend), y = (v) => h * .58 + 24 - (hi > lo ? (v - lo) / (hi - lo) : .5) * 48, p = q.trend.map((v, j) => [x0 + (x1 - x0) * j / (q.trend.length - 1), y(v)]); need(x0 > x + 24 + r.w + (q.d ? k.measure(q.d, 24, 500) + 30 : 16), `「${q.t}」的读数太长，和小折线相碰：缩短读数或去掉 trend`); b += k.hook(`kpi-${i}-trend`, hot ? 2 : 1, 'series', tier, `<path data-line d="M${p.map((c) => c.map(k.f).join(' ')).join('L')}" fill="none" stroke="${hot ? C.accent : C.n[4]}" stroke-width="${k.W.mid}" stroke-linejoin="round"/>`) + k.circle(...p.at(-1), 4.5, `fill="${hot ? C.accent : C.n[4]}"`); }
    s += k.hook(`kpi-${i}`, hot ? 2 : 1, 'mark', tier, b, { attr: `data-snap="${x}"` });
  });
  return k.draw(w, h, s);
};
/** 编号说明。items 为文字或 {n, t, d}；几条说明均分整栏高度，每条上方一道细线。title 写在最上方 */
X.notes = ({ w = k.w, h = k.h, title, items }) => {
  k.count(items, 1, 6, 'items'); const each = (h - (title ? 48 : 0)) / items.length - 18, tall = (q) => { const o = typeof q === 'string' ? { d: q } : q; return o.t ? k.wrap(o.t, w - 44, 28, 700).length * 40 + (o.d ? k.wrap(o.d, w - 44, 24, 400).length * 38 + 8 : 0) : k.wrap(o.d || '', w - 44, 28, 400).length * 44; }, large = Math.max(...items.map(tall)) < each * .8; // 栏高有余时字大一档
  return `<div class="nts${large ? ' lg' : ''}" style="width:${k.f(w)}px;height:${k.f(h)}px">${title ? `<h3 class="pt3">${k.rich(title)}</h3>` : ''}${items.map((q, i) => { const o = typeof q === 'string' ? { d: q } : q; return `<div ${k.tag(`note-${i + 1}`, i + 1, 'annot', 'support')}><b>${k.esc(o.n ?? i + 1)}</b><div>${o.t ? `<h4>${k.rich(o.t)}</h4>` : ''}<p>${k.rich(o.d || '')}</p></div></div>`; }).join('')}</div>`; };

/* ================= 双栏对照 ================= */
/** 中缝的宽度：放得下跃迁标签，至少 64px */
const lane = (b) => snap4(Math.max(64, b.label ? k.measure(b.label, 24, 800) + 36 : 0, b.metric ? k.measure(b.metric, 20, 500) + 32 : 0) + 2);
/** 中缝：细线、转换箭头和跃迁标签。at 为箭头的高度；flat 为上下布局 */
const leap = ({ x, w, y0, y1, at, label, metric, flat, step = 2 }) => {
  const { C } = k, c = C.accent, cx = x + w / 2, cy = at ?? (y0 + y1) / 2, up = label ? 58 : 34, dn = metric ? 54 : 34, line = (a, b) => (b - a > 12 ? `<path d="M${k.f(cx)} ${k.f(a)}V${k.f(b)}" fill="none" stroke="${C.n[2]}" stroke-width="${k.W.line}"/>` : '');
  if (flat) { const lw = label ? k.measure(label, 24, 800) : 0; return k.hook('cmp-bridge', step, 'annot', 'hero', k.arrow(cx, y0 + 14, cx, y1 - 14, { color: c, width: k.W.hero, cls: '' }) + (label ? k.T(cx - 28, cy, label, { size: 24, cls: 'w8', anchor: 'end', fill: C.ink }) : '') + (metric ? k.T(cx + 28, cy, metric, { size: 24, cls: 'w5', anchor: 'start', fill: C.body }) : ''), { z: 3, attr: `data-w="${k.f(lw)}"` }); }
  const len = Math.min(92, w - 20); return k.hook('cmp-spine', 0, 'axis', 'support', line(y0, cy - up) + line(cy + dn, y1)) + k.hook('cmp-bridge', step, 'annot', 'hero', k.arrow(cx - len / 2, cy, cx + len / 2, cy, { color: c, width: k.W.hero }) + (label ? k.T(cx, cy - 34, label, { size: 24, cls: 'w8', fill: C.ink }) : '') + (metric ? k.T(cx, cy + 34, metric, { size: 20, cls: 'w5', fill: C.body }) : ''), { z: 3 });
};
const RING = '①②③④⑤⑥⑦⑧⑨', digit = (n) => (RING.includes(n) ? String(RING.indexOf(n) + 1) : String(n)), STATE = ['normal', 'bottleneck', 'removed', 'hero', 'added'], FLOW = ['down', 'up', 'fan', 'cycle', 'none'];
/** 量出一栏里每一项的行数和高度。roomy 为真时字大一档，用在项数少的一侧 */
const fitSide = (s, w, roomy) => {
  k.count(s?.items, 2, 8, '每侧的 items'); const flow = s.flow || 'down'; need(FLOW.includes(flow), `flow 须为 ${FLOW.join('、')}`); s.items.forEach((q) => need(STATE.includes(q.state || 'normal'), `「${q.t}」的 state 须为 ${STATE.join('、')}`));
  const spine = flow !== 'none' || s.items.some((q) => q.n), pad = flow === 'cycle' ? 40 : 20, bx = pad + 20, tx = spine ? bx + 38 : pad, a = roomy ? 30 : 24, b = roomy ? 24 : 20;
  return { ...s, flow, spine, pad, bx, a, b, items: s.items.map((q, i) => { const hot = q.state === 'hero', x = tx + (flow === 'fan' && i ? 48 : 0), tw = w - x - 20, tl = k.wrap(q.t, tw, a, hot ? 900 : 700), dl = q.d ? k.wrap(q.d, tw, b, 400) : [], th = tl.length * a * 1.36, dh = dl.length * b * 1.5; return { ...q, i, x, tl, dl, th, dh, h: th + dh + (dl.length ? 4 : 0) }; }) };
};
/** 画一栏。S 为 fitSide 的结果，tops 为各项的上沿，foot 为结论行的上沿 */
const paintSide = (S, { x, y, w, h, after, tops, foot, name, step }) => {
  const { C } = k, hotOK = after && !k.calm, soft = after ? C.ink : C.body, rule = k.rect(x, y, w, after ? 4 : 2, `fill="${hotOK ? C.accent : C.n[4]}"`), tag = k.T(x, y + 36, S.tag || '', { size: 24, cls: 'w7', anchor: 'start', fill: soft }), V = S.verdict ? k.wrap(S.verdict, w, 30, after ? 800 : 500) : []; let body = '', edges = '';
  const at = S.items.map((q, i) => ({ q, y: y + tops[i], cx: x + S.bx + (S.flow === 'fan' && i ? 48 : 0), cy: y + tops[i] + S.a * .68, box: q.state === 'hero' || q.state === 'bottleneck' }));
  at.forEach(({ q, y: t, cx, cy, box }, i) => {
    const hot = q.state === 'hero' && hotOK, gone = q.state === 'removed', id = k.id('h'), ink = hot ? k.on(C.accent) : gone ? C.mute : soft, sub = hot ? k.on(C.accent) : gone ? C.mute : C.body, x0 = x, tx = x + q.x; let s = '';
    if (hot) { const [lo, hi] = k.hero(C.accent), [f, d] = k.ramp([[0, lo], [.5, 1], [1, hi]], { x1: 0, y1: 0, x2: 1, y2: 1 }); s += d + k.under((a) => k.rect(x0, t - 18, w, q.h + 36, a)) + k.rect(x0, t - 18, w, q.h + 36, `id="${id}" data-mark fill="${f}"`); } else if (box) s += k.rect(x0 + 1, t - 14, w - 2, q.h + 28, `data-mark fill="none" stroke="${C.ink}" stroke-width="${k.W.mid}" stroke-dasharray="8 7"`);
    if (S.spine) { const dark = q.state === 'bottleneck', r = q.n ? 20 : 8, on = hot ? k.on(C.accent) : dark ? C.ink : null, plus = q.state === 'added' && hotOK; s += k.circle(cx, cy, r, on ? `fill="${on}"` : `data-cut fill="${C.bg}" stroke="${plus ? C.accent : gone ? C.n[2] : C.n[4]}" stroke-width="${plus ? k.W.hero : k.W.mid}"`) + (q.n ? k.T(cx, cy, digit(q.n), { size: 20, cls: 'w7', fill: hot ? C.accent : dark ? k.on(C.ink) : gone ? C.mute : C.ink }) : ''); }
    s += k.T(tx, cy, q.tl, { size: S.a, lh: S.a * 1.36, top: true, cls: hot ? 'w9' : 'w7', anchor: 'start', fill: ink, inside: hot && id }) + (q.dl.length ? k.T(tx, t + q.th + 4 + S.b * .75, q.dl, { size: S.b, lh: S.b * 1.5, top: true, cls: 'w4', anchor: 'start', fill: sub, inside: hot && id }) : '');
    if (gone) s += `<path d="${q.tl.map((l, j) => `M${k.f(tx - 4)} ${k.f(cy + j * S.a * 1.36)}h${k.f(k.measure(l, S.a, 700) + 8)}`).join('')}" fill="none" stroke="${C.mute}" stroke-width="${k.W.mid}"/>`; // 划掉的步骤：删除线是内容，不登记为连线
    body += k.hook(`${name}-${i}`, hot ? step + 1 : step, 'node', hot ? 'hero' : 'context', s);
  });
  const col = hotOK ? C.accent : C.n[4], o = { color: col, width: k.W.mid }, bot = ({ q, y: t, cy, box }) => (box ? t + q.h + (q.state === 'hero' ? 18 : 14) + 5 : cy + (q.n ? 26 : 14)), top = ({ y: t, q, cy, box }) => (box ? t - (q.state === 'hero' ? 18 : 14) - 5 : cy - (q.n ? 26 : 14)), edge = (s, i) => { edges += k.hook(`${name}-e${i}`, step, 'edge', 'support', s); };
  if (S.flow === 'fan') at.slice(1).forEach((q, i) => edge(k.elbow([[at[0].cx, bot(at[0])], [at[0].cx, q.cy], [q.cx - (q.q.n ? 25 : 13), q.cy]], { ...o, r: 10 }), i));
  else if (S.flow !== 'none') at.slice(1).forEach((q, i) => { const p = at[i], [a, b] = [bot(p), top(q)]; if (b - a < 14) return; edge(S.flow === 'up' ? k.arrow(p.cx, b, p.cx, a, o) : k.arrow(p.cx, a, p.cx, b, o), i); });
  if (S.flow === 'cycle') { const a = at[0], z = at.at(-1), l = x + 6; edge(k.elbow([[z.cx - 26, z.cy], [l, z.cy], [l, a.cy], [a.cx - 26, a.cy]], { ...o, cls: 'dash', r: 12 }), at.length); }
  const end = V.length ? `<path d="M${k.f(x)} ${k.f(y + foot)}H${k.f(x + w)}" fill="none" stroke="${C.n[2]}" stroke-width="${k.W.line}"/>` + k.T(x, y + foot + 34, V, { size: 30, lh: 40, top: true, cls: after ? 'w8' : 'w5', anchor: 'start', fill: hotOK ? C.text : C.body }) : '';
  return k.hook(`${name}-panel`, step, 'panel', after ? 'hero' : 'context', rule + tag + edges + body + end, { attr: `data-snap="${k.f(x)} ${k.f(x + w)}"` });
};
const HEAD = 76, clearOf = (q, side) => (q.state === 'hero' ? 18 : q.state === 'bottleneck' ? 14 : 0) * side;
/** 各项的上沿：首尾对齐，余下的高度均分在间隙里 */
const spread = (hs, y0, y1, edge = 0) => { const n = hs.length, free = y1 - y0 - sum(hs), g = n > 1 ? free / (n - 1) : 0; let y = y0; return { gap: g, tops: hs.map((v) => { const t = y; y += v + g; return t; }) }; };
/** 单独画一栏机制，供 layout.split 的对半对照使用；after 为真时是新机制一侧 */
X.mechanism = ({ w = k.w, h = k.h, after = !k.calm, ...s }) => { const name = after ? 'after' : 'before', roomy = s.items?.length <= 3, S = fitSide(s, w, roomy), foot = s.verdict ? h - 14 - k.wrap(s.verdict, w, 30, after ? 800 : 500).length * 40 : h, hs = S.items.map((q) => q.h), r = spread(hs, HEAD + clearOf(S.items[0], 1), foot - 24 - clearOf(S.items.at(-1), 1)); need(r.gap >= 22, `「${s.tag}」一栏放不下：减少步骤或缩短说明`); return k.draw(w, h, paintSide(S, { x: 0, y: 0, w, h, after, tops: r.tops, foot, name, step: 1 }), `data-wave="mechanism" data-chart="mechanism" data-hot="${after && !k.calm ? 1 : 0}"`); };

/** 机制级双栏对照：两套内部结构不同的流程或架构并排，中缝标出跃迁。before、after 为 {tag, verdict, flow, items:[{n, t, d, state}]}，每侧 2–8 项，两侧项数可以不同；
    flow：down 向下、up 向上、fan 一对多、cycle 循环、none 不连线；state：bottleneck 卡点（虚线框）、removed 被去掉的步骤（划掉）、hero 新机制的核心（唯一实块）、added 新增；
    align：paired 两侧同行等高，free 各排各的，首尾对齐，疏密本身就在说明变化；bridge {label, metric, pairs:[[左序号, 右序号]]} */
X.splitCompare = (spec) => { const scene = compute(spec), svg = paint(scene); return spec._returnScene ? { scene, svg } : svg; };
const compute = ({ w = k.w, h = k.h, dir = 'auto', before, after, bridge = {}, align }) => {
  k.ask(); need(before?.items && after?.items, 'splitCompare 须写 before.items 和 after.items'); const nb = before.items.length, na = after.items.length; need(!before.items.some((q) => q.state === 'hero'), '旧机制一侧不放主角：hero 只写在 after 里'); need(after.items.filter((q) => q.state === 'hero').length <= 1, 'after 中至多一个 hero'); align ??= nb === na ? 'paired' : 'free'; need(['paired', 'free'].includes(align), "align 须为 'paired' 或 'free'"); need(align === 'free' || nb === na, `paired 要求两侧项数相同，当前 ${nb} 与 ${na}；改用 align: 'free'`);
  if (dir === 'auto') dir = w / h < .85 && Math.max(nb, na) <= 4 ? 'v' : 'h'; if (dir === 'v') return lanes({ w, h, before, after, bridge });
  const ch = lane(bridge), cw = snap4((w - ch) / 2), x2 = w - cw, foot = h - 14 - Math.max(0, ...[[before, 500], [after, 800]].map(([s, b]) => (s.verdict ? k.wrap(s.verdict, cw, 30, b).length : 0))) * 40, y1 = foot - 24;
  const solve = (big) => { const B = fitSide(before, cw, big && (align === 'paired' || nb <= 3)), A = fitSide(after, cw, big && (align === 'paired' || na <= 3)); if (align === 'free') { const one = (S) => spread(S.items.map((q) => q.h), HEAD + 18, y1 - Math.max(clearOf(S.items.at(-1), 1), 0)); const b = one(B), a = one(A); return { B, A, tb: b.tops, ta: a.tops, gap: Math.min(b.gap, a.gap) }; } const r = spread(B.items.map((q, i) => Math.max(q.h, A.items[i].h)), HEAD + 18, y1 - 14); return { B, A, tb: r.tops, ta: r.tops, gap: r.gap, row: 1 }; };
  let r = solve(Math.min(nb, na) <= 3); if (r.gap < 30) r = solve(false); need(r.gap >= (r.B.flow === 'none' && r.A.flow === 'none' ? 12 : 22), `双栏放不下（间隙只剩 ${Math.round(r.gap)}px）：减少项数、缩短说明，或加大画幅`);
  // 对应线从左栏某项右侧连到右栏某项左侧；箭头和标签放在离对应线最远的高度
  const mid = (S, t, i) => t[i] + S.items[i].h / 2, pairs = (bridge.pairs || []).map(([i, j]) => { need(i >= 0 && i < nb && j >= 0 && j < na, `pairs 的 [${i}, ${j}] 超出项数`); return [mid(r.B, r.tb, i), mid(r.A, r.ta, j)]; }), spots = [.5, .42, .58, .34, .66, .26, .74, .2, .8].map((u) => HEAD + (foot - HEAD) * u), at = pairs.length ? spots.map((y, i) => [Math.min(...pairs.map(([a, b]) => (y >= Math.min(a, b) && y <= Math.max(a, b) ? 0 : Math.min(Math.abs(a - y), Math.abs(b - y))))) - i * 6, y]).sort((p, q) => q[0] - p[0])[0][1] : spots[0];
  return { kind: 'splitCompare', dir, w, h, cw, ch, x2, foot, at, pairs, bridge, hooks: true, ...r };
};
const paint = (q) => {
  const { C } = k; if (q.dir === 'v') return q.svg; const arcs = q.pairs.map(([a, b], i) => k.hook(`cmp-pair-${i}`, 2, 'edge', 'support', `<path data-line d="M${k.f(q.cw + 6)} ${k.f(a)}C${k.f(q.cw + q.ch * .5)} ${k.f(a)} ${k.f(q.cw + q.ch * .5)} ${k.f(b)} ${k.f(q.x2 - 6)} ${k.f(b)}" fill="none" stroke="${C.n[3]}" stroke-width="${k.W.line}" stroke-dasharray="3 6"/>`)).join('');
  const s = leap({ x: q.cw, w: q.ch, y0: 0, y1: q.h, at: q.at, ...q.bridge }) + arcs + paintSide(q.B, { x: 0, y: 0, w: q.cw, h: q.h, after: false, tops: q.tb, foot: q.foot, name: 'cmp-before', step: 1 }) + paintSide(q.A, { x: q.x2, y: 0, w: q.cw, h: q.h, after: true, tops: q.ta, foot: q.foot, name: 'cmp-after', step: 3 });
  return k.draw(q.w, q.h, s, `data-wave="splitCompare" data-chart="splitCompare" data-dir="h" data-hot="${k.calm ? 0 : 1}" data-grid="0 ${k.f((q.w - 264) / 12)} 24 12"`);
};
/** 上下两条泳道：每侧的步骤横排，用于竖版且项数少的对照 */
const lanes = ({ w, h, before, after, bridge }) => {
  const { C } = k, ch = 112, H = (h - ch) / 2; const one = (s, y, isAfter, name, step) => {
    k.count(s.items, 2, 5, '上下布局每侧的 items'); const n = s.items.length, gap = 32, cw = (w - gap * (n - 1)) / n, hotOK = isAfter && !k.calm, soft = isAfter ? C.ink : C.body; let out = k.rect(0, y, w, isAfter ? 4 : 2, `fill="${hotOK ? C.accent : C.n[4]}"`) + k.T(0, y + 36, s.tag || '', { size: 24, cls: 'w7', anchor: 'start', fill: soft }), edges = '', body = ''; const cy = y + 112, up = s.flow === 'up';
    s.items.forEach((q, i) => {
      const x = snap4(i * (cw + gap)), hot = q.state === 'hero' && hotOK, gone = q.state === 'removed', pad = hot || q.state === 'bottleneck' ? 16 : 0, tl = k.wrap(q.t, cw - pad * 2, 24, 800), dl = q.d ? k.wrap(q.d, cw - pad * 2, 20, 400) : [], bh = 64 + tl.length * 33 + dl.length * 30, id = k.id('h'), ink = hot ? k.on(C.accent) : gone ? C.mute : soft; need(bh + 112 < H - (s.verdict ? 50 : 0), `「${q.t}」一栏太长：缩短说明，或改用 dir: 'h'`); let b = '';
      if (hot) b += k.rect(x, cy - 36, cw, bh + 28, `id="${id}" data-mark fill="${C.accent}"`); else if (pad) b += k.rect(x + 1, cy - 36, cw - 2, bh + 28, `data-mark fill="none" stroke="${C.ink}" stroke-width="${k.W.mid}" stroke-dasharray="8 7"`);
      b += k.circle(x + pad + 20, cy, 20, hot ? `fill="${k.on(C.accent)}"` : `data-cut fill="${C.bg}" stroke="${C.n[4]}" stroke-width="${k.W.mid}"`) + k.T(x + pad + 20, cy, digit(q.n ?? i + 1), { size: 20, cls: 'w7', fill: hot ? C.accent : gone ? C.mute : C.ink }) + k.T(x + pad, cy + 52, tl, { size: 24, lh: 33, top: true, cls: hot ? 'w9' : 'w7', anchor: 'start', fill: ink, inside: hot && id }) + (dl.length ? k.T(x + pad, cy + 52 + tl.length * 33, dl, { size: 20, lh: 30, top: true, anchor: 'start', fill: hot ? ink : gone ? C.mute : C.body, inside: hot && id }) : '');
      if (gone) b += `<path d="${tl.map((l, j) => `M${k.f(x + pad - 4)} ${k.f(cy + 52 + j * 33)}h${k.f(k.measure(l, 24, 800) + 8)}`).join('')}" fill="none" stroke="${C.mute}" stroke-width="${k.W.mid}"/>`;
      body += k.hook(`${name}-${i}`, hot ? step + 1 : step, 'node', hot ? 'hero' : 'context', b); if (i < n - 1 && s.flow !== 'none') { const nx = snap4((i + 1) * (cw + gap)), a = hot ? x + cw + 5 : x + pad + 48, z = nx + (s.items[i + 1].state === 'hero' && hotOK || s.items[i + 1].state === 'bottleneck' ? -5 : -8); edges += k.hook(`${name}-e${i}`, step, 'edge', 'support', up ? k.arrow(z, cy, a, cy, { color: hotOK ? C.accent : C.n[4], width: k.W.mid }) : k.arrow(a, cy, z, cy, { color: hotOK ? C.accent : C.n[4], width: k.W.mid })); }
    });
    if (s.verdict) out += k.T(w, y + 36, s.verdict, { size: 24, cls: isAfter ? 'w8' : 'w5', anchor: 'end', fill: hotOK ? C.text : C.body }); return k.hook(`${name}-panel`, step, 'panel', isAfter ? 'hero' : 'context', out + edges + body);
  };
  const s = one(before, 0, false, 'cmp-before', 1) + leap({ x: 0, w, y0: H, y1: H + ch, flat: 1, ...bridge }) + one(after, H + ch, true, 'cmp-after', 3);
  return { kind: 'splitCompare', dir: 'v', w, h, svg: k.draw(w, h, s, `data-wave="splitCompare" data-chart="splitCompare" data-dir="v" data-hot="${k.calm ? 0 : 1}" data-grid="0 ${k.f((w - 264) / 12)} 24 12"`) };
};
X.delta = (o) => X.splitCompare(o);

/** 面板会嵌套，所以每次调用后把 k 还给外层 */
const bind = (fn) => function (...a) { const p = k; k = this; try { return fn(...a); } finally { k = p || this; } };
const lib = { layout: { group: true } }; for (const n in X) lib[n] = bind(X[n]); for (const n in L) lib.layout[n] = bind(L[n]); // layout 是一组函数，由内核绑定到当前工具集
Card.lib(lib);
})();
