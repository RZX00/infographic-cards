#!/usr/bin/env python3
"""把 infographic-cards 的 HTML 或 Mermaid 文本（.mmd）渲染成精确像素的 PNG，并执行版面自检。

--bare 为无壳模式：只取主图，输出独立 SVG 和同尺寸透明底 PNG，供文档、官网和幻灯片插图使用。
只用 Python 标准库加本机 Chrome 或 Edge；--pdf 额外需要 PyMuPDF（fitz）。
退出码：0 通过；1 环境或渲染失败；2 版面自检有错误（文件仍会写出，供定位问题）。
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import html
import json
import mimetypes
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import threading
import time
import zlib
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ASSETS = Path(__file__).resolve().parent.parent / "assets"
SIZES = {"3x4": (1080, 1440), "1x1": (1080, 1080), "16x9": (1920, 1080)}
KIT_CSS = re.compile(r"<link\b[^>]*href=[\"'][^\"']*base\.css[\"'][^>]*>", re.I)
KIT_JS = re.compile(r"<script\b[^>]*src=[\"'][^\"']*?(tone|cardkit|annotate|grid|blocks|depth|forms|extra|charts|mermaid|dagre\.min)\.js[\"'][^>]*>\s*</script>", re.I)
LATIN = {"sans": ("CardLatinSans", "Inter-Latin.woff2", "100 900"), "serif": ("CardLatinSerif", "Newsreader-Latin.woff2", "200 800")}
FACE = "@font-face{font-family:%s;src:url(data:font/woff2;base64,%s) format('woff2');font-weight:%s;size-adjust:104%%;ascent-override:116%%;descent-override:28.8%%;line-gap-override:0%%;unicode-range:U+20-7E,U+A0-B6,U+B8-17F}"
TIMEOUT = 45
MMD_SHELL = """<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>%s</title><link rel="stylesheet" href="assets/base.css">
<script src="assets/cardkit.js"></script><script src="assets/mermaid.js"></script></head><body><script>
Card.render({ ...%s, body: (k) => k.mermaid({ code: %s }) });
</script></body></html>"""


class RenderError(RuntimeError):
    pass


def find_browser(explicit: str | None) -> str:
    """顺序：--browser，环境变量 CARD_BROWSER，各系统的默认安装位置，PATH。"""
    named = explicit or os.environ.get("CARD_BROWSER")
    if named:
        found = named if Path(named).is_file() else shutil.which(named)
        if found:
            return found
        raise RenderError(f"指定的浏览器不存在：{named}")
    spots: list[Path] = []
    if sys.platform == "win32":
        roots = [os.environ.get(k) for k in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA")]
        for tail in ("Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe"):
            spots += [Path(r) / tail for r in roots if r]
    elif sys.platform == "darwin":
        for app in ("Google Chrome", "Microsoft Edge", "Chromium"):
            spots += [base / f"{app}.app/Contents/MacOS/{app}" for base in (Path("/Applications"), Path.home() / "Applications")]
    for spot in spots:
        if spot.is_file():
            return str(spot)
    for name in ("google-chrome", "chromium", "chromium-browser", "microsoft-edge", "chrome", "msedge"):
        if found := shutil.which(name):
            return found
    raise RenderError("找不到 Chrome 或 Edge。请安装其一，或用 --browser <路径> / 环境变量 CARD_BROWSER 指定。")


def png_size(path: Path) -> tuple[int, int] | None:
    """文件写完整时返回宽高；未写完返回 None。"""
    try:
        data = path.read_bytes()
    except OSError:
        return None
    if data[:8] != b"\x89PNG\r\n\x1a\n" or b"IEND" not in data[-16:]:
        return None
    return struct.unpack(">II", data[16:24])


def is_clear(path: Path) -> bool:
    """PNG 是否为 RGBA 且左上角全透明。无壳图四周有留白，左上角一定没有内容。"""
    data = path.read_bytes()
    if data[24:26] != b"\x08\x06":  # 位深 8，颜色类型 6（RGBA）
        return False
    at, idat = 8, b""
    while at < len(data) and not idat:
        size, kind = struct.unpack(">I4s", data[at:at + 8])
        idat = data[at + 8:at + 8 + size] if kind == b"IDAT" else b""
        at += size + 12
    return zlib.decompressobj().decompress(idat, 5)[4:5] == b"\0"  # 首行首像素不受行过滤影响


def embed(text: str, folder: Path) -> str:
    """把同目录的图标素材写成 data URI，产物才能单独移动。"""
    def one(m: re.Match) -> str:
        asset = (folder / unquote(m.group(2))).resolve()
        if not asset.is_file():
            return m.group(0)
        kind = mimetypes.guess_type(asset.name)[0] or "application/octet-stream"
        return f"{m.group(1)}data:{kind};base64,{base64.b64encode(asset.read_bytes()).decode()}\""

    return re.sub(r'(<(?:image|img)\b[^>]*?\b(?:href|src)=")(?!data:|https?:)([^"]+)"', one, text)


def foreign(svg: str) -> str | None:
    """独立 SVG 中不允许出现的内容；只查标签，不查文字。"""
    tags = "".join(re.findall(r"<[^>]*>", svg))
    found = re.search(r"<(?:script|style|foreignObject|use)\b|var\(--|href=\"(?!#|data:)[^\"]*|url\((?!#)[^)]*", tags, re.I)
    return found.group(0) if found else None


def wrap_mmd(code: str, name: str, args: argparse.Namespace) -> str:
    """给 Mermaid 文本套上最小外壳。标题依次取 --title、文件头的 title、gantt 的 title 行。"""
    def js(value: object) -> str:
        return json.dumps(value, ensure_ascii=False).replace("</", "<\\/")

    m = re.match(r"\s*---\n.*?^\s*title:\s*(.+?)\s*$.*?^---", code, re.S | re.M) or re.search(r"^\s*title\s+(.+?)\s*$", code, re.M)
    title = (args.title or (m.group(1).strip("\"'") if m else "")).replace("\\n", "\n")
    spec = {"size": "auto", "style": "arch-cobalt", "title": title}
    return MMD_SHELL % (html.escape(title.replace("*", "") or name), js(spec), js(code))


def card_size(source: str, args: argparse.Namespace) -> tuple[int, int] | None:
    """卡片的 CSS 像素尺寸；None 表示 auto，由页面按图的大小决定。"""
    m = re.search(r"\bsize[\"']?\s*:\s*[\"'](\d+x\d+|auto)[\"']", source)
    name = args.size or (m and m.group(1)) or "3x4"
    if name == "auto" and not (args.width and args.height):
        return None
    w, h = SIZES.get(name) or (SIZES["3x4"] if name == "auto" else tuple(map(int, name.split("x"))))
    return args.width or w, args.height or h


# Chrome 拒绝打开的端口（ERR_UNSAFE_PORT）；Windows 的随机端口从 1024 起，会碰上
UNSAFE_PORTS = {1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, *range(6665, 6670), 6679, 6697, 10080}


def serve(pages: dict[str, tuple[str, str]], folder: Path, box: dict) -> ThreadingHTTPServer:
    """在 127.0.0.1 随机端口提供单张卡片：pages 中的页面、同目录素材，以及自检结果回传口。"""
    root = folder.resolve()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_: object) -> None:
            pass

        def _send(self, code: int, body: bytes = b"", kind: str = "text/plain") -> None:
            self.send_response(code)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            try:
                self.wfile.write(body)
            except ConnectionError:  # 页面已关闭，浏览器不再接收
                pass

        def do_GET(self) -> None:
            path = unquote(urlsplit(self.path).path)
            if path in pages:
                text, kind = pages[path]
                return self._send(200, text.encode("utf-8"), f"{kind}; charset=utf-8")
            target = (root / path.lstrip("/")).resolve()
            if not target.is_relative_to(root) or not target.is_file():
                return self._send(404)
            self._send(200, target.read_bytes(), mimetypes.guess_type(target.name)[0] or "application/octet-stream")

        def do_POST(self) -> None:
            box["report"] = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            self._send(204)

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    while server.server_port in UNSAFE_PORTS:  # 先占住再换，否则系统可能再次给出同一个端口
        held, server = server, ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        held.server_close()
    server.daemon_threads = True
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def shoot(browser: str, url: str, w: int, h: int, scale: int, shot: Path, done=lambda: True, clear: bool = False) -> None:
    """用无头浏览器打开 url，截取 w×h 的视口。clear 为真时背景透明，输出 RGBA。"""
    cmd = [
        browser, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio",
        "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-sync",
        "--disable-background-networking", "--no-proxy-server", "--force-color-profile=srgb",
        *(["--default-background-color=00000000"] if clear else []),
        f"--user-data-dir={shot.with_suffix('')}", f"--window-size={w},{h}",
        f"--force-device-scale-factor={scale}", f"--screenshot={shot}", url,
    ]
    flags = subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0
    proc = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=TIMEOUT, creationflags=flags)
    # Edge 的主进程会先退出，由子进程稍后写出文件，因此以文件写完整为准
    deadline = time.monotonic() + 15
    while (size := png_size(shot)) is None or not done():
        if time.monotonic() > deadline:
            raise RenderError(f"浏览器未产出截图或自检结果。\n{proc.stderr.decode('utf-8', 'replace')[-600:]}")
        time.sleep(0.1)
    if size != (w * scale, h * scale):
        raise RenderError(f"截图为 {size}，应为 {(w * scale, h * scale)}")


def render(src: Path, out: Path, browser: str, args: argparse.Namespace) -> dict:
    source = src.read_text(encoding="utf-8-sig")
    if src.suffix.lower() == ".mmd":
        source = wrap_mmd(source, src.stem, args)
    auto = (size := card_size(source, args)) is None
    w, h = size or SIZES["16x9"]
    env = {"report": "/__report"}
    if args.size:
        env["size"] = args.size
    if args.width or args.height:
        env |= {"w": w, "h": h}
    if args.style:
        env["style"] = args.style
    if args.accent:
        env["accent"] = args.accent
    if args.font:
        env["font"] = args.font
    if args.bare:
        env["bare"] = True
    if args.keep_groups:
        env["keep"] = True
    if args.light:
        env["light"] = args.light
    if args.paper:
        env["paper"] = args.paper
    env["scale"] = args.scale
    if args.surface:
        env["surface"] = args.surface
    env["uid"] = "c" + hashlib.md5(out.stem.encode()).hexdigest()[:5] + "-"  # 多个 SVG 内联进同一网页时 id 不相撞
    css = (ASSETS / "base.css").read_text(encoding="utf-8")
    uses_kit = bool(KIT_JS.search(source))
    page = KIT_CSS.sub(lambda _: f"<style>{css}</style>", source)
    script = {n: (ASSETS / f"{n}.js").read_text(encoding="utf-8") for n in ("tone", "cardkit", "annotate", "grid", "blocks", "depth", "forms", "extra", "charts", "mermaid", "dagre.min", "bare")}
    script["cardkit"] = "\n".join(script[n] for n in ("tone", "cardkit", "annotate", "grid", "bare"))  # 色阶、标注、网格和导出代码随内核注入，HTML 中写不写都可以
    script["tone"] = script["annotate"] = script["grid"] = ""
    script["mermaid"] = re.sub(r"\n//# sourceMappingURL=.*", "", script["dagre.min"]) + "\n" + script["mermaid"]
    script["dagre.min"] = ""  # 已随 mermaid.js 注入，HTML 中写不写都可以
    page = KIT_JS.sub(lambda m: f"<script>{script[m.group(1)]}</script>", page)

    # 西文伴侣字体只用于完整卡片。无壳图按系统字体排版：SVG 里带不走字体，换台电脑就会错位
    fonts = {} if args.bare or args.font else {k: base64.b64encode(p.read_bytes()).decode() for k, n in LATIN.items() if (p := ASSETS / "fonts" / n[1]).is_file()}

    def with_env(extra: dict) -> tuple[str, str]:
        return page.replace("<script>", f"<script>window.CARD_ENV={json.dumps(env | extra)};window.CARD_FONTS={json.dumps(fonts)}</script><script>", 1), "text/html"

    if args.bare and not uses_kit:
        raise RenderError(f"{src.name}：无壳模式只支持引用 cardkit.js 的 HTML")
    box: dict = {}
    pages = {"/__card.html": with_env({})}
    server = serve(pages, src.parent, box)
    tmp = Path(tempfile.mkdtemp(prefix="infocard-"))
    shot, home, svg = tmp / "shot.png", f"http://127.0.0.1:{server.server_port}", None
    try:
        def loaded() -> bool:
            return not uses_kit or "report" in box

        if auto and not args.bare:  # 第一遍只取尺寸
            shoot(browser, f"{home}/__card.html", w, h, 1, shot, loaded)
            first = box.pop("report", {})
            w, h = first.get("w", w), first.get("h", h)
            pages["/__card.html"] = with_env({"w": w, "h": h})
            shot = tmp / "full.png"
        shoot(browser, f"{home}/__card.html", w, h, 1 if args.bare else args.scale, shot, loaded)
        bare = (box.get("report") or {}).get("bare")
        if bare:
            w, h = bare["w"], bare["h"]
            if bare["svg"]:
                svg = embed(bare["svg"], src.parent)
                if bad := foreign(svg):
                    raise RenderError(f"独立 SVG 中残留 {bad[:80]}")
                # PNG 从写好的 SVG 渲染：两份文件一致，也证明 SVG 离开本页仍能显示
                pages["/__bare.svg"] = svg, "image/svg+xml"
                pages["/__bare.html"] = f'<!doctype html><style>*{{margin:0}}img{{display:block}}</style><img src="__bare.svg" width="{w}" height="{h}">', "text/html"
            else:
                pages["/__bare.html"] = with_env({"shot": True})
            shot = tmp / "bare.png"
            shoot(browser, f"{home}/__bare.html", w, h, args.scale, shot, clear=True)
            if not is_clear(shot):
                raise RenderError("浏览器没有输出透明背景，请升级 Chrome 或 Edge，或用 --browser 换一个")
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(shot, out)
        if svg:
            out.with_suffix(".svg").write_text(svg, encoding="utf-8", newline="\n")
    except RenderError as exc:
        raise RenderError(f"{src.name}：{exc}") from exc
    except subprocess.TimeoutExpired as exc:
        raise RenderError(f"{src.name}：浏览器 {TIMEOUT} 秒内未完成") from exc
    finally:
        server.shutdown()
        server.server_close()
        for _ in range(20):  # Windows 上浏览器子进程释放配置目录有延迟
            shutil.rmtree(tmp, ignore_errors=True)
            if not tmp.exists():
                break
            time.sleep(0.15)

    report = box.get("report") or {"errors": [], "warnings": ["未使用 cardkit.js，未做版面自检"]}
    dom = report.pop("dom", None)
    if args.bundle and dom:
        args.bundle.mkdir(parents=True, exist_ok=True)
        faces = "".join(FACE % (LATIN[k][0], data, LATIN[k][2]) for k, data in fonts.items() if LATIN[k][0] in dom)
        (args.bundle / f"{src.stem}.html").write_text(embed(dom.replace("</head>", f"<style>{faces}</style></head>", 1), src.parent), encoding="utf-8", newline="\n")
    if bare and not svg:
        stale = "；目录中已有的同名 .svg 是旧文件" if out.with_suffix(".svg").exists() else ""
        report["warnings"].append(f"未输出 .svg，只有透明 PNG：{'；'.join(bare['why'])}{stale}")
    if args.surface and not bare:
        report["warnings"].append("--surface 只用于无壳模式，本张仍按完整卡片渲染")
    return report | {"png": str(out), "svg": str(out.with_suffix(".svg")) if svg else None, "size": (w * args.scale, h * args.scale)}


def make_pdf(pngs: list[Path], pdf: Path) -> None:
    try:
        import fitz
    except ImportError as exc:
        raise RenderError("--pdf 需要 PyMuPDF：pip install pymupdf") from exc
    doc = fitz.open()
    for png in pngs:
        w, h = png_size(png)
        width = 540.0 if w <= h else 960.0
        page = doc.new_page(width=width, height=width * h / w)
        page.insert_image(page.rect, filename=str(png))
    pdf.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(pdf), deflate=True, garbage=3)


class Parser(argparse.ArgumentParser):
    def error(self, message: str):  # 参数错误用 1，2 只留给版面自检
        self.print_usage(sys.stderr)
        self.exit(1, f"参数错误：{message}\n")


def main() -> int:
    ap = Parser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("inputs", nargs="+", type=Path, help="HTML 或 .mmd 文件，或目录（取其中的 *.html 和 *.mmd，按文件名排序）")
    ap.add_argument("-o", "--out", type=Path, default=Path("."), help="输出目录；单个输入时可写 .png 文件路径")
    ap.add_argument("--scale", type=int, choices=(1, 2, 3), default=2, help="像素倍率，默认 2")
    ap.add_argument("--width", type=int, help="覆盖卡片宽度（CSS 像素）")
    ap.add_argument("--height", type=int, help="覆盖卡片高度（CSS 像素）")
    ap.add_argument("--size", help="覆盖画幅：3x4、1x1、16x9、auto 或像素如 2560x1440；auto 只用于 Mermaid 图，.mmd 默认为 auto")
    ap.add_argument("--title", help=".mmd 完整卡片的标题，可用 **强调** 和 \\n 换行；HTML 的标题写在文件内")
    ap.add_argument("--style", help="覆盖风格，名称见 references/visual-grammar.md 第 5 章")
    ap.add_argument("--accent", help="覆盖焦点色，#RRGGBB")
    ap.add_argument("--light", choices=("shadow", "edge"), help="立体物的受光：shadow 只有双层影（默认），edge 另加直棱亮线")
    ap.add_argument("--paper", choices=("cool", "neutral"), help="画布：cool 用风格原有的纸色（默认），neutral 换成同明度的中性灰白")
    ap.add_argument("--font", help="覆盖字体栈，用于检查换字体后的排版")
    ap.add_argument("--pdf", type=Path, help="把本次全部 PNG 按顺序合成一份 PDF")
    ap.add_argument("--bare", action="store_true", help="无壳模式：只取主图，每张输出 .svg 和同尺寸透明底 .png")
    ap.add_argument("--surface", choices=("light", "dark"), help="无壳图要贴在哪种底色上：light 浅底（默认），dark 深底")
    ap.add_argument("--keep-groups", action="store_true", help="无壳图的 SVG 保留语义分组 <g data-id data-step data-role …>，供动效使用；默认拍平")
    ap.add_argument("--bundle", type=Path, help="另存无脚本、无外链的静态 HTML 到该目录")
    ap.add_argument("--browser", help="浏览器可执行文件路径")
    ap.add_argument("--jobs", type=int, default=3, help="并行数，默认 3")
    args = ap.parse_args()
    if args.size and args.size not in (*SIZES, "auto") and not re.fullmatch(r"\d{3,}x\d{3,}", args.size):
        ap.error("--size 须为 3x4、1x1、16x9、auto 或像素如 2560x1440")
    if args.bare and args.bundle:
        ap.error("--bare 输出的 SVG 已经独立，不能与 --bundle 同用")
    if args.keep_groups and not args.bare:
        ap.error("--keep-groups 只用于 --bare")
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")

    files: list[Path] = []
    for item in args.inputs:
        if item.is_dir():
            files += sorted([*item.glob("*.html"), *item.glob("*.mmd")])
        elif item.is_file():
            files.append(item)
        else:
            print(f"找不到输入：{item}", file=sys.stderr)
            return 1
    if not files:
        print("没有可渲染的 HTML 或 .mmd", file=sys.stderr)
        return 1
    single = args.out.suffix.lower() == ".png"
    if single and len(files) > 1:
        print("多个输入时 --out 须为目录", file=sys.stderr)
        return 1
    outs = [args.out if single else args.out / f"{f.stem}.png" for f in files]
    if len(set(outs)) != len(outs):
        print("输入中有同名文件，输出会互相覆盖", file=sys.stderr)
        return 1

    failed = bad = False
    try:
        browser = find_browser(args.browser)
    except RenderError as exc:
        print(exc, file=sys.stderr)
        return 1
    with ThreadPoolExecutor(max(1, args.jobs)) as pool:
        jobs = [pool.submit(render, f, o, browser, args) for f, o in zip(files, outs)]
        for job in jobs:
            try:
                r = job.result()
            except (RenderError, OSError) as exc:
                failed = True
                print(f"失败  {exc}", file=sys.stderr)
                continue
            bad |= bool(r["errors"])
            extra = f"，{r['chars']} 字，最小字号 {r['minFont']}px；浅框 {r['form']['frames']}，实块 {r['form']['solids']}，最大实块 {r['form']['block']}%，字号跳跃 {r['form']['leap']} 倍，浓淡 {r['form']['tones']} 种，字阶 {r['form']['pitch']}/3" if "chars" in r else ""
            if r.get("bare"):
                extra = f"，{r['chars']} 字，最小字号 {r['minFont']}px" if "chars" in r else ""
            print(f"{'未通过' if r['errors'] else '通过'}  {r['png']}{' + .svg' if r['svg'] else ''}  {r['size'][0]}×{r['size'][1]}{extra}")
            for level, key in (("错误", "errors"), ("提醒", "warnings")):
                for msg in r[key]:
                    print(f"      {level}：{msg}")
    if args.pdf and not failed:
        try:
            make_pdf(outs, args.pdf)
            print(f"PDF   {args.pdf}")
        except RenderError as exc:
            print(exc, file=sys.stderr)
            return 1
    return 1 if failed else 2 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
