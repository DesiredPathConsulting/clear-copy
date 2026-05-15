import { readFile } from 'node:fs/promises';
import { analyze, verdict, report } from './index.mjs';
import { extractFromHtml } from './html-extract.mjs';

const SENTENCE_THRESHOLD = 5;

export function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return {};
  const out = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, '');
  }
  return out;
}

export function stripFrontmatter(text) {
  return text.replace(/^---\n[\s\S]*?\n---\n/, '');
}

// Strip common markdown formatting so the segmenter sees plain prose.
// Without this, tokens like **Foo.** don't terminate sentences (the closing
// asterisks come after the period), inflating mean sentence length and
// producing false-positive AI-range flags on numbered/bulleted lists.
export function stripMarkdown(text) {
  return text
    .replace(/```[\s\S]*?```/g, '')          // fenced code blocks
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')      // ATX headings
    .replace(/^>\s?/gm, '')                  // blockquote prefixes
    .replace(/^\s*[-*+]\s+/gm, '')           // unordered list markers
    .replace(/^\s*\d+[.)]\s+/gm, '')         // ordered list markers
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // [text](url) -> text
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')    // images
    .replace(/`([^`]+)`/g, '$1')             // inline code
    .replace(/\*\*([^*]+)\*\*/g, '$1')       // **bold**
    .replace(/__([^_]+)__/g, '$1')           // __bold__
    .replace(/(^|\W)\*([^*\n]+)\*(\W|$)/g, '$1$2$3') // *italic* (word-boundary)
    .replace(/(^|\W)_([^_\n]+)_(\W|$)/g, '$1$2$3');  // _italic_
}

export async function runFile(path, register = 'legal') {
  const raw = await readFile(path, 'utf8');
  const fm = parseFrontmatter(raw);
  if (fm.prose_check === 'skip') {
    return { path, skipped: true, reason: 'frontmatter:skip' };
  }
  const body = stripMarkdown(stripFrontmatter(raw));
  const stats = analyze(body);
  if (stats.sentenceCount < SENTENCE_THRESHOLD) {
    return { path, skipped: true, reason: 'below-sentence-threshold' };
  }
  const v = verdict(stats, register);
  const text = report(stats, register);
  return { path, skipped: false, code: v.code, score: v.score, verdictTier: v.verdictTier, deductions: v.deductions, report: text };
}

// Default skip list for built HTML pages. These are legal/utility pages where
// formal/uniform prose is correct (the markdown-side equivalent uses
// `prose_check: skip` frontmatter; HTML has no such hook).
const HTML_SKIP_PATTERNS = [
  /\/(?:404|search)(?:\.html|\/index\.html)$/,
  /\/(?:privacy|terms|disclaimer|accessibility)\/index\.html$/,
];

export async function runHtmlFile(path, register = 'legal') {
  const skipMatch = HTML_SKIP_PATTERNS.find((re) => re.test(path.replace(/\\/g, '/')));
  if (skipMatch) {
    return { path, skipped: true, reason: 'html-skip-list' };
  }
  const raw = await readFile(path, 'utf8');
  const body = extractFromHtml(raw);
  const stats = analyze(body);
  if (stats.sentenceCount < SENTENCE_THRESHOLD) {
    return { path, skipped: true, reason: 'below-sentence-threshold' };
  }
  const v = verdict(stats, register);
  const text = report(stats, register);
  return { path, skipped: false, code: v.code, score: v.score, verdictTier: v.verdictTier, deductions: v.deductions, report: text };
}
