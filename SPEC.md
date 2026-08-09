# The flipcode spec, v1

flipcode is a file format — a small language like Markdown or LaTeX, not a
general programming language. It describes split-flap / flip-dot video boards
for [FlipLetters](https://flipletters.com). The language is called
**flipcode**; a document is a **board file** (`.flip`); this document is the
written rules. Its vocabulary is exactly what a physical flap board can do —
boards, slides, flip choreography, holds, click sounds — and nothing more.
Everything expressible renders deterministically: same code, same video.

## Document shape

```
flipletters v1
// comments start with //

name: my-template
board: trainboard 8x34
output: 1920x1080 30fps
title: DEPARTURES
accent: #ffb63d
sound: solari volume 0.8

--- slide 1
hold: 12s
flip: cascadeRows 11/s jitter 0.2 stagger 0.4
| TIME  DESTINATION     STATUS  TRK
| 10:25 LOS ANGELES     ON TIME  B4
```

Global directives come first; each `---` line (3+ dashes) starts a slide.
`|` lines are the board's text rows, spaces preserved, uppercased. `:` lines
are paint-grid rows on art and dot boards.

## Global directives

| Directive | Values |
|---|---|
| `name:` | project name — free text |
| `board:` | template + grid: `minimal` (≤6×24) · `trainboard`/`station` (≤12×44) · `artboard`/`art` (≤20×36) · `flipdot`/`dots` (≤56×168) · `marquee`/`desk` (≤2×16) · `announcement`/`poster` (≤10×12), then `ROWSxCOLS` |
| `output:` | a preset (`yt-1080`/`landscape`, `yt-4k`, `vertical`/`reels`/`portrait`, `square`) or any `WIDTHxHEIGHT` with `30fps` — compact `1200x630@25` allowed |
| `title:` | board header (station & announcement boards), ≤40 chars |
| `accent:` | `#rrggbb` or `#rgb` |
| `backdrop:` | `classic` · `cream` · `confetti` (minimal & announcement boards) |
| `sound:` | `solari` · `thock` · `deep` · `clickity` · `fizz` · `none`, plus `volume 0..1` (percents allowed) and `softness 0..1` |
| `speed:` | global pace `0.25`–`2`, `x` suffix optional |
| `seed:` | non-negative integer — re-rolls all deterministic jitter |
| `watermark:` | `on` · `off` |
| `brief:` | free text — the AI prompt this template came from |

## Slide directives

| Directive | Values |
|---|---|
| `hold:` | seconds the finished board holds, `0`–`60`, `s` suffix optional |
| `flip:` | mode: `allAtOnce`/`all` · `cascadeRows`/`cascade` · `sweepColumns`/`sweep` · `randomDissolve`/`dissolve` · `wave` · `diagonal` · `radial` · `spinStop`/`spin`; then rate `2`–`30` (`11/s`), `jitter 0`–`1`, `stagger 0`–`1.5` — keyed or positional (`flip: cascade 11 0.2 0.4`) |
| `align:` | `left` · `center` (flip-dot & marquee text) |
| `\| text` | one board text row |
| `: cells` | one paint-grid row: color flaps `■ R G B Y O P K`, `.` blank, `●` dot |

Text rows use `A–Z 0–9` space and `.,:!?'&@#$%()+-=/`. Boards cap at 24
slides.

## Parser conformance rules

1. **Forgiving by design.** Aliases, percents, suffixes (`x`, `s`, `/s`,
   `fps`, `@`), and out-of-range values are normalized — clamped into range —
   and reported as warnings, never errors. The only hard error is an empty
   document.
2. **Unknown vocabulary is ignored with a warning.** This is the
   forward-compatibility contract: a v1 parser must survive a v2 document,
   degrading gracefully.
3. **Versioned evolution.** Documents declare `flipletters v1` in the header.
   New vocabulary arrives only under a bumped version.
4. **Round-trip stability.** `parse(serialize(project))` must be a fixpoint:
   serializing the reparsed project yields byte-identical code.
5. **Self-contained documents.** flipcode never references external files or
   URLs. Images enter as rasterized paint grids. A document alone fully
   determines the video.

## Boards in URLs

Two link forms carry a board:

- **`#code=` fragment** — the whole document, base64url-encoded
  (`encodeFlipcodeForUrl`). Full fidelity, never touches a server log.
- **Readable query parameters** — each mirrors one directive:
  `?board=station&grid=8x34&title=BRUNCH&slide=EGGS|COFFEE&flip=cascade,9`.
  `slide` repeats (`|` separates rows); `flip`/`hold`/`align` pair with
  slides by position, or a single value applies to all
  (`projectFromUrlParams`).

## Rendering

Rendering a board file as video — flap physics, materials, synthesized click
sounds — is the [FlipLetters Studio](https://app.flipletters.com). This
repository is the open text layer: the spec and its reference parser, so any
tool can read and write boards.
