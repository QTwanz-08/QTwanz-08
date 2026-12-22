import crypto from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_PATH = path.join(__dirname, "data", "github.json");
const CARDS_DIR = path.join(__dirname, "cards");
const FONT_DIR = path.join(ROOT, "node_modules", "@fontsource", "jetbrains-mono", "files");

const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));

const fontBuffers = {
  latin400: await readFile(path.join(FONT_DIR, "jetbrains-mono-latin-400-normal.woff2")),
  latin700: await readFile(path.join(FONT_DIR, "jetbrains-mono-latin-700-normal.woff2")),
  latinExt400: await readFile(path.join(FONT_DIR, "jetbrains-mono-latin-ext-400-normal.woff2")),
  latinExt700: await readFile(path.join(FONT_DIR, "jetbrains-mono-latin-ext-700-normal.woff2")),
  vi400: await readFile(path.join(FONT_DIR, "jetbrains-mono-vietnamese-400-normal.woff2")),
  vi700: await readFile(path.join(FONT_DIR, "jetbrains-mono-vietnamese-700-normal.woff2")),
};

const ICON_MAP = {
  rust: simpleIcons.siRust,
  python: simpleIcons.siPython,
  javascript: simpleIcons.siJavascript,
  flutter: simpleIcons.siFlutter,
  "node.js": simpleIcons.siNodedotjs,
  nodejs: simpleIcons.siNodedotjs,
  prisma: simpleIcons.siPrisma,
  typescript: simpleIcons.siTypescript,
  "tailwind css": simpleIcons.siTailwindcss,
  tailwindcss: simpleIcons.siTailwindcss,
  instagram: simpleIcons.siInstagram,
  github: simpleIcons.siGithub,
  tiktok: simpleIcons.siTiktok,
};

// Simple crisp 24x24 line icons when simple-icons doesn't provide one
const LINE_ICONS = {
  java: `
    <path d="M8 14h8v2a4 4 0 0 1-8 0v-2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M16 14.5h1.5a2 2 0 0 1 0 4H15.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M6.5 21h11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M10 11c0-1.6 1.5-2 1.5-3.6C11.5 6.2 10.6 5.4 10 4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M14 11c0-1.3 1.2-1.7 1.2-3 0-1-.7-1.6-1.2-2.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
  `,
  "sql server": `
    <ellipse cx="12" cy="6" rx="7" ry="2.8" fill="none" stroke="currentColor" stroke-width="1.7"/>
    <path d="M5 6v12c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V6" fill="none" stroke="currentColor" stroke-width="1.7"/>
    <path d="M5 12c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8" fill="none" stroke="currentColor" stroke-width="1.7"/>
  `,
  email: `
    <rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>
    <path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  default: `
    <rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/>
    <rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor"/>
  `,
};

// 5x7 pixel font bitmap (uppercase + lowercase mapped to clean glyphs + digits + symbols)
const PIXEL_FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  n: ["00000", "00000", "10110", "11001", "10001", "10001", "10001"],
  w: ["00000", "00000", "10001", "10001", "10101", "10101", "01010"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
};

function escXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function shortHash(text) {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 7);
}

function seededRand(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r, g, b) {
  const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function lerpColor(a, b, t) {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  return rgbToHex(
    ra[0] + (rb[0] - ra[0]) * t,
    ra[1] + (rb[1] - ra[1]) * t,
    ra[2] + (rb[2] - ra[2]) * t
  );
}

function makeRamp(stops, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const pos = (i / (count - 1)) * (stops.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(stops.length - 1, lo + 1);
    out.push(lerpColor(stops[lo], stops[hi], pos - lo));
  }
  return out;
}

function buildAvatarShades(palette, mode) {
  // 7 non-empty shades from darkest feature to lightest fur/highlight
  if (mode === "light") {
    return makeRamp(
      [
        lerpColor(palette.squares[4], "#1A0305", 0.55),
        palette.squares[4],
        palette.squares[3],
        palette.squares[2],
        palette.squares[1],
        lerpColor(palette.squares[1], palette.squares[0], 0.45),
        lerpColor(palette.squares[0], palette.card, 0.35),
      ],
      7
    );
  }
  // Flip shades for dark mode: dark ink features stay deep, bright fur glows warm coral/cream
  return makeRamp(
    [
      lerpColor(palette.squares[0], "#0A0304", 0.35),
      palette.squares[1],
      palette.squares[2],
      palette.squares[3],
      palette.squares[4],
      lerpColor(palette.squares[4], palette.text, 0.45),
      lerpColor(palette.text, "#FFFFFF", 0.25),
    ],
    7
  );
}

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fmtNum(n) {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return String(n);
}

function fmtDateShort(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[(m - 1) % 12]} ${d}, ${y}`;
}

function fmtMonthShort(isoDate) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const m = Number(isoDate.split("-")[1]);
  return months[(m - 1) % 12];
}

// Compute font-face CSS subsetted strictly to the glyphs a card actually renders
async function buildFontCss(rawText, weights = [400, 700]) {
  const uniqueChars = [...new Set(rawText.replace(/\s+/g, " ") + " ")];
  const latinChars = uniqueChars.filter((ch) => ch.codePointAt(0) <= 0x00ff).join("");
  const extChars = uniqueChars.filter((ch) => {
    const cp = ch.codePointAt(0);
    return cp > 0x00ff && cp <= 0x024f;
  }).join("");
  const viChars = uniqueChars.filter((ch) => ch.codePointAt(0) > 0x024f).join("");

  const rules = [];
  for (const w of weights) {
    if (latinChars) {
      const buf = await subsetFont(fontBuffers[`latin${w}`], latinChars, { targetFormat: "woff2" });
      rules.push(
        `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${buf.toString("base64")}) format('woff2');}`
      );
    }
    if (extChars) {
      const buf = await subsetFont(fontBuffers[`latinExt${w}`], extChars, { targetFormat: "woff2" });
      rules.push(
        `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${buf.toString("base64")}) format('woff2');}`
      );
    }
    if (viChars) {
      const buf = await subsetFont(fontBuffers[`vi${w}`], viChars, { targetFormat: "woff2" });
      rules.push(
        `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${buf.toString("base64")}) format('woff2');}`
      );
    }
  }
  return rules.join("");
}

function getIconSvgContent(name, size, x, y, color) {
  const key = String(name).toLowerCase().trim();
  const si = ICON_MAP[key];
  if (si) {
    const scale = size / 24;
    return `<g transform="translate(${x} ${y}) scale(${scale.toFixed(4)})" fill="${color}"><path d="${si.path}"/></g>`;
  }
  const lineKey = LINE_ICONS[key] ? key : "default";
  const scale = size / 24;
  return `<g transform="translate(${x} ${y}) scale(${scale.toFixed(4)})" color="${color}">${LINE_ICONS[lineKey]}</g>`;
}

// Generate quantized pop-in / hold / fade-out keyframes on a synchronized loop
function makePopKeyframes(prefix, buckets, startPct, spreadPct, fadePct, holdEndPct, clearEndPct, fromTransform, peakTransform = "scale(1.12)") {
  const rules = [];
  for (let i = 0; i < buckets; i++) {
    const t0 = startPct + (i / Math.max(1, buckets - 1)) * spreadPct;
    const tMid = t0 + fadePct * 0.65;
    const t1 = t0 + fadePct;
    const c0 = holdEndPct + (i / Math.max(1, buckets - 1)) * (clearEndPct - holdEndPct) * 0.55;
    const c1 = Math.min(97.5, c0 + (clearEndPct - holdEndPct) * 0.45);
    rules.push(
      `@keyframes ${prefix}${i}{0%,${t0.toFixed(2)}%{opacity:0;transform:${fromTransform}}${tMid.toFixed(2)}%{opacity:1;transform:${peakTransform}}${t1.toFixed(2)}%,${c0.toFixed(2)}%{opacity:1;transform:scale(1) translate(0,0)}${c1.toFixed(2)}%,100%{opacity:0;transform:${fromTransform}}}`
    );
  }
  return rules.join("");
}

function reducedMotionCss(selectors) {
  return `@media (prefers-reduced-motion: reduce){${selectors}{animation:none !important;opacity:1 !important;transform:none !important;stroke-dashoffset:0 !important;}}`;
}

// Build 40x40 pixel-art grid from avatar image using border flood-fill to clear plain/dark background
async function loadAvatarGrid(photoCfg) {
  const size = 40;
  const imgPath = path.join(ROOT, photoCfg.path);
  const meta = await sharp(imgPath).metadata();
  const crop = photoCfg.crop ?? { left: 0, top: 0, width: 1, height: 1 };
  const extract = {
    left: Math.max(0, Math.round(meta.width * crop.left)),
    top: Math.max(0, Math.round(meta.height * crop.top)),
    width: Math.max(1, Math.round(meta.width * crop.width)),
    height: Math.max(1, Math.round(meta.height * crop.height)),
  };
  if (extract.left + extract.width > meta.width) extract.width = meta.width - extract.left;
  if (extract.top + extract.height > meta.height) extract.height = meta.height - extract.top;

  const { data } = await sharp(imgPath)
    .extract(extract)
    .resize(size, size, { fit: "cover" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const channels = data.length / (size * size);
  const lum = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const r = data[i * channels] / 255;
    const g = data[i * channels + 1] / 255;
    const b = data[i * channels + 2] / 255;
    lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // Border flood-fill identifies the dark code-editor background outside the bright Snoopy outline
  const isBg = new Uint8Array(size * size);
  const threshold = photoCfg.backgroundThreshold ?? 0.56;
  const queue = [];
  const pushIfBg = (x, y) => {
    const idx = y * size + x;
    if (isBg[idx]) return;
    if (lum[idx] < threshold) {
      isBg[idx] = 1;
      queue.push(idx);
    }
  };
  for (let x = 0; x < size; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, size - 1);
  }
  for (let y = 0; y < size; y++) {
    pushIfBg(0, y);
    pushIfBg(size - 1, y);
  }
  while (queue.length) {
    const idx = queue.pop();
    const x = idx % size;
    const y = Math.floor(idx / size);
    if (x > 0) pushIfBg(x - 1, y);
    if (x < size - 1) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y < size - 1) pushIfBg(x, y + 1);
  }

  // Normalize foreground pixels to 7 discrete shades (1..7); 0 means empty background square
  let minFg = 1;
  let maxFg = 0;
  for (let i = 0; i < size * size; i++) {
    if (isBg[i]) continue;
    if (lum[i] < minFg) minFg = lum[i];
    if (lum[i] > maxFg) maxFg = lum[i];
  }
  const span = Math.max(0.05, maxFg - minFg);
  const grid = new Uint8Array(size * size);
  for (let i = 0; i < size * size; i++) {
    if (isBg[i]) {
      grid[i] = 0;
      continue;
    }
    const norm = Math.max(0, Math.min(1, (lum[i] - minFg) / span));
    // Slight contrast push so white fur, grey patches, and black ink read distinctly
    const shade = Math.min(6, Math.floor(Math.pow(norm, 0.85) * 7));
    grid[i] = shade + 1;
  }
  return { size, grid };
}

function buildSampleData() {
  const rand = seededRand(20261222);
  const end = new Date("2026-12-22T00:00:00Z");
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 364);

  const days = [];
  const cursor = new Date(start);
  let i = 0;
  while (cursor <= end) {
    const iso = cursor.toISOString().slice(0, 10);
    const dow = cursor.getUTCDay();
    const isLongest = i >= 175 && i <= 193; // 19-day highlighted streak
    const isCurrent = i >= 359; // 6-day current streak
    let count = 0;
    if (isLongest) {
      count = 3 + Math.floor(rand() * 10);
    } else if (isCurrent) {
      count = 2 + Math.floor(rand() * 7);
    } else {
      const activeProb = dow === 0 || dow === 6 ? 0.36 : 0.56;
      if (rand() < activeProb) {
        count = 1 + Math.floor(Math.pow(rand(), 1.8) * 12);
      }
    }
    const level =
      count === 0
        ? "NONE"
        : count <= 2
          ? "FIRST_QUARTILE"
          : count <= 5
            ? "SECOND_QUARTILE"
            : count <= 8
              ? "THIRD_QUARTILE"
              : "FOURTH_QUARTILE";
    days.push({ date: iso, count, level });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    i++;
  }

  // Group into Sunday-first weeks just like GitHub's contributionCalendar
  const weeks = [];
  let week = [];
  const firstDow = new Date(days[0].date + "T00:00:00Z").getUTCDay();
  for (let p = 0; p < firstDow; p++) week.push(null);
  for (const day of days) {
    week.push(day);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length) weeks.push(week);

  return {
    source: "sample",
    stats: {
      commits: 642,
      prs: 48,
      issues: 29,
      stars: 136,
      repos: 24,
      followers: 52,
    },
    totalContributions: days.reduce((s, d) => s + d.count, 0),
    weeks,
    days,
    languages: [
      { name: "TypeScript", size: 360000 },
      { name: "Python", size: 220000 },
      { name: "Rust", size: 170000 },
      { name: "JavaScript", size: 120000 },
      { name: "Java", size: 80000 },
      { name: "CSS", size: 50000 },
    ],
  };
}

async function loadGithubData() {
  if (existsSync(DATA_PATH)) {
    const raw = JSON.parse(await readFile(DATA_PATH, "utf8"));
    const isSample = raw.source !== "github";
    // Ensure weeks are padded to Sunday start for alignment
    const weeks = raw.weeks ?? [];
    return { ...raw, weeks, isSample };
  }
  return { ...buildSampleData(), isSample: true };
}

function computeStreaks(days) {
  let longest = 0;
  let longestStart = null;
  let longestEnd = null;
  let run = 0;
  let runStart = null;

  const longestDates = new Set();
  for (const d of days) {
    if (d.count > 0) {
      if (run === 0) runStart = d.date;
      run++;
      if (run > longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = d.date;
      }
    } else {
      run = 0;
    }
  }

  if (longestStart && longestEnd) {
    for (const d of days) {
      if (d.date >= longestStart && d.date <= longestEnd) longestDates.add(d.date);
    }
  }

  // Current streak counts backwards from latest day (allowing today to be 0 if yesterday had activity)
  let current = 0;
  let currentEnd = null;
  let currentStart = null;
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) idx--;
  while (idx >= 0 && days[idx].count > 0) {
    if (current === 0) currentEnd = days[idx].date;
    currentStart = days[idx].date;
    current++;
    idx--;
  }

  return {
    longest: { count: longest, start: longestStart, end: longestEnd, dates: longestDates },
    current: { count: current, start: currentStart, end: currentEnd },
  };
}

function levelToIndex(day, maxCount) {
  if (!day || day.count === 0) return 0;
  switch (day.level) {
    case "FIRST_QUARTILE": return 1;
    case "SECOND_QUARTILE": return 2;
    case "THIRD_QUARTILE": return 3;
    case "FOURTH_QUARTILE": return 4;
    default: {
      const r = day.count / Math.max(1, maxCount);
      return r < 0.25 ? 1 : r < 0.5 ? 2 : r < 0.75 ? 3 : 4;
    }
  }
}

function sampleBadge(x, y, palette, text = "Sample data") {
  const w = 104;
  return `
    <g transform="translate(${x} ${y})">
      <rect width="${w}" height="22" rx="5" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <rect x="8" y="8" width="6" height="6" rx="1.5" fill="${palette.squares[3]}"/>
      <text x="20" y="15" font-size="11" font-weight="700" fill="${palette.secondary}">${escXml(text)}</text>
    </g>
  `;
}

function cardFrame(w, h, palette, extraCss, body, fontCss, title) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escXml(title)}">
  <title>${escXml(title)}</title>
  <style>
    ${fontCss}
    text { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    ${extraCss}
  </style>
  <rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  ${body}
</svg>
`;
}

function buildNameMatrix(name) {
  const chars = [...name];
  const rows = 7;
  const cols = chars.length * 6 - 1;
  const matrix = Array.from({ length: rows }, () => new Uint8Array(cols));
  chars.forEach((ch, ci) => {
    const glyph = PIXEL_FONT_5X7[ch] ?? PIXEL_FONT_5X7[ch.toUpperCase()] ?? PIXEL_FONT_5X7[" "];
    const x0 = ci * 6;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 5; c++) {
        matrix[r][x0 + c] = glyph[r][c] === "1" ? 1 : 0;
      }
    }
  });
  return { rows, cols, matrix };
}

// 1. HEADER CARD (1280 x 420)
async function renderHeader(avatar, palette, mode) {
  const w = 1280;
  const h = 420;
  const shades = buildAvatarShades(palette, mode);
  const loop = 12;

  // Left: 40x40 pixel avatar
  const cell = 7.4;
  const gap = 1.4;
  const step = cell + gap;
  const avX = 48;
  const avY = Math.round((h - (avatar.size * step - gap)) / 2);

  const avRects = [];
  for (let y = 0; y < avatar.size; y++) {
    for (let x = 0; x < avatar.size; x++) {
      const val = avatar.grid[y * avatar.size + x];
      const bucket = Math.min(19, Math.floor(((x + y) / ((avatar.size - 1) * 2)) * 20));
      const fill = val === 0 ? palette.squares[0] : shades[val - 1];
      const opacity = val === 0 ? (mode === "light" ? 0.55 : 0.45) : 1;
      avRects.push(
        `<rect class="av av${bucket}" x="${(avX + x * step).toFixed(1)}" y="${(avY + y * step).toFixed(1)}" width="${cell}" height="${cell}" rx="1.8" fill="${fill}" fill-opacity="${opacity}"/>`
      );
    }
  }

  // Right: 5x7 pixel font name on a random contribution graph grid (auto-sized to fit cleanly)
  const nameMat = buildNameMatrix(config.name);
  const padX = 2;
  const padY = 2;
  const gridCols = nameMat.cols + padX * 2;
  const gridRows = nameMat.rows + padY * 2;
  const gx0 = 456;
  const rightMargin = 48;
  const maxGridW = w - gx0 - rightMargin;
  const gStep = Math.floor((maxGridW - 28) / gridCols);
  const gGap = Math.max(3, Math.round(gStep * 0.2));
  const gCell = Math.min(18, gStep - gGap);
  const stepUsed = gCell + gGap;
  const gridW = gridCols * stepUsed - gGap;
  const gridH = gridRows * stepUsed - gGap;
  const boxX = gx0 + Math.round((maxGridW - gridW) / 2);
  const gy0 = 78;
  const rand = seededRand(4242);

  const gridRects = [];
  const nameRects = [];
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const px = boxX + c * stepUsed;
      const py = gy0 + r * stepUsed;
      const inName =
        r >= padY &&
        r < padY + nameMat.rows &&
        c >= padX &&
        c < padX + nameMat.cols &&
        nameMat.matrix[r - padY][c - padX] === 1;

      const bgLvl = rand() < 0.45 ? 0 : rand() < 0.72 ? 1 : rand() < 0.9 ? 2 : 3;
      const bgFill = palette.squares[bgLvl];
      const colBucket = Math.min(15, Math.floor((c / Math.max(1, gridCols - 1)) * 16));
      gridRects.push(
        `<rect class="bgq" x="${px}" y="${py}" width="${gCell}" height="${gCell}" rx="4" fill="${bgFill}"/>`
      );
      if (inName) {
        nameRects.push(
          `<rect class="nm nm${colBucket}" x="${px}" y="${py}" width="${gCell}" height="${gCell}" rx="4" fill="${palette.squares[3]}"/>`
        );
        nameRects.push(
          `<rect class="sw sw${colBucket}" x="${px}" y="${py}" width="${gCell}" height="${gCell}" rx="4" fill="${mode === "dark" ? "#FFE0E1" : "#FFFFFF"}" fill-opacity="0.72"/>`
        );
      }
    }
  }

  // Subtle decorative divider square column
  const dividerX = 418;
  const divSquares = [];
  for (let i = 0; i < 16; i++) {
    const shade = palette.squares[i % 5 === 0 ? 3 : 0];
    divSquares.push(`<rect x="${dividerX}" y="${58 + i * 20}" width="5" height="12" rx="2" fill="${shade}" opacity="0.65"/>`);
  }

  // Info block underneath pixel name
  const infoY = gy0 + gridH + 46;
  const roleText = config.role;
  const locText = config.location;
  const handleText = `@${config.username}`;
  const allText = `${config.name} ${roleText} ${locText} ${handleText}`;
  const fontCss = await buildFontCss(allText);

  const avKf = makePopKeyframes("avp", 20, 0, 14, 5, 86, 95, "scale(0.3)", "scale(1.08)");
  const nmKf = [];
  const swKf = [];
  for (let i = 0; i < 16; i++) {
    const t0 = 6 + (i / 15) * 14;
    const t1 = t0 + 4.5;
    const c0 = 86 + (i / 15) * 6;
    const c1 = Math.min(97.5, c0 + 4);
    nmKf.push(
      `@keyframes nmp${i}{0%,${t0.toFixed(2)}%{opacity:0;transform:scale(0.2)}${(t0 + 2.2).toFixed(2)}%{opacity:1;transform:scale(1.12)}${t1.toFixed(2)}%,${c0.toFixed(2)}%{opacity:1;transform:scale(1)}${c1.toFixed(2)}%,100%{opacity:0;transform:scale(0.2)}}`
    );
    // Soft light sweep passes across left-to-right during the hold window (38%..62%)
    const s0 = 36 + (i / 15) * 18;
    const sMid = s0 + 4.5;
    const s1 = s0 + 9.5;
    swKf.push(
      `@keyframes swp${i}{0%,${s0.toFixed(2)}%{opacity:0}${sMid.toFixed(2)}%{opacity:0.78}${s1.toFixed(2)}%,100%{opacity:0}}`
    );
  }

  const extraCss = `
    .av { transform-box: fill-box; transform-origin: center; }
    .nm { transform-box: fill-box; transform-origin: center; }
    .sw { opacity: 0; }
    .sub { animation: fadeSub ${loop}s ease-in-out infinite; }
    @keyframes fadeSub {
      0%, 10% { opacity: 0; transform: translateY(8px); }
      20%, 86% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0; transform: translateY(8px); }
    }
    ${avKf}
    ${nmKf.join("")}
    ${swKf.join("")}
    ${Array.from({ length: 20 }, (_, i) => `.av${i}{animation:avp${i} ${loop}s ease-out infinite;}`).join("")}
    ${Array.from({ length: 16 }, (_, i) => `.nm${i}{animation:nmp${i} ${loop}s ease-out infinite;}.sw${i}{animation:swp${i} ${loop}s ease-in-out infinite;}`).join("")}
    ${reducedMotionCss(".av,.nm,.sub")}
    @media (prefers-reduced-motion: reduce){.sw{animation:none !important;opacity:0 !important;}}
  `;

  // Pin icon made of squares next to location
  const body = `
    <g>${divSquares.join("")}</g>
    <g>${avRects.join("")}</g>
    <g>
      <rect x="${boxX - 14}" y="${gy0 - 14}" width="${gridW + 28}" height="${gridH + 28}" rx="12" fill="${mode === "light" ? "#F6EAE2" : "#1B0E0F"}" stroke="${palette.border}" stroke-width="1"/>
      ${gridRects.join("")}
      ${nameRects.join("")}
    </g>
    <g class="sub">
      <rect x="${boxX}" y="${infoY - 2}" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
      <text x="${boxX + 20}" y="${infoY + 8}" font-size="22" font-weight="700" fill="${palette.text}">${escXml(roleText)}</text>
      <g transform="translate(${boxX} ${infoY + 26})">
        <path d="M8 1.5a5 5 0 0 0-5 5c0 3.7 5 8.5 5 8.5s5-4.8 5-8.5a5 5 0 0 0-5-5Z" fill="none" stroke="${palette.squares[3]}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="6.5" y="5" width="3" height="3" rx="0.8" fill="${palette.squares[3]}"/>
        <text x="22" y="13" font-size="16" font-weight="400" fill="${palette.secondary}">${escXml(locText)}</text>
        <text x="${gridW}" y="13" font-size="15" font-weight="400" fill="${palette.secondary}" text-anchor="end">${escXml(handleText)}</text>
      </g>
    </g>
  `;

  return cardFrame(w, h, palette, extraCss, body, fontCss, `${config.name} - ${roleText}`);
}

// 2. ABOUT CARD (git log --graph)
async function renderAbout(palette, mode) {
  const w = 1280;
  const items = config.about ?? [];
  const rowH = 52;
  const topY = 74;
  const h = topY + items.length * rowH + 28;
  const loop = 11;

  const lineX = 56;
  const lineStartY = topY + 18;
  const lineEndY = topY + (items.length - 1) * rowH + 18;
  const lineLen = Math.max(1, lineEndY - lineStartY);

  let textPool = "ABOUT git log --graph --oneline --decorate (HEAD -> main) ";
  const rows = items.map((item, i) => {
    const hash = shortHash(item.message);
    const isHead = i === 0;
    const msg = item.message;
    const date = item.date ?? "";
    textPool += `${hash} ${msg} ${date} `;
    const y = topY + i * rowH;
    return `
      <g class="cr cr${i}">
        <rect x="${lineX - 7}" y="${y + 11}" width="14" height="14" rx="3.5" fill="${isHead ? palette.squares[3] : palette.squares[2]}" stroke="${palette.card}" stroke-width="2.5"/>
        <rect x="92" y="${y + 4}" width="84" height="28" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
        <text x="134" y="${y + 23}" font-size="14" font-weight="700" fill="${palette.squares[mode === "dark" ? 4 : 3]}" text-anchor="middle">${hash}</text>
        <text x="196" y="${y + 23}" font-size="16" font-weight="${isHead ? "700" : "400"}" fill="${palette.text}">${escXml(msg)}</text>
        ${isHead ? `<text x="${196 + msg.length * 9.6 + 18}" y="${y + 23}" font-size="14" font-weight="700" fill="${palette.squares[3]}">(HEAD -&gt; main)</text>` : ""}
        <text x="${w - 44}" y="${y + 23}" font-size="14" font-weight="400" fill="${palette.secondary}" text-anchor="end">${escXml(date)}</text>
      </g>
    `;
  });

  const fontCss = await buildFontCss(textPool);
  const rowKf = makePopKeyframes("crp", items.length, 4, 16, 6, 86, 95, "translateX(-12px)", "translateX(0)");
  const extraCss = `
    .gline { stroke-dasharray: ${lineLen}; stroke-dashoffset: 0; animation: drawLine ${loop}s ease-in-out infinite; }
    @keyframes drawLine {
      0%, 2% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
      24%, 86% { stroke-dashoffset: 0; opacity: 1; }
      94%, 100% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
    }
    ${rowKf}
    ${items.map((_, i) => `.cr${i}{animation:crp${i} ${loop}s ease-out infinite;}`).join("")}
    ${reducedMotionCss(".cr,.gline")}
  `;

  const body = `
    <g>
      <rect x="34" y="26" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="56" y="37" font-size="14" font-weight="700" fill="${palette.secondary}" letter-spacing="1.2">ABOUT</text>
      <text x="${w - 44}" y="37" font-size="13" font-weight="400" fill="${palette.secondary}" text-anchor="end">git log --graph --oneline --decorate</text>
      <line x1="34" y1="54" x2="${w - 34}" y2="54" stroke="${palette.border}" stroke-width="1"/>
    </g>
    <line class="gline" x1="${lineX}" y1="${lineStartY}" x2="${lineX}" y2="${lineEndY}" stroke="${palette.squares[2]}" stroke-width="3" stroke-linecap="round"/>
    ${rows.join("")}
  `;

  return cardFrame(w, h, palette, extraCss, body, fontCss, "About - git log");
}

// 3. STACK CARD (8 square tiles per row, flipping in one by one)
async function renderStack(palette, mode) {
  const w = 1280;
  const cols = 8;
  const stack = config.stack ?? [];
  const rows = Math.max(1, Math.ceil(stack.length / cols));
  const tile = 136;
  const gap = 16;
  const startX = Math.round((w - (cols * tile + (cols - 1) * gap)) / 2);
  const startY = 76;
  const h = startY + rows * tile + (rows - 1) * gap + 34;
  const loop = 12;

  let textPool = `STACK ${stack.length} technologies `;
  const tiles = stack.map((item, i) => {
    textPool += `${item} `;
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = startX + c * (tile + gap);
    const y = startY + r * (tile + gap);
    const accent = palette.squares[(i % 3) + 2];
    const iconColor = mode === "dark" ? palette.text : palette.text;
    const iconMarkup = getIconSvgContent(item, 46, x + (tile - 46) / 2, y + 28, iconColor);
    const fontSize = item.length > 11 ? 12.5 : 14;
    return `
      <g class="tk tk${i}">
        <rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="12" fill="${mode === "light" ? "#F5E9E1" : "#1D0F10"}" stroke="${palette.border}" stroke-width="1.2"/>
        <rect x="${x + tile - 18}" y="${y + 10}" width="8" height="8" rx="2" fill="${accent}"/>
        ${iconMarkup}
        <text x="${x + tile / 2}" y="${y + 108}" font-size="${fontSize}" font-weight="700" fill="${palette.text}" text-anchor="middle">${escXml(item)}</text>
      </g>
    `;
  });

  // Add subtle empty placeholder squares on the final row so the 8-col grid feels intentional
  const remainder = stack.length % cols;
  const placeholders = [];
  if (remainder !== 0) {
    const r = rows - 1;
    for (let c = remainder; c < cols; c++) {
      const x = startX + c * (tile + gap);
      const y = startY + r * (tile + gap);
      placeholders.push(
        `<rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="12" fill="${palette.squares[0]}" fill-opacity="0.32" stroke="${palette.border}" stroke-width="1" stroke-dasharray="4 4"/>`
      );
    }
  }

  const fontCss = await buildFontCss(textPool);
  const flipKf = makePopKeyframes("tkf", stack.length, 2, 20, 6, 86, 95, "scaleX(0.04)", "scaleX(1.06)");
  const extraCss = `
    .tk { transform-box: fill-box; transform-origin: center; }
    ${flipKf}
    ${stack.map((_, i) => `.tk${i}{animation:tkf${i} ${loop}s ease-out infinite;}`).join("")}
    ${reducedMotionCss(".tk")}
  `;

  const body = `
    <g>
      <rect x="${startX}" y="28" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="${startX + 22}" y="39" font-size="14" font-weight="700" fill="${palette.secondary}" letter-spacing="1.2">STACK</text>
      <text x="${w - startX}" y="39" font-size="13" font-weight="400" fill="${palette.secondary}" text-anchor="end">${stack.length} technologies</text>
      <line x1="${startX}" y1="54" x2="${w - startX}" y2="54" stroke="${palette.border}" stroke-width="1"/>
    </g>
    ${placeholders.join("")}
    ${tiles.join("")}
  `;

  return cardFrame(w, h, palette, extraCss, body, fontCss, "Tech Stack");
}

// 4. STATS CARD (half width: 630 x 340)
async function renderStats(data, palette, mode) {
  const w = 630;
  const h = 340;
  const loop = 11;
  const s = data.stats;
  const metrics = [
    { label: "Commits", value: s.commits },
    { label: "PRs", value: s.prs },
    { label: "Issues", value: s.issues },
    { label: "Stars", value: s.stars },
    { label: "Repos", value: s.repos },
  ];

  const maxVal = Math.max(1, ...metrics.map((m) => m.value));
  const maxBlocks = 9;
  const blockW = 54;
  const blockH = 15;
  const blockGap = 5;
  const colGap = 48;
  const totalW = metrics.length * blockW + (metrics.length - 1) * colGap;
  const startX = Math.round((w - totalW) / 2);
  const baseY = 278;

  let textPool = `STATS Followers: ${s.followers} log scale Sample data `;
  const towers = [];
  let seq = 0;

  metrics.forEach((m, mi) => {
    const numStr = fmtNum(m.value);
    textPool += `${m.label} ${numStr} `;
    const blocks =
      m.value <= 0
        ? 1
        : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / Math.log10(maxVal + 1)) * maxBlocks)));
    const x = startX + mi * (blockW + colGap);

    // Ghost background slots so the tower scale looks structured without fighting the label
    for (let b = 0; b < maxBlocks; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      if (b === blocks) continue;
      towers.push(
        `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="4" fill="${palette.squares[0]}" fill-opacity="0.34"/>`
      );
    }

    for (let b = 0; b < blocks; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const lvl = Math.min(4, 1 + Math.floor((b / Math.max(1, maxBlocks - 1)) * 3.6));
      const bucket = Math.min(19, Math.floor((seq++ / 35) * 20));
      towers.push(
        `<rect class="bl bl${bucket}" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="4" fill="${palette.squares[lvl]}"/>`
      );
    }

    const topY = baseY - blocks * (blockH + blockGap) - 10;
    towers.push(
      `<text class="lbl" x="${x + blockW / 2}" y="${topY}" font-size="16" font-weight="700" fill="${palette.text}" text-anchor="middle">${escXml(numStr)}</text>`
    );
    towers.push(
      `<text x="${x + blockW / 2}" y="${baseY + 24}" font-size="13" font-weight="400" fill="${palette.secondary}" text-anchor="middle">${escXml(m.label)}</text>`
    );
  });

  const fontCss = await buildFontCss(textPool);
  const blKf = makePopKeyframes("blp", 20, 2, 20, 5, 86, 95, "translateY(-28px)", "translateY(0)");
  const extraCss = `
    .lbl { animation: fadeLbl ${loop}s ease-out infinite; }
    @keyframes fadeLbl {
      0%, 16% { opacity: 0; transform: translateY(-6px); }
      25%, 86% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0; }
    }
    ${blKf}
    ${Array.from({ length: 20 }, (_, i) => `.bl${i}{animation:blp${i} ${loop}s ease-out infinite;}`).join("")}
    ${reducedMotionCss(".bl,.lbl")}
  `;

  const badge = data.isSample ? sampleBadge(w - 134, 20, palette) : "";
  const body = `
    <g>
      <rect x="30" y="26" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="52" y="37" font-size="14" font-weight="700" fill="${palette.secondary}" letter-spacing="1.2">STATS</text>
      ${badge}
      <line x1="30" y1="54" x2="${w - 30}" y2="54" stroke="${palette.border}" stroke-width="1"/>
    </g>
    ${towers.join("")}
    <text x="${w - 30}" y="${h - 14}" font-size="11.5" font-weight="400" fill="${palette.secondary}" text-anchor="end">log scale · ${s.followers} followers</text>
  `;

  return cardFrame(w, h, palette, extraCss, body, fontCss, "GitHub Stats");
}

function allocatePercentages(langs, maxItems = 5) {
  const total = langs.reduce((s, l) => s + l.size, 0);
  if (total <= 0) return [];
  const top = langs.slice(0, maxItems);
  const rest = langs.slice(maxItems).reduce((s, l) => s + l.size, 0);
  const items = rest > 0 ? [...top, { name: "Other", size: rest }] : top;

  const exact = items.map((l) => (l.size / total) * 100);
  const floored = exact.map((v) => Math.floor(v));
  let remainder = 100 - floored.reduce((s, v) => s + v, 0);
  const order = exact
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remainder; k++) {
    floored[order[k % order.length].i]++;
  }
  return items.map((item, i) => ({ name: item.name, pct: floored[i] })).filter((l) => l.pct > 0);
}

// 5. LANGUAGES CARD (half width: 630 x 340, 10x10 grid where each square is 1%)
async function renderLanguages(data, palette, mode) {
  const w = 630;
  const h = 340;
  const loop = 12;
  const items = allocatePercentages(data.languages ?? [], 5);

  // Cohesive palette colors mapped to each language rank
  const langColors = [
    palette.squares[4],
    palette.squares[3],
    palette.squares[2],
    palette.squares[1],
    lerpColor(palette.squares[2], palette.secondary, 0.45),
    lerpColor(palette.squares[0], palette.secondary, 0.35),
  ];

  const cells = [];
  items.forEach((item, idx) => {
    for (let k = 0; k < item.pct; k++) cells.push({ color: langColors[idx % langColors.length] });
  });
  while (cells.length < 100) cells.push({ color: palette.squares[0] });

  const gSize = 18;
  const gGap = 4;
  const gx = 38;
  const gy = 84;

  const squares = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const bucket = Math.min(24, Math.floor((i / 99) * 25));
    squares.push(
      `<rect class="lg lg${bucket}" x="${gx + c * (gSize + gGap)}" y="${gy + r * (gSize + gGap)}" width="${gSize}" height="${gSize}" rx="3.5" fill="${cells[i].color}"/>`
    );
  }

  let textPool = "LANGUAGES 1 square = 1% Sample data ";
  const lx = gx + 10 * (gSize + gGap) + 34;
  const legend = items.map((item, idx) => {
    textPool += `${item.name} ${item.pct}% `;
    const y = 96 + idx * 34;
    const c = langColors[idx % langColors.length];
    return `
      <g class="lgr lgr${idx}">
        <rect x="${lx}" y="${y}" width="14" height="14" rx="3.5" fill="${c}"/>
        <text x="${lx + 24}" y="${y + 12}" font-size="14" font-weight="700" fill="${palette.text}">${escXml(item.name)}</text>
        <text x="${w - 34}" y="${y + 12}" font-size="14" font-weight="400" fill="${palette.secondary}" text-anchor="end">${item.pct}%</text>
      </g>
    `;
  });

  const fontCss = await buildFontCss(textPool);
  const sqKf = makePopKeyframes("lgp", 25, 0, 22, 4, 86, 95, "scale(0.25)", "scale(1.1)");
  const legKf = makePopKeyframes("lrp", Math.max(1, items.length), 6, 16, 5, 86, 95, "translateX(10px)", "translateX(0)");

  const extraCss = `
    .lg { transform-box: fill-box; transform-origin: center; }
    ${sqKf}
    ${legKf}
    ${Array.from({ length: 25 }, (_, i) => `.lg${i}{animation:lgp${i} ${loop}s ease-out infinite;}`).join("")}
    ${items.map((_, i) => `.lgr${i}{animation:lrp${i} ${loop}s ease-out infinite;}`).join("")}
    ${reducedMotionCss(".lg,.lgr")}
  `;

  const badge = data.isSample ? sampleBadge(w - 134, 20, palette) : "";
  const body = `
    <g>
      <rect x="30" y="26" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="52" y="37" font-size="14" font-weight="700" fill="${palette.secondary}" letter-spacing="1.2">LANGUAGES</text>
      ${badge}
      <line x1="30" y1="54" x2="${w - 30}" y2="54" stroke="${palette.border}" stroke-width="1"/>
    </g>
    ${squares.join("")}
    ${legend.join("")}
    <text x="${w - 34}" y="${h - 16}" font-size="11.5" font-weight="400" fill="${palette.secondary}" text-anchor="end">1 square = 1%</text>
  `;

  return cardFrame(w, h, palette, extraCss, body, fontCss, "Languages");
}

// 6. STREAK CARD (1280 x 300)
async function renderStreak(data, palette, mode) {
  const w = 1280;
  const h = 300;
  const loop = 13;
  const weeks = data.weeks ?? [];
  const days = data.days ?? [];
  const maxCount = Math.max(1, ...days.map((d) => d.count));
  const streaks = computeStreaks(days);

  const cell = 13.5;
  const gap = 3;
  const step = cell + gap;
  const gx = 36;
  const gy = 104;

  const rects = [];
  const streakOverlay = [];
  const monthLabels = [];
  let lastMonth = "";
  let textPool = "STREAK Total contributions Current streak Longest streak days Less More Sample data ";

  const longestList = [...streaks.longest.dates].sort();
  const longestIndexMap = new Map(longestList.map((d, i) => [d, i]));

  weeks.forEach((week, wi) => {
    const firstValid = week.find(Boolean);
    if (firstValid) {
      const m = firstValid.date.slice(0, 7);
      const label = fmtMonthShort(firstValid.date);
      if (m !== lastMonth && wi < weeks.length - 1) {
        lastMonth = m;
        textPool += `${label} `;
        monthLabels.push(
          `<text x="${gx + wi * step}" y="${gy - 12}" font-size="11.5" font-weight="400" fill="${palette.secondary}">${label}</text>`
        );
      }
    }
    week.forEach((day, di) => {
      if (!day) return;
      const x = gx + wi * step;
      const y = gy + di * step;
      const lvl = levelToIndex(day, maxCount);
      const bucket = Math.min(19, Math.floor((wi / Math.max(1, weeks.length - 1)) * 20));
      rects.push(
        `<rect class="cal cal${bucket}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${palette.squares[lvl]}"/>`
      );
      if (longestIndexMap.has(day.date)) {
        const sIdx = longestIndexMap.get(day.date);
        const sBucket = Math.min(19, Math.floor((sIdx / Math.max(1, longestList.length - 1)) * 20));
        streakOverlay.push(
          `<rect class="st st${sBucket}" x="${x - 0.5}" y="${y - 0.5}" width="${cell + 1}" height="${cell + 1}" rx="3.2" fill="${mode === "dark" ? "#FF6D70" : "#E1141A"}" stroke="${mode === "dark" ? "#FBF3EC" : "#1E0B0C"}" stroke-width="1.3"/>`
        );
      }
    });
  });

  // Right stats panel
  const px = 958;
  const pw = w - px - 34;
  const totalStr = data.totalContributions.toLocaleString("en-US");
  const firstDate = days[0]?.date ? fmtDateShort(days[0].date) : "";
  const lastDate = days[days.length - 1]?.date ? fmtDateShort(days[days.length - 1].date) : "";
  const totalRange = firstDate && lastDate ? `${firstDate} – ${lastDate}` : "";
  const curRange =
    streaks.current.start && streaks.current.end
      ? `${fmtDateShort(streaks.current.start)} – ${fmtDateShort(streaks.current.end)}`
      : "No active streak";
  const longRange =
    streaks.longest.start && streaks.longest.end
      ? `${fmtDateShort(streaks.longest.start)} – ${fmtDateShort(streaks.longest.end)}`
      : "None";

  const cards = [
    { label: "Total contributions", value: totalStr, sub: totalRange, accent: palette.squares[2] },
    { label: "Current streak", value: `${streaks.current.count} days`, sub: curRange, accent: palette.squares[3] },
    { label: "Longest streak", value: `${streaks.longest.count} days`, sub: longRange, accent: palette.squares[4] },
  ];
  cards.forEach((c) => { textPool += `${c.label} ${c.value} ${c.sub} `; });

  const statBoxes = cards.map((c, i) => {
    const y = 74 + i * 70;
    return `
      <g>
        <rect x="${px}" y="${y}" width="${pw}" height="60" rx="10" fill="${mode === "light" ? "#F5E9E1" : "#1C0E0F"}" stroke="${palette.border}" stroke-width="1"/>
        <rect x="${px + 12}" y="${y + 14}" width="6" height="32" rx="2" fill="${c.accent}"/>
        <text x="${px + 28}" y="${y + 24}" font-size="11.5" font-weight="400" fill="${palette.secondary}">${escXml(c.label)}</text>
        <text x="${px + 28}" y="${y + 47}" font-size="19" font-weight="700" fill="${palette.text}">${escXml(c.value)}</text>
        <text x="${px + pw - 12}" y="${y + 45}" font-size="10.5" font-weight="400" fill="${palette.secondary}" text-anchor="end">${escXml(c.sub)}</text>
      </g>
    `;
  });

  // Legend below graph
  const legX = gx;
  const legY = gy + 7 * step + 18;
  const legendSwatches = palette.squares
    .map((c, i) => `<rect x="${legX + 42 + i * 16}" y="${legY - 10}" width="12" height="12" rx="2.5" fill="${c}"/>`)
    .join("");

  const fontCss = await buildFontCss(textPool);
  const calKf = makePopKeyframes("clp", 20, 0, 14, 4, 88, 96, "scale(0.3)", "scale(1.1)");
  // Longest streak lights up one day at a time AFTER calendar is drawn (19%..38%)
  const stKf = [];
  for (let i = 0; i < 20; i++) {
    const t0 = 19 + (i / 19) * 18;
    const t1 = t0 + 3;
    const c0 = 88 + (i / 19) * 4;
    const c1 = Math.min(97.5, c0 + 3.5);
    stKf.push(
      `@keyframes stp${i}{0%,${t0.toFixed(2)}%{opacity:0;transform:scale(0.35)}${(t0 + 1.5).toFixed(2)}%{opacity:1;transform:scale(1.18)}${t1.toFixed(2)}%,${c0.toFixed(2)}%{opacity:1;transform:scale(1)}${c1.toFixed(2)}%,100%{opacity:0;transform:scale(0.35)}}`
    );
  }

  const extraCss = `
    .cal,.st { transform-box: fill-box; transform-origin: center; }
    ${calKf}
    ${stKf.join("")}
    ${Array.from({ length: 20 }, (_, i) => `.cal${i}{animation:clp${i} ${loop}s ease-out infinite;}.st${i}{animation:stp${i} ${loop}s ease-out infinite;}`).join("")}
    ${reducedMotionCss(".cal,.st")}
  `;

  const badge = data.isSample ? sampleBadge(w - 138, 20, palette) : "";
  const body = `
    <g>
      <rect x="34" y="26" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="56" y="37" font-size="14" font-weight="700" fill="${palette.secondary}" letter-spacing="1.2">STREAK</text>
      ${badge}
      <line x1="34" y1="54" x2="${w - 34}" y2="54" stroke="${palette.border}" stroke-width="1"/>
    </g>
    ${monthLabels.join("")}
    ${rects.join("")}
    ${streakOverlay.join("")}
    <g>
      <text x="${legX}" y="${legY}" font-size="11.5" fill="${palette.secondary}">Less</text>
      ${legendSwatches}
      <text x="${legX + 128}" y="${legY}" font-size="11.5" fill="${palette.secondary}">More</text>
      <rect x="${legX + 210}" y="${legY - 10}" width="12" height="12" rx="2.5" fill="${mode === "dark" ? "#FF6D70" : "#E1141A"}" stroke="${mode === "dark" ? "#FBF3EC" : "#1E0B0C"}" stroke-width="1.1"/>
      <text x="${legX + 228}" y="${legY}" font-size="11.5" fill="${palette.secondary}">Longest streak</text>
    </g>
    ${statBoxes.join("")}
  `;

  return cardFrame(w, h, palette, extraCss, body, fontCss, "Contribution Streak");
}

// 7a. PROJECTS HEADING CARD (1280 x 72)
async function renderProjectsHeading(palette) {
  const w = 1280;
  const h = 72;
  const loop = 12;
  const count = (config.projects ?? []).length;
  const textPool = `PROJECTS ${count} featured repositories`;
  const fontCss = await buildFontCss(textPool);

  const sq = [];
  for (let i = 0; i < 12; i++) {
    sq.push(
      `<rect class="ph ph${i}" x="${w - 36 - (11 - i) * 16}" y="30" width="12" height="12" rx="3" fill="${palette.squares[(i % 4) + 1]}"/>`
    );
  }
  const kf = makePopKeyframes("php", 12, 0, 14, 5, 86, 95, "scale(0.3)", "scale(1.12)");
  const extraCss = `
    .ph { transform-box: fill-box; transform-origin: center; }
    ${kf}
    ${Array.from({ length: 12 }, (_, i) => `.ph${i}{animation:php${i} ${loop}s ease-out infinite;}`).join("")}
    ${reducedMotionCss(".ph")}
  `;
  const body = `
    <rect x="34" y="30" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
    <text x="56" y="41" font-size="15" font-weight="700" fill="${palette.text}" letter-spacing="1.4">PROJECTS</text>
    <text x="158" y="41" font-size="13" font-weight="400" fill="${palette.secondary}">${count} featured repositories</text>
    ${sq.join("")}
  `;
  return cardFrame(w, h, palette, extraCss, body, fontCss, "Projects");
}

// 7b. PROJECT CARD (half width: 630 x 252)
async function renderProjectCard(project, idx, palette, mode) {
  const w = 630;
  const h = 252;
  const loop = 12;
  const lines = wrapText(project.description, 56).slice(0, 5);
  let textPool = `${project.name} ${project.language} ${lines.join(" ")} ${(project.tags ?? []).join(" ")} ↗`;

  const fontCss = await buildFontCss(textPool);
  const tagElems = [];
  let tx = 30;
  const ty = h - 46;
  for (const tag of project.tags ?? []) {
    const tw = tag.length * 7.8 + 20;
    tagElems.push(`
      <rect x="${tx}" y="${ty}" width="${tw.toFixed(1)}" height="24" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${(tx + tw / 2).toFixed(1)}" y="${ty + 16}" font-size="11.5" font-weight="400" fill="${palette.secondary}" text-anchor="middle">${escXml(tag)}</text>
    `);
    tx += tw + 8;
  }

  // Pixel accent cluster top-right
  const corner = [];
  for (let i = 0; i < 4; i++) {
    corner.push(
      `<rect class="pc pc${i}" x="${w - 30 - (3 - i) * 14}" y="28" width="10" height="10" rx="2.5" fill="${palette.squares[Math.min(4, 1 + ((i + idx) % 4))]}"/>`
    );
  }

  const descMarkup = lines
    .map(
      (line, li) =>
        `<text x="30" y="${90 + li * 21}" font-size="13.5" font-weight="400" fill="${palette.secondary}">${escXml(line)}</text>`
    )
    .join("");

  const delayBase = idx * 2.5;
  const kf = makePopKeyframes("pcp", 4, delayBase, 10, 4, 86, 95, "scale(0.25)", "scale(1.15)");
  const extraCss = `
    .pc { transform-box: fill-box; transform-origin: center; }
    .pbody { animation: pfade ${loop}s ease-out infinite; }
    @keyframes pfade {
      0%, ${delayBase}% { opacity: 0; transform: translateY(8px); }
      ${delayBase + 10}%, 86% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0; transform: translateY(8px); }
    }
    ${kf}
    ${[0, 1, 2, 3].map((i) => `.pc${i}{animation:pcp${i} ${loop}s ease-out infinite;}`).join("")}
    ${reducedMotionCss(".pc,.pbody")}
  `;

  const langDotColor =
    project.language === "TypeScript"
      ? palette.squares[3]
      : project.language === "Python"
        ? palette.squares[2]
        : palette.squares[4];

  const body = `
    ${corner.join("")}
    <g class="pbody">
      <rect x="30" y="28" width="10" height="22" rx="3" fill="${palette.squares[3]}"/>
      <text x="50" y="45" font-size="19" font-weight="700" fill="${palette.text}">${escXml(project.name)}</text>
      <line x1="30" y1="62" x2="${w - 30}" y2="62" stroke="${palette.border}" stroke-width="1"/>
      ${descMarkup}
      ${tagElems.join("")}
      <g transform="translate(${w - 30} ${ty + 16})">
        <text x="0" y="0" font-size="12.5" font-weight="700" fill="${palette.text}" text-anchor="end">${escXml(project.language)}</text>
        <rect x="${-(project.language.length * 7.5 + 18)}" y="-9.5" width="10" height="10" rx="2.5" fill="${langDotColor}"/>
      </g>
    </g>
  `;

  return cardFrame(w, h, palette, extraCss, body, fontCss, project.name);
}

// 8. LINK BUTTON CARD (300 x 92, placed 4 in a row at 23% each)
async function renderLinkCard(link, idx, palette, mode) {
  const w = 300;
  const h = 92;
  const loop = 11;
  const textPool = `${link.label} ${link.handle ?? ""} →`;
  const fontCss = await buildFontCss(textPool);

  const iconKey = link.icon || link.label;
  const icon = getIconSvgContent(iconKey, 26, 26, 33, palette.squares[mode === "dark" ? 4 : 3]);

  const d0 = idx * 3;
  const extraCss = `
    .lb { transform-box: fill-box; transform-origin: center; animation: lbpop ${loop}s ease-out infinite; }
    @keyframes lbpop {
      0%, ${d0}% { opacity: 0; transform: translateY(8px) scale(0.95); }
      ${d0 + 9}%, 86% { opacity: 1; transform: translateY(0) scale(1); }
      94%, 100% { opacity: 0; transform: translateY(8px) scale(0.95); }
    }
    ${reducedMotionCss(".lb")}
  `;

  const handle = link.handle ?? "";
  const handleFontSize = handle.length > 20 ? 10.5 : 11.5;
  const body = `
    <g class="lb">
      <rect x="16" y="23" width="46" height="46" rx="10" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      ${icon}
      <text x="76" y="43" font-size="16" font-weight="700" fill="${palette.text}">${escXml(link.label)}</text>
      <text x="76" y="61" font-size="${handleFontSize}" font-weight="400" fill="${palette.secondary}">${escXml(handle)}</text>
      <rect x="${w - 28}" y="40" width="8" height="8" rx="2" fill="${palette.squares[3]}"/>
    </g>
  `;

  return cardFrame(w, h, palette, extraCss, body, fontCss, link.label);
}

// 9. FOOTER CARD (1280 x 110)
async function renderFooter(palette) {
  const w = 1280;
  const h = 110;
  const loop = 10;
  const textPool = "$ git push origin main Everything up-to-date";
  const fontCss = await buildFontCss(textPool);

  const count = 28;
  const sq = 16;
  const gap = 6;
  const barX = 334;
  const barY = 47;
  const baseSquares = [];
  const fillSquares = [];
  for (let i = 0; i < count; i++) {
    const x = barX + i * (sq + gap);
    baseSquares.push(`<rect x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="3.5" fill="${palette.squares[0]}"/>`);
    const lvl = i === count - 1 ? 4 : Math.min(4, 1 + Math.floor((i / count) * 3.5));
    fillSquares.push(
      `<rect class="fb fb${i}" x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="3.5" fill="${palette.squares[lvl]}"/>`
    );
  }

  const fbKf = makePopKeyframes("fbp", count, 4, 24, 3, 86, 95, "scale(0.3)", "scale(1.15)");
  const extraCss = `
    .fb { transform-box: fill-box; transform-origin: center; }
    .done { animation: doneIn ${loop}s ease-out infinite; }
    @keyframes doneIn {
      0%, 29% { opacity: 0; transform: translateX(-8px); }
      35%, 86% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; }
    }
    ${fbKf}
    ${Array.from({ length: count }, (_, i) => `.fb${i}{animation:fbp${i} ${loop}s ease-out infinite;}`).join("")}
    ${reducedMotionCss(".fb,.done")}
  `;

  const body = `
    <rect x="34" y="49" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
    <text x="58" y="60" font-size="16" font-weight="700" fill="${palette.text}">$ git push origin main</text>
    ${baseSquares.join("")}
    ${fillSquares.join("")}
    <text class="done" x="${w - 38}" y="60" font-size="15" font-weight="700" fill="${palette.squares[3]}" text-anchor="end">Everything up-to-date</text>
  `;

  return cardFrame(w, h, palette, extraCss, body, fontCss, "git push origin main - Everything up-to-date");
}

function pictureTag(name, alt, width) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" /><img src="./profile/cards/${name}-light.svg" alt="${escXml(alt)}" width="${width}" /></picture>`;
}

function buildReadme() {
  const projectPairs = [];
  const projects = config.projects ?? [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((p, off) => {
      const idx = i + off;
      return `<a href="${escXml(p.url)}">${pictureTag(`project-${idx}`, `${p.name}: ${p.description}`, "49%")}</a>`;
    });
    projectPairs.push(`<p align="center">\n  ${pair.join("\n  ")}\n</p>`);
  }

  const linkRow = (config.links ?? [])
    .map((l, idx) => `<a href="${escXml(l.url)}">${pictureTag(`link-${idx}`, `${l.label} (${l.handle ?? l.url})`, "23%")}</a>`)
    .join("\n  ");

  return `<p align="center">
  ${pictureTag("header", `${config.name} - ${config.role}, ${config.location}`, "100%")}
</p>

<p align="center">
  ${pictureTag("about", "About - git log", "100%")}
</p>

<p align="center">
  ${pictureTag("stack", `Tech stack: ${(config.stack ?? []).join(", ")}`, "100%")}
</p>

<p align="center">
  ${pictureTag("stats", "GitHub stats", "49%")}
  ${pictureTag("languages", "Top languages", "49%")}
</p>

<p align="center">
  ${pictureTag("streak", "GitHub contribution streak", "100%")}
</p>

<p align="center">
  ${pictureTag("projects-heading", "Projects", "100%")}
</p>

${projectPairs.join("\n\n")}

<p align="center">
  ${linkRow}
</p>

<p align="center">
  ${pictureTag("footer", "git push origin main - Everything up-to-date", "100%")}
</p>
`;
}

// Main execution
await rm(CARDS_DIR, { recursive: true, force: true });
await mkdir(CARDS_DIR, { recursive: true });

const data = await loadGithubData();
const avatar = await loadAvatarGrid(config.photo);

const cards = [];
for (const mode of ["light", "dark"]) {
  const palette = config.colors[mode];
  cards.push([`header-${mode}.svg`, await renderHeader(avatar, palette, mode)]);
  cards.push([`about-${mode}.svg`, await renderAbout(palette, mode)]);
  cards.push([`stack-${mode}.svg`, await renderStack(palette, mode)]);
  cards.push([`stats-${mode}.svg`, await renderStats(data, palette, mode)]);
  cards.push([`languages-${mode}.svg`, await renderLanguages(data, palette, mode)]);
  cards.push([`streak-${mode}.svg`, await renderStreak(data, palette, mode)]);
  cards.push([`projects-heading-${mode}.svg`, await renderProjectsHeading(palette)]);
  for (let i = 0; i < (config.projects ?? []).length; i++) {
    cards.push([`project-${i}-${mode}.svg`, await renderProjectCard(config.projects[i], i, palette, mode)]);
  }
  for (let i = 0; i < (config.links ?? []).length; i++) {
    cards.push([`link-${i}-${mode}.svg`, await renderLinkCard(config.links[i], i, palette, mode)]);
  }
  cards.push([`footer-${mode}.svg`, await renderFooter(palette)]);
}

for (const [filename, svg] of cards) {
  await writeFile(path.join(CARDS_DIR, filename), svg, "utf8");
}

await writeFile(path.join(ROOT, "README.md"), buildReadme(), "utf8");

console.log(
  `Rendered ${cards.length} SVG cards (${data.isSample ? "sample data" : "real GitHub data"}) to profile/cards/ and updated README.md.`
);
