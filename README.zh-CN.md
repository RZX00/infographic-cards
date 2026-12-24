# Infographic Cards（出版级信息图卡片 Skill）

[English](./README.md) | **简体中文**

一个基于「元逻辑（Meta-Logic）」与单色景深排版的 Agent Skill：先从内容关系推导出唯一合适的空间拓扑，再通过零 npm 依赖的本地渲染引擎输出 2x/3x 高清 PNG 与合订 PDF，并内置几何碰撞与文字真实底色对比度自动自检。

<p align="center">
  <img src="./docs/assets/showcase.jpg" alt="基于 First Round Review《Levels of Product-Market Fit》实测生成的 4 张不同拓扑与色系信息图：四阶景深金字塔、三维张力双栏对比、4Ps 景深飞轮、第 1 级诊断漏斗与五面黄旗" width="100%" />
</p>

> 上方 4 张图由本技能基于 First Round Review《[*Levels of Product-Market Fit*](https://www.firstround.com/levels)》端到端实测生成，用于验证跨拓扑、跨色系的泛用表达能力。文章内容版权归原作者所有，视觉系统与成图为本技能产出。

---

## 核心思路：先推导元逻辑，再落视觉

普通 AI 画的信息图容易沦为「满屏白框套白框」或「塑料渐变 PPT」，根源在于先套壳再硬塞字。本技能强制先走完整推导链：

```text
可反驳判断（标题） → 底层关系 → 空间拓扑 → 视觉编码 → 风格选择 → 字数预算
```

- **八大本源拓扑**（`references/meta-logic.md`）：分层与边界、流向与转化、张力与取舍、包含与权限、演进与节奏、量化与对比、诊断与状态、正交复合组合。
- **单色景深 + 轻重字阶**（`references/visual-grammar.md`）：在同一色相内用空气层、透视托盘、汇聚光束、实心核心四档浓淡构建 Z 轴纵深；配合「大而轻（200–300）× 浓而重（800–900）× 小而密（18–20px）」字阶反差。
- **五套完整风格体系**：`arch-cobalt`（制图纸）、`swiss-mono`（黑白网格）、`editorial-ivory`（暖白期刊）、`growth-vermilion`（出血海报）、`system-slate`（极简说明书），支持任意自定义品牌主色（`accent`）与画幅（`3x4`、`16x9`、`1x1` 或任意像素）。
- **动态泛用组件 + 节点 Icon 槽位**（`references/blocks.md`）：分层总线架构（`k.stage` / `k.strata`）、企业架构与演进闭环（`k.archloop`）、空间汇聚逻辑图（`k.hourglass`）、景深金字塔（`k.pyramid`）、动态多环飞轮（`k.flywheel`）、阶段曲线（`k.curve`）、真实比例漏斗（`k.funnel`）、多列评测条形图（`k.bars`）、时间标尺（`k.ruler`）、大灯状态台账（`k.lights`）、定位象限与立体基座（`k.field` / `k.plinth`），支持为任意节点挂载 SVG/PNG 图标。
- **零 npm 依赖本地渲染 + 硬闸门自检**（`scripts/render_card.py`）：仅用 Python 3.10+ 标准库加本机 Chrome / Edge 无头渲染。自动检查安全区、越界、重叠、线压字、字号下限、浅框过多/无主角/跨色相渐变/乱投影，并按文字脚下真实像素采样校验 WCAG 2.2 AA 对比度（任一项报错退出码为 `2`）。

---

## 适用边界

- **不适用于**：代码级 UML/时序图、海量数据 BI 仪表盘、写实插画或摄影。
- **自检不是终点**：自检能拦住明显的几何与对比度硬伤，但换行节奏、留白平衡与彩色图标对比度仍须逐张看图确认。
- **已验证环境**：Windows 11 + Python 3.13 + Chrome/Edge 全链路实测通过（macOS 苹方最高字重 600 的标题视觉微调尚未实机验证）。

---

## 安装与使用

```powershell
# Windows PowerShell 一键安装到 ~/.claude/skills、~/.agents/skills、~/.codex/skills
irm https://raw.githubusercontent.com/RZX00/infographic-cards/main/install.ps1 | iex
```

```bash
# macOS / Linux / Git Bash
curl -fsSL https://raw.githubusercontent.com/RZX00/infographic-cards/main/install.sh | bash
```

本地渲染命令（仅 `--pdf` 额外需要 `pymupdf`）：

```bash
python skills/infographic-cards/scripts/render_card.py card.html -o out/ --scale 2
python skills/infographic-cards/scripts/render_card.py cards/ -o out/ --scale 3 --pdf deck.pdf
```

---

## 开源协议

[MIT](./LICENSE)
