/* infographic-cards Mermaid 引擎：读 Mermaid 文本，按本技能的风格重新排版，不使用 Mermaid 自带的皮肤。
   flowchart、stateDiagram、erDiagram、classDiagram：层次、次序和横向坐标由 dagre（MIT）计算，行距、正交走线、端点标记自行计算。
   sequenceDiagram、mindmap、gantt：排版全部自行计算。
   绘制顺序固定为 线 → 标签垫片（data-cut）→ 分组浅底 → 节点 → 文字，垫片因此不会在分组底色上留下补丁。 */
(() => {
'use strict';
let k, C, S; // 当前工具包、配色、皮肤；k.mermaid 每次调用时写入

/* ---------- 读文本 ---------- */
const bad = (n, msg) => { throw new Error(`Mermaid 第 ${n} 行：${msg}`); };
const ENT = { quot: '"', amp: '&', lt: '<', gt: '>', nbsp: ' ', semi: ';', colon: ':', num: '#' };
/** 标签文字：去引号和标记，<br> 与 \n 换行，解码实体 */
const tidy = (s) => String(s ?? '').trim().replace(/^"([\s\S]*)"$/, '$1').replace(/^`([\s\S]*)`$/, '$1').replace(/<br\s*\/?>|\\n/gi, '\n').replace(/<\/?(b|i|u|em|strong|small|span|sub|sup|code|div|p|center)\b[^>]*>/gi, '')
  .replace(/\*\*|__/g, '').replace(/\bfa[a-z]?:fa-[\w-]+\s*/g, '').replace(/[#&](\w+);/g, (m, e) => ENT[e] ?? (/^\d+$/.test(e) ? String.fromCodePoint(+e) : m)).split('\n').map((l) => l.trim()).join('\n').trim();
/** 去掉注释、指令和头信息，保留行号；「%% hot:」「%% icon:」是本引擎的扩展，其他 Mermaid 渲染器会当作注释忽略 */
function read(code) {
  const meta = { hot: [], icons: {}, title: '' }, blank = (m) => m.replace(/[^\n]/g, '');
  const src = String(code).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/^\s*---\n[\s\S]*?\n---(?=\n)/, (m) => { meta.title = tidy(m.match(/^\s*title:\s*(.+)$/m)?.[1] || ''); return blank(m); }).replace(/%%\{[\s\S]*?\}%%/g, blank).replace(/^\s*accDescr\s*\{[\s\S]*?\}/gm, blank);
  const out = []; let hold = null;
  src.split('\n').forEach((t, i) => {
    const x = t.match(/^\s*%%\s*(hot|icon)\s*[:：]\s*(.+?)\s*$/i);
    if (x) { if (x[1].toLowerCase() === 'hot') meta.hot.push(...x[2].split(/[,，]/).map((s) => s.trim()).filter(Boolean)); else { const q = x[2].match(/^(\S+)\s+(\S.*)$/); if (!q) bad(i + 1, '%% icon: 应写成「%% icon: 节点 图片路径」，可再加一个深底用的图片路径'); const two = q[2].match(/^(\S+\.\w+)\s+(\S+\.\w+)$/); meta.icons[q[1]] = two ? { light: two[1], dark: two[2] } : q[2]; } return; }
    if (/^\s*%%/.test(t) || /^\s*acc(Title|Descr)\s*:/.test(t)) return;
    if (hold) { hold.t += `<br/>${t.trim()}`; if ((hold.t.match(/"/g) || []).length % 2 === 0) { out.push(hold); hold = null; } return; } // 引号内的换行
    const row = { n: i + 1, t: t.replace(/\s+$/, '') }; if ((t.match(/"/g) || []).length % 2) hold = row; else if (row.t.trim()) out.push(row);
  });
  if (hold) bad(hold.n, '引号没有成对'); return { meta, rows: out };
}

/* ---------- 量字和皮肤 ---------- */
const mix = (a, b, t) => k.mix(a, b, t), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = (l) => l.reduce((a, b) => a + b, 0);
const LOOK = { 'arch-cobalt': { r: 6, bw: 1.5, edge: .6 }, 'editorial-ivory': { r: 2, bw: 1.2, edge: .5, ds: 1 }, 'growth-vermilion': { r: 0, bw: 1.5, edge: .74, tint: 1 }, 'swiss-mono': { r: 0, bw: 2, edge: .12 }, 'system-slate': { r: 3, bw: 1.2, edge: .55 } };
function skin() {
  const L = LOOK[k.style] || LOOK['arch-cobalt'], A = C.accent, weak = k.contrast(A, C.bg) < 2.2, tint = L.tint ? A : C.ink; // weak：荧光色画在浅底上看不清，线条改用墨色
  return { ...L, A, weak, line: C.grey(.4), rim: L.tint ? k.C.at(1 - L.edge) : C.grey(L.edge), hotLine: weak ? C.ink : A, hotText: weak ? C.ink : k.legible(A, C.grey(.93)), on: k.on(A), fill: k.bare ? `fill="${tint}" fill-opacity="${L.tint ? .08 : .035}"` : `fill="${C.paper}"`, wash: k.fillAt(C.dark ? .06 : .035, { c: weak ? C.ink : A, air: 1 }), soft: k.fillAt(weak ? .35 : C.dark ? .2 : .1, { air: 1 }) }; // wash 为分组底色：极浅，只够看出归属
}
const face = (ds) => (ds ? '--display' : '--sans'), wide = (l, size, w, ds) => Math.max(0, ...l.map((s) => k.measure(s, size, w, face(ds))));
/** 按词断行，并把各行收得一样宽，避免末行只剩一两个字 */
function fold(str, max, size, w, ds) {
  const at = (v) => String(str).split('\n').flatMap((p) => k.wrap(p, v, size, w, face(ds))), l = at(max); if (l.length < 2) return l;
  let lo = max * .4, hi = max; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; at(m).length > l.length || wide(at(m), size, w, ds) > m ? lo = m : hi = m; } return at(hi);
}
/** 一段文字；y 为整块的垂直中线 */
const txt = (x, y, l, size, w, o = {}) => k.T(x, y, l, { size: k.f(size), lh: o.lh || size * 1.36, cls: `w${w / 100}${o.ds ? ' ds' : ''}${o.mono ? ' mono' : ''}`, anchor: o.anchor, fill: o.fill || C.ink, inside: o.inside });
const F = (z, base, floor = 20) => Math.max(floor, base * z); // 字号随图缩放，但不低于下限
const seg = (d, color, w, o = '') => `<path data-line d="${d}" fill="none" stroke="${color}" stroke-width="${k.f(w)}" stroke-linejoin="round" ${o}/>`;
const patch = (x, y, w, h) => k.rect(x - w / 2, y - h / 2, w, h, `fill="${C.bg}" data-cut`);
const P2 = (p) => `${k.f(p[0])} ${k.f(p[1])}`;
/** 折线，拐角带圆角 */
function bend(p, r) {
  let d = `M${P2(p[0])}`; for (let i = 1; i < p.length - 1; i++) { const u = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(r, L / 2) / L; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }; d += `L${P2(u(p[i], p[i - 1]))}Q${P2(p[i])} ${P2(u(p[i], p[i + 1]))}`; } return `${d}L${P2(p.at(-1))}`;
}

/* ---------- 端点标记 ---------- */
/** 画在端点 p 上，deg 为线进入端点的方向；返回 [图形, 线应缩短的长度]。全部是显式图形，导出 SVG 时不会丢失 */
function marker(kind, p, deg, color, sw, z) {
  if (!kind) return ['', 0]; const at = (d, off = 0) => { const q = k.P(p[0], p[1], d, deg + 180); return off ? k.P(q[0], q[1], off, deg + 90) : q; }, ln = (a, b) => `<path d="M${P2(a)}L${P2(b)}" fill="none" stroke="${color}" stroke-width="${k.f(sw)}" stroke-linecap="round"/>`, s = Math.max(11, 4.5 * sw + 2), hollow = `fill="none" stroke="${color}" stroke-width="${k.f(sw)}" stroke-linejoin="round"`;
  const tick = (d) => ln(at(d, 8 * z), at(d, -8 * z)), ring = (d, r) => { const [x, y] = at(d); return k.circle(x, y, r, `fill="none" stroke="${color}" stroke-width="${k.f(sw)}"`); };
  switch (kind) {
    case 'tip': return [k.poly([p, at(s, s * .46), at(s * .74), at(s, -s * .46)], `fill="${color}"`), s * .74];
    case 'vee': return [`<path d="M${P2(at(s, s * .52))}L${P2(p)}L${P2(at(s, -s * .52))}" fill="none" stroke="${color}" stroke-width="${k.f(sw)}" stroke-linejoin="round" stroke-linecap="round"/>`, sw * .6];
    case 'x': return [ln(at(3 * z, 6 * z), at(15 * z, -6 * z)) + ln(at(3 * z, -6 * z), at(15 * z, 6 * z)), 9 * z];
    case 'o': return [ring(6.5 * z, 5.5 * z), 12 * z];
    case 'tri': return [k.poly([p, at(17 * z, 10 * z), at(17 * z, -10 * z)], hollow), 17 * z];
    case 'dia': case 'odia': return [k.poly([p, at(11 * z, 7 * z), at(22 * z), at(11 * z, -7 * z)], kind === 'dia' ? `fill="${color}" stroke="${color}" stroke-width="${k.f(sw)}" stroke-linejoin="round"` : hollow), 22 * z];
    default: { // ER 鸦爪：靠近实体的一侧为最大数，远离的一侧为最小数
      const many = kind[3] === 'n', none = kind[4] === '0', far = many ? 16 * z : 9 * z; let g = many ? ln(p, at(far)) + ln(at(0, 9 * z), at(far)) + ln(at(0, -9 * z), at(far)) : tick(far) + ln(p, at(far));
      if (!none) return [g + tick(far + 7 * z) + ln(at(far), at(far + 7 * z)), far + 7 * z]; g += (many ? '' : ln(at(far), at(far + 6 * z))) + ring(far + (many ? 6 : 12) * z, 6 * z); return [g, far + (many ? 12 : 18) * z];
    }
  }
}

/* ---------- 节点外形 ---------- */
/** 端点到外接框的内缩量：side 为 t、b、l、r，t 为沿这条边偏离中点的距离 */
const reach = (n, side, t) => {
  const { W, H, shape } = n, tb = side === 't' || side === 'b', a = tb ? W / 2 : H / 2, d = tb ? H / 2 : W / 2, u = Math.min(1, Math.abs(t) / a), arc = (R) => R - Math.sqrt(Math.max(0, R * R - t * t));
  if (shape === 'block') return side === 't' ? n.lip : 0; if (shape === 'diamond' || shape === 'choice') return d * u; if (['circle', 'dbl', 'start', 'end'].includes(shape)) return arc(d); if (shape === 'pill') return tb ? 0 : arc(H / 2);
  if (shape === 'cyl') return tb ? n.ry * (1 - Math.sqrt(1 - u * u)) : 0; if (shape === 'hex') return tb ? 0 : n.tip * u; if (shape === 'lean' || shape === 'trap') return tb ? 0 : n.tip / 2; return 0;
};
const POINTY = ['diamond', 'choice', 'circle', 'dbl', 'start', 'end', 'hex', 'pill'];
/** 能放端口的半宽 */
const flat = (n, side) => { const a = (side === 't' || side === 'b' ? n.W : n.H) / 2; return n.shape === 'hex' && (side === 't' || side === 'b') ? a - n.tip : POINTY.includes(n.shape) ? (n.shape === 'pill' && (side === 't' || side === 'b') ? a - n.H / 2 : a * (n.shape === 'diamond' ? .42 : .62)) : a - Math.min(14, a * .3); };
function outline(n, x, y, attr) {
  const { W, H, shape } = n, l = x - W / 2, t = y - H / 2, q = n.tip || 0, r = { round: Math.min(16, H / 3), pill: H / 2, bar: 3 }[shape] ?? S.r;
  switch (shape) {
    case 'diamond': case 'choice': return k.poly([[x, t], [l + W, y], [x, t + H], [l, y]], `${attr} stroke-linejoin="round"`);
    case 'circle': case 'dbl': case 'start': case 'end': return k.circle(x, y, W / 2, attr);
    case 'hex': return k.poly([[l + q, t], [l + W - q, t], [l + W, y], [l + W - q, t + H], [l + q, t + H], [l, y]], attr);
    case 'lean': return k.poly(n.back ? [[l, t], [l + W - q, t], [l + W, t + H], [l + q, t + H]] : [[l + q, t], [l + W, t], [l + W - q, t + H], [l, t + H]], attr);
    case 'trap': return k.poly(n.back ? [[l, t], [l + W, t], [l + W - q, t + H], [l + q, t + H]] : [[l + q, t], [l + W - q, t], [l + W, t + H], [l, t + H]], attr);
    case 'flag': return k.poly([[l, t], [l + W, t], [l + W, t + H], [l, t + H], [l + q, y]], attr);
    case 'cyl': { const e = `${k.f(W / 2)} ${k.f(n.ry)} 0 0 1`; return `<path d="M${k.f(l)} ${k.f(t + n.ry)}A${e} ${k.f(l + W)} ${k.f(t + n.ry)}V${k.f(t + H - n.ry)}A${e} ${k.f(l)} ${k.f(t + H - n.ry)}Z" ${attr}/>`; }
    default: return k.rect(l, t, W, H, `rx="${k.f(r)}" ${attr}`);
  }
}
/** 填充和描边：hot 实心焦点色，on 在强调路径上，ghost 虚线 */
function dress(n) {
  if (n.hot) return `fill="${S.A}"${S.weak ? ` stroke="${C.ink}" stroke-width="${k.W.mid}"` : ''}`; const dash = n.ghost ? ' stroke-dasharray="7 6"' : '';
  if (n.on) return `${k.bare ? S.soft : S.weak ? `fill="${mix(C.paper, S.A, .35)}"` : k.fillAt(.09)} stroke="${S.hotLine}" stroke-width="2"${dash}`; return `${n.ghost ? 'fill="none"' : S.fill} stroke="${n.ghost ? S.line : S.rim}" stroke-width="${S.bw}"${dash}`;
}
/** 流程图和状态图的节点：首行为名称，<br> 之后为说明；图标放在文字左侧 */
function plain(n, z, lr) {
  const dot = { start: 22, end: 30, choice: 40 }[n.shape]; if (dot) { n.W = n.H = Math.max(dot * .8, dot * z); n.draw = (x, y) => (n.shape === 'choice' ? outline(n, x, y, dress(n)) : n.shape === 'start' ? k.circle(x, y, n.W / 2, `fill="${C.ink}"`) : k.circle(x, y, n.W / 2 - 1, `fill="none" stroke="${C.ink}" stroke-width="2"`) + k.circle(x, y, n.W / 2 - 6 * z, `fill="${C.ink}"`)); return; }
  if (n.shape === 'block') { const L = layered(n.sub, { z }); n.W = L.w; n.H = L.h; n.lip = n.text ? F(z, 20) * .7 : 0; n.draw = (x, y) => L.paint(x - L.w / 2, y - L.h / 2, n.hits); return; }
  if (n.shape === 'bar') { const span = Math.max(110, (n.deg - 1) * 140) * z; [n.W, n.H] = lr ? [8 * z, span] : [span, 8 * z]; n.draw = (x, y) => outline(n, x, y, `fill="${C.ink}"`); return; }
  const [t, ...more] = n.text.split('\n'), a = F(z, 24), b = F(z, 20), wt = S.ds ? 700 : n.ghost ? 400 : 700, tl = fold(t, 270 * z, a, wt, S.ds), dl = more.length ? fold(more.join('\n'), 270 * z, b, 400) : [], la = a * 1.3, lb = b * 1.42, th = tl.length * la + (dl.length ? 3 * z + dl.length * lb : 0), tw = Math.max(wide(tl, a, wt, S.ds), wide(dl, b, 400)), iz = n.icon ? Math.max(a * 1.35, dl.length ? th * .74 : 0) : 0, gap = iz ? 12 * z : 0, bw = tw + iz + gap;
  let W = bw + 48 * z, H = th + 30 * z, dy = 0; const id = k.id('n'), short = !dl.length && tl.length === 1;
  switch (n.shape) {
    case 'diamond': H = th * 2.2 + 36 * z; W = bw / (1 - (th + 4) / H) + 18 * z; break;
    case 'circle': case 'dbl': W = H = Math.hypot(bw, th) + (n.shape === 'dbl' ? 34 : 24) * z; break;
    case 'pill': W = bw + H * .72; break; case 'hex': n.tip = H * .26; W = bw + n.tip * 2 + 20 * z; break;
    case 'cyl': n.ry = 9 * z; H += n.ry * 2; dy = n.ry * .75; break; case 'sub': W += 20 * z; break;
    case 'lean': case 'trap': case 'flag': n.tip = H * .3; W += n.tip * (n.shape === 'flag' ? 1 : 1.4); break;
  }
  if (!['circle', 'dbl', 'diamond'].includes(n.shape)) W = Math.max(W, 118 * z); if (short && !['circle', 'dbl', 'diamond', 'cyl'].includes(n.shape)) H = Math.max(H, 62 * z); n.W = W; n.H = H;
  n.draw = (x, y) => {
    const ink = n.hot ? S.on : C.ink, sub = n.hot ? S.on : C.body, line = n.hot ? S.on : n.on ? S.hotLine : S.rim, cx = x + (n.shape === 'flag' ? n.tip * .5 : 0), left = cx - bw / 2 + iz + gap, tx = iz ? left : cx, an = iz ? 'start' : 'middle', top = y + dy - th / 2, l = x - n.W / 2, u = y - n.H / 2; let s = outline(n, x, y, `id="${id}" ${dress(n)}`);
    if (n.shape === 'dbl') s += k.circle(x, y, n.W / 2 - 6 * z, `fill="none" stroke="${line}" stroke-width="${S.bw}"`);
    if (n.shape === 'cyl') s += `<path d="M${k.f(l)} ${k.f(u + n.ry)}A${k.f(n.W / 2)} ${k.f(n.ry)} 0 0 0 ${k.f(l + n.W)} ${k.f(u + n.ry)}" fill="none" stroke="${line}" stroke-width="${S.bw}"/>`;
    if (n.shape === 'sub') s += [l + 9 * z, l + n.W - 9 * z].map((v) => `<path d="M${k.f(v)} ${k.f(u)}V${k.f(u + n.H)}" fill="none" stroke="${line}" stroke-width="${S.bw}"/>`).join('');
    if (iz) s += k.icon(n.icon, left - gap - iz / 2, y + dy, iz, { inside: id, dark: k.on(ink) !== '#FFFFFF' });
    return s + txt(tx, top + tl.length * la / 2, tl, a, wt, { lh: la, ds: S.ds, anchor: an, fill: ink, inside: id }) + (dl.length ? txt(tx, top + th - dl.length * lb / 2, dl, b, 400, { lh: lb, anchor: an, fill: sub, inside: id }) : '');
  };
}

/* ---------- 分层图核心：flowchart、state、ER、class 共用 ----------
   u 为同层方向，v 为层间方向；四种朝向只在最后换算坐标时区分。
   M = { dir, nodes: Map, edges: [], groups: Map, box(n, z), lead } */
/** 每个节点在走向上排第几层，从 1 起；同层的节点同时出现 */
const ranks = (N, lr, dir) => { const g = /BT|RL/.test(dir) ? -1 : 1, l = N.map((n) => [g * (lr ? n.x : n.y), n]).sort((a, b) => a[0] - b[0]), m = new Map(); let r = 0, last = -Infinity; l.forEach(([v, n]) => { if (v - last > Math.min(lr ? n.W : n.H, 60) * .5) { r++; last = v; } m.set(n.id, r); }); return m; };
function layered(M, { z, sx = 1, sy = 1 }) {
  const lr = M.dir === 'LR' || M.dir === 'RL', flip = M.dir === 'BT' || M.dir === 'RL', N = [...M.nodes.values()], G = [...M.groups.values()], lsz = F(z, 20.5), gsz = F(z, 20), usx = lr ? sy : sx, vsx = lr ? sx : sy;
  const kids = (g) => N.filter((n) => { for (let p = n.parent; p; p = M.groups.get(p)?.parent) if (p === g.id) return true; return false; });
  N.forEach((n) => { M.box(n, z, lr); n.loops = []; n.grow = [0, 0]; }); const real = M.edges.filter((e) => { if (e.v === e.w && !e.gv) { M.nodes.get(e.v).loops.push(e); return false; } return true; });
  M.edges.forEach((e) => { e.tl = e.text ? fold(e.text, 210 * z, lsz, e.hot ? 700 : 500) : []; e.tw = wide(e.tl, lsz, e.hot ? 700 : 500); e.th = e.tl.length * lsz * 1.34; });
  // 自环和附注占用同层方向的空间；左右对称留出，连线才不会偏
  const RL = 30 * z; N.forEach((n) => {
    [n.wu, n.wv] = lr ? [n.H, n.W] : [n.W, n.H]; let ex = 0; if (n.loops.length) ex = RL + 10 * z + Math.max(...n.loops.map((e) => (lr ? e.th : e.tw))); n.rv = n.wv;
    if (n.note) { const q = n.note; q.sz = F(z, 20, 20); q.l = fold(q.text, 240 * z, q.sz, 400); q.w = wide(q.l, q.sz, 400) + 16 * z; q.h = q.l.length * q.sz * 1.45; ex = Math.max(ex, 34 * z + (lr ? q.h : q.w)); n.rv = Math.max(n.rv, lr ? q.w : q.h); }
    n.pu = n.wu + ex * 2;
  });
  const nodesep = (G.length ? 50 : 46) * z * usx, edgesep = 26 * z * Math.min(1.5, usx), cp = 30 * z;
  let g, L; const lay = () => {
    g = new dagre.graphlib.Graph({ compound: true, multigraph: true }); g.setGraph({ rankdir: 'TB', nodesep, edgesep, ranksep: 40, ranker: 'network-simplex' });
    N.forEach((n) => g.setNode(`n:${n.id}`, { width: n.pu + n.grow[0], height: n.wv })); G.forEach((q) => g.setNode(`g:${q.id}`, {}));
    N.forEach((n) => n.parent && g.setParent(`n:${n.id}`, `g:${n.parent}`)); G.forEach((q) => q.parent && g.setParent(`g:${q.id}`, `g:${q.parent}`));
    real.forEach((e, i) => g.setEdge(`n:${e.v}`, `n:${e.w}`, { minlen: e.len || 1, weight: e.kind === 'thick' ? 6 : e.kind === 'none' ? 1 : 2, ...(e.tl.length ? { width: (lr ? e.th : e.tw) + 16 * z, height: (lr ? e.tw : e.th) + 8 * z, labelpos: 'c' } : {}) }, `e${i}`));
    dagre.layout(g); N.forEach((n) => { n.u = g.node(`n:${n.id}`).x; n.y0 = g.node(`n:${n.id}`).y; });
  };
  const minTitle = (q) => (q.title ? k.measure(q.title, gsz, 700) + 60 * z : 0);
  lay(); { let turn = false; real.forEach((e) => { if ((e.gv || e.gw) && !e.turned && M.nodes.get(e.v).y0 > M.nodes.get(e.w).y0) { e.v = e.v2 || e.v; e.w = e.w2 || e.w; e.turned = turn = true; } }); if (turn) lay(); }
  if (!lr) for (let i = 0; i < 2; i++) { let again = false; G.forEach((q) => { const w = g.node(`g:${q.id}`).width, lack = minTitle(q) - w; if (lack > 1) { const m = kids(q).sort((a, b) => b.pu - a.pu)[0]; m.grow[0] += lack; again = true; } }); if (!again) break; lay(); }

  /* 行：节点和标签所在的层；dagre 的其余虚拟层不保留 */
  const ys = [...N.map((n) => n.y0), ...real.filter((e, i) => (e.q = g.edge(`n:${e.v}`, `n:${e.w}`, `e${i}`)) && e.tl.length).map((e) => e.q.y)].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 1), row = (y) => ys.findIndex((v) => Math.abs(v - y) <= 1), R = ys.length;
  N.forEach((n) => { n.r = row(n.y0); }); const inRow = ys.map((_, r) => N.filter((n) => n.r === r));
  // 同一行的方块取同一尺寸，行列才整齐
  if (M.even) inRow.forEach((l) => { const box = l.filter((n) => ['rect', 'round', 'pill', 'sub', 'cyl'].includes(n.shape)), m = Math.max(0, ...box.map((n) => n.wv)); box.forEach((n) => { if (n.wv > m * .55) { n.wv = m; n.rv = Math.max(n.rv, m); if (lr) n.W = m; else n.H = m; } }); });
  real.forEach((e) => {
    const a = M.nodes.get(e.v), b = M.nodes.get(e.w); e.rev = a.r > b.r; [e.top, e.bot] = e.rev ? [b, a] : [a, b]; e.lab = e.tl.length ? row(e.q.y) : -1; e.U = {}; const p = e.q.points.map((q) => [q.x, q.y]);
    for (let r = e.top.r + 1; r < e.bot.r; r++) { const y = ys[r], hit = p.find((q) => Math.abs(q[1] - y) <= 1); let u = r === e.lab ? e.q.x : hit?.[0]; if (u === undefined) { const i = p.findIndex((q, j) => j && (p[j - 1][1] - y) * (q[1] - y) <= 0), [s, t] = [p[Math.max(0, i - 1)], p[Math.max(1, i)]]; u = s[0] + (t[0] - s[0]) * (y - s[1]) / ((t[1] - s[1]) || 1); } e.U[r] = u; }
    e.half = (r) => (r === e.lab ? (lr ? e.th : e.tw) / 2 + 8 * z : 0);
  });
  G.forEach((q) => { const l = kids(q), b = g.node(`g:${q.id}`); q.first = Math.min(...l.map((n) => n.r)); q.last = Math.max(...l.map((n) => n.r)); q.u0 = b.x - b.width / 2; q.u1 = b.x + b.width / 2; });
  /** 上下堆叠的同级分组：左缘、右缘只差一点时对齐到靠外的那条，错位才不会像画歪了；会碰到组外的节点或连线时保持原样 */
  { const near = 48 * z, room = 14 * z, open = (q, a, b) => { for (let r = q.first; r <= q.last; r++) if (inRow[r].some((n) => !kids(q).includes(n) && n.u + n.pu / 2 + room > a && n.u - n.pu / 2 - room < b) || real.some((e) => e.U[r] !== undefined && e.U[r] + (e.half(r) || room) > a && e.U[r] - (e.half(r) || room) < b)) return false; return true; };
    [['u0', -1], ['u1', 1]].forEach(([key, s]) => { G.forEach((q) => { const pile = G.filter((p) => p !== q && p.parent === q.parent && (p.last < q.first || p.first > q.last)).map((p) => p[key]).filter((v) => (v - q[key]) * s > .5 && Math.abs(v - q[key]) <= near), to = pile.length ? (s < 0 ? Math.min(...pile) : Math.max(...pile)) : null; if (to !== null && open(q, Math.min(to, q[key]), Math.max(to, q[key]))) q[key] = to; }); }); }

  /* 端口：同一条边上的多根线按去向排开；扇出、扇入且互不混淆时共用一个端口 */
  const near = (e, up) => { const r = up ? e.top.r + 1 : e.bot.r - 1; return e.U[r] ?? (up ? e.bot.u : e.top.u); };
  const clear = (r, a, b, skip) => inRow[r].every((n) => skip.includes(n) || n.u + n.pu / 2 < a || n.u - n.pu / 2 > b) && real.every((e) => e.lab !== r || skip.includes(e) || e.U[r] + e.half(r) < a || e.U[r] - e.half(r) > b);
  // clip：这一端连的是分组边框，线在边框处截断，端口可以落在边框的任意位置
  const clip = (e, up) => (e.rev === !up ? e.gv : e.gw);
  function ports() {
    const at = new Map(); real.forEach((e) => { e.pa = e.pb = 0; e.exit = 0; e.fan = [null, null]; [[e.top, 1], [e.bot, 0]].forEach(([n, up]) => { if (clip(e, up)) return; const key = `${up}${n.id}`; if (!at.has(key)) at.set(key, { n, up, l: [] }); at.get(key).l.push(e); }); });
    const single = (e, up) => at.get(`${up}${(up ? e.top : e.bot).id}`)?.l.length === 1, set = (e, up, d) => { if (up) e.pa = d; else e.pb = d; };
    at.forEach(({ n, up, l }) => {
      const side = lr ? (up !== +flip ? 'r' : 'l') : up !== +flip ? 'b' : 't', ord = (e) => near(e, up) + (up ? e.bot.u : e.top.u) * 1e-4, pointy = POINTY.includes(n.shape); l.sort((a, b) => ord(a) - ord(b));
      let rest = l; if (up && n.shape === 'diamond' && l.length > 1) { const hw = n.wu / 2, free = (e, s) => { const u = near(e, 1); return clear(n.r, Math.min(n.u, u) - 12 * z, Math.max(n.u, u) + 12 * z, [n, e]) && (u - n.u) * s > hw + 14 * z; }; if (free(l[0], -1)) { l[0].exit = -1; rest = rest.slice(1); } if (rest.length && free(l.at(-1), 1)) { l.at(-1).exit = 1; rest = rest.slice(0, -1); } }
      const same = (f) => rest.every((e) => f(e) === f(rest[0])), key = `${up}${n.id}`;
      if (rest.length > 1 && same((e) => e.kind + e.hot) && same((e) => (e.rev === !!up ? e.b : e.a) || '') && rest.every((e) => single(e, up ? 0 : 1) && !e.gv && !e.gw && !e.rev)) { rest.forEach((e) => { e.fan[up ? 0 : 1] = key; }); return; }
      if (n.shape === 'bar') { const f = n.wu / 2 - 8 * z; rest.forEach((e) => set(e, up, clamp(near(e, up) - n.u, -f, f))); return; }
      const f = flat(n, side), c = rest.length, s = Math.min(34 * z, f * 2 / Math.max(1, c - (n.table ? 0 : .4))), even = rest.map((_, i) => (i - (c - 1) / 2) * s), lim = pointy ? 1 : c > 1 || n.table ? f : Math.min(f, 24 * z);
      // 能与去向对齐的线先占住对齐的位置，其余的按次序排在两旁；排不开时改为均匀排开
      const pos = rest.map((e) => { const d = near(e, up) - n.u; return Math.abs(d) <= lim ? d : null; }), i0 = pos.findIndex((d) => d !== null), i1 = pos.findLastIndex((d) => d !== null);
      if (i0 >= 0) for (let i = 0; i < c; i++) if (pos[i] === null) pos[i] = i < i0 ? pos[i0] - (i0 - i) * Math.min(34 * z, (f + pos[i0]) / i0) : i > i1 ? pos[i1] + (i - i1) * Math.min(34 * z, (f - pos[i1]) / (c - 1 - i1)) : NaN;
      const good = i0 >= 0 && pos.every((d, i) => Math.abs(d) <= f + .1 && (!i || d - pos[i - 1] >= Math.min(s, 15 * z) - .1)); rest.forEach((e, i) => set(e, up, good ? pos[i] : even[i]));
    });
    // 上下相邻、各只有一根线的两个节点：错开不多时取中间，画成直线
    real.forEach((e) => { if (e.top.r + 1 !== e.bot.r || !single(e, 1) || !single(e, 0) || POINTY.includes(e.top.shape) || POINTY.includes(e.bot.shape)) return; const S0 = lr ? 'r' : 'b', a = flat(e.top, S0), b = flat(e.bot, S0), lo = Math.max(e.top.u - a, e.bot.u - b), hi = Math.min(e.top.u + a, e.bot.u + b), d = Math.abs(e.top.u - e.bot.u); if (hi > lo && (d < 40 * z || (e.top.table && e.bot.table))) { const m = clamp((e.top.u + e.bot.u) / 2, lo, hi); e.pa = m - e.top.u; e.pb = m - e.bot.u; } else e.pa = e.pb = 0; });
    G.forEach((q) => [1, 0].forEach((up) => {
      const l = real.filter((e) => clip(e, up) === q.id), goal = (e) => clamp(e.U[up ? e.top.r + 1 : e.bot.r - 1] ?? (up ? e.bot.u + e.pb : e.top.u + e.pa), q.u0 + 18 * z, q.u1 - 18 * z); l.sort((a, b) => goal(a) - goal(b)); const u = l.map(goal);
      for (let i = 1; i < u.length; i++) u[i] = Math.max(u[i], u[i - 1] + 26 * z); const over = Math.max(0, (u.at(-1) || 0) - (q.u1 - 18 * z)); l.forEach((e, i) => set(e, up, u[i] - over - (up ? e.top.u : e.bot.u)));
    }));
  }
  // 连到分组边框、另一端在分组侧面的线：中途点和标签移到分组外侧，否则线在边框处截断后标签会留在组内
  real.forEach((e) => [[e.gv, e.w], [e.gw, e.v]].forEach(([id, far]) => { const q = id && M.groups.get(id), u = M.nodes.get(far).u; if (!q || (u >= q.u0 && u <= q.u1)) return; const s = u < q.u0 ? -1 : 1;
    Object.keys(e.U).map(Number).forEach((r) => { const h = e.half(r) || 13 * z, out = (s < 0 ? q.u0 - h : q.u1 + h) + s * 10 * z; if (r < q.first || r > q.last || (e.U[r] - out) * s >= 0) return; for (let i = 0; i < 20; i++) { const v = out + s * i * 10 * z; if (clear(r, v - h, v + h, [e]) && real.every((o) => o === e || o.U[r] === undefined || Math.abs(o.U[r] - v) > h + 6 * z)) { e.U[r] = v; return; } } }); }));
  const ends = (e) => { const b = e.bot.u + e.pb; let a = e.top.u + e.pa; if (e.exit) a = e.U[e.top.r + 1] ?? b; return [a, b]; };
  /** 节点对齐：挪动不远、又不碰到别的内容时，让节点与相连的点站在同一条直线上 */
  const pair = (e) => real.some((o) => o !== e && o.top === e.top && o.bot === e.bot);
  function align() {
    const tied = (n) => real.filter((e) => e.kind !== 'none' && ((e.top === n && !clip(e, 1)) || (e.bot === n && !clip(e, 0)))).map((e) => [pair(e) ? (e.top === n ? e.bot : e.top).u : near(e, e.top === n), e.kind === 'thick' ? 4 : 1]); // 往返的一对线看对面节点，不看各自的中途点
    N.forEach((n) => { const l = tied(n), cost = (u) => sum(l.map(([v, w]) => (Math.abs(v - u) > 1 ? w : 0))), h = n.pu / 2 + 16 * z; let best = n.u; l.forEach(([u]) => { if (Math.abs(u - n.u) > 80 * z || cost(u) >= cost(best)) return; if (clear(n.r, u - h, u + h, [n]) && real.every((e) => e.U[n.r] === undefined || Math.abs(e.U[n.r] - u) > h) && G.every((q) => { const r = n.r >= q.first && n.r <= q.last; return !r || (n.u > q.u0 && n.u < q.u1 ? u - n.pu / 2 >= q.u0 + 20 * z && u + n.pu / 2 <= q.u1 - 20 * z : u + h <= q.u0 || u - h >= q.u1); })) best = u; }); n.u = best; });
  }
  /** 拉直：中途的点能与上一行或下一行对齐时就对齐，减少拐弯 */
  function straighten() {
    const inside = (r, u) => G.map((q) => (r >= q.first && r <= q.last ? +(u > q.u0 && u < q.u1) : 0)).join('');
    [...real].sort((a, b) => (b.kind === 'thick') - (a.kind === 'thick')).forEach((e) => {
      const [a, b] = ends(e), rs = Object.keys(e.U).map(Number); [...rs, ...[...rs].reverse()].forEach((r) => {
        const u0 = e.U[r], prev = e.exit && r === e.top.r + 1 ? null : e.U[r - 1] ?? a, next = e.U[r + 1] ?? b, slide = (n, u) => pair(e) && !POINTY.includes(n.shape) && Math.abs(u - n.u) < flat(n, lr ? 'l' : 't'), jog = (u) => (prev !== null && Math.abs(prev - u) > 1 && !(r - 1 === e.top.r && slide(e.top, u))) + (Math.abs(next - u) > 1 && !(r + 1 === e.bot.r && slide(e.bot, u))); let best = u0;
        [next, prev].forEach((u) => { if (u === null || jog(u) >= jog(best)) return; const h = e.half(r) || 13 * z; if (clear(r, u - h - 6 * z, u + h + 6 * z, real) && inside(r, u) === inside(r, u0) && real.every((o) => o === e || o.U[r] === undefined || Math.abs(o.U[r] - u) > (e.half(r) + o.half(r) || 18 * z) + 3 * z)) best = u; }); e.U[r] = best;
      });
    });
  }
  align(); ports(); straighten(); align(); ports(); straighten(); ports();
  real.forEach((e) => { const [a, b] = ends(e); e.u = (r) => (r === e.top.r ? a : r === e.bot.r ? b : e.U[r]); });

  /* 走线槽：同一段间隙内的横线分配到不同高度，先避免重合，再减少交叉 */
  const slots = Array.from({ length: Math.max(0, R - 1) }, (_, r) => {
    const nets = new Map(); real.forEach((e) => { if (e.kind === 'none' || r < e.top.r || r >= e.bot.r) return; const a = e.u(r), b = e.u(r + 1); if (Math.abs(a - b) < .6) return; const id = (r === e.top.r && e.fan[0]) || (r === e.bot.r - 1 && e.fan[1]) || e, t = nets.get(id) || nets.set(id, { a: [], b: [], e: [] }).get(id); t.a.push(a); t.b.push(b); t.e.push(e); });
    const l = [...nets.values()]; l.forEach((t) => { t.lo = Math.min(...t.a, ...t.b); t.hi = Math.max(...t.a, ...t.b); t.pre = new Set(); });
    const cost = (p, q) => q.a.filter((u) => u > p.lo - 1 && u < p.hi + 1).length + p.b.filter((u) => u > q.lo - 1 && u < q.hi + 1).length + (p.b.some((u) => q.a.some((v) => Math.abs(u - v) < 9 * z)) ? 50 : 0); // p 在 q 上方时的代价
    l.forEach((p, i) => l.slice(i + 1).forEach((q) => { if (p.lo - 12 * z > q.hi || q.lo - 12 * z > p.hi) return; cost(p, q) <= cost(q, p) ? q.pre.add(p) : p.pre.add(q); }));
    const left = new Set(l); while (left.size) { const t = [...left].find((q) => ![...q.pre].some((p) => left.has(p))) || [...left].sort((p, q) => [...p.pre].filter((x) => left.has(x)).length - [...q.pre].filter((x) => left.has(x)).length)[0]; t.lv = Math.max(-1, ...[...t.pre].filter((p) => !left.has(p)).map((p) => p.lv)) + 1; left.delete(t); }
    return { nets: l, n: l.length ? Math.max(...l.map((t) => t.lv)) + 1 : 0 };
  });

  /* 行高和行距 */
  const depth = (q, key) => 1 + Math.max(0, ...G.filter((c) => c.parent === q.id && c[key] === q[key]).map((c) => depth(c, key))); G.forEach((q) => { q.d0 = depth(q, 'first'); q.d1 = depth(q, 'last'); });
  const H = ys.map((_, r) => Math.max(...inRow[r].map((n) => n.rv), ...real.filter((e) => e.lab === r).map((e) => (lr ? e.tw : e.th) + 8 * z), 0)); if (lr) G.forEach((q) => { const w = sum(H.slice(q.first, q.last + 1)) + cp * 2 + 60 * z * (q.last - q.first), lack = minTitle(q) - w; if (lack > 0) H[q.first] += lack; });
  const top = [], onlyLab = inRow.map((l) => !l.length), tg = 17 * z; let v = 0; for (let r = 0; r < R; r++) {
    top[r] = v; v += H[r]; if (r === R - 1) break; const n = slots[r].n, c0 = Math.max(0, ...G.filter((q) => q.last === r).map((q) => q.d1)) * cp, c1 = Math.max(0, ...G.filter((q) => q.first === r + 1).map((q) => q.d0)) * cp, l1 = onlyLab[r] ? 12 * z : M.lead || (real.some((e) => (e.rev ? e.b : e.a) && e.top.r === r) ? 30 : 20) * z, l2 = Math.max(onlyLab[r + 1] ? 14 * z : M.lead || 30 * z, !lr && G.some((q) => q.title && (flip ? q.last === r : q.first === r + 1)) ? gsz * .5 + 16 * z + 4 : 0), base = (onlyLab[r] || onlyLab[r + 1] ? (lr ? 30 : 26) : lr ? 66 : 54) * z * vsx, need = n ? l1 + (n - 1) * tg + l2 : Math.max(l1, l2), room = Math.max(base, need * (n ? Math.min(vsx, 1.5) : 1)); slots[r].v = v + c0 + l1 + (room - need) * .45; slots[r].tg = tg; v += c0 + room + c1;
  }
  const V = v, mid = (r) => top[r] + H[r] / 2; G.forEach((q) => { q.v0 = top[q.first] - cp * q.d0; q.v1 = top[q.last] + H[q.last] + cp * q.d1; });

  /* 换算成画面坐标并求外框 */
  const xy = (u, w) => { const t = flip ? V - w : w; return lr ? [t, u] : [u, t]; }, bb = [1e9, 1e9, -1e9, -1e9], see = (x, y, w = 0, h = 0) => { bb[0] = Math.min(bb[0], x - w / 2); bb[1] = Math.min(bb[1], y - h / 2); bb[2] = Math.max(bb[2], x + w / 2); bb[3] = Math.max(bb[3], y + h / 2); };
  G.forEach((q) => { const a = xy(q.u0, q.v0), b = xy(q.u1, q.v1); q.x0 = Math.min(a[0], b[0]); q.x1 = Math.max(a[0], b[0]); q.y0 = Math.min(a[1], b[1]); q.y1 = Math.max(a[1], b[1]); see(q.x0, q.y0 - (q.title ? gsz * .7 : 0)); see(q.x1, q.y1); });
  N.forEach((n) => { [n.x, n.y] = xy(n.u, mid(n.r)); see(n.x, n.y, n.W, n.H); });
  const side = (up) => (lr ? (up !== +flip ? 'r' : 'l') : up !== +flip ? 'b' : 't');
  real.forEach((e) => {
    const vA = mid(e.top.r) + e.top.wv / 2 - reach(e.top, side(1), e.pa), vB = mid(e.bot.r) - e.bot.wv / 2 + reach(e.bot, side(0), e.pb), p = e.exit ? [[e.top.u + e.exit * e.top.wu / 2, mid(e.top.r)], [e.u(e.top.r), mid(e.top.r)]] : [[e.u(e.top.r), vA]];
    for (let r = e.top.r; r < e.bot.r; r++) { const a = e.u(r), b = e.u(r + 1); if (Math.abs(a - b) < .6) continue; const t = slots[r].nets.find((q) => q.e.includes(e)); if (!t) continue; const w = slots[r].v + t.lv * slots[r].tg; p.push([a, w], [b, w]); }
    p.push([e.u(e.bot.r), vB]); let q = p.filter((c, i) => !i || Math.hypot(c[0] - p[i - 1][0], c[1] - p[i - 1][1]) > .5).map(([u, w]) => xy(u, w)); if (e.rev) q.reverse();
    const cut = (l, id) => { const b = M.groups.get(id); for (let i = 1; i < l.length; i++) { const [s, t] = [l[i - 1], l[i]], hit = [[b.x0, 0], [b.x1, 0], [b.y0, 1], [b.y1, 1]].map(([c, a]) => { const f = (c - s[a]) / (t[a] - s[a]); if (!(f >= 0 && f <= 1)) return null; const o = s[1 - a] + (t[1 - a] - s[1 - a]) * f, [m, n] = a ? [b.x0, b.x1] : [b.y0, b.y1]; return o >= m && o <= n ? [f, a ? [o, c] : [c, o]] : null; }).filter(Boolean).sort((m, n) => m[0] - n[0])[0]; if (hit) return [...l.slice(0, i), hit[1]]; } return l; };
    if (e.gw) q = cut(q, e.gw); if (e.gv) q = cut(q.reverse(), e.gv).reverse(); e.p = q; q.forEach(([x, y]) => see(x, y, 4, 4)); if (e.lab >= 0) { [e.x, e.y] = xy(e.U[e.lab], mid(e.lab)); const on = q.slice(1).some((b, i) => { const a = q[i]; return Math.min(a[0], b[0]) - 2 < e.x && e.x < Math.max(a[0], b[0]) + 2 && Math.min(a[1], b[1]) - 2 < e.y && e.y < Math.max(a[1], b[1]) + 2; }); if (!on) { const [a, b] = q.slice(1).map((c, i) => [q[i], c]).sort((m, n) => Math.hypot(n[1][0] - n[0][0], n[1][1] - n[0][1]) - Math.hypot(m[1][0] - m[0][0], m[1][1] - m[0][1]))[0]; e.x = (a[0] + b[0]) / 2; e.y = (a[1] + b[1]) / 2; } see(e.x, e.y, e.tw, e.th); }
  });
  N.forEach((n) => {
    n.loops.forEach((e) => { const m = mid(n.r), a = n.u + n.wu / 2, d = Math.min(n.wv * .24, 16 * z); e.p = [[a - (n.shape === 'diamond' ? n.wu * .24 : 0), m - d], [a + RL, m - d], [a + RL, m + d], [a - (n.shape === 'diamond' ? n.wu * .24 : 0), m + d]].map(([u, w]) => xy(u, w)); [e.x, e.y] = xy(a + RL + 8 * z + (lr ? e.th : e.tw) / 2, m); e.p.forEach(([x, y]) => see(x, y, 4, 4)); if (e.tl.length) see(e.x, e.y, e.tw, e.th); });
    if (n.note) { const q = n.note, s = q.left ? -1 : 1; [q.x, q.y] = xy(n.u + s * (n.wu / 2 + 34 * z + (lr ? q.h : q.w) / 2), mid(n.r)); see(q.x, q.y, q.w, q.h); }
  });

  /* 绘制 */
  const paint = (ox, oy, hits = []) => {
    const X = ox - bb[0], Y = oy - bb[1], mv = ([x, y]) => [x + X, y + Y], drawn = M.edges.filter((e) => e.kind !== 'none'), W = (e) => (e.kind === 'thick' ? k.W.hero : e.hot ? k.W.mid * 1.1 : 1.6) * Math.sqrt(z), ink = (e) => (e.hot ? S.hotLine : S.line); let lines = '', heads = '', words = '', back = '', rims = ''; const rank = ranks(N, lr, M.dir), at = (e) => Math.max(rank.get(e.v) || 1, rank.get(e.w) || 1), tier = (q) => (q.hot ? 'hero' : 'context'); const segs = drawn.flatMap((e) => e.p.slice(1).map((b, i) => [mv(e.p[i]), mv(b)]));
    drawn.sort((a, b) => !!a.hot - !!b.hot).forEach((e) => {
      const p = e.p.map(mv), dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, w = W(e), c = ink(e), [mb, sb] = marker(e.b, p.at(-1), dir(p.at(-2), p.at(-1)), c, w, z), [ma, sa] = marker(e.a, p[0], dir(p[1], p[0]), c, w, z), trim = (i, j, s) => { const [a, b] = [p[i], p[j]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(s, l * .9) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
      const q = [trim(0, 1, sa), ...p.slice(1, -1), trim(p.length - 1, p.length - 2, sb)]; const en = `edge-${e.v}-${e.w}`; lines += k.hook(en, at(e), 'edge', tier(e), seg(bend(q, 12 * z), c, w, e.kind === 'dash' ? `stroke-dasharray="${k.f(7 * z)} ${k.f(6 * z)}"` : '')); heads += k.hook(`${en}-tip`, at(e), 'mark', tier(e), ma + mb);
      if (e.tl.length) { const [x, y] = mv([e.x, e.y]); back += patch(x, y, e.tw + 12 * z, e.th + 2 * z); words += k.hook(`${en}-label`, at(e), 'label', tier(e), txt(x, y, e.tl, lsz, e.hot ? 700 : 500, { lh: lsz * 1.34, fill: e.hot ? S.hotText : C.body })); }
      // 端点旁的数量标注（类图）
      [[e.la, p[0], p[1]], [e.lb, p.at(-1), p.at(-2)]].forEach(([t, a, b]) => { if (!t) return; const d = dir(a, b) * Math.PI / 180, vert = Math.abs(Math.sin(d)) > .7, o = 14 * z + lsz * .5, fs = F(z, 20), hw = k.measure(t, fs, 700) / 2, spot = (s) => (vert ? [a[0] + s * (10 * z + hw), a[1] + Math.sin(d) * o] : [a[0] + Math.cos(d) * Math.max(o, hw + 8 * z), a[1] + s * (4 * z + fs * .6)]), free = ([x, y]) => segs.every(([m, n]) => Math.max(m[0], n[0]) < x - hw - 3 * z || Math.min(m[0], n[0]) > x + hw + 3 * z || Math.max(m[1], n[1]) < y - fs * .55 || Math.min(m[1], n[1]) > y + fs * .55), all = (vert ? [1, -1] : [-1, 1]).map(spot), [x, y] = all.find(free) || all[0]; words += k.hook(`${en}-count`, at(e), 'label', 'context', txt(x, y, [t], fs, 700, { fill: C.body })); });
    });
    // 分组：浅底加细线，标题嵌在上边线的缺口里，缺口避开穿过边线的连线
    [...G].sort((a, b) => b.d0 - a.d0 || 0).forEach((q) => {
      const [x0, y0] = mv([q.x0, q.y0]), [x1, y1] = mv([q.x1, q.y1]), r = S.r && Math.min(S.r + cp * .5, 18), tw = q.title ? k.measure(q.title, gsz, 700) : 0, busy = segs.filter(([a, b]) => Math.abs(a[0] - b[0]) < 1 && Math.min(a[1], b[1]) < y0 + 10 * z && Math.max(a[1], b[1]) > y0 - 10 * z).map(([a]) => a[0]).concat(hits), far = (x) => Math.min(99 * z, ...busy.map((v) => Math.max(x - v, v - x - tw))), room = x1 - x0 - tw - 24 * z, lip = Math.max(24 * z, r + 16 * z), spots = Array.from({ length: 41 }, (_, i) => x0 + lip + Math.max(0, room - lip) * i / 40), tx = spots.find((x) => far(x) >= 16 * z + 10) ?? spots.reduce((a, b) => (far(b) > far(a) + .5 ? b : a)); // 标题两侧各留 16px，不许连线进入；找不到时取离连线最远处
      const c = q.hot ? S.hotLine : C.grey(.72), sw = q.hot ? k.W.mid : k.W.line; back += k.hook(`group-${q.id}`, 0, 'panel', 'support', k.rect(x0, y0, x1 - x0, y1 - y0, `rx="${r}" ${S.wash}`)); const a = `A${r} ${r} 0 0 1`;
      rims += k.hook(`group-${q.id}-rim`, 0, 'panel', q.hot ? 'context' : 'support', `<path d="M${k.f(tx + tw + 10 * z)} ${k.f(y0)}H${k.f(x1 - r)}${a} ${k.f(x1)} ${k.f(y0 + r)}V${k.f(y1 - r)}${a} ${k.f(x1 - r)} ${k.f(y1)}H${k.f(x0 + r)}${a} ${k.f(x0)} ${k.f(y1 - r)}V${k.f(y0 + r)}${a} ${k.f(x0 + r)} ${k.f(y0)}H${k.f(tx - 10 * z)}" fill="none" stroke="${c}" stroke-width="${sw}"/>`); if (tw) words += k.hook(`group-${q.id}-title`, 0, 'label', 'support', `<g data-keep>${txt(tx, y0, [q.title], gsz, 700, { anchor: 'start', fill: q.hot ? S.hotText : C.ink })}</g>`);
    });
    let body = ''; N.forEach((n) => { const [x, y] = mv([n.x, n.y]); if (n.sub) n.hits = drawn.flatMap((e) => [e.v === n.id && mv(e.p[0])[0], e.w === n.id && mv(e.p.at(-1))[0]]).filter(Boolean); body += k.hook(`node-${n.id}`, rank.get(n.id) || 1, 'node', tier(n), n.draw(x, y), { origin: [x, y] }); if (n.note) { const q = n.note, [a, b] = mv([q.x, q.y]), s = q.left ? 1 : -1, bar = a - q.w / 2, e = lr ? [x, y + (q.left ? -1 : 1) * n.H / 2, x, b - (q.left ? -1 : 1) * (q.h / 2 + 4 * z)] : [x - s * n.W / 2, y, a + s * (q.w / 2 + 4 * z), y]; body += k.hook(`node-${n.id}-note`, rank.get(n.id) || 1, 'annot', 'context', `<path d="M${k.f(e[0])} ${k.f(e[1])}L${k.f(e[2])} ${k.f(e[3])}" fill="none" stroke="${S.line}" stroke-width="${k.W.line}" stroke-dasharray="2 6" stroke-linecap="round"/>` + `<path d="M${k.f(bar)} ${k.f(b - q.h / 2)}V${k.f(b + q.h / 2)}" stroke="${S.line}" stroke-width="2" fill="none"/>` + txt(bar + 12 * z, b, q.l, q.sz, 400, { lh: q.sz * 1.45, anchor: 'start', fill: C.body })); } });
    const [bk1, bk2] = [back.match(/<rect[^>]*data-cut[^>]*>/g)?.join('') || '', back.replace(/<rect[^>]*data-cut[^>]*>/g, '')]; return lines + bk1 + bk2 + rims + heads + body + words;
  };
  return { w: bb[2] - bb[0], h: bb[3] - bb[1], paint };
}
/* ---------- 解析：公共部分 ---------- */
const DIRS = { TD: 'TB', TB: 'TB', BT: 'BT', LR: 'LR', RL: 'RL' }, ID = '(?:[\\p{L}\\p{N}_]|[.\\-\\/](?=[\\p{L}\\p{N}_]))+', IDX = new RegExp(`^${ID}`, 'u');
const model = (dir) => ({ dir: DIRS[dir] || 'TB', nodes: new Map(), edges: [], groups: new Map(), box: plain, even: true });
const node = (M, id, group, init) => { let n = M.nodes.get(id); if (!n) M.nodes.set(id, n = { id, text: id, shape: 'rect', ...init }); if (!n.parent && group) n.parent = group; return n; };
const CLASSY = /^(classDef|style|linkStyle|click|link|links|callback|href)\b/;
/** class A,B hot；:::hot 与 :::ghost 有含义，其余类名忽略 */
const tag = (M, ids, cls) => ids.forEach((id) => cls.split(/[\s,]+/).forEach((c) => { const n = M.groups.get(id) || M.nodes.get(id); if (n && (c === 'hot' || c === 'ghost')) n[c] = true; }));
/** 收尾：分组引用改连组内的代表节点，空组改成普通节点，标出主角和强调路径 */
function settle(M, hot) {
  const kids = (id) => [...M.nodes.values()].filter((n) => { for (let p = n.parent; p; p = M.groups.get(p)?.parent) if (p === id) return true; return false; });
  [...M.groups.values()].forEach((g) => { const ref = M.nodes.get(g.id); if (ref) { g.hot ||= ref.hot; M.nodes.delete(g.id); } });
  for (let again = true; again;) { again = false; [...M.groups.values()].forEach((g) => { if (kids(g.id).length) return; M.groups.delete(g.id); M.nodes.set(g.id, { id: g.id, text: g.title || g.id, shape: 'rect', parent: g.parent, hot: g.hot }); again = true; }); }
  const bare = (s) => s.replace(/\s+/g, '');
  hot.forEach((h) => { const m = h.match(/^(.+?)\s*->\s*(.+)$/), all = [...M.nodes.values(), ...M.groups.values()], hit = m ? M.edges.filter((e) => e.v === m[1] && e.w === m[2]) : all.filter((n) => n.id === h || bare((n.text ?? n.title).split('\n')[0]) === bare(h)); k.need(hit.length, `hot 找不到「${h}」；可用：${all.map((n) => n.id).slice(0, 24).join('、')}`); hit.forEach((n) => { n.hot = true; }); });
  M.edges.forEach((e) => { if (e.kind === 'thick') { e.hot = true; [e.v, e.w].forEach((id) => { const n = M.nodes.get(id); if (n) n.on = true; }); } });
  const pick = (id, out) => { const l = kids(id), own = new Set(l.map((n) => n.id)), free = l.filter((n) => !M.edges.some((e) => (out ? e.v === n.id && own.has(e.w) : e.w === n.id && own.has(e.v)))); return (free.length ? (out ? free.at(-1) : free[0]) : l[0]).id; };
  M.edges = M.edges.filter((e) => { const inner = (a, b) => M.groups.has(a) && (a === b || kids(a).some((n) => n.id === b)); if (inner(e.v, e.w) || inner(e.w, e.v)) return false; return true; });
  /* 子图写了自己的 direction，且没有连线直接连到组内节点时，单独排版后作为一个整块放入 */
  [...M.groups.values()].filter((g) => g.dir && g.dir !== M.dir).forEach((g) => {
    if (!M.groups.has(g.id)) return; const own = new Set(kids(g.id).map((n) => n.id)), subs = [...M.groups.values()].filter((q) => { for (let p = q.parent; p; p = M.groups.get(p)?.parent) if (p === g.id) return true; return false; }), names = new Set([...own, ...subs.map((q) => q.id)]); if (M.edges.some((e) => names.has(e.v) !== names.has(e.w))) return;
    const sub = { ...M, dir: g.dir, nodes: new Map([...M.nodes].filter(([id]) => own.has(id))), groups: new Map([g, ...subs].map((q) => [q.id, q === g ? { ...g, parent: undefined } : q])), edges: M.edges.filter((e) => names.has(e.v)) };
    settle(sub, []); own.forEach((id) => M.nodes.delete(id)); subs.forEach((q) => M.groups.delete(q.id)); M.groups.delete(g.id); M.edges = M.edges.filter((e) => !names.has(e.v)); M.nodes.set(g.id, { id: g.id, text: g.title, shape: 'block', sub, parent: g.parent, on: g.hot });
  });
  M.edges.forEach((e) => { if (M.groups.has(e.v)) { e.gv = e.v; e.v = pick(e.gv, 1); e.v2 = pick(e.gv, 0); } if (M.groups.has(e.w)) { e.gw = e.w; e.w = pick(e.gw, 0); e.w2 = pick(e.gw, 1); } });
  return M;
}

/* ---------- flowchart ---------- */
const OPEN = [['(((', ')))', 'dbl'], ['((', '))', 'circle'], ['([', '])', 'pill'], ['[(', ')]', 'cyl'], ['[[', ']]', 'sub'], ['{{', '}}', 'hex'], ['[/', '/]', 'lean', '\\]', 'trap'], ['[\\', '\\]', 'lean', '/]', 'trap'], ['[', ']', 'rect'], ['(', ')', 'round'], ['{', '}', 'diamond'], ['>', ']', 'flag']];
const NAMED = { rect: 'rect', proc: 'rect', process: 'rect', rounded: 'round', event: 'round', stadium: 'pill', pill: 'pill', terminal: 'pill', diam: 'diamond', diamond: 'diamond', decision: 'diamond', question: 'diamond', circle: 'circle', circ: 'circle', 'dbl-circ': 'dbl', cyl: 'cyl', cylinder: 'cyl', db: 'cyl', database: 'cyl', subproc: 'sub', subprocess: 'sub', subroutine: 'sub', hex: 'hex', hexagon: 'hex', prepare: 'hex', 'lean-r': 'lean', 'lean-l': 'lean', 'in-out': 'lean', odd: 'flag' };
function flow(rows, head) {
  const M = model(head.t.trim().split(/[\s;]+/)[1]?.toUpperCase()), stack = []; let auto = 0;
  /** 按分号切句；引号、括号和竖线内的分号不算 */
  const split = (t) => { const out = ['']; let q = false, d = 0; for (const c of t) { if (c === '"') q = !q; if (!q && '[({'.includes(c)) d++; if (!q && '])}'.includes(c)) d--; if (c === ';' && !q && d <= 0 && !/[#&]\w+$/.test(out.at(-1))) out.push(''); else out[out.length - 1] += c; } return out.map((s) => s.trim()).filter(Boolean); };
  const close = (s, from, ends) => { let q = false, d = 0; const o = s[from - 1], c = { '[': ']', '(': ')', '{': '}' }[o]; for (let i = from; i < s.length; i++) { if (s[i] === '"') q = !q; if (q) continue; const e = ends.find((x) => s.startsWith(x, i)); if (e && d <= 0) return [i, e]; if (s[i] === o) d++; else if (s[i] === c) d--; } return null; };
  const one = (st) => {
    const m = st.s.match(IDX); if (!m) return null; const id = m[0]; st.s = st.s.slice(id.length); const n = node(M, id, stack.at(-1));
    const meta = st.s.match(/^@\{([^}]*)\}/); if (meta) { st.s = st.s.slice(meta[0].length); const v = (key) => meta[1].match(new RegExp(`\\b${key}\\s*:\\s*("[^"]*"|[^,]+)`))?.[1]; if (v('shape')) n.shape = NAMED[tidy(v('shape'))] || 'rect'; if (v('label')) n.text = tidy(v('label')); }
    else { const o = OPEN.find((q) => st.s.startsWith(q[0])); if (o) { const ends = [o[1], o[3]].filter(Boolean), hit = close(st.s, o[0].length, ends); if (!hit) bad(st.n, `「${id}」的括号没有成对`); n.text = tidy(st.s.slice(o[0].length, hit[0])) || id; n.shape = hit[1] === o[3] ? o[4] : o[2]; n.back = o[0] === '[\\'; st.s = st.s.slice(hit[0] + hit[1].length); } }
    for (let c; (c = st.s.match(/^\s*:::([\w-]+)/));) { st.s = st.s.slice(c[0].length); st.tags.push([id, c[1]]); } return id;
  };
  const many = (st) => { const l = []; for (;;) { st.s = st.s.trimStart(); const id = one(st); if (!id) bad(st.n, `无法识别「${st.s.slice(0, 24) || st.raw}」，此处应为节点`); l.push(id); const m = st.s.match(/^\s*&\s*/); if (!m) return l; st.s = st.s.slice(m[0].length); } };
  const H = { '>': 'tip', '<': 'tip', x: 'x', o: 'o', '': '' };
  const link = (st) => {
    const s = st.s.trimStart().replace(/^[\w-]+@(?=[<xo]?[-=~])/, ''), take = (n, e) => { st.s = s.slice(n); const p = st.s.match(/^\s*\|((?:"[^"]*"|[^|])*)\|/); if (p) { st.s = st.s.slice(p[0].length); e.text = tidy(p[1]); } return e; }; let m;
    if ((m = s.match(/^~{3,}/))) return take(m[0].length, { kind: 'none', len: m[0].length - 2 });
    if ((m = s.match(/^([<xo]?)-(\.+)-(>|[xo](?=[\s|]|$))?/))) return take(m[0].length, { kind: 'dash', a: H[m[1]], b: H[m[3] || ''], len: m[2].length });
    if ((m = s.match(/^([<xo]?)(-{2,}|={2,})(>|[xo](?=[\s|]|$))/)) || (m = s.match(/^([<xo]?)(-{3,}|={3,})()/))) return take(m[0].length, { kind: m[2][0] === '=' ? 'thick' : 'solid', a: H[m[1]], b: H[m[3]], len: Math.max(1, m[2].length - (m[3] ? 1 : 2)) });
    if ((m = s.match(/^([<xo]?)-\.\s*(.+?)\s*(\.+)-(>|[xo](?=[\s|]|$))?/))) return take(m[0].length, { kind: 'dash', a: H[m[1]], b: H[m[4] || ''], len: m[3].length, text: tidy(m[2]) });
    if ((m = s.match(/^([<xo]?)(--|==)\s*(.+?)\s*(-{2,}|={2,})(>|[xo](?=[\s|]|$)|(?<=---|===))/))) return take(m[0].length, { kind: m[2] === '==' ? 'thick' : 'solid', a: H[m[1]], b: H[m[5]], len: Math.max(1, m[4].length - (m[5] ? 1 : 2)), text: tidy(m[3]) });
    return null;
  };
  const tags = []; rows.forEach(({ t, n }) => split(t).forEach((s) => {
    let m; if ((m = s.match(/^subgraph\b\s*(.*)$/))) { const q = m[1].match(/^([^\s["]+)?\s*\[(.*)\]\s*$/), title = tidy(q ? q[2] : m[1]), id = q?.[1] || (/^[^\s"]+$/.test(m[1]) ? m[1] : '') || title || `sub${++auto}`; M.groups.set(id, { id, title, parent: stack.at(-1) }); stack.push(id); return; }
    if (/^end$/.test(s)) { if (!stack.length) bad(n, '多余的 end'); stack.pop(); return; }
    if ((m = s.match(/^direction\s+(TB|TD|BT|LR|RL)$/i))) { const d = DIRS[m[1].toUpperCase()]; stack.length ? M.groups.get(stack.at(-1)).dir = d : M.dir = d; return; }
    if ((m = s.match(/^class\s+(\S+(?:\s*,\s*\S+)*)\s+([\w-]+)$/))) { tags.push(...m[1].split(',').map((id) => [id.trim(), m[2]])); return; } if (CLASSY.test(s)) return;
    const st = { s, raw: s, n, tags }; let from = many(st); while (st.s.trim()) { const e = link(st); if (!e) bad(n, `无法识别「${st.s.trim().slice(0, 24)}」，此处应为连线`); const to = many(st); from.forEach((v) => to.forEach((w) => M.edges.push({ v, w, ...e }))); from = to; }
  })); if (stack.length) bad(rows.at(-1).n, `子图「${stack.at(-1)}」缺少 end`);
  tags.forEach(([id, c]) => tag(M, [id], c)); return M;
}

/* ---------- stateDiagram ---------- */
function state(rows) {
  const M = model('TB'), stack = [{ id: '', part: 0 }], tags = []; let hold = null; const base = { shape: 'round' };
  const ref = (raw, out) => { let id = raw.trim(); const c = id.match(/^(.*?):::([\w-]+)$/); if (c) { id = c[1]; tags.push([id, c[2]]); } const at = stack.at(-1), g = at.id || undefined; if (id === '[*]') { id = `[*]${out ? 's' : 'e'}${at.id}#${at.part}`; node(M, id, g, { shape: out ? 'start' : 'end', text: '' }); return id; } if (!M.groups.has(id)) node(M, id, g, base); return id; };
  const label = (id, s) => { const g = M.groups.get(id); if (g) { g.title = tidy(s); return; } const n = node(M, id, stack.at(-1).id || undefined, base); (n.lines ||= []).push(tidy(s)); };
  rows.forEach(({ t, n }) => {
    const s = t.trim(); let m; if (hold) { if (/^end\s*note$/i.test(s)) { hold.n.note = { text: tidy(hold.l.join('\n')), left: hold.left }; hold = null; } else hold.l.push(s); return; }
    if (s === '}') { if (stack.length < 2) bad(n, '多余的 }'); stack.pop(); return; } if (s === '--') { stack.at(-1).part++; return; }
    if ((m = s.match(/^direction\s+(TB|TD|BT|LR|RL)$/i))) { const d = DIRS[m[1].toUpperCase()]; stack.length > 1 ? M.groups.get(stack.at(-1).id).dir = d : M.dir = d; return; }
    if ((m = s.match(/^note\s+(left|right)\s+of\s+(\S+?)\s*(?::\s*(.*))?$/i))) { const q = node(M, m[2], stack.at(-1).id || undefined, base), left = m[1].toLowerCase() === 'left'; if (m[3]) q.note = { text: tidy(m[3]), left }; else hold = { n: q, left, l: [] }; return; }
    if ((m = s.match(/^class\s+(\S+(?:\s*,\s*\S+)*)\s+([\w-]+)$/))) { tags.push(...m[1].split(',').map((id) => [id.trim(), m[2]])); return; } if (CLASSY.test(s) || /^(hide|scale)\b/.test(s)) return;
    if ((m = s.match(/^state\s+(?:"([^"]*)"\s+as\s+)?([^\s{<[]+)\s*(?:(?:<<|\[\[)(choice|fork|join)(?:>>|\]\]))?\s*(\{)?$/))) {
      const [, name, id, kind, open] = m, up = stack.at(-1).id || undefined; if (open) { const old = M.nodes.get(id); M.nodes.delete(id); M.groups.set(id, { id, title: tidy(name || old?.lines?.[0] || id), parent: up }); stack.push({ id, part: 0 }); return; }
      const q = node(M, id, up, base); if (kind) { q.shape = kind === 'choice' ? 'choice' : 'bar'; q.text = ''; } if (name) q.name = tidy(name); return;
    }
    if ((m = s.match(/^(.+?)\s*-->\s*(.+?)(?:\s*:\s*(.*))?$/))) { const v = ref(m[1], 1), w = ref(m[2], 0); M.edges.push({ v, w, kind: 'solid', a: '', b: 'tip', len: 1, text: m[3] ? tidy(m[3]) : '' }); return; }
    if ((m = s.match(/^(\S+)\s*:\s*(.+)$/))) { label(m[1], m[2]); return; } if (/^\S+$/.test(s)) { ref(s, 1); return; } bad(n, `无法识别「${s.slice(0, 30)}」`);
  });
  if (stack.length > 1) bad(rows.at(-1).n, `复合状态「${stack.at(-1).id}」缺少 }`);
  // 英文 id 只作代号，有描述时显示描述；中文 id 本身就是名称，保留在首行
  M.nodes.forEach((q) => { if (['start', 'end', 'choice', 'bar'].includes(q.shape)) return; const l = q.lines || [], name = q.name || (/[^\x00-\x7f]/.test(q.id) || l.length > 1 || !l.length ? q.id : null); q.text = [name, ...l].filter(Boolean).join('\n'); if (!name) q.text = l[0]; });
  M.nodes.forEach((q) => { if (q.shape === 'bar') { const d = (f) => M.edges.filter((e) => e[f] === q.id).length; q.deg = Math.max(d('v'), d('w'), 1); } }); tags.forEach(([id, c]) => tag(M, [id], c)); return M;
}

/* ---------- 表格节点：ER 实体和类 ---------- */
/** secs 为若干段，每段若干行，每行 [文字, 字重, 颜色键, 等宽?]；列宽取各列最宽 */
function table(n, z) {
  const a = F(z, 24), b = F(z, 20, 20), rh = b * 1.68, pad = 20 * z, gap = 22 * z, cols = Math.max(1, ...n.secs.flat().map((r) => r.length)), ww = (c) => (c ? k.measure(c[0], b, c[1], c[3] ? '--mono' : '--sans') : 0), cw = Array.from({ length: cols }, (_, i) => Math.max(0, ...n.secs.flat().map((r) => ww(r[i])))), body = sum(cw.filter(Boolean)) + gap * (cw.filter(Boolean).length - 1), hh = (n.kind ? 70 : 54) * z, tw = k.measure(n.text, a, 800, face(S.ds)) + (n.icon ? a * 1.6 : 0), secs = n.secs.filter((s) => s.length), id = k.id('t');
  n.table = true; n.shape = 'rect'; n.W = Math.max(tw, body, 150 * z) + pad * 2; n.H = hh + sum(secs.map((s) => s.length * rh + 14 * z)) + (secs.length ? 0 : 4 * z);
  n.draw = (x, y) => {
    const l = x - n.W / 2, t = y - n.H / 2, r = Math.min(S.r, 6), hair = C.grey(.84), rim = n.hot ? S.hotLine : S.rim, ink = n.hot ? S.on : C.ink, spread = cols > 2 ? (n.W - pad * 2 - body) / Math.max(1, cw.filter(Boolean).length - 1) : 0; let s = k.rect(l, t, n.W, n.H, `id="${id}" rx="${r}" ${S.fill} stroke="${rim}" stroke-width="${n.hot ? 2 : S.bw}"`);
    const cap = `M${k.f(l)} ${k.f(t + hh)}V${k.f(t + r)}A${r} ${r} 0 0 1 ${k.f(l + r)} ${k.f(t)}H${k.f(l + n.W - r)}A${r} ${r} 0 0 1 ${k.f(l + n.W)} ${k.f(t + r)}V${k.f(t + hh)}Z`; s += n.hot ? `<path d="${cap}" fill="${S.A}"/>` : `<path d="${cap}" fill="${C.ink}" fill-opacity="${C.dark ? .12 : .07}"/>`; s += `<path d="M${k.f(l)} ${k.f(t + hh)}H${k.f(l + n.W)}" fill="none" stroke="${n.hot ? S.hotLine : C.ink}" stroke-width="${n.hot ? 2 : 1.8}"/>`;
    if (n.kind) s += txt(l + pad, t + 19 * z, [n.kind], F(z, 20, 20), 400, { anchor: 'start', fill: n.hot ? S.on : C.body, inside: id, mono: 1 }); s += k.T(l + pad, t + (n.kind ? 45 : 28) * z, n.text, { size: k.f(a), cls: `w8${S.ds ? ' ds' : ''}`, anchor: 'start', fill: ink, inside: id, icon: n.icon });
    let v = t + hh; secs.forEach((q, i) => { if (i) s += `<path d="M${k.f(l)} ${k.f(v)}H${k.f(l + n.W)}" fill="none" stroke="${rim}" stroke-width="${k.W.line}"/>`; v += 7 * z; q.forEach((row, j) => { if (j) s += `<path d="M${k.f(l + pad)} ${k.f(v)}H${k.f(l + n.W - pad)}" fill="none" stroke="${hair}" stroke-width="1"/>`; let c = l + pad; cw.forEach((w, m) => { if (!w) return; if (row[m]?.[0]) s += txt(c, v + rh / 2, [row[m][0]], b, row[m][1], { anchor: 'start', fill: { ink: C.ink, body: C.body, hot: S.hotText }[row[m][2]], mono: row[m][3], inside: id }); c += w + gap + spread; }); v += rh; }); v += 7 * z; }); return s;
  };
}
function er(rows) {
  const M = { ...model('TB'), box: table, lead: 46, even: false }, E = '("[^"]+"|[\\p{L}\\p{N}_][\\p{L}\\p{N}_-]*?)', rel = new RegExp(`^${E}\\s*([|}][|o])(--|\\.\\.)([|o][|{])\\s*${E.replace('*?', '*')}\\s*(?::\\s*(.*))?$`, 'u'), ent = new RegExp(`^${E.replace('*?', '*')}\\s*(?:\\[\\s*("[^"]*"|[^\\]]*)\\s*\\])?\\s*(?::::([\\w-]+))?\\s*(\\{)?\\s*(\\})?$`, 'u'); let cur = null; const un = (s) => s.replace(/^"|"$/g, ''), get = (id) => node(M, un(id), null, { secs: [[]] }), tags = [];
  const end = (max, min) => `er:${max}${min}`, ATTR = /\S+\s+[^\s"]+(?:\s+(?:PK|FK|UK)\b(?:\s*,\s*(?:PK|FK|UK)\b)*)?(?:\s+"[^"]*")?/g;
  // 属性可以和花括号写在同一行，先拆成一行一条
  let open = false; rows = rows.flatMap(({ t, n }) => { let s = t.trim(); const out = [], m = !open && s.match(/^((?:[^{}|"]|"[^"]*")*\{)(.*)$/); if (m) { out.push(m[1]); open = true; s = m[2].trim(); } if (open) { const shut = s.endsWith('}'); if (shut) s = s.slice(0, -1).trim(); if (s) { const l = s.match(ATTR) || [], pack = (x) => x.replace(/\s+/g, ''); out.push(...(pack(l.join('')) === pack(s) ? l : [s])); } if (shut) { out.push('}'); open = false; } } else if (!m) out.push(s); return out.map((x) => ({ t: x, n })); });
  rows.forEach(({ t, n }) => {
    const s = t.trim(); let m; if (cur) { if (s === '}') { cur = null; return; } m = s.match(/^(\S+)\s+(\S+?)(?:\s+((?:PK|FK|UK)(?:\s*,\s*(?:PK|FK|UK))*))?(?:\s+"(.*)")?$/); if (!m) bad(n, `属性应写成「类型 名称 [PK|FK|UK] ["说明"]」，当前为「${s.slice(0, 30)}」`); const key = m[3]?.replace(/\s+/g, ''); cur.secs[0].push([[m[2], key?.includes('PK') ? 700 : 500, 'ink'], [m[1], 400, 'body', 1], [key || '', 700, 'body'], [tidy(m[4]), 400, 'body']]); return; }
    if ((m = s.match(/^direction\s+(TB|TD|BT|LR|RL)$/i))) { M.dir = DIRS[m[1].toUpperCase()]; return; } if ((m = s.match(/^class\s+(\S+(?:\s*,\s*\S+)*)\s+([\w-]+)$/))) { tags.push(...m[1].split(',').map((id) => [id.trim(), m[2]])); return; } if (CLASSY.test(s)) return;
    if ((m = s.match(rel))) { get(m[1]); get(m[5]); M.edges.push({ v: un(m[1]), w: un(m[5]), kind: m[3] === '..' ? 'dash' : 'solid', a: end(m[2][0] === '}' ? 'n' : '1', m[2][1] === 'o' ? '0' : '1'), b: end(m[4][1] === '{' ? 'n' : '1', m[4][0] === 'o' ? '0' : '1'), len: 1, text: tidy(m[6]) }); return; }
    if ((m = s.match(ent))) { const q = get(m[1]); if (m[2]) q.text = tidy(m[2]); if (m[3]) tags.push([q.id, m[3]]); if (m[4] && !m[5]) cur = q; return; } bad(n, `无法识别「${s.slice(0, 30)}」`);
  }); if (cur) bad(rows.at(-1).n, `实体「${cur.id}」缺少 }`); tags.forEach(([id, c]) => tag(M, [id], c)); return M;
}
function klass(rows) {
  const M = { ...model('TB'), box: table, lead: 40, even: false }, Q = `(\`[^\`]+\`|${ID})(?:~([^~]+(?:~[^~]*~)?)~)?`, rel = new RegExp(`^${Q}\\s*(?:"([^"]*)"\\s*)?(<\\|(?=--|\\.\\.)|[<*o](?=--|\\.\\.))?(--|\\.\\.)(\\|>|[>*]|o(?=[\\s"]))?\\s*(?:"([^"]*)"\\s*)?${Q}\\s*(?::\\s*(.*))?$`, 'u'), decl = new RegExp(`^class\\s+${Q}(?:\\s*\\[\\s*"([^"]*)"\\s*\\])?\\s*(?::::([\\w-]+))?\\s*(\\{)?\\s*(\\})?$`, 'u'), mem = new RegExp(`^${Q}\\s*:\\s*(.+)$`, 'u'), un = (s) => s.replace(/`/g, ''), gen = (s) => s.replace(/~([^~]*)~/g, '<$1>').replace(/~([^~]*)~/g, '<$1>'), tags = [], ns = []; let cur = null;
  const get = (id, g) => { const n = node(M, un(id), ns.at(-1), { secs: [[], []] }); if (g) n.text = `${n.id}<${gen(g)}>`; return n; }, END = { '<|': 'tri', '|>': 'tri', '<': 'vee', '>': 'vee', '*': 'dia', o: 'odia' };
  const add = (n, s) => { const a = s.match(/^<<(.+)>>$/); if (a) { n.kind = `«${a[1]}»`; return; } const v = s.match(/^([+\-#~])?\s*(.*?)([*$])?$/), fn = /\(.*\)/.test(v[2]); n.secs[fn ? 1 : 0].push([[v[1] || '', 400, 'body', 1], [gen(v[2]).replace(/\)\s*:?\s*(?=\S)/, ') : '), 500, 'ink']]); };
  rows.forEach(({ t, n }) => {
    const s = t.trim().replace(/;$/, ''); let m; if (cur) { if (s === '}') cur = null; else add(cur, s); return; } if (s === '}' && ns.length) { ns.pop(); return; }
    if ((m = s.match(/^direction\s+(TB|TD|BT|LR|RL)$/i))) { M.dir = DIRS[m[1].toUpperCase()]; return; } if ((m = s.match(/^namespace\s+(\S+)\s*\{$/))) { M.groups.set(m[1], { id: m[1], title: m[1] }); ns.push(m[1]); return; }
    if ((m = s.match(/^note\s+for\s+(\S+)\s+"(.*)"$/))) { get(m[1]).note = { text: tidy(m[2]) }; return; } if (/^note\b/.test(s)) return;
    if ((m = s.match(/^<<(.+)>>\s+(\S+)$/))) { get(m[2]).kind = `«${m[1]}»`; return; }
    if ((m = s.match(decl))) { const q = get(m[1], m[2]); if (m[3]) q.text = tidy(m[3]); if (m[4]) tags.push([q.id, m[4]]); if (m[5] && !m[6]) cur = q; return; }
    if ((m = s.match(rel))) { get(m[1], m[2]); get(m[8], m[9]); M.edges.push({ v: un(m[1]), w: un(m[8]), kind: m[5] === '..' ? 'dash' : 'solid', a: END[m[4]] || '', b: END[m[6]] || '', la: m[3], lb: m[7], len: 1, text: tidy(m[10]) }); return; }
    if ((m = s.match(/^(?:cssClass\s+"([^"]+)"|class\s+(\S+))\s+([\w-]+)$/))) { tags.push(...(m[1] || m[2]).split(',').map((id) => [id.trim(), m[3]])); return; } if (CLASSY.test(s)) return;
    if ((m = s.match(mem))) { add(get(m[1], m[2]), m[3].trim()); return; } bad(n, `无法识别「${s.slice(0, 30)}」`);
  }); if (cur) bad(rows.at(-1).n, `类「${cur.id}」缺少 }`); if (M.edges.some((e) => e.la || e.lb)) M.lead = 54; tags.forEach(([id, c]) => tag(M, [id], c)); return M;
}

/* ---------- sequenceDiagram ----------
   不用 dagre：列宽由消息、附注和名称的实际宽度推出，行高由文字行数推出。
   主角可写参与者的 id，或「#3」表示第三条消息 */
const BLOCK = /^(alt|opt|loop|par|critical|break|rect)\b\s*(.*)$/i, ELSE = /^(else|and|option)\b\s*(.*)$/i;
function sequence(rows, head, marks, pics) {
  const A = new Map(), items = [], open = [], boxes = []; let auto = false, no = 1, step = 1, count = 0, box = null;
  const who = (id, name, actor) => { id = id.trim(); let a = A.get(id); if (!a) { A.set(id, a = { id, text: id, i: A.size }); if (box) box.l.push(a); } if (name) a.text = tidy(name); if (actor) a.actor = true; return a; };
  rows.forEach(({ t, n }) => {
    const s = t.trim().replace(/;$/, ''); let m;
    if ((m = s.match(/^(?:create\s+)?(participant|actor)\s+(.+?)(?:\s*@\{.*\})?(?:\s+as\s+(.+))?$/i))) { who(m[2], m[3], m[1].toLowerCase() === 'actor'); return; }
    if ((m = s.match(/^autonumber\b\s*(off|\d+)?\s*(\d+)?/i))) { auto = m[1] !== 'off'; if (+m[1]) no = +m[1]; if (+m[2]) step = +m[2]; return; } if (/^(destroy|links?|properties|details|title)\b/i.test(s)) return;
    if ((m = s.match(/^box\b\s*(.*)$/i))) { boxes.push(box = { t: tidy(m[1].replace(/^(rgba?\([^)]*\)|hsla?\([^)]*\)|#[0-9a-f]{3,8}\b|transparent\b|[A-Z][a-zA-Z]+(?=\s))\s*/, '')), l: [] }); open.push('box'); return; }
    if ((m = s.match(BLOCK))) { const b = { k: 'open', op: m[1].toLowerCase(), t: m[1].toLowerCase() === 'rect' ? '' : tidy(m[2]) }; items.push(b); open.push(b); return; } if ((m = s.match(ELSE))) { if (!open.length || open.at(-1) === 'box') bad(n, `${m[1]} 不在控制框内`); items.push({ k: 'else', t: tidy(m[2]), of: open.at(-1) }); return; }
    if (/^end$/i.test(s)) { const b = open.pop(); if (!b) bad(n, '多余的 end'); if (b === 'box') box = null; else items.push({ k: 'close', of: b }); return; }
    if ((m = s.match(/^(activate|deactivate)\s+(.+)$/i))) { items.push({ k: m[1].toLowerCase() === 'activate' ? 'on' : 'off', a: who(m[2]) }); return; }
    if ((m = s.match(/^note\s+(left of|right of|over)\s+([^:]+?)\s*:\s*(.*)$/i))) { const l = m[2].split(',').map((x) => who(x)); items.push({ k: 'note', pos: m[1].toLowerCase().split(' ')[0], a: l[0], b: l.at(-1), t: tidy(m[3]) }); return; }
    if ((m = s.match(/^(.+?)\s*(<<-->>|<<->>|-->>|->>|--x|-x|--\)|-\)|-->|->)\s*([+-]?)\s*([^:]+?)\s*(?::\s*(.*))?$/))) { const a = who(m[1]), b = who(m[4]), q = { k: 'msg', a, b, dash: m[2].includes('--'), head: /x$/.test(m[2]) ? 'x' : /\)$/.test(m[2]) ? 'vee' : />>$/.test(m[2]) ? 'tip' : '', both: m[2].startsWith('<<'), t: tidy(m[5]), i: ++count }; if (auto) { q.no = no; no += step; } items.push(q); if (m[3] === '+') items.push({ k: 'on', a: b, at: q }); if (m[3] === '-') items.push({ k: 'off', a, at: q }); return; }
    bad(n, `无法识别「${s.slice(0, 30)}」`);
  });
  if (open.length) bad(rows.at(-1).n, '控制框缺少 end'); const L = [...A.values()]; k.need(L.length, '时序图中没有参与者');
  Object.entries(pics).forEach(([id, src]) => { k.need(A.has(id), `icons 找不到参与者「${id}」`); A.get(id).icon = src; });
  marks.forEach((h) => { const m = h.match(/^#(\d+)$/), q = m ? items.find((x) => x.k === 'msg' && x.i === +m[1]) : L.find((a) => a.id === h || a.text === h); k.need(q, `hot 找不到「${h}」；可写参与者 id 或「#序号」表示第几条消息：${L.map((a) => a.id).join('、')}`); q.hot = true; });
  const make = ({ z, sx, sy }) => {
    const ns = F(z, 24), ms = F(z, 20), hs = F(z, 20), lh = ms * 1.36, n = L.length, gap = Array(n).fill(0), bw = 12 * z, H0 = Math.max(...L.map((a) => { a.l = fold(a.text, 210 * z, ns, 700, S.ds); a.iw = a.icon || a.actor ? ns * 1.3 : 0; a.w = Math.max(wide(a.l, ns, 700, S.ds) + (a.iw ? a.iw + 10 * z : 0) + 40 * z, 128 * z); return a.l.length * ns * 1.3 + 30 * z; }));
    const need = (i, j, w) => { const have = sum(gap.slice(i, j)); if (w > have) for (let q = i; q < j; q++) gap[q] += (w - have) / (j - i); }; for (let i = 0; i < n - 1; i++) gap[i] = (L[i].w + L[i + 1].w) / 2 + 34 * z;
    let padL = 0, padR = 0; const reach = (i, w) => { if (i < n - 1) need(i, i + 1, w + 20 * z); else padR = Math.max(padR, w); };
    items.forEach((q) => {
      if (q.k === 'msg') { const span = Math.abs(q.a.i - q.b.i), w = q.hot ? 800 : 500; q.nw = q.no ? k.measure(String(q.no), hs, 700, '--mono') + 11 * z : 0; q.l = q.t ? fold(q.t, (span > 1 ? 420 : 300) * z, ms, w) : []; q.w = wide(q.l, ms, w); if (span) need(Math.min(q.a.i, q.b.i), Math.max(q.a.i, q.b.i), q.w + q.nw + 56 * z); else reach(q.a.i, 72 * z + q.w + q.nw); }
      if (q.k === 'note') { q.sz = F(z, 20); q.l = fold(q.t, (q.a === q.b ? 230 : 420) * z, q.sz, 400); q.w = wide(q.l, q.sz, 400) + 32 * z; q.h = q.l.length * q.sz * 1.42 + 18 * z; if (q.pos === 'right') reach(q.a.i, q.w + 24 * z); else if (q.pos === 'left') { if (q.a.i) need(q.a.i - 1, q.a.i, q.w + 44 * z); else padL = Math.max(padL, q.w + 24 * z); } else if (q.a !== q.b) need(Math.min(q.a.i, q.b.i), Math.max(q.a.i, q.b.i), q.w - 60 * z); else { if (q.a.i) need(q.a.i - 1, q.a.i, q.w / 2 + 40 * z); reach(q.a.i, q.w / 2 + 14 * z); } }
    });
    let x = 0; L.forEach((a, i) => { a.x = x; x += gap[i] * sx; });
    // 控制框的横向范围取框内出现过的参与者；每嵌套一层多留一圈
    const stack = [], frames = []; let y = H0 + 30 * z * sy, deep = 0; const live = new Map(L.map((a) => [a.id, []])), bars = [], touch = (l, r) => stack.forEach((f) => { f.lo = Math.min(f.lo, l); f.hi = Math.max(f.hi, r); });
    items.forEach((q) => {
      if (q.k === 'open') { const f = { op: q.op, t: q.t, y0: y + 6 * z, lo: 1e9, hi: -1e9, parts: [], d: 0, hot: q.hot }; q.f = f; frames.push(f); stack.push(f); deep = Math.max(deep, stack.length); y = f.y0 + (q.op === 'rect' ? 12 : 44) * z; }
      else if (q.k === 'else') { const f = q.of.f; f.parts.push({ y: y + 8 * z, t: q.t }); y += 50 * z; }
      else if (q.k === 'close') { const f = stack.pop(); f.y1 = y + 4 * z; y = f.y1 + 16 * z * sy; if (stack.length) { const p = stack.at(-1); p.d = Math.max(p.d, f.d + 1); p.lo = Math.min(p.lo, f.lo - 14 * z); p.hi = Math.max(p.hi, f.hi + 14 * z); } }
      else if (q.k === 'msg') { const h = q.l.length * lh; q.ty = y + h / 2 + 4 * z; q.y = y + h + 14 * z; if (q.a === q.b) { q.ty = y + Math.max(h, 34 * z) / 2 + 8 * z; q.y = q.ty - 15 * z; y = q.ty + Math.max(h, 34 * z) / 2 + 18 * z * sy; touch(q.a.x - 24 * z, q.a.x + 72 * z + q.w + q.nw); } else { y = q.y + 26 * z * sy; touch(Math.min(q.a.x, q.b.x) - 24 * z, Math.max(q.a.x, q.b.x) + 24 * z); } q.end = q.a === q.b ? q.y + 30 * z : q.y; }
      else if (q.k === 'note') { const c = q.pos === 'right' ? q.a.x + 20 * z + q.w / 2 : q.pos === 'left' ? q.a.x - 20 * z - q.w / 2 : (q.a.x + q.b.x) / 2; if (q.pos === 'over' && q.a !== q.b) q.w = Math.max(q.w, Math.abs(q.a.x - q.b.x) + 60 * z); q.x = c; q.y = y + q.h / 2; y += q.h + 20 * z * sy; touch(c - q.w / 2 - 12 * z, c + q.w / 2 + 12 * z); }
      else if (q.k === 'on') { const l = live.get(q.a.id); l.push({ a: q.a, y0: q.at ? q.at.end : y - 12 * z, lv: l.length }); }
      else if (q.k === 'off') { const b = live.get(q.a.id).pop(); if (b) { b.y1 = q.at ? q.at.y : y - 22 * z; bars.push(b); } }
    });
    live.forEach((l) => l.forEach((b) => { b.y1 = y; bars.push(b); })); const yEnd = y + 14 * z; let x0 = Math.min(-L[0].w / 2, -padL), x1 = Math.max(L.at(-1).x + L.at(-1).w / 2, L.at(-1).x + padR); frames.forEach((f) => { const tw = k.measure(f.op, hs, 800) + k.measure(f.t || '', hs, 700) + 70 * z; if (f.hi < f.lo) { f.lo = 0; f.hi = 0; } f.hi = Math.max(f.hi, f.lo + tw); x0 = Math.min(x0, f.lo); x1 = Math.max(x1, f.hi); }); const top = boxes.length ? 44 * z : 0;
    const paint = (ox, oy) => {
      const X = (v) => v + ox - x0, Y = (v) => v + oy + top; let life = '', mid = '', cuts = '', wash = '', rims = '', ar = '', out = ''; const msgs = items.filter((q) => q.k === 'msg' || q.k === 'note'), order = (y) => Math.max(1, msgs.filter((q) => q.y <= y + 1).length), tier = (q) => (q.hot ? 'hero' : 'context'); const edge = (a, yy, s) => { const b = bars.filter((q) => q.a === a && yy >= q.y0 - 1 && yy <= q.y1 + 1); return b.length ? s * (bw / 2) + (s > 0 ? Math.max(...b.map((q) => q.lv)) * bw * .6 : 0) : 0; };
      boxes.forEach((b, bi) => { const l = Math.min(...b.l.map((a) => a.x - a.w / 2)) - 14 * z, r = Math.max(...b.l.map((a) => a.x + a.w / 2)) + 14 * z; wash += k.hook(`box-${bi}`, 0, 'panel', 'support', k.rect(X(l), Y(-top + 4), r - l, yEnd + top - 4, `rx="${S.r}" ${S.wash}`)); out += k.hook(`box-${bi}-title`, 0, 'label', 'support', txt(X((l + r) / 2), Y(-top / 2 + 2 * z), [b.t], hs, 700)); });
      L.forEach((a, ai) => {
        life += k.hook(`life-${ai}`, 0, 'axis', 'support', seg(`M${k.f(X(a.x))} ${k.f(Y(H0))}V${k.f(Y(yEnd))}`, a.hot ? S.hotLine : C.grey(.55), a.hot ? 2.4 : 1.6, a.hot ? '' : `stroke-dasharray="${k.f(3 * z)} ${k.f(6 * z)}"`)); const id = k.id('a'), bx = X(a.x - a.w / 2), ink = a.hot ? S.on : C.ink, tw = wide(a.l, ns, 700, S.ds), left = X(a.x) - (tw + (a.iw ? a.iw + 10 * z : 0)) / 2;
        out += k.hook(`actor-${ai}`, 0, 'node', tier(a), k.rect(bx, Y(0), a.w, H0, `id="${id}" rx="${a.actor ? H0 / 2 : S.r}" ${dress(a)}`) + (a.icon ? k.icon(a.icon, left + a.iw / 2, Y(H0 / 2), a.iw, { inside: id, dark: k.on(ink) !== '#FFFFFF' }) : a.actor ? k.circle(left + a.iw / 2, Y(H0 / 2) - a.iw * .22, a.iw * .2, `fill="${ink}"`) + `<path d="M${k.f(left + a.iw * .14)} ${k.f(Y(H0 / 2) + a.iw * .42)}a${k.f(a.iw * .36)} ${k.f(a.iw * .36)} 0 0 1 ${k.f(a.iw * .72)} 0Z" fill="${ink}"/>` : '') + txt(a.iw ? left + a.iw + 10 * z : X(a.x), Y(H0 / 2), a.l, ns, 700, { lh: ns * 1.3, ds: S.ds, anchor: a.iw ? 'start' : 'middle', fill: ink, inside: id }));
      });
      bars.sort((p, q) => p.lv - q.lv).forEach((b, bi) => { const bx = X(b.a.x - bw / 2 + b.lv * bw * .6), at = [bx, Y(b.y0), bw, Math.max(6, b.y1 - b.y0)]; mid += k.hook(`active-${bi}`, order(b.y0), 'mark', b.a.hot ? 'context' : 'support', k.rect(...at, `fill="${C.bg}" data-cut`) + k.rect(...at, b.a.hot ? `fill="${S.A}"${S.weak ? ` stroke="${C.ink}" stroke-width="${k.W.line}"` : ''}` : `fill="${C.ink}" fill-opacity=".16" stroke="${S.line}" stroke-width="${k.W.line}"`)); });
      items.forEach((q) => {
        if (q.k === 'note') { const id = k.id('m'); cuts += k.rect(X(q.x - q.w / 2), Y(q.y - q.h / 2), q.w, q.h, `fill="${C.bg}" data-cut`); out += k.hook(`note-${order(q.y)}`, order(q.y), 'annot', 'context', k.rect(X(q.x - q.w / 2), Y(q.y - q.h / 2), q.w, q.h, `id="${id}" fill="${C.ink}" fill-opacity="${C.dark ? .1 : .06}"`) + `<path d="M${k.f(X(q.x - q.w / 2))} ${k.f(Y(q.y - q.h / 2))}v${k.f(q.h)}" fill="none" stroke="${S.line}" stroke-width="3"/>` + txt(X(q.x), Y(q.y), q.l, q.sz, 400, { lh: q.sz * 1.42, fill: C.body, inside: id })); return; }
        if (q.k !== 'msg') return; const c = q.hot ? S.hotLine : C.dark ? C.grey(.2) : C.grey(.22), w = (q.hot ? 4 : 2) * Math.sqrt(z), self = q.a === q.b, s = q.b.x >= q.a.x ? 1 : -1, xa = X(q.a.x + edge(q.a, q.y, s)), dash = q.dash ? `stroke-dasharray="${k.f(8 * z)} ${k.f(6 * z)}"` : '', wt = q.hot ? 800 : 500, col = q.hot ? S.hotText : C.ink, st = order(q.y), mark = (s) => k.hook(`msg-${st}`, st, 'edge', tier(q), s); let tx, y0 = Y(q.y);
        if (self) { const r = xa + 38 * z, y1 = y0 + 30 * z, [m, d] = marker(q.head, [xa, y1], 180, c, w, z); ar += mark(seg(bend([[xa, y0], [r, y0], [r, y1], [xa + d, y1]], 9 * z), c, w, dash) + m); tx = r + 12 * z; }
        else { const xb = X(q.b.x + edge(q.b, q.y, -s) + (bars.some((b) => b.a === q.b && Math.abs(b.y0 - q.y) < 1) ? 0 : 0)), [m, d] = marker(q.head, [xb, y0], s > 0 ? 0 : 180, c, w, z), [m2, d2] = q.both ? marker('tip', [xa, y0], s > 0 ? 180 : 0, c, w, z) : ['', 0]; ar += mark(seg(`M${k.f(xa + s * d2)} ${k.f(y0)}H${k.f(xb - s * d)}`, c, w, dash) + m + m2); tx = (xa + xb) / 2 - (q.w + q.nw) / 2; }
        if (q.l.length || q.no) cuts += k.rect(tx - 8 * z, Y(q.ty) - q.l.length * lh / 2 + 1, q.w + q.nw + 16 * z, Math.max(1, q.l.length) * lh - 1, `fill="${C.bg}" data-cut`);
        out += k.hook(`msg-${st}-label`, st, 'label', tier(q), (q.no ? txt(tx, Y(q.ty), [String(q.no)], hs, 700, { anchor: 'start', fill: q.hot ? S.hotText : C.body, mono: 1 }) : '') + (q.l.length ? txt(tx + q.nw + q.w / 2, Y(q.ty), q.l, ms, wt, { lh, fill: col }) : ''));
      });
      frames.forEach((f, fi) => {
        const l = X(f.lo), r = X(f.hi), a = Y(f.y0), b = Y(f.y1), c = C.grey(.6), id = k.id('o'), ow = k.measure(f.op, hs, 800) + 26 * z, oh = 30 * z; wash += k.hook(`frame-${fi}`, 0, 'panel', 'support', k.rect(l, a, r - l, b - a, S.wash)); if (f.op === 'rect') return;
        rims += k.hook(`frame-${fi}-rim`, 0, 'panel', 'support', `<path d="M${k.f(l)} ${k.f(a)}H${k.f(r)}V${k.f(b)}H${k.f(l)}V${k.f(a)}" fill="none" stroke="${c}" stroke-width="${k.W.line}"/>`); const tab = (x, y, w, t) => `<path id="${t}" d="M${k.f(x)} ${k.f(y)}h${k.f(w)}v${k.f(oh - 9 * z)}l${k.f(-9 * z)} ${k.f(9 * z)}H${k.f(x)}Z" fill="${C.ink}"/>`;
        const say = (t, x, y) => { if (!t) return; const w = k.measure(t, hs, 700), x0 = x; [...L].sort((p, q) => p.x - q.x).forEach((q) => { const c = X(q.x); if (x - 6 * z < c + 8 * z && x + w + 6 * z > c - 8 * z) x = c + 20 * z; }); if (x + w > r - 6 * z) x = x0; cuts += k.rect(x - 6 * z, y - hs * .66, w + 12 * z, hs * 1.32, `fill="${C.bg}" data-cut`); out += k.hook(`frame-${fi}-label`, 0, 'label', 'support', txt(x, y, [t], hs, 700, { anchor: 'start', fill: C.ink })); };
        cuts += k.rect(l, a, ow, oh, `fill="${C.bg}" data-cut`); out += k.hook(`frame-${fi}-tab`, 0, 'label', 'support', tab(l, a, ow, id) + txt(l + ow / 2 - 3 * z, a + oh / 2, [f.op], hs, 800, { fill: C.bg === '#FFFFFE' ? '#FFFFFF' : C.bg, inside: id })); say(f.t, l + ow + 12 * z, a + oh / 2 + 3 * z);
        f.parts.forEach((p) => { rims += k.hook(`frame-${fi}-part`, 0, 'panel', 'support', `<path d="M${k.f(l)} ${k.f(Y(p.y))}H${k.f(r)}" fill="none" stroke="${c}" stroke-width="${k.W.line}" stroke-dasharray="8 6"/>`); say(p.t, l + 14 * z, Y(p.y) + 22 * z); });
      }); return life + mid + cuts + wash + rims + ar + out;
    };
    return { w: x1 - x0, h: yEnd + top, paint };
  };
  return [make, [...L, ...items].filter((q) => q.hot).length];
}

/* ---------- mindmap ----------
   Reingold–Tilford 紧凑树：每棵子树记下逐层的上下轮廓，相邻子树沿轮廓靠拢，父节点居中 */
function mindmap(rows, head, marks, pics) {
  const stack = [], all = []; let root = null; const SH = [[/\(\(([\s\S]*)\)\)$/, 'circle'], [/\{\{([\s\S]*)\}\}$/, 'hex'], [/\)\)([\s\S]*)\(\($/, 'rect'], [/\)([\s\S]*)\($/, 'rect'], [/\[([\s\S]*)\]$/, 'rect'], [/\(([\s\S]*)\)$/, 'round']];
  rows.forEach(({ t, n }) => {
    const pad = t.match(/^\s*/)[0].replace(/\t/g, '    ').length; let s = t.trim(); if (/^::icon\(/.test(s)) return; let cls = ''; s = s.replace(/\s*:::([\w -]+)$/, (_, c) => { cls = c; return ''; }); const last = all.at(-1); if (!s) { if (/\bhot\b/.test(cls) && last) last.hot = true; return; }
    let text = s; for (const [re] of SH) { const m = s.match(re); if (m && (m.index === 0 || /^[\w.\-\p{L}]+$/u.test(s.slice(0, m.index)))) { text = m[1]; break; } } const q = { text: tidy(text), pad, kids: [], hot: /\bhot\b/.test(cls) };
    while (stack.length && stack.at(-1).pad >= pad) stack.pop(); if (!stack.length) { if (root) bad(n, '思维导图只能有一个根节点'); root = q; q.d = 0; } else { q.up = stack.at(-1); q.d = q.up.d + 1; q.up.kids.push(q); } stack.push(q); all.push(q);
  });
  k.need(root, '思维导图是空的'); Object.entries(pics).forEach(([id, src]) => { const q = all.find((x) => x.text === id); k.need(q, `icons 找不到「${id}」`); q.icon = src; }); marks.forEach((h) => { const q = all.find((x) => x.text === h || x.text.split('\n')[0] === h); k.need(q, `hot 找不到「${h}」；请写节点的文字`); q.hot = true; });
  const lit = (q) => { for (; q; q = q.up) if (q.hot) return true; return false; };
  const make = ({ z, sx, sy, w: W, h: Hh }) => {
    const FS = [[38, 900], [29, 800], [23, 500], [20.5, 400]], font = (q) => { const [s, w] = FS[Math.min(q.d, 3)]; return [F(z, s), q.d && lit(q) && q.d < 3 ? Math.max(w, 700) : w]; };
    all.forEach((q) => { [q.fs, q.fw] = font(q); q.ds = S.ds && q.d < 2; q.l = fold(q.text, [250, 240, 270, 290][Math.min(q.d, 3)] * z, q.fs, q.fw, q.ds); q.iw = q.icon ? q.fs * 1.35 : 0; q.tw = wide(q.l, q.fs, q.fw, q.ds) + (q.iw ? q.iw + 10 * z : 0); q.lh = q.fs * 1.3; q.th = q.l.length * q.lh; });
    // 两侧分配：依次把主支放到叶子较少的一侧，右侧在前；窄画幅或主支只有一两条时只向右展开
    const leaves = (q) => (q.kids.length ? sum(q.kids.map(leaves)) : 1), two = root.kids.length > 2 && !(W && W < Hh * .8), side = [[], []]; if (two) { const total = leaves(root); let acc = 0; root.kids.forEach((q) => { const n = leaves(q); (acc + n / 2 <= total / 2 || !side[0].length ? side[0] : side[1]).push(q); acc += n; }); } else side[0] = [...root.kids];
    const colGap = [96, 76, 60, 52].map((g) => g * z * sx), place = (list) => {
      const colW = []; const wd = (q) => { colW[q.d] = Math.max(colW[q.d] || 0, q.tw); q.kids.forEach(wd); }; list.forEach(wd); const x = { 1: 0 }; for (let d = 1; colW[d + 1]; d++) x[d + 1] = x[d] + colW[d] + colGap[Math.min(d, 3)];
      const gapY = (d) => (d === 1 ? 40 : d === 2 ? 17 : 11) * z * sy, pack = (kids) => { // 返回合并后的轮廓 [上, 下]，按层记录
        let U = {}, D = {}; kids.forEach((q, i) => { const own = q.kids.length ? pack(q.kids) : [{}, {}], mid = q.kids.length ? (q.kids[0].y + q.kids.at(-1).y) / 2 : 0, u = { [q.d]: mid - q.th / 2, ...own[0] }, d = { [q.d]: mid + q.th / 2, ...own[1] }; q.y = mid; let push = 0; if (i) { push = -1e9; for (const e in u) if (D[e] !== undefined) push = Math.max(push, D[e] - u[e] + gapY(+e) + (+e > q.d && q.d < 3 ? 6 * z : 0)); } shift(q, push); for (const e in u) { U[e] = i && U[e] !== undefined ? Math.min(U[e], u[e] + push) : u[e] + push; D[e] = d[e] + push; } }); return [U, D]; };
      const [U, D] = pack(list), lo = Math.min(...Object.values(U)), hi = Math.max(...Object.values(D)); list.forEach((q) => shift(q, -(lo + hi) / 2)); const xs = (q) => { q.x = x[q.d]; q.kids.forEach(xs); }; list.forEach(xs); const last = Math.max(...Object.keys(colW)); return { h: hi - lo, w: x[last] + colW[last] };
    };
    const shift = (q, d) => { q.y += d; q.kids.forEach((c) => shift(c, d)); }, R = root.kids.length ? place(side[0]) : { w: 0, h: 0 }, Lf = side[1].length ? place(side[1]) : { w: 0, h: 0 }, rw = root.tw + 56 * z, rh = Math.max(root.th + 40 * z, 92 * z), h = Math.max(R.h, Lf.h, rh), lx = Lf.w ? Lf.w + colGap[0] : 0;
    const paint = (ox, oy) => {
      const cy = oy + h / 2, cx = ox + lx + rw / 2, nth = new Map(all.map((q, i) => [q, i])), tier = (q) => (q.hot ? 'hero' : lit(q) ? 'context' : 'support'); let s = '', t = ''; const wire = (q, dir) => q.kids.forEach((c) => {
        const x0 = q === root ? cx + dir * (rw / 2 - 1) : cx + dir * (rw / 2 + colGap[0] + q.x + q.tw + 12 * z), x1 = cx + dir * (rw / 2 + colGap[0] + c.x - 12 * z), y0 = cy + (q === root ? 0 : q.y), y1 = cy + c.y, hot = lit(c), m = q === root ? .42 : .5, wt = [7, 3.2, 2, 1.6][Math.min(q.d, 3)] * Math.sqrt(z);
        s += k.hook(`edge-${nth.get(c)}`, c.d + 1, 'edge', hot ? 'context' : 'support', seg(`M${k.f(x0)} ${k.f(y0)}C${k.f(x0 + (x1 - x0) * (q === root ? .62 : m))} ${k.f(y0)} ${k.f(x1 - (x1 - x0) * (q === root ? .5 : m))} ${k.f(y1)} ${k.f(x1)} ${k.f(y1)}`, hot ? S.hotLine : C.grey([.62, .62, .68, .72][Math.min(q.d, 3)]), wt, 'stroke-linecap="round"')); node1(c, dir); wire(c, dir); });
      const node1 = (q, dir) => {
        const x = cx + dir * (rw / 2 + colGap[0] + q.x), y = cy + q.y, an = dir > 0 ? 'start' : 'end'; let ink = q.d === 1 ? (lit(q) ? S.hotText : C.ink) : q.d > 2 ? C.body : C.ink, id; const t0 = t.length;
        if (q.hot) { id = k.id('h'); const pw = q.tw + 28 * z, ph = q.th + 16 * z; t += k.rect(dir > 0 ? x - 14 * z : x - q.tw - 14 * z, y - ph / 2, pw, ph, `id="${id}" rx="${S.r}" ${dress(q)}`); ink = S.on; }
        if (q.iw) t += k.icon(q.icon, dir > 0 ? x + q.iw / 2 : x - q.tw + q.iw / 2, y, q.iw, { dark: k.on(ink) !== '#FFFFFF' }); t += txt(q.iw && dir > 0 ? x + q.iw + 10 * z : x, y, q.l, q.fs, q.fw, { lh: q.lh, ds: q.ds, anchor: an, fill: ink, inside: id });
        t = t.slice(0, t0) + k.hook(`node-${nth.get(q)}`, q.d + 1, 'node', q.hot ? 'hero' : 'context', t.slice(t0));
      };
      wire({ ...root, kids: side[0] }.kids.length ? Object.assign(root, { kids: side[0] }) : root, 1); if (side[1].length) wire(Object.assign(root, { kids: side[1] }), -1); root.kids = [...side[0], ...side[1]];
      const id = k.id('r'), hot = !all.some((q) => q !== root && q.hot), s0 = s; s = k.rect(cx - rw / 2, cy - rh / 2, rw, rh, `id="${id}" rx="${k.f(S.r < 3 ? S.r : rh / 2)}" fill="${hot ? S.A : C.ink}"${hot && S.weak ? ` stroke="${C.ink}" stroke-width="${k.W.mid}"` : ''}`); const ink = hot ? S.on : k.on(C.ink);
      return s0 + k.hook('node-root', 1, 'node', hot ? 'hero' : 'context', s + (root.iw ? k.icon(root.icon, cx - root.tw / 2 + root.iw / 2, cy, root.iw, { inside: id, dark: k.on(ink) !== '#FFFFFF' }) : '') + txt(cx + (root.iw ? (root.iw + 10 * z) / 2 : 0), cy, root.l, root.fs, 900, { lh: root.lh, ds: S.ds, fill: ink, inside: id })) + t;
    };
    return { w: lx + rw + (R.w ? R.w + colGap[0] : 0) + (side[0].concat(side[1]).some((q) => q.hot) ? 16 * z : 0), h: h + 16 * z, paint: (x, y) => paint(x, y + 8 * z) };
  };
  return [make, all.filter((q) => q !== root && q.hot).length || 1];
}

/* ---------- gantt ---------- */
const DAY = 864e5, UNIT = { ms: 1, s: 1e3, m: 6e4, h: 36e5, d: DAY, w: 7 * DAY, M: 30 * DAY, y: 365 * DAY };
/** 按 dateFormat 读日期；只支持数字记号，时间一律按 UTC 计算，避免夏令时造成的偏差 */
function dates(fmt) {
  const keys = [], re = new RegExp('^' + fmt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/YYYY|YY|MM|M|DD|D|HH|H|mm|ss|SSS|X|x/g, (m) => { keys.push(m); return m === 'YYYY' ? '(\\d{4})' : m === 'X' || m === 'x' ? '(\\d+)' : m === 'SSS' ? '(\\d{3})' : '(\\d{1,2})'; }) + '$');
  return (s) => { const m = String(s).trim().match(re); if (!m) return null; const v = { YYYY: 1970, MM: 1, DD: 1, HH: 0, mm: 0, ss: 0, SSS: 0 }; let abs = null; keys.forEach((q, i) => { const n = +m[i + 1]; if (q === 'X') abs = n * 1e3; else if (q === 'x') abs = n; else v[{ YY: 'YYYY', M: 'MM', D: 'DD', H: 'HH' }[q] || q] = q === 'YY' ? 2000 + n : n; }); return abs ?? Date.UTC(v.YYYY, v.MM - 1, v.DD, v.HH, v.mm, v.ss, v.SSS); };
}
function gantt(rows, head, marks) {
  let fmt = 'YYYY-MM-DD', axis = '', tick = '', skip = [], inc = [], today = ''; const secs = [], all = [], byId = new Map(); let cur = null;
  const read = [], sec = (t) => { secs.push(cur = { t, l: [] }); };
  rows.forEach(({ t, n }) => {
    const s = t.trim(); let m; if ((m = s.match(/^dateFormat\s+(.+)$/))) { fmt = m[1].trim(); return; } if ((m = s.match(/^axisFormat\s+(.+)$/))) { axis = m[1].trim(); return; } if ((m = s.match(/^tickInterval\s+(.+)$/))) { tick = m[1].trim(); return; } if ((m = s.match(/^excludes\s+(.+)$/))) { skip = m[1].split(/[\s,]+/).map((x) => x.toLowerCase()); return; } if ((m = s.match(/^includes\s+(.+)$/))) { inc = m[1].split(/[\s,]+/); return; } if ((m = s.match(/^todayMarker\s+(.+)$/))) { today = m[1]; return; }
    if (/^(title|inclusiveEndDates|topAxis|weekday|weekend|displayMode|click)\b/.test(s)) return; if ((m = s.match(/^section\s+(.+)$/))) { sec(tidy(m[1])); return; }
    const i = s.search(/[:：]/); if (i < 0) bad(n, `任务应写成「名称 :状态, id, 开始, 时长」，当前为「${s.slice(0, 30)}」`); if (!cur) sec(''); const q = { text: tidy(s.slice(0, i)), n, st: new Set(), args: s.slice(i + 1).split(',').map((x) => x.trim()).filter(Boolean) }; while (['done', 'active', 'crit', 'milestone', 'vert'].includes(q.args[0])) q.st.add(q.args.shift()); if (q.args.length === 3) { q.id = q.args.shift(); byId.set(q.id, q); } cur.l.push(q); read.push(q);
  });
  k.need(read.length, '甘特图中没有任务'); const day = dates(fmt), off = (t) => { const d = new Date(t), iso = d.toISOString().slice(0, 10), wk = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][d.getUTCDay()]; if (inc.includes(iso)) return false; return (skip.includes('weekends') && (d.getUTCDay() === 0 || d.getUTCDay() === 6)) || skip.includes(wk) || skip.some((x) => day(x) === Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); };
  /** 开始和结束：after 取所列任务中最晚的结束时间，until 取最早的开始时间；时长跳过排除日 */
  const solve = (q, seen = []) => {
    if (q.a !== undefined) return q; if (seen.includes(q)) bad(q.n, `「${q.text}」的依赖成环`); const from = [...seen, q], refs = (s) => s.split(/\s+/).slice(1).map((id) => { const r = byId.get(id); if (!r) bad(q.n, `找不到任务「${id}」`); return solve(r, from); }), prev = () => { const i = read.indexOf(q); return i ? solve(read[i - 1], from).b : bad(q.n, '第一个任务要写开始日期'); }; let [s, e] = q.args; if (e === undefined) { e = s; s = undefined; }
    const at = s === undefined ? prev() : /^after\s/.test(s) ? Math.max(...refs(s).map((r) => r.b)) : day(s); if (at === null) bad(q.n, `日期「${s}」不符合 dateFormat ${fmt}`); if (/^after\s/.test(s || '')) q.dep = refs(s); q.a = at; if (skip.length && !q.st.has('milestone')) while (off(q.a)) q.a += DAY;
    const d = String(e ?? '0d').match(/^([\d.]+)\s*(ms|s|m|h|d|w|M|y)$/); if (d) { let left = +d[1] * UNIT[d[2]]; q.b = q.a; if (!skip.length) q.b += left; else while (left > 0) { const u = Math.min(left, DAY); if (!off(q.b)) left -= u; q.b += u; } } else { q.b = /^until\s/.test(e) ? Math.min(...refs(e).map((r) => r.a)) : day(e); if (q.b === null) bad(q.n, `「${e}」既不是时长也不是日期`); } if (q.b < q.a) bad(q.n, `「${q.text}」结束早于开始`); return q;
  };
  read.forEach((q) => solve(q)); marks.forEach((h) => { const q = byId.get(h) || read.find((x) => x.text === h); k.need(q, `hot 找不到任务「${h}」`); q.hot = true; }); const lo = Math.min(...read.map((q) => q.a)), hi = Math.max(...read.map((q) => q.b), lo + DAY), crit = (q) => q.st.has('crit') || q.hot, days = (hi - lo) / DAY;
  const every = tick.match(/^(\d+)(hour|day|week|month)$/), nice = (px) => (every && every[1] * { hour: 36e5, day: DAY, week: 7 * DAY, month: 30 * DAY }[every[2]]) || [36e5, 6 * 36e5, DAY, 2 * DAY, 3 * DAY, 5 * DAY, 7 * DAY, 14 * DAY, 30 * DAY, 91 * DAY, 365 * DAY].find((s) => px * s >= 88) || 365 * DAY, p2 = (v) => String(v).padStart(2, '0');
  const show = (t, s) => { const d = new Date(t), M = d.getUTCMonth() + 1, D = d.getUTCDate(); if (axis) return axis.replace(/%(\w)/g, (_, c) => ({ Y: d.getUTCFullYear(), y: p2(d.getUTCFullYear() % 100), m: p2(M), d: p2(D), e: D, H: p2(d.getUTCHours()), M: p2(d.getUTCMinutes()), a: '日一二三四五六'[d.getUTCDay()], b: `${M}月` }[c] ?? c)); return s < DAY ? `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}` : s >= 28 * DAY ? `${d.getUTCFullYear()}.${p2(M)}` : `${M}/${D}`; };
  const make = ({ z, sy, w }) => {
    const ts = F(z, 20), ss = F(z, 24), as = F(z, 20), rh = 46 * z * sy, bh = Math.min(rh * .7, 36 * z * Math.min(sy, 1.35)), secW = secs.some((q) => q.t) ? Math.min(210 * z, Math.max(...secs.map((q) => k.measure(q.t, ss, 800, face(S.ds))))) + 34 * z : 0, W = w || (secW + clamp(days * 34, 880, 1500)) * z, top = 54 * z, X0 = secW + 8 * z, sg = 18 * z * sy; let y = top + sg / 2;
    const tw = (q) => k.measure(q.text, ts, crit(q) ? 700 : 500), isM = (q) => q.st.has('milestone') || q.b === q.a; let ppd = (W - X0 - 16 * z) / (hi - lo);
    // 条内放不下的名称写在条的右侧；右侧会越出画幅时，收短时间轴，再不够就写到左侧
    const spot = (q) => { const a = X0 + (q.a - lo) * ppd, b = X0 + (q.b - lo) * ppd, t = tw(q); if (!isM(q) && t + 22 * z <= b - a) return 'in'; const e = (isM(q) ? a + bh * .5 : b) + 10 * z + t; return e <= W ? 'right' : a - 12 * z - (isM(q) ? bh * .5 : 0) - t >= X0 ? 'left' : 'none'; };
    for (let i = 0; i < 40 && read.some((q) => spot(q) === 'none'); i++) ppd *= .97; secs.forEach((q) => { q.y = y; q.lines = fold(q.t || '', secW - 30 * z, ss, 800, S.ds); q.h = Math.max(q.l.length * rh, q.lines.length * ss * 1.3); q.l.forEach((c, i) => { c.y = y + (i + .5) * rh; }); y += q.h + sg; }); const H = y - sg / 2;
    const paint = (ox, oy) => {
      let grid = '', rest = '', bars = '', words = '', link = '', cuts = ''; const X = (t) => ox + X0 + (t - lo) * ppd, st = nice(ppd), from = st >= 7 * DAY && st < 28 * DAY ? lo : Math.ceil(lo / st) * st, hair = C.grey(.84), xe = X(hi);
      if (skip.length && ppd * DAY > 5) for (let t = lo; t < hi; t += DAY) if (off(t)) rest += k.rect(X(t), oy + top, ppd * DAY, H - top, `fill="${C.ink}" fill-opacity="${C.dark ? .07 : .035}"`);
      let lastX = -1e9; const tickAt = []; if (st >= 28 * DAY) { const d = new Date(lo), n = Math.round(st / (30 * DAY)); for (let i = d.getUTCDate() === 1 ? 0 : 1; ; i += n) { const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1); if (t > hi) break; tickAt.push(t); } } else for (let t = from; t <= hi + 1; t += st) tickAt.push(t);
      tickAt.forEach((t) => { const s = show(t, st), hw = k.measure(s, as, 500) / 2; if (X(t) - hw < lastX + 12 * z || X(t) + hw > ox + W + 1) return; lastX = X(t) + hw; grid += `<path d="M${k.f(X(t))} ${k.f(oy + top)}V${k.f(oy + H)}" fill="none" stroke="${hair}" stroke-width="${k.W.line}"/>`; words += k.hook(`tick-${s}`, 0, 'axis', 'support', txt(X(t), oy + 20 * z, [s], as, 500, { fill: C.body, mono: 0 })); }); grid += `<path d="M${k.f(ox + (secW ? 0 : X0))} ${k.f(oy + top)}H${k.f(ox + W)}" fill="none" stroke="${C.ink}" stroke-width="2"/>`;
      secs.forEach((q, i) => { if (i) grid += `<path d="M${k.f(ox)} ${k.f(oy + q.y - sg / 2)}H${k.f(ox + W)}" fill="none" stroke="${C.grey(.7)}" stroke-width="${k.W.line}"/>`; if (q.t) words += k.hook(`section-${i}`, i + 1, 'label', 'context', txt(ox, oy + q.y + q.lines.length * ss * .65 + (rh - ss * 1.3) / 2, q.lines, ss, 800, { lh: ss * 1.3, ds: S.ds, anchor: 'start' })); });
      const phase = (q) => secs.findIndex((s) => s.l.includes(q)) + 1; read.forEach((q, qi) => {
        const b0 = bars.length, w0 = words.length;
        const a = X(q.a), b = X(q.b), y = oy + q.y, c = crit(q), done = q.st.has('done'), act = q.st.has('active'), id = k.id('g'), at = spot(q), r = Math.min(S.r, 5); let ink = C.ink, body;
        if (isM(q)) { const s = bh * .5; bars += k.poly([[a, y - s], [a + s, y], [a, y + s], [a - s, y]], c ? `fill="${S.A}"${S.weak ? ` stroke="${C.ink}" stroke-width="2"` : ''}` : `fill="${C.ink}"`); }
        else {
          // 关键：实心焦点色；进行中：描边加浅底；已完成：中灰实心；未开始：浅底
          if (c) { body = done ? `fill="${mix(S.A, C.bg, .4)}"` : `fill="${S.A}"${S.weak ? ` stroke="${C.ink}" stroke-width="2"` : ''}`; ink = k.on(done ? mix(S.A, C.bg, .4) : S.A); } else { const f = done ? (C.dark ? .36 : .66) : act ? .1 : C.dark ? .2 : .15; body = `fill="${C.ink}" fill-opacity="${f}"${act && !done ? ` stroke="${C.ink}" stroke-width="2"` : ''}`; ink = done ? k.on(mix(C.bg, C.ink, f)) : C.ink; bars += k.rect(a, y - bh / 2, Math.max(3, b - a), bh, `rx="${r}" fill="${C.bg}" data-cut`); } // 半透明墨色跟着宿主底色走；垫片先裁掉条下的网格线
          bars += k.rect(a, y - bh / 2, Math.max(3, b - a), bh, `id="${id}" rx="${r}" ${body}`);
        }
        const wt = c ? 700 : 500, dx = isM(q) ? bh * .5 + 9 * z : 10 * z; if (at !== 'in') { const t = tw(q), l = at === 'left' ? a - dx - t : (isM(q) ? a : b) + dx; cuts += k.rect(l - 4 * z, y - ts * .66, t + 8 * z, ts * 1.32, `fill="${C.bg}" data-cut`); } words += at === 'in' ? txt(a + 11 * z, y, [q.text], ts, wt, { anchor: 'start', fill: ink, inside: id }) : at === 'left' ? txt(a - dx, y, [q.text], ts, wt, { anchor: 'end', fill: c ? S.hotText : C.ink }) : txt((isM(q) ? a : b) + dx, y, [q.text], ts, wt, { anchor: 'start', fill: c ? S.hotText : C.ink });
        bars = bars.slice(0, b0) + k.hook(`task-${qi}`, phase(q), isM(q) ? 'mark' : 'bar', c ? 'hero' : 'context', bars.slice(b0), { origin: [a, y], v: isM(q) ? undefined : k.f((q.b - q.a) / DAY) }); words = words.slice(0, w0) + k.hook(`task-${qi}-label`, phase(q), 'label', c ? 'hero' : 'context', words.slice(w0));
      });
      // 关键路径上的依赖：从前一条的末端接到后一条的开头
      read.filter((q) => crit(q) && q.dep).forEach((q) => q.dep.filter(crit).forEach((p) => { if (Math.abs(q.y - p.y) < 1 || q.a < p.b - 1) return; const s = Math.sign(q.y - p.y), x = X(p.b), y0 = oy + p.y + s * (isM(p) ? bh * .5 : bh / 2), y1 = oy + q.y - s * (isM(q) ? bh * .5 : bh / 2), x1 = isM(q) ? X(q.a) : Math.max(x, X(q.a)) + 8 * z; link += seg(x1 - x < 14 * z ? `M${k.f(isM(q) ? x1 : x - 3)} ${k.f(y0)}V${k.f(y1)}` : bend([[x - 3, y0], [x - 3, (y0 + y1) / 2], [x1, (y0 + y1) / 2], [x1, y1]], 6 * z), S.hotLine, 2); }));
      return k.hook('gantt-grid', 0, 'axis', 'support', grid) + k.hook('gantt-link', secs.length + 1, 'edge', 'hero', link) + cuts + k.hook('gantt-rest', 0, 'mark', 'support', rest) + bars + words; // 休息日底纹画在垫片之后，垫片才不会在底纹上留下补丁
    };
    return { w: W, h: H, paint };
  };
  return [make, read.filter((q) => q.hot).length || (read.some(crit) ? 1 : 0)];
}
/* ---------- 适配画幅 ---------- */
/** make({z,sx,sy,w,h}) 返回 { w, h, paint }。先按真实字号排，再整体放大或缩小；字号到下限仍放不下时报错；剩余空间分给间距 */
function fit(make, w, h, max = 1.8) {
  let z = 1, L = make({ z, sx: 1, sy: 1, w, h }); if (!w) return [L, L.w, L.h];
  for (let i = 0; i < 8; i++) { const q = Math.min(w / L.w, h / L.h); if (q >= 1 && (q < 1.02 || z >= max)) break; const nz = clamp(z * q * (q < 1 ? .994 : .998), .5, max); if (Math.abs(nz - z) < .002) break; z = nz; L = make({ z, sx: 1, sy: 1, w, h }); }
  k.need(L.w <= w + 1 && L.h <= h + 1, `图在 ${Math.round(w)}×${Math.round(h)} 内放不下，字号降到下限后仍需 ${Math.ceil(L.w)}×${Math.ceil(L.h)}：改用 size: 'auto'，调换方向（TD 与 LR），或拆成两张`);
  const s = { sx: 1, sy: 1 }; for (const [key, side, full] of [['sx', 'w', w], ['sy', 'h', h]]) { if (L[side] > full * .96) continue; let lo = 1, hi = key === 'sx' ? 3.6 : 2.2; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2, t = make({ z, ...s, [key]: m, w, h }); if (t.w <= w && t.h <= h) { lo = m; L = t; } else hi = m; } s[key] = lo; }
  L = make({ z, ...s, w, h }); return [L, w, h];
}
const KINDS = [[/^(flowchart|graph)\b/, flow], [/^stateDiagram(-v2)?\b/, state], [/^erDiagram\b/, er], [/^classDiagram(-v2)?\b/, klass], [/^sequenceDiagram\b/, sequence, 1], [/^mindmap\b/, mindmap, 1], [/^gantt\b/, gantt, 1]];
/** 画一张 Mermaid 图。code 为 Mermaid 文本；w、h 省略时取主图区，画幅为 auto 时取自然尺寸。
    hot:[节点 id 或名称]；icons:{节点 id: 图标}；dir 覆盖方向 */
function mermaid({ w, h, code, hot = [], icons = {}, dir, max }) {
  k = this; C = k.C; S = skin(); k.need(code, 'k.mermaid 缺少 code'); const { meta, rows } = read(code), head = rows.shift(); k.need(head, 'Mermaid 文本是空的'); const kind = KINDS.find(([re]) => re.test(head.t.trim())); if (!kind) bad(head.n, `不支持的图类型「${head.t.trim().split(/\s/)[0]}」；支持 flowchart、sequenceDiagram、stateDiagram-v2、erDiagram、classDiagram、mindmap、gantt`);
  const marks = [].concat(hot, meta.hot), pics = { ...meta.icons, ...icons }; let make, n = 0; if (kind[2]) [make, n] = kind[1](rows, head, marks, pics); else {
    k.need(typeof dagre !== 'undefined', '缺少 dagre.min.js'); const M = kind[1](rows, head); if (dir) M.dir = DIRS[dir]; k.need(M.nodes.size, '图中没有节点'); Object.entries(pics).forEach(([id, src]) => { const q = M.nodes.get(id); k.need(q, `icons 找不到节点「${id}」`); q.icon = src; }); settle(M, marks); make = (o) => layered(M, o); const count = (m) => [...m.nodes.values(), ...m.groups.values()].reduce((s, q) => s + (q.sub ? count(q.sub) : +!!q.hot), 0); n = count(M);
  }
  const auto = k.auto && !w, [L, W, H] = fit(make, auto ? 0 : w || k.w, auto ? 0 : h || k.h, max); return k.draw(W, H, L.paint((W - L.w) / 2, (H - L.h) / 2), `data-graph="${n}" data-fill="${k.f(L.w / W)}"`);
}
Card.lib({ mermaid });
})();
