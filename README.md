# flipcode

**flipcode** is the open text language for [FlipLetters](https://flipletters.com)
split-flap and flip-dot video boards — like Markdown for mechanical displays.

This repository is the **spec (v1)** plus a **zero-dependency reference parser
and serializer**, published on npm as
[`@flipletters/flipcode`](https://www.npmjs.com/package/@flipletters/flipcode).

| | |
|---|---|
| **Product** | [flipletters.com](https://flipletters.com) |
| **Full docs (spec + how-to + agents)** | [flipletters.com/docs](https://flipletters.com/docs) |
| **How-to on docs** | [flipletters.com/docs#how-to](https://flipletters.com/docs#how-to) |
| **Agents on docs** | [flipletters.com/docs#for-agents](https://flipletters.com/docs#for-agents) |
| **Studio (editor / export)** | [app.flipletters.com](https://app.flipletters.com) |
| **Machine summary for LLMs** | [flipletters.com/llms.txt](https://flipletters.com/llms.txt) |
| **npm: parser** | [`@flipletters/flipcode`](https://www.npmjs.com/package/@flipletters/flipcode) |
| **npm: MCP for agents** | [`flipletters-mcp-server`](https://www.npmjs.com/package/flipletters-mcp-server) |
| **Contact** | FlipLetters &lt;dev@flipletters.com&gt; |

Rendering (flap physics, materials, click sounds, MP4 export) lives in the
FlipLetters Studio. This package is only the **open text layer** so scripts,
bots, and AI agents can read and write boards.

---

## What is flipcode?

A small file format — not a general programming language. Vocabulary is
exactly what a physical flap board can do: board type, grid, slides, flip
choreography, holds, sound. Same code → same video.

```
flipletters v1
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
| 10:41 TOKYO HANEDA    BOARDING C2
```

Copy that into the Studio’s `</>` **Code** panel, or open a share link built
from it. Full grammar: [SPEC.md](./SPEC.md) and
[flipletters.com/docs](https://flipletters.com/docs).

---

## npm packages

### 1. `@flipletters/flipcode` — this repo

Parser + serializer. MIT, zero runtime dependencies. Works in Node and the browser.

```bash
npm install @flipletters/flipcode
```

### 2. `flipletters-mcp-server` — AI agents

Local [MCP](https://modelcontextprotocol.io) server (stdio). Wraps this
package. **No API key. No FlipLetters account.** Tools: reference, example
boards, validate + share URL, readable template URLs.

```bash
npx -y flipletters-mcp-server
```

```json
{
  "mcpServers": {
    "flipletters": {
      "command": "npx",
      "args": ["-y", "flipletters-mcp-server"]
    }
  }
}
```

Package: [npmjs.com/package/flipletters-mcp-server](https://www.npmjs.com/package/flipletters-mcp-server)

---

## How to use (library)

### Install & parse

```ts
import {
  parseFlipcode,
  serializeProject,
  encodeFlipcodeForUrl,
  projectFromUrlParams,
} from "@flipletters/flipcode";

const source = `flipletters v1
board: minimal 3x14
output: 1920x1080 30fps
sound: thock volume 0.85

--- slide 1
hold: 4s
flip: cascadeRows 11/s jitter 0.2 stagger 0.4
|
|   HELLO WORLD
|
`;

// text → project (forgiving: aliases, percents, clamping with warnings)
const { project, warnings } = parseFlipcode(source);
if (warnings.length) console.warn(warnings);

// project → canonical text
const code = serializeProject(project);

// share link that opens the exact board in the Studio (no account)
const shareUrl =
  `https://app.flipletters.com/#code=${encodeFlipcodeForUrl(code)}`;
console.log(shareUrl);

// optional: resolve a readable ?board=…&slide=… URL into a project
// const loaded = projectFromUrlParams(new URLSearchParams(location.search), project);
```

The parser **never hard-errors on messy input** — unknown directives and
out-of-range values are normalized into `warnings`. Only empty input throws.
That is a spec rule so v1 documents degrade gracefully.

### Readable Studio URLs (short boards)

Every query param mirrors one flipcode line; `|` separates rows in a slide:

```
https://app.flipletters.com/?board=station&grid=8x34&title=DEPARTURES
  &slide=ROW ONE|ROW TWO&flip=cascade,11&hold=6
```

Use `#code=` (from `encodeFlipcodeForUrl`) when you need full fidelity
(paint grids, multi-slide detail).

### Examples in this repo

- [`examples/minimal.flip`](./examples/minimal.flip)
- [`examples/station-board.flip`](./examples/station-board.flip)
- [`examples/art-board.flip`](./examples/art-board.flip)

Open any file in the Studio Code panel, or parse them with `parseFlipcode`.

### Develop this package

```bash
npm install
npm test          # Node 22+ (strip-types)
npm run build     # emits dist/
```

---

## How to use (as a human in the Studio)

1. Open [app.flipletters.com](https://app.flipletters.com).
2. Press `</>` **Code**.
3. Paste flipcode (or start from a template).
4. **Apply** → preview with sound → **Export** MP4 under your plan.

Creating boards is free; export quotas and watermarks follow
[pricing](https://flipletters.com/pricing).

---

## How AI agents should use it

**No account. No payment. No API key** for drafting, validating, or sharing.

### Recommended loop

1. Read [docs](https://flipletters.com/docs) / [llms.txt](https://flipletters.com/llms.txt)
   or call MCP tool `flipletters_flipcode_reference`.
2. Draft flipcode (or `flipletters_example_board`).
3. `flipletters_validate_board` (or `parseFlipcode`) until warnings are fine.
4. Deliver the **share URL** to the human.
5. Human previews and exports in the Studio. Agents should **not** claim they
   rendered an MP4 unless a metered render tool is configured (roadmap).

### Without MCP

Write flipcode from the [spec](https://flipletters.com/docs) and return either:

- a readable `?board=…&slide=…` URL, or  
- `https://app.flipletters.com/#code=<base64url>` from `encodeFlipcodeForUrl`.

### With MCP

See config above. Tools:

| Tool | Purpose |
|---|---|
| `flipletters_flipcode_reference` | Cheat sheet — call first |
| `flipletters_example_board` | Known-good starting board by type |
| `flipletters_validate_board` | Normalize + warnings + **share URL** |
| `flipletters_template_url` | Readable Studio URL for short text boards |

Agent guide: [flipletters.com/docs#for-agents](https://flipletters.com/docs#for-agents)

### Free vs paid (agents)

| Action | Cost |
|---|---|
| Draft / validate / share links | Free forever |
| Human preview in Studio | Free |
| Human MP4 export | Free watermarked quota, then paid plans |
| Create a Team workspace | Premium human |
| Join a team by invite | Free |
| Future agent render / team API | Human-owned API key (not shipped yet) |

There is **no** “request an API key” page for current tools. Do not invent keys.

---

## Repository layout

| Path | Role |
|---|---|
| [`SPEC.md`](./SPEC.md) | flipcode spec, v1 (source of truth in-repo) |
| [`src/index.ts`](./src/index.ts) | Reference parser + serializer |
| [`examples/`](./examples/) | Real `.flip` board files |
| [`test/`](./test/) | Spec conformance tests |
| [flipletters.com/docs](https://flipletters.com/docs) | Public docs (spec + how-to + agents) |

---

## License

MIT · FlipLetters &lt;dev@flipletters.com&gt;
