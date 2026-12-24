#!/usr/bin/env python3
"""生成评审用图：带大号编号的总览图，或与参照图的并排对照图。需要 Pillow。

编号取自文件名开头的数字或字母加数字，如 12_xxx.png、12b_xxx.png、K1.png。
退出码：0 成功；1 参数或文件错误。
"""
import argparse
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit("缺少 Pillow：pip install pillow")

FONTS = [
    "C:/Windows/Fonts/msyhbd.ttc", "/System/Library/Fonts/PingFang.ttc", "/System/Library/Fonts/STHeiti Medium.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", "/usr/share/fonts/noto-cjk/NotoSansCJK-Bold.ttc",
]


def font(size):
    path = next((f for f in FONTS if Path(f).exists()), None)
    return ImageFont.truetype(path, size) if path else ImageFont.load_default(size)


def fail(message):
    print(message, file=sys.stderr)
    sys.exit(1)


def label(path):
    m = re.match(r"([A-Za-z]?\d+[a-z]?)(?:[_\-]+(.*))?$", path.stem)
    return (m.group(1), (m.group(2) or "").replace("_", " ")) if m else None


def order(path):
    head, digits, tail = re.match(r"([A-Za-z]?)(\d+)([a-z]?)", path.stem).groups()
    return head, int(digits), tail


def sheet(files, out, title, height, width):
    pad, head, tag = 44, 150 if title else pad_top, 100
    rows, x = [[]], pad
    for path in files:
        with Image.open(path) as im:
            im = im.convert("RGB")
            im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
        if x + im.width + pad > width and rows[-1]:
            rows.append([])
            x = pad
        rows[-1].append((path, im))
        x += im.width + pad
    canvas = Image.new("RGB", (max(sum(i.width + pad for _, i in r) + pad for r in rows), head + len(rows) * (height + tag + 50)), "#EEF0F4")
    draw, y = ImageDraw.Draw(canvas), head
    if title:
        draw.text((pad, 36), title, font=font(56), fill="#14171C")
    for row in rows:
        x = pad
        for path, im in row:
            no, name = label(path)
            box = max(118, round(font(60).getlength(no)) + 40)
            draw.rounded_rectangle((x, y, x + box, y + 84), 14, fill="#D8321A")
            draw.text((x + box / 2, y + 40), no, font=font(60), fill="#FFFFFF", anchor="mm")
            room, text = im.width - box - 20, font(32)
            while name and text.getlength(name) > room:
                name = name[:-1]
            draw.text((x + box + 20, y + 40), name, font=text, fill="#14171C", anchor="lm")
            canvas.paste(im, (x, y + tag))
            draw.rectangle((x - 1, y + tag - 1, x + im.width, y + tag + height), outline="#C6CBD2")
            x += im.width + pad
        y += height + tag + 50
    canvas.save(out, optimize=True)
    return canvas.size


def compare(ref, mine, out):
    a, b = (Image.open(p).convert("RGB") for p in (ref, mine))
    if b.size != a.size:
        b = b.resize((a.width, round(b.height * a.width / b.width)), Image.LANCZOS)
    bar, wide = 80, a.width > a.height * 1.2
    size = (a.width, a.height + b.height + 2 * bar) if wide else (a.width * 2 + 30, max(a.height, b.height) + bar)
    spots = [(0, bar), (0, a.height + 2 * bar) if wide else (a.width + 30, bar)]
    canvas = Image.new("RGB", size, "#1C2633")
    draw = ImageDraw.Draw(canvas)
    for (x, y), im, text in zip(spots, (a, b), ("参照图", "本技能")):
        canvas.paste(im, (x, y))
        draw.text((x + 24, y - bar / 2), text, font=font(38), fill="#FFFFFF", anchor="lm")
    canvas.save(out, optimize=True)
    return canvas.size


pad_top = 44


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("inputs", nargs="*", help="PNG 文件或目录")
    p.add_argument("-o", "--out", required=True, help="输出 PNG")
    p.add_argument("--title", default="", help="总览图标题")
    p.add_argument("--height", type=int, default=900, help="缩略图高度，默认 900")
    p.add_argument("--width", type=int, default=4200, help="每行最大宽度，默认 4200；成图按最宽一行裁边")
    p.add_argument("--compare", nargs=2, metavar=("参照", "成品"), help="改为生成并排对照图")
    a = p.parse_args()
    out = Path(a.out).resolve()
    if a.compare:
        for f in a.compare:
            if not Path(f).is_file():
                fail(f"找不到文件：{f}")
        print(out, *compare(*a.compare, out))
        return
    files = []
    for item in map(Path, a.inputs):
        if not item.exists():
            fail(f"找不到输入：{item}")
        files += item.glob("*.png") if item.is_dir() else [item]
    files = [f for f in files if f.resolve() != out and label(f)]
    if not files:
        fail("没有带编号的 PNG：文件名应以编号开头，如 12_name.png")
    seen = {}
    for f in files:
        no = label(f)[0]
        if no in seen:
            fail(f"编号重复 {no}：{seen[no]} 与 {f}")
        seen[no] = f
    print(out, *sheet(sorted(files, key=order), out, a.title, a.height, a.width), f"共 {len(files)} 张")


if __name__ == "__main__":
    main()
