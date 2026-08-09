/**
 * @flipletters/flipcode — reference implementation of the flipcode spec, v1.
 *
 * flipcode is the FlipLetters board language: a split-flap / flip-dot video
 * template as a short text document. This package parses and serializes the
 * format with zero dependencies so any tool — scripts, bots, LLM pipelines,
 * other editors — can read and write FlipLetters boards.
 *
 *   flipletters v1
 *   board: trainboard 8x34
 *   output: 1920x1080 30fps
 *   title: DEPARTURES
 *   accent: #ffb63d
 *   sound: solari volume 0.8
 *
 *   --- slide 1
 *   hold: 12s
 *   flip: cascadeRows 11/s jitter 0.2 stagger 0.4
 *   | TIME  DESTINATION     STATUS  TRK
 *   | 10:25 LOS ANGELES     ON TIME  B4
 *
 * Spec rules this implementation embodies:
 * - `|` lines are board text rows (spaces preserved); `:` lines are paint
 *   grids; `---` starts a slide; `//` starts a comment.
 * - The parser is forgiving: aliases, percents, and out-of-range values are
 *   normalized with warnings, never hard errors. Only empty input throws.
 * - Unknown directives are ignored with warnings, so v1 parsers degrade
 *   gracefully when newer vocabulary appears. New vocabulary arrives under a
 *   bumped `flipletters v2` header.
 *
 * Rendering the parsed project as video is the FlipLetters Studio's job —
 * https://app.flipletters.com — this package is the open text layer.
 */

export const FLIPCODE_VERSION = 1;

/* ----------------------------------- types ---------------------------------- */

export type TemplateId =
  | "minimal"
  | "trainboard"
  | "artboard"
  | "flipdot"
  | "marquee"
  | "announcement";

export type SoundTheme = "solari" | "thock" | "deep" | "clickity" | "fizz" | "none";

export type TransitionMode =
  | "allAtOnce"
  | "cascadeRows"
  | "sweepColumns"
  | "randomDissolve"
  | "wave"
  | "diagonal"
  | "radial"
  | "spinStop";

export interface OutputPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  fps: number;
}

export interface Transition {
  mode: TransitionMode;
  flipRate: number;
  jitter: number;
  stagger: number;
}

export interface Slide {
  id: string;
  rows?: string[];
  grid?: string[];
  align?: "left" | "center";
  hold: number;
  transition: Transition;
}

export interface Project {
  version: 1;
  name: string;
  templateBrief?: string;
  templateGenerationSource?: "gemini" | "smart-starter";
  templateGenerationModel?: string;
  savedTemplateId?: string;
  template: TemplateId;
  rows: number;
  cols: number;
  output: OutputPreset;
  sound: { theme: SoundTheme; volume: number; softness?: number };
  speed?: number;
  watermark?: boolean;
  seed: number;
  accent?: string;
  backdropStyle?: "classic" | "cream" | "confetti";
  title?: string;
  slides: Slide[];
}

export interface FlipcodeParseResult {
  project: Project;
  warnings: string[];
}

/* ------------------------------ spec constants ------------------------------- */

export const OUTPUT_PRESETS: OutputPreset[] = [
  { id: "yt-1080", label: "YouTube 1080p (1920×1080)", width: 1920, height: 1080, fps: 30 },
  { id: "yt-4k", label: "YouTube 4K (3840×2160)", width: 3840, height: 2160, fps: 30 },
  { id: "vertical", label: "Reels / Shorts (1080×1920)", width: 1080, height: 1920, fps: 30 },
  { id: "square", label: "Square (1080×1080)", width: 1080, height: 1080, fps: 30 },
];

export const DEFAULT_TRANSITION: Transition = {
  mode: "cascadeRows",
  flipRate: 10,
  jitter: 0.15,
  stagger: 0.35,
};

interface TemplateSpec {
  label: string;
  defaultRows: number;
  defaultCols: number;
  defaultSound: SoundTheme;
  maxRows: number;
  maxCols: number;
}

export const TEMPLATE_SPECS: Record<TemplateId, TemplateSpec> = {
  minimal: { label: "Minimal", defaultRows: 3, defaultCols: 14, defaultSound: "thock", maxRows: 6, maxCols: 24 },
  trainboard: { label: "Station Board", defaultRows: 8, defaultCols: 34, defaultSound: "solari", maxRows: 12, maxCols: 44 },
  artboard: { label: "Art Board", defaultRows: 10, defaultCols: 18, defaultSound: "clickity", maxRows: 20, maxCols: 36 },
  marquee: { label: "Desk Marquee", defaultRows: 1, defaultCols: 10, defaultSound: "solari", maxRows: 2, maxCols: 16 },
  announcement: { label: "Announcement", defaultRows: 7, defaultCols: 8, defaultSound: "clickity", maxRows: 10, maxCols: 12 },
  flipdot: { label: "Flip-Dot", defaultRows: 28, defaultCols: 84, defaultSound: "fizz", maxRows: 56, maxCols: 168 },
};

let slideCounter = 0;
function newSlideId(): string {
  slideCounter += 1;
  return `s${slideCounter}`;
}

/** The engine's default project for a template — what parse builds upon. */
export function defaultProject(template: TemplateId = "trainboard"): Project {
  const spec = TEMPLATE_SPECS[template];
  return {
    version: 1,
    name: "untitled",
    template,
    rows: spec.defaultRows,
    cols: spec.defaultCols,
    output: template === "announcement" ? OUTPUT_PRESETS[2] : OUTPUT_PRESETS[0],
    sound: { theme: spec.defaultSound, volume: 0.8, softness: 0.35 },
    speed: 1,
    seed: 42,
    accent: template === "announcement" ? "#f5a623" : "#ffb63d",
    backdropStyle: "classic",
    title:
      template === "trainboard"
        ? "DEPARTURES"
        : template === "announcement"
          ? "ARRIVALS"
          : undefined,
    slides: [
      {
        id: newSlideId(),
        rows:
          template === "flipdot" || template === "marquee"
            ? ["HELLO"]
            : template === "minimal"
              ? ["", "HELLO WORLD", ""]
              : template === "announcement"
                ? ["SIMON", "KENT", "CHASE", "10/15/26", "", "8 POUNDS", "2 OUNCES"]
                : ["", "  HELLO", "", "  THIS IS FLIPLETTERS", ""],
        hold: 4,
        transition: { ...DEFAULT_TRANSITION },
      },
    ],
  };
}

/* ---------------------------------- aliases --------------------------------- */

const TEMPLATE_ALIASES: Record<string, TemplateId> = {
  minimal: "minimal",
  trainboard: "trainboard",
  station: "trainboard",
  stationboard: "trainboard",
  departures: "trainboard",
  artboard: "artboard",
  art: "artboard",
  flipdot: "flipdot",
  dots: "flipdot",
  dotmatrix: "flipdot",
  marquee: "marquee",
  desk: "marquee",
  deskmarquee: "marquee",
  announcement: "announcement",
  poster: "announcement",
};

export function resolveTemplateAlias(raw: string): TemplateId | undefined {
  return TEMPLATE_ALIASES[normKey(raw)];
}

const TRANSITION_ALIASES: Record<string, TransitionMode> = {
  allatonce: "allAtOnce",
  all: "allAtOnce",
  cascaderows: "cascadeRows",
  cascade: "cascadeRows",
  rows: "cascadeRows",
  sweepcolumns: "sweepColumns",
  sweep: "sweepColumns",
  columns: "sweepColumns",
  randomdissolve: "randomDissolve",
  dissolve: "randomDissolve",
  random: "randomDissolve",
  wave: "wave",
  diagonal: "diagonal",
  radial: "radial",
  spinstop: "spinStop",
  spin: "spinStop",
};

const SOUND_ALIASES: Record<string, SoundTheme> = {
  solari: "solari",
  thock: "thock",
  deep: "deep",
  clickity: "clickity",
  fizz: "fizz",
  none: "none",
  off: "none",
  silent: "none",
};

const OUTPUT_ALIASES: Record<string, string> = {
  "yt-1080": "yt-1080",
  "1080p": "yt-1080",
  landscape: "yt-1080",
  youtube: "yt-1080",
  "yt-4k": "yt-4k",
  "4k": "yt-4k",
  vertical: "vertical",
  portrait: "vertical",
  reels: "vertical",
  shorts: "vertical",
  square: "square",
};

const BACKDROPS = new Set(["classic", "cream", "confetti"]);

/* --------------------------------- helpers ---------------------------------- */

function normKey(raw: string): string {
  return raw.toLowerCase().replace(/[\s_-]+/g, "");
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Accepts "0.8", "80%", "1.25x", "11/s", "12s", "@30", "30fps". */
function num(token: string): number | undefined {
  const m = token.match(/^@?(-?\d+(?:\.\d+)?)(?:%|x|s|\/s|fps)?$/i);
  if (!m) return undefined;
  const value = Number(m[1]);
  if (!Number.isFinite(value)) return undefined;
  return token.includes("%") ? value / 100 : value;
}

/** Trim float noise for serialization: 0.30000000000000004 → "0.3". */
function fmt(n: number): string {
  return String(Number(n.toFixed(3)));
}

/* -------------------------------- serializer -------------------------------- */

function serializeSlide(slide: Slide, index: number): string {
  const lines: string[] = [`--- slide ${index + 1}`];
  lines.push(`hold: ${fmt(slide.hold)}s`);
  const t = slide.transition;
  lines.push(
    `flip: ${t.mode} ${fmt(t.flipRate)}/s jitter ${fmt(t.jitter)} stagger ${fmt(t.stagger)}`
  );
  if (slide.align && slide.align !== "center") lines.push(`align: ${slide.align}`);
  if (slide.grid) {
    for (const row of slide.grid) lines.push(`: ${row}`.trimEnd());
  } else {
    for (const row of slide.rows ?? []) lines.push(`| ${row}`.trimEnd());
  }
  return lines.join("\n");
}

export function serializeProject(project: Project): string {
  const spec = TEMPLATE_SPECS[project.template] ?? TEMPLATE_SPECS.trainboard;
  const lines: string[] = [
    `flipletters v${FLIPCODE_VERSION}`,
    `// ${spec.label} — ${project.rows}×${project.cols} board. Edit, then Apply.`,
    "",
    `name: ${project.name}`,
    `board: ${project.template} ${project.rows}x${project.cols}`,
    `output: ${project.output.width}x${project.output.height} ${project.output.fps}fps`,
  ];
  if (project.title) lines.push(`title: ${project.title}`);
  if (project.accent) lines.push(`accent: ${project.accent}`);
  if (project.backdropStyle) lines.push(`backdrop: ${project.backdropStyle}`);
  const sound = [`sound: ${project.sound.theme}`, `volume ${fmt(project.sound.volume)}`];
  if (project.sound.softness !== undefined)
    sound.push(`softness ${fmt(project.sound.softness)}`);
  lines.push(sound.join(" "));
  lines.push(`speed: ${fmt(project.speed ?? 1)}x`);
  lines.push(`seed: ${project.seed}`);
  if (project.watermark === false) lines.push("watermark: off");
  if (project.templateBrief)
    lines.push(`brief: ${project.templateBrief.replace(/\s*\n\s*/g, " ").trim()}`);

  for (let i = 0; i < project.slides.length; i++) {
    lines.push("", serializeSlide(project.slides[i], i));
  }
  return lines.join("\n") + "\n";
}

/* ---------------------------------- parser ---------------------------------- */

interface SlideDraft {
  hold?: number;
  mode?: TransitionMode;
  flipRate?: number;
  jitter?: number;
  stagger?: number;
  align?: "left" | "center";
  textRows: string[];
  gridRows: string[];
}

const MAX_SLIDES = 24;

function parseDirective(line: string): { key: string; rest: string } | undefined {
  const m = line.match(/^([a-zA-Z][a-zA-Z ]*?)\s*:\s*(.*)$/);
  if (!m) return undefined;
  return { key: normKey(m[1]), rest: m[2].trim() };
}

function tokenPairs(tokens: string[]): {
  pairs: Record<string, number>;
  bare: number[];
} {
  const pairs: Record<string, number> = {};
  const bare: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const value = num(tokens[i]);
    if (value !== undefined) {
      bare.push(value);
      continue;
    }
    const next = i + 1 < tokens.length ? num(tokens[i + 1]) : undefined;
    if (next !== undefined) {
      pairs[normKey(tokens[i])] = next;
      i++;
    }
  }
  return { pairs, bare };
}

function resolveOutput(rest: string, warnings: string[]): OutputPreset | undefined {
  const tokens = rest.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return undefined;

  let width: number | undefined;
  let height: number | undefined;
  let fps: number | undefined;
  let presetId: string | undefined;

  for (const token of tokens) {
    const dims = token.match(/^(\d+)\s*[x×]\s*(\d+)(?:@(\d+))?$/i);
    if (dims) {
      width = Number(dims[1]);
      height = Number(dims[2]);
      if (dims[3]) fps = Number(dims[3]);
      continue;
    }
    if (/fps$/i.test(token) || token.startsWith("@")) {
      fps = num(token);
      continue;
    }
    const alias = OUTPUT_ALIASES[token.toLowerCase()];
    if (alias) presetId = alias;
    else if (normKey(token) !== "fps") {
      const n = num(token);
      if (n !== undefined) fps = n;
      else warnings.push(`output: ignored "${token}"`);
    }
  }

  if (presetId) {
    const preset = OUTPUT_PRESETS.find((p) => p.id === presetId);
    if (preset) return preset;
  }
  if (width === undefined || height === undefined) {
    if (tokens.length > 0) warnings.push(`output: could not read "${rest}"`);
    return undefined;
  }
  width = Math.round(clamp(width, 16, 4096));
  height = Math.round(clamp(height, 16, 4096));
  fps = Math.round(clamp(fps ?? 30, 1, 60));
  const preset = OUTPUT_PRESETS.find(
    (p) => p.width === width && p.height === height && p.fps === fps
  );
  return (
    preset ?? {
      id: `custom-${width}x${height}-${fps}`,
      label: `Custom ${width}×${height} @${fps}fps`,
      width,
      height,
      fps,
    }
  );
}

function finishSlide(draft: SlideDraft, warnings: string[], index: number): Slide {
  const usePaint = draft.gridRows.length > 0;
  if (usePaint && draft.textRows.length > 0)
    warnings.push(`slide ${index + 1}: has both | text and : paint rows — using paint`);
  return {
    id: newSlideId(),
    rows: usePaint ? undefined : draft.textRows,
    grid: usePaint ? draft.gridRows : undefined,
    align: draft.align,
    hold: clamp(draft.hold ?? 4, 0, 60),
    transition: {
      mode: draft.mode ?? DEFAULT_TRANSITION.mode,
      flipRate: clamp(draft.flipRate ?? DEFAULT_TRANSITION.flipRate, 2, 30),
      jitter: clamp(draft.jitter ?? DEFAULT_TRANSITION.jitter, 0, 1),
      stagger: clamp(draft.stagger ?? DEFAULT_TRANSITION.stagger, 0, 1.5),
    },
  };
}

/**
 * Parse flipcode into a full Project. Never throws on messy-but-nonempty
 * input: unknown directives and out-of-range values become warnings. Pass an
 * existing project as `base` to carry its identity fields (name, saved id,
 * brief) through a re-parse.
 */
export function parseFlipcode(code: string, base?: Project): FlipcodeParseResult {
  const warnings: string[] = [];
  const lines = code.replace(/\r\n?/g, "\n").split("\n");
  const meaningful = lines.filter((l) => l.trim() && !l.trim().startsWith("//"));
  if (meaningful.length === 0) throw new Error("The code is empty.");

  let template: TemplateId | undefined;
  for (const line of meaningful) {
    const d = parseDirective(line.trim());
    if (d?.key !== "board" && d?.key !== "template") continue;
    const alias = normKey(d.rest.replace(/\d+\s*[x×]\s*\d+/i, ""));
    if (TEMPLATE_ALIASES[alias]) template = TEMPLATE_ALIASES[alias];
    else warnings.push(`board: unknown template "${d.rest}" — keeping ${base?.template ?? "trainboard"}`);
    break;
  }
  template = template ?? base?.template ?? "trainboard";
  const spec = TEMPLATE_SPECS[template];

  const project: Project = {
    ...defaultProject(template),
    title: undefined,
    accent: undefined,
    backdropStyle: undefined,
  };
  project.sound = { ...project.sound, softness: undefined };
  if (base) {
    project.name = base.name;
    project.templateBrief = base.templateBrief;
    project.templateGenerationSource = base.templateGenerationSource;
    project.templateGenerationModel = base.templateGenerationModel;
    project.watermark = base.watermark;
    if (base.template === template) project.savedTemplateId = base.savedTemplateId;
  }

  const slides: Slide[] = [];
  let draft: SlideDraft | undefined;
  let inSlides = false;

  const closeDraft = () => {
    if (draft) slides.push(finishSlide(draft, warnings, slides.length));
    draft = undefined;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("//")) continue;
    if (/^flipletters\b/i.test(trimmed) && !inSlides && !trimmed.includes(":")) continue;

    if (/^-{3,}(\s|$)/.test(trimmed)) {
      closeDraft();
      inSlides = true;
      if (slides.length >= MAX_SLIDES) {
        warnings.push(`too many slides — keeping the first ${MAX_SLIDES}`);
        break;
      }
      draft = { textRows: [], gridRows: [] };
      continue;
    }

    if (trimmed.startsWith("|") || (inSlides && line.startsWith(":"))) {
      if (!draft) {
        warnings.push(`row outside a slide ignored: "${trimmed.slice(0, 24)}"`);
        continue;
      }
      const src = trimmed.startsWith("|") ? line.slice(line.indexOf("|")) : line;
      const body = src.slice(1).replace(/^ /, "");
      if (trimmed.startsWith("|")) draft.textRows.push(body.toUpperCase());
      else draft.gridRows.push(body.toUpperCase());
      continue;
    }

    const d = parseDirective(trimmed);
    if (!d) {
      warnings.push(`ignored line: "${trimmed.slice(0, 40)}"`);
      continue;
    }
    const { key, rest } = d;
    const tokens = rest.split(/\s+/).filter(Boolean);

    if (draft) {
      if (key === "hold") {
        const value = num(tokens[0] ?? "");
        if (value !== undefined) draft.hold = value;
        else warnings.push(`hold: could not read "${rest}"`);
      } else if (key === "flip" || key === "transition") {
        const mode = TRANSITION_ALIASES[normKey(tokens[0] ?? "")];
        if (mode) draft.mode = mode;
        else if (tokens[0]) warnings.push(`flip: unknown mode "${tokens[0]}"`);
        const { pairs, bare } = tokenPairs(tokens.slice(mode ? 1 : 0));
        if (bare.length > 0) draft.flipRate = bare[0];
        if (bare.length > 1) draft.jitter = bare[1];
        if (bare.length > 2) draft.stagger = bare[2];
        if (pairs.rate !== undefined) draft.flipRate = pairs.rate;
        if (pairs.fliprate !== undefined) draft.flipRate = pairs.fliprate;
        if (pairs.jitter !== undefined) draft.jitter = pairs.jitter;
        if (pairs.stagger !== undefined) draft.stagger = pairs.stagger;
      } else if (key === "align") {
        const value = normKey(rest);
        if (value === "left" || value === "center") draft.align = value;
        else warnings.push(`align: expected left or center, got "${rest}"`);
      } else {
        warnings.push(`slide directive ignored: "${key}"`);
      }
      continue;
    }

    switch (key) {
      case "name":
        if (rest) project.name = rest.slice(0, 80);
        break;
      case "board":
      case "template": {
        const dims = rest.match(/(\d+)\s*[x×]\s*(\d+)/i);
        if (dims) {
          const rows = Math.round(clamp(Number(dims[1]), 1, spec.maxRows));
          const cols = Math.round(clamp(Number(dims[2]), 1, spec.maxCols));
          if (rows !== Number(dims[1]) || cols !== Number(dims[2]))
            warnings.push(
              `board: ${spec.label} supports up to ${spec.maxRows}×${spec.maxCols} — clamped to ${rows}×${cols}`
            );
          project.rows = rows;
          project.cols = cols;
        }
        break;
      }
      case "output": {
        const output = resolveOutput(rest, warnings);
        if (output) project.output = output;
        break;
      }
      case "title":
        project.title = rest ? rest.slice(0, 40) : undefined;
        break;
      case "accent": {
        const m = rest.match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i);
        if (m) {
          const hex =
            m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
          project.accent = `#${hex.toLowerCase()}`;
        } else if (rest) warnings.push(`accent: expected a hex color, got "${rest}"`);
        break;
      }
      case "backdrop": {
        const value = normKey(rest);
        if (BACKDROPS.has(value))
          project.backdropStyle = value as Project["backdropStyle"];
        else if (rest) warnings.push(`backdrop: expected classic/cream/confetti`);
        break;
      }
      case "sound": {
        const theme = SOUND_ALIASES[normKey(tokens[0] ?? "")];
        if (theme) project.sound.theme = theme;
        else if (tokens[0]) warnings.push(`sound: unknown theme "${tokens[0]}"`);
        const { pairs, bare } = tokenPairs(tokens.slice(theme ? 1 : 0));
        const volume = pairs.volume ?? pairs.vol ?? bare[0];
        if (volume !== undefined) project.sound.volume = clamp(volume, 0, 1);
        const softness = pairs.softness ?? pairs.soft;
        if (softness !== undefined) project.sound.softness = clamp(softness, 0, 1);
        break;
      }
      case "speed": {
        const value = num(tokens[0] ?? "");
        if (value !== undefined) project.speed = clamp(value, 0.25, 2);
        else warnings.push(`speed: could not read "${rest}"`);
        break;
      }
      case "seed": {
        const value = num(tokens[0] ?? "");
        if (value !== undefined) project.seed = Math.abs(Math.round(value));
        else warnings.push(`seed: could not read "${rest}"`);
        break;
      }
      case "watermark": {
        const value = normKey(rest);
        if (["on", "true", "yes"].includes(value)) project.watermark = true;
        else if (["off", "false", "no"].includes(value)) project.watermark = false;
        else warnings.push(`watermark: expected on or off`);
        break;
      }
      case "brief":
        project.templateBrief = rest || undefined;
        break;
      default:
        warnings.push(`unknown setting ignored: "${key}"`);
    }
  }
  closeDraft();

  if (slides.length > 0) project.slides = slides;
  else warnings.push("no slides found — kept a starter slide");

  return { project, warnings };
}

/* ------------------------------- share links -------------------------------- */

export const MAX_SHARE_LINK_CHARS = 6000;

/** Base64url-encode a flipcode document for a #code= share URL fragment. */
export function encodeFlipcodeForUrl(code: string): string {
  const bytes = new TextEncoder().encode(code);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeFlipcodeFromUrl(encoded: string): string {
  const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/* ---------------------------- readable URL params ---------------------------- */

/** Query keys a FlipLetters template URL may carry — each mirrors a directive. */
export const FLIP_URL_PARAM_KEYS = [
  "board",
  "grid",
  "out",
  "output",
  "name",
  "title",
  "accent",
  "backdrop",
  "sound",
  "vol",
  "volume",
  "soft",
  "softness",
  "speed",
  "seed",
  "wm",
  "watermark",
  "brief",
  "slide",
  "flip",
  "hold",
  "align",
] as const;

export function hasFlipParams(params: URLSearchParams): boolean {
  return FLIP_URL_PARAM_KEYS.some((key) => params.has(key));
}

const isSlideBreak = (line: string) => /^-{3,}(\s|$)/.test(line.trim());

/**
 * Overlay recognized query parameters onto `base` (readable template URLs:
 * each parameter mirrors one flipcode line). Returns undefined when the URL
 * carries no template parameters at all.
 */
export function projectFromUrlParams(
  params: URLSearchParams,
  base: Project
): FlipcodeParseResult | undefined {
  if (!hasFlipParams(params)) return undefined;

  const lines = serializeProject(base).split("\n");
  const firstSlide = lines.findIndex(isSlideBreak);
  const header = lines.slice(0, firstSlide === -1 ? lines.length : firstSlide);
  let slideSection = firstSlide === -1 ? [] : lines.slice(firstSlide);

  const get = (key: string) => {
    const value = params.get(key);
    return value === null || value.trim() === "" ? undefined : value.trim();
  };
  const setHeader = (key: string, value: string) => {
    const at = header.findIndex((l) => l.trim().toLowerCase().startsWith(`${key}:`));
    if (at >= 0) header[at] = `${key}: ${value}`;
    else header.push(`${key}: ${value}`);
  };

  const board = get("board");
  const grid = get("grid");
  if (board || grid)
    setHeader(
      "board",
      `${board ?? base.template} ${grid ?? `${base.rows}x${base.cols}`}`
    );
  const output = get("out") ?? get("output");
  if (output) setHeader("output", output.replace(/,/g, " "));
  for (const key of ["name", "title", "accent", "backdrop", "speed", "seed", "brief"]) {
    const value = get(key);
    if (value !== undefined) setHeader(key, value);
  }
  const theme = get("sound");
  const volume = get("vol") ?? get("volume");
  const softness = get("soft") ?? get("softness");
  if (theme || volume || softness) {
    let line = `${theme ?? base.sound.theme} volume ${volume ?? base.sound.volume}`;
    const soft = softness ?? base.sound.softness;
    if (soft !== undefined) line += ` softness ${soft}`;
    setHeader("sound", line);
  }
  const watermark = get("wm") ?? get("watermark");
  if (watermark) setHeader("watermark", watermark);

  const slides = params.getAll("slide");
  const flips = params.getAll("flip").filter((v) => v.trim());
  const holds = params.getAll("hold").filter((v) => v.trim());
  const aligns = params.getAll("align").filter((v) => v.trim());

  if (slides.length > 0) {
    slideSection = [];
    slides.forEach((slide, i) => {
      slideSection.push("", `--- slide ${i + 1}`);
      const hold = holds[i] ?? holds[0];
      if (hold) slideSection.push(`hold: ${hold}`);
      const flip = flips[i] ?? flips[0];
      if (flip) slideSection.push(`flip: ${flip.replace(/,/g, " ")}`);
      const align = aligns[i] ?? aligns[0];
      if (align) slideSection.push(`align: ${align}`);
      for (const row of slide.split("|")) slideSection.push(`| ${row}`);
    });
  } else if (flips.length || holds.length || aligns.length) {
    slideSection = slideSection.filter((line) => {
      const t = line.trim().toLowerCase();
      if (flips.length && t.startsWith("flip:")) return false;
      if (holds.length && t.startsWith("hold:")) return false;
      if (aligns.length && t.startsWith("align:")) return false;
      return true;
    });
    const retuned: string[] = [];
    for (const line of slideSection) {
      retuned.push(line);
      if (isSlideBreak(line)) {
        if (holds.length) retuned.push(`hold: ${holds[0]}`);
        if (flips.length) retuned.push(`flip: ${flips[0].replace(/,/g, " ")}`);
        if (aligns.length) retuned.push(`align: ${aligns[0]}`);
      }
    }
    slideSection = retuned;
  }

  return parseFlipcode([...header, ...slideSection].join("\n"), base);
}
