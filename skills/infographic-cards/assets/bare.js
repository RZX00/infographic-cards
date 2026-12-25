/* infographic-cards 无壳导出：把排好版的主图区写成一个独立 SVG。由 scripts/render_card.py 注入，HTML 中不需要引用。
   一、只写展示属性。成品中没有 <style>、CSS 变量、嵌套 <svg>、<foreignObject> 和 <textPath>，浏览器以外的软件也容易读对。
   二、填充为画布色或带 data-cut 的图形，在卡片里用来垫底，遮住后面的图形；这里改为从后面的图形上裁掉同样一块，宿主底色因此能透出来。
   三、HTML 只转换文字、纯色底、实线和虚线边框；遇到其他样式时不出 SVG，由渲染脚本改出透明 PNG 并说明原因。 */
(() => {
'use strict';
const PAD = 16, f = (n, k = 100) => Math.round(n * k) / k;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GEO = { path: ['d'], polygon: ['points'], polyline: ['points'], rect: ['x', 'y', 'width', 'height', 'rx', 'ry'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], line: ['x1', 'y1', 'x2', 'y2'] };
const SKIP = ['defs', 'linearGradient', 'radialGradient', 'clipPath', 'title', 'desc', 'metadata', 'style'];
const hits = (a, b, e = .5) => a[0] < b[2] - e && b[0] < a[2] - e && a[1] < b[3] - e && b[1] < a[3] - e;
const union = (l) => l.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
const same = (m) => Math.abs(m.a - 1) < 1e-4 && Math.abs(m.d - 1) < 1e-4 && Math.abs(m.b) < 1e-4 && Math.abs(m.c) < 1e-4 && Math.abs(m.e) < .005 && Math.abs(m.f) < .005;
const at = (m, x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
const mat = (m) => (same(m) ? '' : ` transform="matrix(${[m.a, m.b, m.c, m.d].map((v) => f(v, 1e5)).join(' ')} ${f(m.e, 1e3)} ${f(m.f, 1e3)})"`);
const mapBox = (m, b, g = 0) => { const q = [[b.x - g, b.y - g], [b.x + b.width + g, b.y - g], [b.x + b.width + g, b.y + b.height + g], [b.x - g, b.y + b.height + g]].map(([x, y]) => at(m, x, y)); return [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))]; };
/** 计算样式中的颜色，返回 [#rrggbb, 不透明度] */
function color(v) {
  const m = v.match(/^(rgba?|color)\((?:srgb )?(.*)\)$/); if (!m) throw new Error(`无法识别的颜色 ${v}`);
  const [r, g, b, a = 1] = m[2].split(/[\s,/]+/).filter(Boolean).map(Number), k = m[1] === 'color' ? 255 : 1;
  return ['#' + [r, g, b].map((c) => Math.round(Math.max(0, Math.min(255, c * k))).toString(16).padStart(2, '0')).join('').toUpperCase(), a];
}

window.CARD_BARE = (env) => {
  const bd = document.querySelector('.bd'), card = document.querySelector('.card'), why = new Set(), errors = [], defs = new Map(), groups = [], extra = [], pre = env.uid || 'c';
  /** 定义的 id 由内容决定，同样的图每次导出都相同 */
  const def = (body) => { if (!defs.has(body)) { let a = 0x811c9dc5; for (let i = 0; i < body.length; i++) a = Math.imul(a ^ body.charCodeAt(i), 0x01000193); defs.set(body, pre + (a >>> 0).toString(16).padStart(8, '0')); } return defs.get(body); };
  /** --keep-groups：每个图元记下它所在的语义分组，由外到内；默认不记，导出的图形是拍平的 */
  const mark = (el, items) => { if (env.keep && el.dataset?.id) items.forEach((i) => (i.chain ||= []).unshift(el)); };

  /* ---------- 颜色、渐变和文字属性 ---------- */
  function gradient(id, root) {
    const el = root.getElementById(id); if (!el || !/Gradient$/.test(el.localName)) { why.add(`填充 #${id} 不是渐变`); return null; }
    const up = (el.getAttribute('href') || el.getAttribute('xlink:href') || '').slice(1), base = up && root.getElementById(up), list = el.children.length || !base ? el : base;
    const attr = ['gradientUnits', 'gradientTransform', 'spreadMethod', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'fx', 'fy'].map((k) => [k, el.getAttribute(k) ?? base?.getAttribute?.(k)]).filter(([, v]) => v).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
    let seen = false; const stops = [...list.children].filter((s) => s.localName === 'stop').map((s) => { const cs = getComputedStyle(s), [c, a] = color(cs.stopColor), o = f(a * cs.stopOpacity, 1e3); seen ||= o > 0; return `<stop offset="${s.getAttribute('offset') || 0}" stop-color="${c}"${o < 1 ? ` stop-opacity="${o}"` : ''}/>`; }).join('');
    return seen ? `url(#${def(`<${el.localName} id="@"${attr}>${stops}</${el.localName}>`)})` : null;
  }
  /** 填充和描边；看不见的（全透明、零线宽）返回空串 */
  function paint(el, fade = 1, cut = false) {
    const cs = getComputedStyle(el); let out = '', seen = false;
    for (const k of ['fill', 'stroke']) {
      const v = cs[k], url = v.match(/url\("?#([^")]+)/), w = parseFloat(cs.strokeWidth); let o = cs[`${k}Opacity`] * fade, c = null;
      if (v !== 'none' && !(k === 'stroke' && !w) && !(k === 'fill' && cut)) { if (url) c = gradient(url[1], el.getRootNode()); else { const [x, a] = color(v); o *= a; c = x; } if (o < .002) c = null; }
      if (!c) { if (k === 'fill') out += ' fill="none"'; continue; }
      seen = true; out += ` ${k}="${c}"${o < .999 ? ` ${k}-opacity="${f(o, 1e3)}"` : ''}`;
      if (k === 'fill' && cs.fillRule === 'evenodd') out += ' fill-rule="evenodd"';
      if (k === 'stroke') { out += ` stroke-width="${f(w)}"`; if (cs.strokeDasharray !== 'none') out += ` stroke-dasharray="${cs.strokeDasharray.replace(/px/g, '').replace(/,\s*/g, ' ')}"`; if (cs.strokeLinecap !== 'butt') out += ` stroke-linecap="${cs.strokeLinecap}"`; if (cs.strokeLinejoin !== 'miter') out += ` stroke-linejoin="${cs.strokeLinejoin}"`; }
    }
    return seen ? out : '';
  }
  const font = (cs) => ` font-family="${esc(cs.fontFamily.replace(/"/g, "'"))}" font-size="${f(parseFloat(cs.fontSize))}" font-weight="${cs.fontWeight}"${cs.fontStyle !== 'normal' ? ` font-style="${cs.fontStyle}"` : ''}${parseFloat(cs.letterSpacing) ? ` letter-spacing="${f(parseFloat(cs.letterSpacing))}"` : ''}`;
  const fadeOf = (el) => { let o = 1; for (let e = el; e && e !== bd; e = e.parentElement) o *= getComputedStyle(e).opacity; return o; };

  /* ---------- SVG ---------- */
  /** 被裁区域的轮廓，走向与外框相反，evenodd 和 nonzero 两种规则下结果相同 */
  function outline(el, m) {
    const v = (k) => el[k].baseVal.value, n = el.localName; let p;
    if (same(m) && (n === 'circle' || n === 'ellipse')) { const x = v('cx'), y = v('cy'), a = v(n === 'circle' ? 'r' : 'rx'), b = v(n === 'circle' ? 'r' : 'ry'); return `M${f(x - a)} ${f(y)}A${f(a)} ${f(b)} 0 1 0 ${f(x + a)} ${f(y)}A${f(a)} ${f(b)} 0 1 0 ${f(x - a)} ${f(y)}Z`; }
    if (n === 'polygon') p = [...el.points].map((q) => at(m, q.x, q.y));
    else if (n === 'rect' && !v('rx') && !v('ry')) p = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => at(m, v('x') + i * v('width'), v('y') + j * v('height')));
    else { const L = el.getTotalLength(); p = Array.from({ length: 240 }, (_, i) => { const q = el.getPointAtLength(L * i / 240); return at(m, q.x, q.y); }); }
    const area = p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0); if (area > 0) p.reverse();
    return `M${p.map((q) => q.map((c) => f(c)).join(' ')).join('L')}Z`;
  }
  function shape(el, ctx) {
    const m = ctx.rel(el), b = el.getBBox(), n = el.localName, cs = getComputedStyle(el), cut = !ctx.icon && (el.hasAttribute('data-cut') || (/^rgb\(/.test(cs.fill) && color(cs.fill)[0] === env.bg && +cs.fillOpacity === 1));
    if (cut) ctx.items.push({ hole: outline(el, m), box: mapBox(m, b) });
    const p = paint(el, fadeOf(el), cut); if (!p) return;
    const geo = GEO[n].map((k) => [k, k === 'd' || k === 'points' ? el.getAttribute(k) : el[k].baseVal.value]).filter(([k, v]) => v || !/^r[xy]$/.test(k)).map(([k, v]) => ` ${k}="${typeof v === 'number' ? f(v, 1e3) : esc(v)}"`).join('');
    ctx.items.push({ box: mapBox(m, b, / stroke="/.test(p) ? parseFloat(cs.strokeWidth) / 2 : 0), out: `<${n}${geo}${p}${env.keep && el.dataset.v ? ` data-v="${esc(el.dataset.v)}"` : ''}${mat(m)}/>` });
  }
  function text(el, ctx) {
    const m = ctx.rel(el), cs = getComputedStyle(el), p = paint(el, fadeOf(el)), box = mapBox(m, el.getBBox()); if (!p || !el.textContent.trim()) return;
    // 弧上文字：不少软件不认 textPath，改成逐字定位；仍是文字，不转曲
    if (el.querySelector('textPath')) {
      const s = el.textContent, out = [...s].map((c, i) => { if (!c.trim()) return ''; const q = el.getStartPositionOfChar(i); return `<text transform="translate(${f(q.x)} ${f(q.y)}) rotate(${f(el.getRotationOfChar(i))})">${esc(c)}</text>`; }).join('');
      return ctx.items.push({ box, text: 1, out: `<g aria-label="${esc(s)}"${font(cs)}${p}${mat(m)}>${out}</g>` });
    }
    const pos = (e) => ['x', 'y', 'dx', 'dy', 'rotate'].map((k) => [k, e.getAttribute(k)]).filter(([, v]) => v !== null).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
    const inner = (e, a) => [...e.childNodes].map((c) => { if (c.nodeType === 3) return esc(c.data); if (c.localName !== 'tspan') { if (c.nodeType === 1) why.add(`<text> 内的 <${c.localName}>`); return ''; } const b = font(getComputedStyle(c)) + paint(c); return `<tspan${pos(c)}${lean(c)}${b === a ? '' : b}>${inner(c, b)}</tspan>`; }).join('');
    const lean = (c) => { const a = getComputedStyle(c).textAnchor; return a === cs.textAnchor ? '' : ` text-anchor="${a}"`; }, own = font(cs) + paint(el), only = el.childNodes.length === 1 && el.firstChild.localName === 'tspan' && el.firstChild.childElementCount === 0 && font(getComputedStyle(el.firstChild)) + paint(el.firstChild) === own ? el.firstChild : null;
    ctx.items.push({ box, text: 1, out: `<text${only ? pos(only) : pos(el)}${font(cs)}${(only ? getComputedStyle(only).textAnchor : cs.textAnchor) !== 'start' ? ` text-anchor="${cs.textAnchor}"` : ''}${cs.dominantBaseline !== 'auto' ? ` dominant-baseline="${cs.dominantBaseline}"` : ''}${p}${mat(m)}>${only ? esc(only.textContent) : inner(el, own)}</text>` });
  }
  /** 位图图标保留原文件，由渲染脚本写成 data URI；SVG 图标拆成矢量图形直接内联，读不懂时才转成 4 倍 PNG */
  function image(el, ctx) {
    const href = el.getAttribute('href') || el.getAttribute('xlink:href') || '', m = ctx.rel(el), [x, y, w, h] = ['x', 'y', 'width', 'height'].map((k) => el[k].baseVal.value), box = mapBox(m, { x, y, width: w, height: h });
    if (/^(https?:)?\/\//i.test(href)) return why.add(`图片是外链 ${href}`); if (el.dataset.bad) return why.add(`图标未加载 ${href}`);
    const put = (src) => ctx.items.push({ box, out: `<image x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" href="${esc(src)}"${mat(m)}/>` });
    if (!/\.svg(\?.*)?$|^data:image\/svg/i.test(href)) return put(href);
    const q = new XMLHttpRequest(); q.open('GET', href, false); try { q.send(); } catch { return why.add(`读不到图标 ${href.slice(0, 40)}`); }
    const host = document.createElement('div'); host.style.cssText = 'all:initial;position:absolute;left:0;top:0;color:#000'; document.body.append(host); // 影子树：图标自带的 <style> 不会互相串色
    const root = host.attachShadow({ mode: 'open' }); root.innerHTML = q.responseText.replace(/^[\s\S]*?(?=<svg[\s>])/i, ''); const svg = root.querySelector('svg'), o = host.getBoundingClientRect(), items = [];
    if (svg) {
      if (!svg.hasAttribute('viewBox')) svg.setAttribute('viewBox', `0 0 ${parseFloat(svg.getAttribute('width')) || 24} ${parseFloat(svg.getAttribute('height')) || 24}`);
      svg.removeAttribute('style'); svg.setAttribute('width', w); svg.setAttribute('height', h); svg.style.display = 'block';
      const sub = { items, icon: 1, bad: false, rel: (e) => new DOMMatrix([m.a, m.b, m.c, m.d, m.e, m.f]).translate(x - o.left, y - o.top).multiply(e.getScreenCTM()) }; walk(svg, sub);
      if (sub.bad) { items.length = 0; const c = document.createElement('canvas'), [, , vw, vh] = svg.getAttribute('viewBox').trim().split(/[\s,]+/).map(Number), k = Math.min(w / vw, h / vh) * 4; c.width = w * 4; c.height = h * 4; c.getContext('2d').drawImage(el, (c.width - vw * k) / 2, (c.height - vh * k) / 2, vw * k, vh * k); put(c.toDataURL('image/png')); }
    } else why.add(`图标不是 SVG：${href.slice(0, 40)}`);
    host.remove(); if (items.length) ctx.items.push({ box: union(items.map((i) => i.box)), out: items.map((i) => i.out).join('') });
  }
  /** 只框住整个图标的矩形裁剪没有作用，可以忽略（设计软件导出的图标常带） */
  const idle = (el, v) => { const c = el.getRootNode().getElementById(v.match(/#([^")]+)/)?.[1]), r = c?.children.length === 1 && c.firstElementChild; if (!r || r.localName !== 'rect' || el.localName === 'svg') return false; const a = el.getBBox(), b = r.getBBox(); return a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.width <= b.x + b.width + 1 && a.y + a.height <= b.y + b.height + 1; };
  function walk(node, ctx) {
    for (const el of node.children) {
      const n = el.localName, cs = getComputedStyle(el); if (SKIP.includes(n) || n.includes(':') || cs.display === 'none' || cs.visibility === 'hidden') continue;
      const odd = cs.mask !== 'none' && !cs.mask.startsWith('none') ? '蒙版' : cs.filter !== 'none' ? '滤镜' : cs.clipPath !== 'none' && !idle(el, cs.clipPath) ? '裁剪路径' : !GEO[n] && !['g', 'svg', 'a', 'text', 'image'].includes(n) ? `<${n}>` : '';
      if (odd) { if (ctx.icon) ctx.bad = true; else { why.add(`SVG 中的${odd}`); ctx.items.push({ box: mapBox(ctx.rel(el), el.getBBox?.() || { x: 0, y: 0, width: 0, height: 0 }), out: `<g${mat(ctx.rel(el.parentNode))}>${el.outerHTML}</g>` }); } continue; }
      if (GEO[n]) shape(el, ctx); else if (n === 'text') text(el, ctx); else if (n === 'image') image(el, ctx);
      else if (el.hasAttribute('data-icon')) { const sub = { ...ctx, items: [] }; walk(el, sub); if (sub.items.length) ctx.items.push({ box: union(sub.items.map((i) => i.box)), out: `<g>${sub.items.map((i) => i.out).join('')}</g>` }); } // 一个图标编成一组，便于整体移动
      else { const n = ctx.items.length; walk(el, ctx); mark(el, ctx.items.slice(n)); }
    }
  }
  function drawing(svg) {
    const inv = svg.getScreenCTM().inverse(), o = svg.getScreenCTM(), g = { svg, dx: o.e, dy: o.f, items: [] };
    walk(svg, { items: g.items, rel: (e) => inv.multiply(e.getScreenCTM()) }); groups.push(g);
    g.items.forEach((c, i) => { if (c.hole) g.items.slice(0, i).forEach((p) => { if (p.out && !p.text && hits(p.box, c.box)) (p.holes ||= []).push(c); }); });
  }

  /* ---------- HTML：文字、纯色底、边框 ---------- */
  const meter = document.createElement('canvas').getContext('2d');
  const page = () => { if (groups.at(-1)?.svg !== null) groups.push({ svg: null, dx: 0, dy: 0, items: [] }); return groups.at(-1).items; };
  const block = (x, y, w, h, c, a, extra = '') => { if (w > 0 && h > 0 && a > .002) page().push({ box: [x, y, x + w, y + h], out: `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${extra} fill="${c}"${a < .999 ? ` fill-opacity="${f(a, 1e3)}"` : ''}/>` }); };
  function box(el, cs, r, fade) {
    const rad = parseFloat(cs.borderTopLeftRadius) || 0, [c, a] = color(cs.backgroundColor), sides = ['Top', 'Right', 'Bottom', 'Left'].map((s) => ({ w: parseFloat(cs[`border${s}Width`]), k: cs[`border${s}Style`], c: color(cs[`border${s}Color`]) })).map((s) => (s.k === 'none' || s.k === 'hidden' ? { ...s, w: 0 } : s));
    if (a && c !== env.bg) block(r.left, r.top, r.width, r.height, c, a * fade, rad ? ` rx="${rad}"` : '');
    if (sides.some((s) => s.w && !['solid', 'dashed'].includes(s.k))) why.add(`边框样式 ${sides.find((s) => s.w).k}`);
    if (sides.every((s) => s.w && s.k === 'solid' && s.w === sides[0].w && s.c.join() === sides[0].c.join())) { const w = sides[0].w; page().push({ box: [r.left, r.top, r.right, r.bottom], out: `<rect x="${f(r.left + w / 2)}" y="${f(r.top + w / 2)}" width="${f(r.width - w)}" height="${f(r.height - w)}"${rad ? ` rx="${f(Math.max(0, rad - w / 2))}"` : ''} fill="none" stroke="${sides[0].c[0]}"${sides[0].c[1] * fade < .999 ? ` stroke-opacity="${f(sides[0].c[1] * fade, 1e3)}"` : ''} stroke-width="${w}"/>` }); return; }
    if (rad && sides.some((s) => s.w)) why.add('圆角加单边边框');
    sides.forEach((s, i) => { if (!s.w || !s.c[1]) return; const [x, y, w, h] = [[r.left, r.top, r.width, s.w], [r.right - s.w, r.top, s.w, r.height], [r.left, r.bottom - s.w, r.width, s.w], [r.left, r.top, s.w, r.height]][i];
      if (s.k === 'solid') return block(x, y, w, h, s.c[0], s.c[1] * fade); const flat = i % 2 === 0; page().push({ box: [x, y, x + w, y + h], out: `<path d="M${f(flat ? x : x + w / 2)} ${f(flat ? y + h / 2 : y)}${flat ? `H${f(x + w)}` : `V${f(y + h)}`}" fill="none" stroke="${s.c[0]}" stroke-width="${s.w}" stroke-dasharray="${s.w * 3} ${s.w * 2}"/>` }); });
  }
  /** 每一行文字写成一个 <text>；基线由字体度量推出，换行与页面一致 */
  let run = null; const LEFT = '（「『【《“‘', RIGHT = '，。、；：！？）」』】》”’';
  function words(node, cs, fade) {
    const key = font(cs) + color(cs.color).join() + fade, range = document.createRange(), halt = /halt/.test(cs.fontFeatureSettings); let i = 0;
    for (const ch of node.data) {
      range.setStart(node, i); range.setEnd(node, i += ch.length); const r = [...range.getClientRects()].find((q) => q.width > 0); if (!r) continue;
      const s = ch.trim() ? ch : ' ', tight = halt && r.width < parseFloat(cs.fontSize) * .7, open = tight && LEFT.includes(ch) ? parseFloat(cs.fontSize) / 2 : 0;
      if (open) flush(); // 收成半宽的标点：导出的文字按全宽排，所以在标点处断开，各段自己定位
      if (run && run.key === key && Math.abs(run.top - r.top) < 2 && r.left - run.right > -1 && r.left - run.right < 1.5) { run.s += s; run.right = r.right; if (tight && RIGHT.includes(ch)) flush(); continue; }
      flush(); if (s === ' ') continue; run = { key, cs, fade, s, top: r.top, left: r.left - open, right: r.right, bottom: r.bottom }; if (tight && RIGHT.includes(ch)) flush();
    }
  }
  function flush() {
    if (!run) return; const { cs, fade, s, top, bottom, left, right } = run; run = null; meter.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = meter.measureText('国'), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent, y = top + (bottom - top - asc - desc) / 2 + asc, [c, a] = color(cs.color);
    page().push({ box: [left, top, right, bottom], text: 1, out: `<text x="${f(left)}" y="${f(y)}"${font(cs)} fill="${c}"${a * fade < .999 ? ` fill-opacity="${f(a * fade, 1e3)}"` : ''}>${esc(s.trimEnd())}</text>` });
  }
  function html(el) {
    const cs = getComputedStyle(el), n = el.localName, name = `「${(el.textContent.trim() || n).replace(/\s+/g, ' ').slice(0, 10)}」`; if (['style', 'script', 'wbr', 'br'].includes(n) || cs.display === 'none' || cs.visibility === 'hidden') return;
    if (n === 'svg') { flush(); return drawing(el); }
    const past = groups.map((g) => g.items.length), fade = fadeOf(el), r = el.getBoundingClientRect(), no = (w) => { why.add(`HTML 元素${name}的${w}`); extra.push([r.left, r.top, r.right, r.bottom]); }; // 转换不了的元素仍计入裁切范围
    if (['img', 'canvas', 'video', 'iframe', 'input', 'object'].includes(n)) return no(` <${n}>`);
    if (cs.backgroundImage !== 'none') no('背景图或渐变'); if (cs.transform !== 'none' || cs.rotate !== 'none') no('变换'); if (cs.boxShadow !== 'none' || cs.textShadow !== 'none' || cs.filter !== 'none') no('投影或滤镜'); if (cs.writingMode !== 'horizontal-tb') no('竖排'); if (cs.textDecorationLine !== 'none') no('下划线'); if (cs.display === 'list-item' && cs.listStyleType !== 'none') no('列表符号');
    if (cs.display === 'inline') { if (color(cs.backgroundColor)[1]) no('行内底色'); } else if (el !== bd) { flush(); box(el, cs, r, fade); }
    for (const w of ['::before', '::after']) {
      const p = getComputedStyle(el, w); if (p.content === 'none' || p.content === 'normal') continue; const [x, y, pw, ph] = ['left', 'top', 'width', 'height'].map((k) => parseFloat(p[k]));
      if (p.content !== '""' || p.position !== 'absolute' || [x, y, pw, ph].some(Number.isNaN) || p.backgroundImage !== 'none') no(`${w} 伪元素`); else { flush(); const [c, a] = color(p.backgroundColor); block(r.left + parseFloat(cs.borderLeftWidth) + x, r.top + parseFloat(cs.borderTopWidth) + y, pw, ph, c, a * fade); }
    }
    for (const c of el.childNodes) { if (c.nodeType === 3) words(c, cs, fade); else if (c.nodeType === 1) html(c); } if (cs.display !== 'inline') flush();
    groups.forEach((g, i) => mark(el, g.items.slice(past[i] || 0)));
  }

  /* ---------- 组装 ---------- */
  html(bd); flush(); const all = [...extra, ...groups.flatMap((g) => g.items.filter((i) => i.out).map((i) => [i.box[0] + g.dx, i.box[1] + g.dy, i.box[2] + g.dx, i.box[3] + g.dy]))];
  if (!all.length) { errors.push('主图区是空的，没有可导出的内容'); return { svg: null, why: [], errors, x: 0, y: 0, w: 1, h: 1 }; }
  const b = union(all), X = Math.floor(b[0]) - PAD, Y = Math.floor(b[1]) - PAD, W = Math.ceil(b[2]) + PAD - X, H = Math.ceil(b[3]) + PAD - Y;
  const opened = new Map(), hooks = (e, g) => { const n = (opened.get(e) || 0) + 1, r = e.dataset.origin ? null : e.getBoundingClientRect(), q0 = r ? `${f(r.left + r.width / 2 - g.dx)} ${f(r.top + r.height / 2 - g.dy)}` : e.dataset.origin; opened.set(e, n); return ['id', 'step', 'role', 'tier', 'z', 'origin', 'v'].filter((q) => q === 'origin' || e.dataset[q] !== undefined).map((q) => `data-${q}="${esc(q === 'origin' ? q0 : e.dataset[q])}${q === 'id' && n > 1 ? `-p${n}` : ''}"`).join(' '); }; // 一个 HTML 分组可能跨几段图形，后面几段的名字加序号
  const content = (g) => {
    const [l, t] = [f(X - g.dx), f(Y - g.dy)], frame = `M${l} ${t}h${W}v${H}h${-W}Z`; let out = '', open = '', chain = [];
    const close = () => { out += '</g>'.repeat(open ? open.split(' ').length : 0); open = ''; };
    const enter = (next) => { let n = 0; while (n < chain.length && chain[n] === next[n]) n++; if (n === chain.length && n === next.length) return; close(); out += '</g>'.repeat(chain.length - n) + next.slice(n).map((e) => `<g ${hooks(e, g)}>`).join(''); chain = next; };
    for (const i of g.items) {
      if (!i.out) continue; enter(i.chain || []); const sets = []; (i.holes || []).forEach((c) => { const s = sets.find((q) => q.every((z) => !hits(z.box, c.box, -.5))); s ? s.push(c) : sets.push([c]); }); // 互不相交的洞合成一条路径；相交的分层嵌套，否则重叠处会翻回可见
      const key = sets.map((s) => def(`<clipPath id="@" clipPathUnits="userSpaceOnUse"><path clip-rule="evenodd" d="${frame}${s.map((c) => c.hole).join('')}"/></clipPath>`)).join(' ');
      if (key !== open) { close(); out += key && key.split(' ').map((k) => `<g clip-path="url(#${k})">`).join(''); open = key; } out += `${i.out}\n`;
    }
    close(); enter([]); return out;
  };
  const parts = groups.map(content), lib = [...defs].map(([body, id]) => body.replace('id="@"', `id="${id}"`)).join('\n');
  if (env.shot) { // 出不了 SVG 时：在页面里原地换成裁好的图形，再由浏览器截透明底
    for (const s of document.styleSheets) [...s.cssRules].forEach((r, i) => { if (r.selectorText === 'svg text') s.deleteRule(i); }); // 页面样式优先于展示属性，会盖掉文字颜色
    groups.forEach((g, i) => { if (g.svg) g.svg.innerHTML = parts[i]; }); document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute"><defs>${lib}</defs></svg>`);
    [document.documentElement, document.body, card].forEach((e) => e.style.setProperty('background', 'none', 'important')); Object.assign(card.style, { position: 'absolute', left: `${-X}px`, top: `${-Y}px` }); document.documentElement.style.overflow = 'hidden'; return null;
  }
  const num = getComputedStyle(card).fontVariantNumeric, label = card.dataset.title || document.title;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xml:lang="${document.documentElement.lang || 'zh-CN'}" role="img" aria-label="${esc(label)}" style="text-spacing-trim:space-all${num !== 'normal' ? `;font-variant-numeric:${num}` : ''}">\n<defs>\n${lib}\n</defs>\n${groups.map((g, i) => (parts[i] ? `<g transform="translate(${f(g.dx - X)} ${f(g.dy - Y)})">\n${parts[i]}</g>\n` : '')).join('')}</svg>\n`;
  return { svg: why.size ? null : svg.replaceAll('#FFFFFE', '#FFFFFF'), why: [...why], errors, x: X, y: Y, w: W, h: H };
};
})();
