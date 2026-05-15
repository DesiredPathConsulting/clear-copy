// Sentence and paragraph segmentation for prose analysis.

const ABBREVIATIONS = new Set([
  'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st',
  'e.g', 'i.e', 'etc', 'vs', 'cf', 'op', 'no',
  'u.s', 'u.k', 'd.c',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
  'fla', 'tex', 'cal', 'calif', 'ill', 'mass', 'penn', 'pa', 'n.c', 'n.y', 's.c',
]);

// A whole-line URL or absolute path. Lines that match are dropped from
// sentence segmentation since they have no prose value and otherwise
// glue into a single multi-line "sentence" when adjacent (e.g., a list
// of download links on a documentation page).
const URL_LINE_RE = /^(?:https?:\/\/\S+|\/\S+|mailto:\S+)$/;

export function segmentSentences(text) {
  const trimmed = text.trim();
  if (!trimmed) return [];

  // Split on blank-line paragraph breaks before sentence-segmenting. Without
  // this, lists, headings, and URL blocks (where items lack terminal
  // punctuation) collapse into a single very long "sentence" and inflate the
  // long-sentence flag. Each paragraph is then segmented independently.
  const paragraphs = trimmed.split(/\n\s*\n+/);
  const out = [];
  for (const paragraph of paragraphs) {
    out.push(...segmentParagraphSentences(paragraph));
  }
  return out;
}

function segmentParagraphSentences(text) {
  const trimmed = text.trim();
  if (!trimmed) return [];

  // Drop URL-only / path-only paragraphs entirely. They are not prose and
  // would otherwise score as one-word "sentences" that depress the mean.
  if (URL_LINE_RE.test(trimmed)) return [];

  const tokens = trimmed.match(/[^\s]+|\s+/g) ?? [];
  const out = [];
  let buf = '';

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    buf += tok;

    if (/\s+/.test(tok)) continue;

    const endsSentence = /[.!?]+$/.test(tok);
    if (!endsSentence) continue;

    // Strip trailing punctuation marks
    const stripped = tok.replace(/[.!?]+$/, '').toLowerCase();

    // Extract word (alphanumeric + hyphens/dots), ignoring surrounding punctuation like parens
    const wordMatch = stripped.match(/([a-z0-9.]+(?:-[a-z0-9.]+)*)/);
    const word = wordMatch ? wordMatch[1] : '';

    if (ABBREVIATIONS.has(word)) continue;

    if (/^\d+([-.]\d+)?$/.test(word)) continue;

    out.push(buf.trim());
    buf = '';
  }

  if (buf.trim()) out.push(buf.trim());

  return out;
}

export function segmentParagraphs(text) {
  return text
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean);
}
