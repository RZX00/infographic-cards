# Infographic Cards

**English** | [简体中文](./README.zh-CN.md)

An Agent Skill that derives publication-grade infographic structures from the underlying relations in your content — rather than pouring text into fixed templates — and renders offline 2x/3x PNGs and combined PDFs with an automated geometry and real-background contrast checker.

<p align="center">
  <img src="./docs/assets/showcase.jpg" alt="Four real-world test infographics generated from First Round Review's Levels of Product-Market Fit: 4-level depth pyramid, 3-pillar tension split, 4Ps flywheel, and Level 1 funnel plus five yellow flags" width="100%" />
</p>

> The 4 cards above were generated directly by this skill from [*Levels of Product-Market Fit*](https://www.firstround.com/levels) (First Round Review) as an end-to-end generalization test across four distinct topologies and color worlds. Content credit belongs to First Round Review; the diagrams and visual system are outputs of `infographic-cards`.

---

## Core Philosophy (Meta-Logic First)

Most LLM-generated diagrams look like cluttered box-in-box slides because the model picks a template before understanding the argument. `infographic-cards` enforces a strict derivation pipeline before a single pixel is drawn:

```text
Falsifiable Claim (Title) → Relation → Topology → Visual Encoding → Style → Word Budget
```

- **8 First-Principles Topologies** (`references/meta-logic.md`): Stratification & boundary, flow & conversion, tension & tradeoff, containment & privilege, trajectory & cadence, quantification & benchmark, diagnostic status, and orthogonal composition.
- **Monochromatic Depth & Typography Rhythm** (`references/visual-grammar.md`): Single-hue atmospheric opacity layering (halo / tray / converging beam / solid focal core), perspective occlusion, and strong typographic weight contrast (large light 200–300 lead × heavy 800–900 anchor × crisp micro-notes).
- **5 Distinct Visual Systems**: `arch-cobalt` (blueprint grid), `swiss-mono` (high-contrast monochrome), `editorial-ivory` (warm publication serif), `growth-vermilion` (full-bleed poster), and `system-slate` (minimalist manual) — all customizable via any brand `accent` color and aspect ratio (`3x4`, `16x9`, `1x1`, or custom pixels).
- **Dynamic Component Library + Node Icon Slots** (`references/blocks.md`): Layered architecture (`k.stage`, `k.strata`), enterprise architecture + feedback loop (`k.archloop`), converging logic hourglass (`k.hourglass`), depth pyramid (`k.pyramid`), dynamic multi-node flywheel (`k.flywheel`), stage curve (`k.curve`), proportional funnel (`k.funnel`), benchmark small multiples (`k.bars`), time ruler (`k.ruler`), status lights (`k.lights`), 2D positioning + maturity plinths (`k.field`, `k.plinth`), and optional per-node SVG/PNG icon slots.
- **Zero-Dependency Local Renderer + Hard Layout Gate** (`scripts/render_card.py`): Pure Python 3.10+ standard library + local Chrome/Edge headless (`--headless=new`). Automatically checks safe margins, bounding boxes, collisions, text-over-line overlaps, minimum font sizes, aesthetic redlines (box clutter, missing focal hero, cross-hue gradients, muddy shadows), and **WCAG 2.2 AA contrast sampled directly against the rendered background pixels behind each text block** (exit code `2` on any failure).

---

## Limitations & Boundaries

- **Not for code-level UML / sequence diagrams** (use dedicated diagram tools) or **large-dataset BI charts**.
- **Automated checks are a necessary floor, not a guarantee of taste.** Every rendered PNG still requires visual inspection for line-break rhythm, balance, and colored icon contrast.
- **Verified locally** on Windows 11 + Python 3.13 + Chrome/Edge (macOS PingFang SC max-600 weight rendering has not yet been live-tested).

---

## Install

```bash
# macOS / Linux / Git Bash
curl -fsSL https://raw.githubusercontent.com/RZX00/infographic-cards/main/install.sh | bash
```

```powershell
# Windows PowerShell
irm https://raw.githubusercontent.com/RZX00/infographic-cards/main/install.ps1 | iex
```

### Local Rendering CLI

```bash
python skills/infographic-cards/scripts/render_card.py card.html -o out/ --scale 2
python skills/infographic-cards/scripts/render_card.py cards/ -o out/ --scale 3 --pdf deck.pdf
```

*(Only `--pdf` requires `pymupdf`; PNG rendering and layout checks have zero external Python or npm dependencies.)*

---

## License

[MIT](./LICENSE)
