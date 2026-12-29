// Layout routines for the printed portfolio (src/pages/print/portfolio.astro).
//
// Everything here runs at build time and works in points. Two problems are
// solved:
//
// 1. Text height estimates. Line breaks are predicted from the advance widths
//    in the same font files the PDF embeds (read with fontkitten, which Astro
//    already installs). Chromium also breaks lines greedily, so the estimate is
//    usually exact and at worst one line out. It is only used to choose between
//    layouts; the text itself is set in normal CSS flow.
//
// 2. Figure packing. A set of figures is fitted into a box as a slicing tree:
//    every internal node places its children side by side at one shared height
//    ("h") or stacked at one shared width ("v"). Such a layout has no internal
//    slack, so every figure is shown whole at its own aspect ratio and the
//    gutters are exact. Each subtree's width is an affine function of its
//    height (w = a*h + b), which makes fitting a tree to a box a closed-form
//    step. Small sets are searched exhaustively (all trees, and all orders up
//    to five figures); the best tree by covered area wins, with a penalty for
//    figures that end up much smaller than their share of the box.
import fs from 'node:fs';
import path from 'node:path';

// ---------------------------------------------------------------- text ----

type FontKey = 'regular' | 'bold' | 'italic' | 'light' | 'cond';
type Measure = (text: string, font: FontKey, size: number) => number;

const root = process.cwd();
const FONT_FILES: Record<FontKey, [string, string?]> = {
  regular: ['node_modules/@fontsource/montserrat/files/montserrat-latin-400-normal.woff'],
  bold: ['node_modules/@fontsource/montserrat/files/montserrat-latin-700-normal.woff'],
  italic: ['node_modules/@fontsource/montserrat/files/montserrat-latin-400-italic.woff'],
  light: ['node_modules/@fontsource/montserrat/files/montserrat-latin-300-normal.woff'],
  // var(--font-cond) resolves to this Mac's Futura Condensed Medium.
  cond: ['/System/Library/Fonts/Supplemental/Futura.ttc', 'Futura-CondensedMedium'],
};
// Average advance per em, used only if a font file cannot be read.
const FALLBACK_EM: Record<FontKey, number> = { regular: 0.52, bold: 0.56, italic: 0.5, light: 0.5, cond: 0.43 };

let measurePromise: Promise<Measure> | null = null;

/** Returns a function giving the advance width of a string in points. */
export function getMeasure(): Promise<Measure> {
  measurePromise ??= (async () => {
    const tables: Partial<Record<FontKey, (cp: number) => number>> = {};
    const missing: string[] = [];
    try {
      const { create } = await import('fontkitten');
      for (const [key, [file, ps]] of Object.entries(FONT_FILES) as [FontKey, [string, string?]][]) {
        const p = path.isAbsolute(file) ? file : path.join(root, file);
        if (!fs.existsSync(p)) {
          missing.push(file);
          continue;
        }
        const font: any = create(fs.readFileSync(p), ps);
        if (!font || font.isCollection) {
          missing.push(file);
          continue;
        }
        const cache = new Map<number, number>();
        tables[key] = (cp) => {
          let w = cache.get(cp);
          if (w === undefined) {
            w = font.glyphForCodePoint(cp).advanceWidth / font.unitsPerEm;
            cache.set(cp, w);
          }
          return w;
        };
      }
    } catch (e) {
      missing.push(`fontkitten: ${(e as Error).message}`);
    }
    // Without the real font files, text heights are estimated from average
    // letter widths and the pagination can differ from the committed PDF.
    // The PDF build (OA_REQUIRE_FONTS=1) refuses to run in that state.
    if (missing.length) {
      const msg = `print layout: cannot measure with ${missing.join(', ')}`;
      if (process.env.OA_REQUIRE_FONTS === '1') throw new Error(msg);
      console.warn(`${msg}; using average letter widths`);
    }
    return (text, key, size) => {
      const t = tables[key];
      if (!t) return text.length * FALLBACK_EM[key] * size;
      let em = 0;
      for (const ch of text) em += t(ch.codePointAt(0)!);
      return em * size;
    };
  })();
  return measurePromise;
}

/** Number of lines a paragraph wraps to at `width`. Breaks at spaces and after hyphens. */
export function countLines(m: Measure, text: string, font: FontKey, size: number, width: number): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 0;
  // Split "long-term" into "long-" + "term" so a break may fall after the hyphen.
  const tokens: { t: string; space: boolean }[] = [];
  for (const w of words) {
    const parts = w.split(/(?<=-)/);
    parts.forEach((p, i) => tokens.push({ t: p, space: i === 0 }));
  }
  const space = m(' ', font, size);
  let lines = 1;
  let x = 0;
  for (const [i, tok] of tokens.entries()) {
    const w = m(tok.t, font, size);
    const lead = i > 0 && tok.space && x > 0 ? space : 0;
    if (x > 0 && x + lead + w > width) {
      lines++;
      x = w;
    } else {
      x += lead + w;
    }
  }
  return lines;
}

/** A URL as printed: no scheme, no "www.", no trailing slash. */
export const shortUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
/** True when a link's label only repeats its address, so the address alone is printed. */
export const sameAsUrl = (l: { label: string; url: string }) => l.label.toLowerCase() === shortUrl(l.url).toLowerCase();

/** Plain paragraphs from a markdown body (emphasis and link syntax removed). */
export function paragraphs(md: string | undefined): string[] {
  if (!md) return [];
  return md
    .split(/\n\s*\n/)
    .map((p) =>
      p
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[*_`#>]/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean);
}

// ------------------------------------------------------------- figures ----

export interface LayoutFig {
  /** Aspect ratio of the image, width / height. */
  r: number;
  /** Height reserved under the image for a caption, in points (0 for none). */
  capH: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Box extends Rect {}
/** A figure's position: `i` indexes the figure list given to the layout. The rect is the image only. */
export interface Placed extends Rect {
  i: number;
}
export interface BoxLayout {
  score: number;
  fill: number;
  placed: Placed[];
}

type Tree = number | { d: 'h' | 'v'; k: Tree[] };

export const GUTTER = 12; // pt between figures, measured on spreads 6, 13 and 16

function compositions(n: number): number[][] {
  // All ways to write n as an ordered sum of at least two positive parts.
  const out: number[][] = [];
  const rec = (left: number, acc: number[]) => {
    if (left === 0) {
      if (acc.length >= 2) out.push(acc.slice());
      return;
    }
    for (let p = 1; p <= left; p++) {
      if (p === left && acc.length === 0) continue;
      acc.push(p);
      rec(left - p, acc);
      acc.pop();
    }
  };
  rec(n, []);
  return out;
}

const shapeCache = new Map<string, Tree[]>();
/** All slicing trees over leaves 0..n-1 in order, with the root split in direction d. */
function shapes(n: number, d: 'h' | 'v'): Tree[] {
  const key = `${n}${d}`;
  const hit = shapeCache.get(key);
  if (hit) return hit;
  const res: Tree[] = [];
  if (n === 1) res.push(0);
  else {
    const other = d === 'h' ? 'v' : 'h';
    for (const comp of compositions(n)) {
      let opts: Tree[][] = [[]];
      let offset = 0;
      for (const size of comp) {
        const sub = size === 1 ? [0] : shapes(size, other);
        const next: Tree[][] = [];
        for (const prefix of opts) for (const s of sub) next.push([...prefix, shift(s, offset)]);
        opts = next;
        offset += size;
      }
      for (const k of opts) res.push({ d, k });
    }
  }
  shapeCache.set(key, res);
  return res;
}
function shift(t: Tree, by: number): Tree {
  return typeof t === 'number' ? t + by : { d: t.d, k: t.k.map((c) => shift(c, by)) };
}
/** Only rows of figures (a "v" stack of "h" rows), for sets too large to search fully. */
function rowShapes(n: number): Tree[] {
  const res: Tree[] = [];
  for (const comp of [[n], ...compositions(n)]) {
    let o = 0;
    const rows: Tree[] = comp.map((size) => {
      const ids = Array.from({ length: size }, (_, j) => o + j);
      o += size;
      return size === 1 ? ids[0] : { d: 'h' as const, k: ids };
    });
    res.push(rows.length === 1 ? rows[0] : { d: 'v', k: rows });
  }
  return res;
}

function affine(t: Tree, figs: LayoutFig[], order: number[], g: number): [number, number] {
  if (typeof t === 'number') {
    const f = figs[order[t]];
    return [f.r, -f.r * f.capH];
  }
  const parts = t.k.map((c) => affine(c, figs, order, g));
  if (t.d === 'h') {
    let a = 0;
    let b = g * (parts.length - 1);
    for (const [pa, pb] of parts) {
      a += pa;
      b += pb;
    }
    return [a, b];
  }
  let inv = 0;
  let s = 0;
  for (const [pa, pb] of parts) {
    inv += 1 / pa;
    s += pb / pa;
  }
  const a = 1 / inv;
  return [a, a * (s - g * (parts.length - 1))];
}

function place(t: Tree, figs: LayoutFig[], order: number[], g: number, x: number, y: number, w: number, h: number, out: Placed[]) {
  if (typeof t === 'number') {
    const i = order[t];
    out.push({ i, x, y, w, h: h - figs[i].capH });
    return;
  }
  if (t.d === 'h') {
    let cx = x;
    for (const c of t.k) {
      const [a, b] = affine(c, figs, order, g);
      const cw = a * h + b;
      place(c, figs, order, g, cx, y, cw, h, out);
      cx += cw + g;
    }
  } else {
    let cy = y;
    for (const c of t.k) {
      const [a, b] = affine(c, figs, order, g);
      const ch = (w - b) / a;
      place(c, figs, order, g, x, cy, w, ch, out);
      cy += ch + g;
    }
  }
}

function permutations(n: number): number[][] {
  if (n === 1) return [[0]];
  const out: number[][] = [];
  for (const p of permutations(n - 1)) for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  return out;
}
function inversions(p: number[]) {
  let c = 0;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) c++;
  return c;
}

/** Smallest side, in points, below which a figure is considered too small to read. */
const MIN_SIDE = 70;
/** Area, in square points, below which a figure counts as crowded out. */
const MIN_AREA = 42000;
/** Figures per box above which a layout is penalised. */
const MAX_PER_BOX = 5;

/**
 * Best arrangement of `figs` inside `box`. The arrangement is scaled to touch
 * the box on two sides and centred on the other axis (or aligned to `align`).
 */
export function layoutBox(figs: LayoutFig[], box: Box, opts: { align?: 'center' | 'start' | 'end'; g?: number } = {}): BoxLayout {
  const g = opts.g ?? GUTTER;
  const n = figs.length;
  if (n === 0) return { score: 0, fill: 0, placed: [] };
  const orders = n <= 5 ? permutations(n) : [Array.from({ length: n }, (_, i) => i)];
  const trees = n <= 8 ? [...shapes(n, 'h'), ...(n > 1 ? shapes(n, 'v') : [])] : rowShapes(n);
  let best: BoxLayout | null = null;
  for (const order of orders) {
    const orderPenalty = 0.004 * inversions(order);
    for (const t of trees) {
      const [a, b] = affine(t, figs, order, g);
      let w: number;
      let h: number;
      if (a * box.h + b <= box.w) {
        h = box.h;
        w = a * box.h + b;
      } else {
        w = box.w;
        h = (box.w - b) / a;
      }
      if (!(w > 0 && h > 0)) continue;
      const placed: Placed[] = [];
      place(t, figs, order, g, 0, 0, w, h, placed);
      if (placed.some((p) => p.w <= 1 || p.h <= 1)) continue;
      const areas = placed.map((p) => p.w * p.h);
      const total = areas.reduce((s, v) => s + v, 0);
      const fill = total / (box.w * box.h);
      // A figure far below an equal share of the covered area reads as an afterthought.
      const share = 0.3 / n;
      let small = 0;
      for (const a2 of areas) small += Math.max(0, share - a2 / total) / share;
      const tiny = placed.filter((p) => Math.min(p.w, p.h) < MIN_SIDE).length;
      // Absolute size: below about 205 x 205 pt a figure stops carrying a page.
      let crowd = 0;
      for (const a2 of areas) crowd += Math.max(0, 1 - a2 / MIN_AREA);
      // The 2024 pages carry at most five figures; more than that reads as a contact sheet.
      const over = Math.max(0, n - MAX_PER_BOX);
      const score = fill * (1 - 0.5 * (small / n)) - 0.08 * tiny - 0.12 * crowd - 0.08 * over - orderPenalty;
      if (!best || score > best.score) {
        const dx = opts.align === 'start' ? 0 : opts.align === 'end' ? box.w - w : (box.w - w) / 2;
        const dy = opts.align === 'start' ? 0 : opts.align === 'end' ? box.h - h : (box.h - h) / 2;
        best = {
          score,
          fill,
          placed: placed.map((p) => ({ ...p, x: box.x + dx + p.x, y: box.y + dy + p.y })),
        };
      }
    }
  }
  return best ?? { score: -1, fill: 0, placed: [] };
}

/** Every way to cut `n` items, in order, into `parts` non-empty consecutive runs. */
export function chunkings(n: number, parts: number): number[][] {
  const out: number[][] = [];
  const rec = (start: number, left: number, acc: number[]) => {
    if (left === 1) {
      if (n - start >= 1) out.push([...acc, n - start]);
      return;
    }
    for (let size = 1; start + size <= n - (left - 1); size++) rec(start + size, left - 1, [...acc, size]);
  };
  if (parts >= 1 && n >= parts) rec(0, parts, []);
  return out;
}

// ------------------------------------------------------------ geometry ----
// A4 landscape, in points, measured on OA_Portfolio_24_Spreads.pdf. Values
// for right-hand pages are given relative to that page's own left edge.

export const SHEET = { w: 841.89, h: 595.28 };
/** Image area of a figure page: 42.5 pt margins (spreads 6, 13, 18, 19). */
export const PAGE_BOX: Box = { x: 42.5, y: 42.5, w: 799.4 - 42.5, h: 552.8 - 42.5 };
/** Text column on the first page of a project spread: x 85 (spread 5). */
export const COL = {
  x: 85,
  titleTop: 77.75, // puts the 36 pt title baseline at 112.5
  // Longest body line on spread 5 runs 85 to 306 (221 pt). The fontsource cut of
  // Montserrat sets about 3% wider than the 2024 one, hence 228.
  bodyW: 228,
  deckMaxW: 290, // longest deck line on spread 6 runs 85 to 369.5
  bottom: 532, // keeps the last line 20 pt above the frame's bottom rule
};
/** Figure zone beside the text column (spreads 11, 13: x 344.7 to 772.1, y 83.9 to 511.3). */
export const ZONE = { x: 357, y: 84, right: 772, rightOpen: 800.4, bottom: 511.3, gapFromText: 20 };
/** One-page layout used for built work (spreads 18 and 19). */
export const COMPACT = { x: 42.5, titleTop: 35.25, deckW: 285, bodyW: 200, titleMaxW: 380, gapFromText: 18 };

// Vertical rhythm of the text block, from the baselines on spreads 5, 7 and 18.
const RHYTHM = {
  titleLH: 42,
  deckGap: 8.33,
  deckLH: 16,
  bodyGap: 21.6,
  bodyLH: 12,
  paraGap: 8,
  creditGap: 21.4,
  creditLH: 12,
  linkGap: 8,
  linkLH: 10,
};

export interface ProjectText {
  title: string;
  deck: string;
  paras: string[];
  credit?: string;
  team?: string;
  links: { label: string; url: string }[];
}

interface TextWidths {
  title: number;
  deck: number;
  body: number;
}

/** Estimated height of the text block from the top of the title line. */
export function textHeight(m: Measure, t: ProjectText, w: TextWidths, teamLH = RHYTHM.creditLH): number {
  const R = RHYTHM;
  let h = countLines(m, t.title.toUpperCase(), 'cond', 36, w.title) * R.titleLH;
  h += R.deckGap + countLines(m, t.deck, 'bold', 14, w.deck) * R.deckLH;
  if (t.paras.length) {
    h += R.bodyGap;
    t.paras.forEach((p, i) => (h += (i ? R.paraGap : 0) + countLines(m, p, 'regular', 10, w.body) * R.bodyLH));
  }
  const credits = [t.credit, t.team ? `Team: ${t.team}` : undefined].filter(Boolean) as string[];
  if (credits.length) {
    h += R.creditGap;
    credits.forEach((c, i) => (h += (i ? 4 : 0) + countLines(m, c, 'italic', 8, w.body) * teamLH));
  }
  if (t.links.length) {
    h += R.linkGap + 4 * (t.links.length - 1);
    for (const l of t.links) {
      if (!sameAsUrl(l)) h += countLines(m, l.label, 'light', 7, w.body) * R.linkLH;
      h += countLines(m, shortUrl(l.url), 'light', 7, w.body) * R.linkLH;
    }
  }
  return h;
}

export interface PlanFig extends LayoutFig {
  id: string;
}

export interface SpreadPlan {
  kind: 'spread';
  /** 'column': text beside the zone; 'wide': text set in two columns, no zone figures. */
  textMode: 'column' | 'wide';
  titleW: number;
  deckW: number;
  bodyW: number;
  /** Figures on the first page, in the zone. Indices refer to the project's figure list. */
  first: Placed[];
  /** One entry per continuation page. */
  pages: Placed[][];
  /** Lead figures that the planner moved to a later page because the spread scored better. */
  movedLeads: string[];
  score: number;
}
export interface CompactPlan {
  kind: 'compact';
  titleW: number;
  textBottom: number;
  placed: Placed[];
  score: number;
}

const zoneWeight = 0.6;
const EXTRA_SPREAD_COST = 0.06;
const MOVED_LEAD_COST = 0.05;

/** Plans a project as a spread: text and lead figure(s) on a left page, then 1, 3 or 5 figure pages. */
export function planSpread(
  m: Measure,
  t: ProjectText,
  figs: PlanFig[],
  lead: string[],
  openSide: boolean,
  opts: { freeLead?: boolean } = {},
): SpreadPlan {
  const right = openSide ? ZONE.rightOpen : ZONE.right;
  const gap = ZONE.gapFromText;
  // 3 pt of slack so a title that measures exactly to the column does not wrap.
  const titleW1 = m(t.title.toUpperCase(), 'cond', 36) + 3;
  // The zone starts to the right of the title and text unless that would make
  // it too narrow; then the title wraps and the zone stops at x 440. If the
  // text is too long for the 2024 column, the column widens in two steps
  // before the text falls back to two columns across the page.
  let colFits = false;
  let zoneX = ZONE.x;
  let titleW = 0;
  let deckW = 0;
  let bodyW = COL.bodyW;
  for (const bw of [COL.bodyW, 250, 272]) {
    zoneX = Math.min(Math.max(ZONE.x, COL.x + titleW1 + gap, COL.x + bw + gap), 440);
    titleW = zoneX - gap - COL.x;
    deckW = Math.min(COL.deckMaxW, titleW);
    bodyW = Math.min(bw, deckW);
    if (COL.titleTop + textHeight(m, t, { title: titleW, deck: deckW, body: bodyW }) <= COL.bottom) {
      colFits = true;
      break;
    }
  }

  // Candidate zones: beside the title, or below the title and further left.
  const zones: Box[] = [{ x: zoneX, y: ZONE.y, w: right - zoneX, h: ZONE.bottom - ZONE.y }];
  if (zoneX > ZONE.x + 10 && bodyW + COL.x + gap <= ZONE.x) {
    const y = COL.titleTop + countLines(m, t.title.toUpperCase(), 'cond', 36, titleW) * RHYTHM.titleLH + 14;
    zones.push({ x: ZONE.x, y, w: right - ZONE.x, h: ZONE.bottom - y });
  }

  // Order: lead figures first (in lead order), then the rest in file order.
  const leadIdx = lead.map((id) => figs.findIndex((f) => f.id === id)).filter((i) => i >= 0);
  const ordered = [...leadIdx, ...figs.map((_, i) => i).filter((i) => !leadIdx.includes(i))];
  const n = ordered.length;

  // How many figures go in the zone. The lead list decides, except that at
  // least one figure must be left for the facing page. With freeLead (used
  // only to suggest content changes) any count from one to three is tried.
  const kOptions: number[] = [];
  if (!colFits || n <= 1) kOptions.push(0);
  else if (opts.freeLead) for (let k = 1; k <= Math.min(3, n - 1); k++) kOptions.push(k);
  else if (leadIdx.length) kOptions.push(Math.min(leadIdx.length, n - 1));
  else for (let k = 1; k <= Math.min(2, n - 1); k++) kOptions.push(k);

  const pageCache = new Map<string, BoxLayout>();
  const pageLayout = (ids: number[]) => {
    const key = ids.join(',');
    let hit = pageCache.get(key);
    if (!hit) {
      const l = layoutBox(ids.map((i) => figs[i]), PAGE_BOX);
      hit = { ...l, placed: l.placed.map((p) => ({ ...p, i: ids[p.i] })) };
      pageCache.set(key, hit);
    }
    return hit;
  };

  let best: SpreadPlan | null = null;
  for (const k of kOptions) {
    const firstIds = ordered.slice(0, k);
    const rest = ordered.slice(k);
    let first: BoxLayout = { score: 0, fill: 0, placed: [] };
    if (k > 0) {
      for (const z of zones) {
        const l = layoutBox(firstIds.map((i) => figs[i]), z);
        if (l.score > first.score || !first.placed.length) first = { ...l, placed: l.placed.map((p) => ({ ...p, i: firstIds[p.i] })) };
      }
    }
    for (const P of [1, 3, 5]) {
      if (rest.length < P && !(rest.length === 0 && P === 1)) continue;
      const cuts = rest.length ? chunkings(rest.length, P) : [[0]];
      for (const cut of cuts) {
        let o = 0;
        const pages = cut.map((size) => {
          const ids = rest.slice(o, (o += size));
          return ids.length ? pageLayout(ids) : { score: 0, fill: 0, placed: [] };
        });
        const zw = k > 0 ? zoneWeight : 0;
        let score = (zw * first.score + pages.reduce((s, p) => s + p.score, 0)) / (zw + P);
        score -= EXTRA_SPREAD_COST * (P - 1);
        const moved = leadIdx.slice(k);
        score -= MOVED_LEAD_COST * moved.length;
        if (!best || score > best.score) {
          best = {
            kind: 'spread',
            textMode: colFits ? 'column' : 'wide',
            titleW,
            deckW,
            bodyW,
            first: first.placed,
            pages: pages.map((p) => p.placed),
            movedLeads: moved.map((i) => figs[i].id),
            score,
          };
        }
      }
    }
  }
  return best!;
}

/**
 * Plans a project on one page, text top left and figures filling the L-shaped remainder.
 * `beside` lists pairs of figure indices [left, right]: only plans that set the
 * first wholly to the left of the second, with the shorter one inside the
 * taller one's height, are considered. Returns null when no plan does.
 */
export function planCompact(m: Measure, t: ProjectText, figs: PlanFig[], beside: [number, number][] = []): CompactPlan | null {
  const titleW = Math.min(COMPACT.titleMaxW, m(t.title.toUpperCase(), 'cond', 36) + 3);
  const widths = { title: titleW, deck: COMPACT.deckW, body: COMPACT.bodyW };
  const textBottom = COMPACT.titleTop + textHeight(m, t, widths, 10);
  const colRight = COMPACT.x + Math.max(titleW, COMPACT.deckW);
  const B = PAGE_BOX;
  const areaL = B.w * B.h - (colRight + COMPACT.gapFromText - B.x) * (textBottom + COMPACT.gapFromText - B.y);
  const n = figs.length;
  if (n === 0) return { kind: 'compact', titleW, textBottom, placed: [], score: 0 };

  // Pairs of boxes covering the L: a horizontal cut (top-right box + full-width
  // bottom band) or a vertical cut (full-height right box + bottom-left box).
  const pairs: [Box, Box, any, any][] = [];
  const minTop = textBottom + COMPACT.gapFromText;
  // A plan with paired figures has few candidates that qualify, so the cuts
  // are tried at finer steps to let one of them fill the page width.
  const fine = beside.length > 0;
  for (let top = minTop; top <= B.y + B.h - 60; top += fine ? 2 : 20) {
    const tr: Box = { x: colRight + COMPACT.gapFromText, y: B.y, w: B.x + B.w - colRight - COMPACT.gapFromText, h: top - GUTTER - B.y };
    const bot: Box = { x: B.x, y: top, w: B.w, h: B.y + B.h - top };
    pairs.push([tr, bot, { alignX: 'end', alignY: 'start' }, { alignX: 'center', alignY: 'end' }]);
  }
  for (let xc = colRight + COMPACT.gapFromText; xc <= B.x + B.w - 120; xc += fine ? 5 : 25) {
    const rt: Box = { x: xc, y: B.y, w: B.x + B.w - xc, h: B.h };
    const bl: Box = { x: B.x, y: minTop, w: xc - GUTTER - B.x, h: B.y + B.h - minTop };
    pairs.push([rt, bl, { alignX: 'end', alignY: 'start' }, { alignX: 'start', alignY: 'end' }]);
  }

  let best: CompactPlan | null = null;
  for (const [b1, b2, a1, a2] of pairs) {
    if (b1.w < 60 || b1.h < 60) continue;
    for (let mask = 0; mask < 1 << n; mask++) {
      const ids1 = figs.map((_, i) => i).filter((i) => mask & (1 << i));
      const ids2 = figs.map((_, i) => i).filter((i) => !(mask & (1 << i)));
      if (ids2.length && (b2.w < 60 || b2.h < 60)) continue;
      const l1 = layoutAligned(ids1.map((i) => figs[i]), b1, a1);
      const l2 = layoutAligned(ids2.map((i) => figs[i]), b2, a2);
      const score = (l1.score * b1.w * b1.h + l2.score * b2.w * b2.h) / areaL;
      if (!best || score > best.score) {
        const placed = [...l1.placed.map((p) => ({ ...p, i: ids1[p.i] })), ...l2.placed.map((p) => ({ ...p, i: ids2[p.i] }))];
        const ok = beside.every(([li, ri]) => {
          const a = placed.find((p) => p.i === li);
          const b = placed.find((p) => p.i === ri);
          if (!a || !b) return false;
          const [short, tall] = a.h <= b.h ? [a, b] : [b, a];
          return a.x + a.w <= b.x + 0.5 && short.y >= tall.y - 0.5 && short.y + short.h <= tall.y + tall.h + 0.5;
        });
        if (ok) best = { kind: 'compact', titleW, textBottom, placed, score };
      }
    }
  }
  return best;
}

function layoutAligned(figs: LayoutFig[], box: Box, a: { alignX: string; alignY: string }): BoxLayout {
  if (!figs.length) return { score: 0, fill: 0, placed: [] };
  const l = layoutBox(figs, box, { align: 'start' });
  // Re-align the block inside the box on each axis.
  const maxX = Math.max(...l.placed.map((p) => p.x + p.w));
  const maxY = Math.max(...l.placed.map((p) => p.y + p.h + (figs[p.i].capH || 0)));
  const spareX = box.x + box.w - maxX;
  const spareY = box.y + box.h - maxY;
  const dx = a.alignX === 'end' ? spareX : a.alignX === 'center' ? spareX / 2 : 0;
  const dy = a.alignY === 'end' ? spareY : a.alignY === 'center' ? spareY / 2 : 0;
  return { ...l, placed: l.placed.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) };
}
