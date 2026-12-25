/* infographic-cards 色阶：由焦点色、纸色、墨色算出一套不透明的 OKLCH 色阶。零依赖，在 cardkit.js 之前加载。
   为什么不在 sRGB 里混色：钴蓝混白会漂向紫色并很快失去彩度，混黑则发死。这里明度直线变化，彩度先保后收，色相只许小幅偏移。
   亮端锚定纸色：象牙白配赭红时，若只按焦点色取亮端，会得到比纸还亮的粉色。 */
(() => {
'use strict';
const lin = (c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4), gam = (c) => (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rad = Math.PI / 180;
const bytes = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), text = (a) => '#' + a.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
/** [r,g,b]（0–255）或 #RRGGBB → OKLab */
const lab = (c) => {
  const [r, g, b] = (typeof c === 'string' ? bytes(c) : c).map((v) => lin(v / 255));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
};
/** → [明度, 彩度, 色相] */
const lch = (c) => { const [L, a, b] = lab(c); return [L, Math.hypot(a, b), (Math.atan2(b, a) / rad + 360) % 360]; };
const raw = (L, a, b) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; };
/** OKLab → #RRGGBB。越出 sRGB 时只降彩度，不动明度和色相 */
const fromLab = (L, a, b) => { let q = 1, v = raw(L, a, b); while (q > 0 && !v.every((x) => x >= -1e-4 && x <= 1.0001)) { q -= .01; v = raw(L, a * q, b * q); } return text(v.map((x) => 255 * gam(clamp(x, 0, 1)))); };
const hex = (L, C, h) => fromLab(L, C * Math.cos(h * rad), C * Math.sin(h * rad));
/** 两色之间的感知中点：t=0 得 a，t=1 得 b */
const mix = (a, b, t) => { if (t <= 0) return a; if (t >= 1) return b; const x = lab(a), y = lab(b); return fromLab(...x.map((v, i) => v + (y[i] - v) * t)); };
const arc = (a, b) => ((b - a + 540) % 360) - 180;
/** 感知明度差，用作对比度之外的提醒；硬门槛仍是 WCAG 2.2 */
const gap = (a, b) => Math.abs(lab(a)[0] - lab(b)[0]);

/** 十档的目标明度（浅底），由亮到暗 */
const STEPS = [.975, .94, .885, .81, .72, .62, .52, .43, .34, .25];
/** 一套色阶。返回：
    at(t)    t 为 0–1：0 是纸色，1 是焦点色，之间为由淡到浓的不透明色
    down(d)  d 为 0–1：由焦点色走向暗面，不混黑
    grey(t)  t 为 0–1：0 是墨色，1 是纸色，之间为带主色倾向的中性灰
    veil(t)  与 at(t) 观感相同的 [颜色, 不透明度]，t=0 时全透明，给要淡出到底色里的光束和光晕用
    r        十档 R0–R9；n 六档中性灰，由淡到浓
    near 主色与纸色明度太近（白画在白上），只能按叠色用；neutral 为真时，中性灰不带色 */
function scale(accent, paper, ink, { neutral = false } = {}) {
  const [L0, C0, h0] = lch(accent), P = lab(paper), [Lp, Cp, hp] = lch(paper), I = lab(ink), dark = Lp < .4, turn = arc(h0, hp), up = L0 > Lp, near = Math.abs(L0 - Lp) < .2, warm = Cp >= .012 && Math.abs(turn) <= 60, side = Math.sign(arc(h0, 90)) || 1;
  const at = (t) => {
    if (t <= 0) return paper; if (t >= 1) return accent; if (Cp > .06) return mix(paper, accent, t); const u = 1 - t, L = Lp + (L0 - Lp) * t, c = C0 * (1 - u ** 1.9), h = h0 + (warm ? clamp(turn, -26, 26) * u ** 1.4 : dark ? -side * 4 * u : side * 5 * u), w = u ** 4; // 暖纸配暖色：色相走向纸色；其余：亮端向黄或向青偏 5°
    return fromLab(L, c * Math.cos(h * rad) + P[1] * w, c * Math.sin(h * rad) + P[2] * w);
  };
  const floor = dark ? .17 : .2, down = (d) => { const q = clamp(d, 0, 1); return q ? hex(L0 - (L0 - floor) * q, C0 * (1 - q * .45), h0 - side * 4 * q) : accent; }; // 蓝色暗端偏转不超过 +4°，再多就发紫
  const hg = Cp >= .012 ? hp : h0, grey = (t) => { if (t <= 0) return ink; if (t >= 1) return paper; const c = neutral ? .002 : .006 + .008 * Math.sin(Math.PI * t), a = (1 - t) ** 9, b = t ** 3, m = 1 - a - b; return fromLab(I[0] + (P[0] - I[0]) * t, I[1] * a + P[1] * b + c * m * Math.cos(hg * rad), I[2] * a + P[2] * b + c * m * Math.sin(hg * rad)); };
  /** 反推叠色：找到「叠在纸色上等于 at(t)」的颜色和不透明度，因此换了宿主底色也不会露出补丁 */
  const under = bytes(paper), veil = (t) => {
    if (t <= .002) return [accent, 0]; if (t >= 1) return [accent, 1]; if (near) return [accent, t]; const T = bytes(at(t)), least = Math.max(...T.map((v, i) => (up ? (v - under[i]) / (255 - under[i] || 1) : (under[i] - v) / (under[i] || 1)))), a = clamp(least + (1 - least) * t * t, .004, 1);
    return [text(T.map((v, i) => (v - under[i] * (1 - a)) / a)), Math.round(a * 1e4) / 1e4];
  };
  const r = dark ? [...[.05, .12, .22, .36, .54, .74, .93].map(at), ...[.2, .5, .8].map(down)] : STEPS.map((s) => (s > L0 ? at(.03 + .97 * (.975 - s) / (.975 - L0)) : down((L0 - s) / (L0 - floor))));
  return { at, down, grey, veil, r, n: (dark ? [.94, .87, .76, .6, .44, .28] : [.94, .87, .74, .56, .4, .24]).map(grey), dark, near };
}
window.CARD_TONE = { lab, lch, hex, mix, gap, scale, STEPS };
})();
