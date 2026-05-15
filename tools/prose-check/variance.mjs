// Sentence and paragraph length variance statistics.
import { wordCount } from './readability.mjs';
import { segmentSentences } from './segment.mjs';

function stats(values) {
  if (!values.length) return { mean: 0, stdev: 0, min: 0, max: 0, n: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.length > 1
    ? values.reduce((a, b) => a + (b - mean) ** 2, 0) / (values.length - 1)
    : 0;
  return {
    mean: round2(mean),
    stdev: round2(Math.sqrt(variance)),
    min: Math.min(...values),
    max: Math.max(...values),
    n: values.length,
  };
}

function round2(n) { return Math.round(n * 100) / 100; }

export function sentenceLengthStats(sentences) {
  const lengths = sentences.map(s => wordCount(s));
  return stats(lengths);
}

export function paragraphLengthStats(paragraphs) {
  const lengths = paragraphs.map(p => segmentSentences(p).length);
  return stats(lengths);
}
