# How to use flipcode

Step-by-step for humans, scripts, and AI agents. Canonical public page:
**[https://flipletters.com/docs#how-to](https://flipletters.com/docs#how-to)**

Related links:

- Home: [https://flipletters.com](https://flipletters.com)
- Spec + agents: [https://flipletters.com/docs](https://flipletters.com/docs)
- Studio: [https://app.flipletters.com](https://app.flipletters.com)
- npm library: [https://www.npmjs.com/package/@flipletters/flipcode](https://www.npmjs.com/package/@flipletters/flipcode)
- npm MCP: [https://www.npmjs.com/package/flipletters-mcp-server](https://www.npmjs.com/package/flipletters-mcp-server)
- LLM summary: [https://flipletters.com/llms.txt](https://flipletters.com/llms.txt)

---

## 1. Write a board file

A board file is plain text (optional extension `.flip`):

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
```

Rules of thumb:

- First line: `flipletters v1`
- `board:` = type + grid (`minimal`, `trainboard`/`station`, `artboard`,
  `flipdot`, `marquee`, `announcement` + `ROWSxCOLS`)
- `---` starts a slide; `|` lines are text rows (spaces preserved, uppercased)
- Transitions are flip-native only (no fade/zoom): `allAtOnce`, `cascadeRows`,
  `sweepColumns`, `randomDissolve`, `wave`, `diagonal`, `radial`, `spinStop`

Full directive list: [SPEC.md](./SPEC.md) · [docs](https://flipletters.com/docs)

---

## 2. Use the Studio (no code)

1. Open [https://app.flipletters.com](https://app.flipletters.com)
2. Click `</>` **Code**
3. Paste your flipcode → **Apply**
4. Preview with sound → **Export** when ready

Or paste a share URL into the browser — no account required to open a board.

---

## 3. Use the JavaScript library

```bash
npm install @flipletters/flipcode
```

```ts
import {
  parseFlipcode,
  serializeProject,
  encodeFlipcodeForUrl,
} from "@flipletters/flipcode";

const { project, warnings } = parseFlipcode(myFlipcodeString);
const canonical = serializeProject(project);
const url =
  `https://app.flipletters.com/#code=${encodeFlipcodeForUrl(canonical)}`;
// give `url` to a human — they open it and export
```

Parser is forgiving: bad values clamp into `warnings`; unknown lines are
ignored; only empty input throws.

---

## 4. Use the MCP server (AI agents)

No API key.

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

Agent loop:

1. `flipletters_flipcode_reference` (or read the docs)
2. Write flipcode / `flipletters_example_board`
3. `flipletters_validate_board` until clean
4. Return the share URL from the tool response

Details: [docs#for-agents](https://flipletters.com/docs#for-agents)

---

## 5. Share without the library

**Short text board** (readable URL):

```
https://app.flipletters.com/?board=station&grid=8x34&title=DEPARTURES
  &slide=HELLO|WORLD&flip=cascade,11&hold=6
```

**Full board** (after you have canonical flipcode): encode with
`encodeFlipcodeForUrl` and use `#code=…`.

---

## 6. What is free vs paid

| Free | Paid (human’s plan) |
|---|---|
| Writing flipcode | Watermark-free / higher export quotas |
| Parsing & validation | 4K, long ambience, TikTok post (Studio) |
| Share links & Studio preview | Creating a Team workspace (Premium) |
| Joining a team by invite | |

Agents draft free; humans export and create teams under product pricing:
[flipletters.com/pricing](https://flipletters.com/pricing)

---

## 7. Example files

| File | Board type |
|---|---|
| [examples/minimal.flip](./examples/minimal.flip) | Minimal text |
| [examples/station-board.flip](./examples/station-board.flip) | Station / departures |
| [examples/art-board.flip](./examples/art-board.flip) | Color flap art |

---

## License

MIT · FlipLetters &lt;dev@flipletters.com&gt;
