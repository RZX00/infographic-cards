#!/usr/bin/env python3
"""把 infographic-cards 的 HTML 渲染成精确像素的 PNG，并执行版面自检。

只用 Python 标准库加本机 Chrome 或 Edge；--pdf 额外需要 PyMuPDF（fitz）。
退出码：0 通过；1 环境或渲染失败；2 版面自检有错误（PNG 仍会写出，供定位问题）。
"""
from __future__ import annotations

import argparse
import base64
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
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ASSETS = Path(__file__).resolve().parent.parent / "assets"
SIZES = {"3x4": (1080, 1440), "1x1": (1080, 1080), "16x9": (1920, 1080)}
KIT_CSS = re.compile(r"<link\b[^>]*href=[\"'][^\"']*base\.css[\"'][^>]*>", re.I)
KIT_JS = re.compile(r"<script\b[^>]*src=[\"'][^\"']*?(cardkit|blocks|depth|forms)\.js[\"'][^>]*>\s*</script>", re.I)
TIMEOUT = 45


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


def card_size(source: str, args: argparse.Namespace) -> tuple[int, int]:
    m = re.search(r"\bsize\s*:\s*[\"'](\d+x\d+)[\"']", source)
    name = m.group(1) if m else "3x4"
    w, h = SIZES.get(name) or tuple(map(int, name.split("x")))
    return args.width or w, args.height or h


def serve(page: str, folder: Path, box: dict) -> ThreadingHTTPServer:
    """在 127.0.0.1 随机端口提供单张卡片：页面、同目录素材，以及自检结果回传口。"""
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
            if path == "/__card.html":
                return self._send(200, page.encode("utf-8"), "text/html; charset=utf-8")
            target = (root / path.lstrip("/")).resolve()
            if not target.is_relative_to(root) or not target.is_file():
                return self._send(404)
            self._send(200, target.read_bytes(), mimetypes.guess_type(target.name)[0] or "application/octet-stream")

        def do_POST(self) -> None:
            box["report"] = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            self._send(204)

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    server.daemon_threads = True
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def render(src: Path, out: Path, browser: str, args: argparse.Namespace) -> dict:
    source = src.read_text(encoding="utf-8-sig")
    w, h = card_size(source, args)
    env = {"report": "/__report"}
    if args.width or args.height:
        env |= {"w": w, "h": h}
    if args.style:
        env["style"] = args.style
    if args.accent:
        env["accent"] = args.accent
    if args.font:
        env["font"] = args.font
    css = (ASSETS / "base.css").read_text(encoding="utf-8")
    uses_kit = bool(KIT_JS.search(source))
    page = KIT_CSS.sub(lambda _: f"<style>{css}</style>", source)
    page = KIT_JS.sub(lambda m: f"<script>{(ASSETS / (m.group(1) + '.js')).read_text(encoding='utf-8')}</script>", page)
    page = page.replace("<script>", f"<script>window.CARD_ENV={json.dumps(env)}</script><script>", 1)

    box: dict = {}
    server = serve(page, src.parent, box)
    tmp = Path(tempfile.mkdtemp(prefix="infocard-"))
    shot = tmp / "shot.png"
    cmd = [
        browser, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio",
        "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-sync",
        "--disable-background-networking", "--no-proxy-server", "--force-color-profile=srgb",
        f"--user-data-dir={tmp / 'profile'}", f"--window-size={w},{h}",
        f"--force-device-scale-factor={args.scale}", f"--screenshot={shot}",
        f"http://127.0.0.1:{server.server_port}/__card.html",
    ]
    try:
        flags = subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0
        proc = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=TIMEOUT, creationflags=flags)
        # Edge 的主进程会先退出，由子进程稍后写出文件，因此以文件写完整为准
        deadline = time.monotonic() + 15
        while (size := png_size(shot)) is None or (uses_kit and "report" not in box):
            if time.monotonic() > deadline:
                raise RenderError(f"{src.name}：浏览器未产出截图或自检结果。\n{proc.stderr.decode('utf-8', 'replace')[-600:]}")
            time.sleep(0.1)
        if size != (w * args.scale, h * args.scale):
            raise RenderError(f"{src.name}：截图为 {size}，应为 {(w * args.scale, h * args.scale)}")
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(shot, out)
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

        def embed(m: re.Match) -> str:  # 图标等同目录素材写成 data URI，产物才能单独移动
            asset = (src.parent / unquote(m.group(2))).resolve()
            if not asset.is_file():
                return m.group(0)
            kind = mimetypes.guess_type(asset.name)[0] or "application/octet-stream"
            return f"{m.group(1)}data:{kind};base64,{base64.b64encode(asset.read_bytes()).decode()}\""

        dom = re.sub(r'(<(?:image|img)\b[^>]*?\b(?:href|src)=")(?!data:|https?:)([^"]+)"', embed, dom)
        (args.bundle / f"{src.stem}.html").write_text(dom, encoding="utf-8", newline="\n")
    return report | {"png": str(out), "size": size}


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
    ap.add_argument("inputs", nargs="+", type=Path, help="HTML 文件或目录（目录取其中的 *.html，按文件名排序）")
    ap.add_argument("-o", "--out", type=Path, default=Path("."), help="输出目录；单个输入时可写 .png 文件路径")
    ap.add_argument("--scale", type=int, choices=(1, 2, 3), default=2, help="像素倍率，默认 2")
    ap.add_argument("--width", type=int, help="覆盖卡片宽度（CSS 像素）")
    ap.add_argument("--height", type=int, help="覆盖卡片高度（CSS 像素）")
    ap.add_argument("--style", help="覆盖风格，名称见 references/visual-grammar.md 第 5 章")
    ap.add_argument("--accent", help="覆盖焦点色，#RRGGBB")
    ap.add_argument("--font", help="覆盖字体栈，用于检查换字体后的排版")
    ap.add_argument("--pdf", type=Path, help="把本次全部 PNG 按顺序合成一份 PDF")
    ap.add_argument("--bundle", type=Path, help="另存无脚本、无外链的静态 HTML 到该目录")
    ap.add_argument("--browser", help="浏览器可执行文件路径")
    ap.add_argument("--jobs", type=int, default=3, help="并行数，默认 3")
    args = ap.parse_args()
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")

    files: list[Path] = []
    for item in args.inputs:
        if item.is_dir():
            files += sorted(item.glob("*.html"))
        elif item.is_file():
            files.append(item)
        else:
            print(f"找不到输入：{item}", file=sys.stderr)
            return 1
    if not files:
        print("没有可渲染的 HTML", file=sys.stderr)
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
            print(f"{'未通过' if r['errors'] else '通过'}  {r['png']}  {r['size'][0]}×{r['size'][1]}{extra}")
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
