import { wordCount } from './readability.mjs';

const PREPS = ['of', 'in', 'on', 'at', 'by', 'with', 'under', 'over', 'after',
  'before', 'during', 'through', 'across', 'beyond', 'within', 'without',
  'among', 'between', 'against', 'for', 'from', 'to', 'into', 'onto', 'upon'];

const ABSTRACT_FALSE_POSITIVES = new Set([
  'fence', 'defense', 'defence', 'offense', 'offence', 'science',
  'audience', 'silence', 'license', 'absence', 'sentence',
]);

export function longSentences(sentences, threshold = 35) {
  const out = [];
  sentences.forEach((s, i) => {
    const words = wordCount(s);
    if (words > threshold) out.push({ index: i, sentence: s, words });
  });
  return out;
}

export function prepChainSentences(sentences) {
  const out = [];
  sentences.forEach((s, i) => {
    const tokens = s.toLowerCase().split(/\s+/).map(t => t.replace(/[^a-z]/g, ''));
    const flat = tokens.filter(Boolean);
    for (let j = 0; j + 9 <= flat.length; j++) {
      const window = flat.slice(j, j + 9);
      const prepsInWindow = window.filter(t => PREPS.includes(t)).length;
      if (prepsInWindow >= 3) { out.push({ index: i, sentence: s }); break; }
    }
  });
  return out;
}

export function abstractNounRatio(text) {
  const words = text.toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z]/g, '')).filter(Boolean);
  const abstract = words.filter(w =>
    !ABSTRACT_FALSE_POSITIVES.has(w) && (
      /tion$/.test(w) || /ment$/.test(w) || /ity$/.test(w) || /ness$/.test(w) ||
      /ance$/.test(w) || /ence$/.test(w)
    )
  );
  const count = abstract.length;
  const ratio = words.length ? (count / words.length) * 100 : 0;
  return { count, ratio: Math.round(ratio * 10) / 10 };
}
