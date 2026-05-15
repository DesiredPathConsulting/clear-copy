const PRONOUNS = new Set(['i', 'we', 'you', 'he', 'she', 'it', 'they']);
const DETS = new Set(['the', 'a', 'an', 'this', 'that', 'these', 'those', 'his', 'her', 'their', 'its', 'our', 'my', 'your']);
const PREPS = new Set([
  'in', 'on', 'at', 'by', 'with', 'under', 'over', 'after', 'before',
  'during', 'through', 'across', 'beyond', 'within', 'without', 'among',
  'between', 'against', 'for', 'from', 'to', 'into', 'onto', 'upon',
]);
const WHEN_IF = new Set(['when', 'if', 'whenever', 'unless', 'although', 'though', 'while', 'because', 'since']);

export function classifyOpener(sentence) {
  const tokens = sentence.trim().split(/\s+/);
  if (!tokens.length) return 'OTHER';
  const w0 = tokens[0].toLowerCase().replace(/[^a-z']/g, '');
  if (WHEN_IF.has(w0)) return 'WHEN/IF+CLAUSE';
  if (PREPS.has(w0)) return 'PREPOSITIONAL';
  if (PRONOUNS.has(w0)) return 'PRONOUN+VERB';
  if (DETS.has(w0)) return 'DET+NOUN';
  if (/[a-z]+ing$/.test(w0)) return 'PARTICIPLE';
  return 'OTHER';
}

export function openerVarianceFlag(sentences) {
  const first5 = sentences.slice(0, 5);
  const counts = {};
  for (const s of first5) {
    const b = classifyOpener(s);
    counts[b] = (counts[b] ?? 0) + 1;
  }
  let bucket = null;
  let count = 0;
  for (const [b, c] of Object.entries(counts)) {
    if (c > count) { bucket = b; count = c; }
  }
  return { flagged: count >= 3, bucket, count };
}

export function repeatedShapeRuns(sentences) {
  const buckets = sentences.map(classifyOpener);
  const runs = [];
  let runStart = 0;
  for (let i = 1; i <= buckets.length; i++) {
    if (i === buckets.length || buckets[i] !== buckets[runStart]) {
      const length = i - runStart;
      if (length >= 3) {
        runs.push({ bucket: buckets[runStart], length, startIndex: runStart });
      }
      runStart = i;
    }
  }
  return runs;
}
