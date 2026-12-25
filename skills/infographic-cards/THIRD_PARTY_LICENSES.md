# 第三方软件许可声明

本技能随附下表所列的第三方文件：一个脚本，用于计算 Mermaid 拓扑图的分层和横向坐标；两个字体，用于完整卡片中的西文和数字。其余脚本、样式和范例为本技能自行编写。

| 文件 | 来源 | 版本 | 许可 |
|---|---|---|---|
| `assets/dagre.min.js` | [`@dagrejs/dagre`](https://github.com/dagrejs/dagre) | 3.1.5 | MIT |
| 同一文件内打包 | [`@dagrejs/graphlib`](https://github.com/dagrejs/graphlib) | 4.1.0 | MIT |
| `assets/fonts/Inter-Latin.woff2` | [Inter](https://github.com/rsms/inter) | 4.001 | SIL OFL 1.1 |
| `assets/fonts/Newsreader-Latin.woff2` | [Newsreader](https://github.com/productiontype/Newsreader) | 1.003 | SIL OFL 1.1 |

`dagre.min.js` 取自 npm 包 `@dagrejs/dagre@3.1.5` 的 `dist/dagre.min.js`，内容未修改。两个包的许可文本相同，全文见下文。

本技能读取 Mermaid 语法，但不含 Mermaid 的代码、主题或字体。

## @dagrejs/dagre 和 @dagrejs/graphlib

```text
Copyright (c) 2012-2014 Chris Pettitt

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## Inter 和 Newsreader

两个字体均为只含拉丁字符的可变字体子集，按 SIL Open Font License 1.1 分发，版权声明和许可全文见：

- `assets/fonts/OFL-Inter.txt`
- `assets/fonts/OFL-Newsreader.txt`

`Inter-Latin.woff2` 是修改版：数字 0 至 9 直接指向等宽字形，并清空了 `tnum` 特性的替换规则，使数字对齐而标点保持原宽。`Newsreader-Latin.woff2` 只取子集，字形未修改。

两个字体只内嵌在渲染完整卡片时的页面和 `--bundle` 输出的静态 HTML 中，不写入无壳模式的 `.svg`。PNG 和 PDF 中的字形为渲染结果。再分发本技能时，应同时保留两份许可文件。
