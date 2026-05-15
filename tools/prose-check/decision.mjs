// Rule-based weighted scoring for prose-check verdict.
// Replaces the corpus-comparison-based gate (removed 2026-05-03).
// Corpus is still available via corpus.mjs as an informational sidebar.
//
// Threshold values are loaded from thresholds.mjs and selected per-register.
// Default register is "legal" for backwards compatibility with existing
// callers (legal-ai-governance project).

import { LEGAL_THRESHOLDS } from './thresholds.mjs';

/**
 * Score a stats object against absolute prose-quality thresholds.
 *
 * @param {object} stats - Output of analyze(text) from index.mjs
 * @param {number} [bodyWordCount] - Word count of the body (for Flesch gate)
 * @param {object} [thresholds] - Threshold config (defaults to LEGAL_THRESHOLDS)
 * @returns {{ score: number, deductions: Array<{rule: string, points: number, detail: string}>, verdict: string }}
 */
export function scoreText(stats, bodyWordCount = 0, thresholds = LEGAL_THRESHOLDS) {
  const T = thresholds;
  const STDEV_LOW_FAIL = T.STDEV_LOW_FAIL;
  const STDEV_LOW_WARN = T.STDEV_LOW_WARN;
  const MEAN_HIGH_FAIL = T.MEAN_HIGH_FAIL;
  const MEAN_HIGH_WARN = T.MEAN_HIGH_WARN;
  const MEAN_LOW = T.MEAN_LOW;
  const FLESCH_LOW = T.FLESCH_LOW;
  const FLESCH_EXTREME = T.FLESCH_EXTREME;
  const BODY_FLESCH_MIN = T.BODY_FLESCH_MIN;
  const ABSTRACT_HIGH_EXTREME = T.ABSTRACT_HIGH_EXTREME;
  const ABSTRACT_HIGH_FAIL = T.ABSTRACT_HIGH_FAIL;
  const ABSTRACT_HIGH_WARN = T.ABSTRACT_HIGH_WARN;
  const PEN_LONG_SENTENCE = T.PEN_LONG_SENTENCE;
  const PEN_PREP_CHAIN = T.PEN_PREP_CHAIN;
  const PEN_HEDGE = T.PEN_HEDGE;
  const PEN_REPEATED_SHAPE = T.PEN_REPEATED_SHAPE;
  const PEN_OPENER_VARIANCE = T.PEN_OPENER_VARIANCE;
  const PEN_VOCAB = T.PEN_VOCAB;
  const VOCAB_CAP = T.VOCAB_CAP;
  const PEN_CURLY = T.PEN_CURLY;
  const CURLY_CAP = T.CURLY_CAP;
  const PASS_MIN = T.PASS_MIN;
  const WARN_MIN = T.WARN_MIN;

  const deductions = [];

  // Sentence-length stdev
  if (stats.sentStdev < STDEV_LOW_FAIL) {
    deductions.push({
      rule: 'sentStdev-low',
      points: 10,
      detail: `Sentence-length stdev ${stats.sentStdev.toFixed(1)} (target >= ${STDEV_LOW_WARN}; very uniform)`,
    });
  } else if (stats.sentStdev < STDEV_LOW_WARN) {
    deductions.push({
      rule: 'sentStdev-low',
      points: 5,
      detail: `Sentence-length stdev ${stats.sentStdev.toFixed(1)} (target >= ${STDEV_LOW_WARN}; somewhat uniform)`,
    });
  }

  // Mean sentence length -- too long
  if (stats.sentMean > MEAN_HIGH_FAIL) {
    deductions.push({
      rule: 'sentMean-high',
      points: 8,
      detail: `Mean sentence length ${stats.sentMean.toFixed(1)} words (target ${MEAN_LOW}-${MEAN_HIGH_WARN}; too long)`,
    });
  } else if (stats.sentMean > MEAN_HIGH_WARN) {
    deductions.push({
      rule: 'sentMean-high',
      points: 3,
      detail: `Mean sentence length ${stats.sentMean.toFixed(1)} words (target ${MEAN_LOW}-${MEAN_HIGH_WARN}; borderline)`,
    });
  }

  // Mean sentence length -- too short
  if (stats.sentMean < MEAN_LOW) {
    deductions.push({
      rule: 'sentMean-low',
      points: 3,
      detail: `Mean sentence length ${stats.sentMean.toFixed(1)} words (target ${MEAN_LOW}-${MEAN_HIGH_WARN}; very short)`,
    });
  }

  // Per long sentence
  if (stats.longSentences.length > 0) {
    const pts = stats.longSentences.length * PEN_LONG_SENTENCE;
    const examples = stats.longSentences.map((s) => {
      const text = (s.sentence || '').trim();
      const label = `sentence ${s.index + 1}`;
      const truncated = text.length > 80 ? text.slice(0, 77) + '...' : text;
      return `  - ${label}: "${truncated}"`;
    });
    deductions.push({
      rule: 'long-sentences',
      points: pts,
      detail: `${stats.longSentences.length} long sentence${stats.longSentences.length > 1 ? 's' : ''} (>35 words):`,
      examples,
    });
  }

  // Per prep chain
  if (stats.prepChains.length > 0) {
    const pts = stats.prepChains.length * PEN_PREP_CHAIN;
    const examples = stats.prepChains.map((s) => {
      const text = (s.sentence || '').trim();
      const truncated = text.length > 80 ? text.slice(0, 77) + '...' : text;
      return `  - "${truncated}"`;
    });
    deductions.push({
      rule: 'prep-chains',
      points: pts,
      detail: `${stats.prepChains.length} prepositional chain${stats.prepChains.length > 1 ? 's' : ''}`,
      examples,
    });
  }

  // Per hedge hit
  if (stats.hedgeHits.length > 0) {
    const pts = stats.hedgeHits.length * PEN_HEDGE;
    const examples = stats.hedgeHits.map((h) => `  - line ${h.line}: "${h.phrase}"`);
    deductions.push({
      rule: 'hedges',
      points: pts,
      detail: `${stats.hedgeHits.length} hedge phrase${stats.hedgeHits.length > 1 ? 's' : ''}`,
      examples,
    });
  }

  // Per repeated-shape run -- scaled by run length, capped, skipping OTHER bucket.
  // OTHER = classifier couldn't categorize the opener (structural/list prose). Penalizing
  // OTHER runs produces false positives on legal reference content and numbered lists.
  const penalizableRuns = (stats.repeatedShapeRuns || []).filter((r) => r.bucket !== 'OTHER');
  if (penalizableRuns.length > 0) {
    // Each sentence in a run costs PEN_REPEATED_SHAPE pts; cap per run at 5 sentences
    const pts = penalizableRuns.reduce((sum, r) => sum + Math.min(r.length, 5) * PEN_REPEATED_SHAPE, 0);
    const examples = penalizableRuns.map((r) => {
      const start = r.startIndex + 1;
      const end = r.startIndex + r.length;
      return `  - ${r.bucket}, sentences ${start}-${end} (${r.length} in a row)`;
    });
    deductions.push({
      rule: 'repeated-shape',
      points: pts,
      detail: `${penalizableRuns.length} repeated-shape run${penalizableRuns.length > 1 ? 's' : ''} (non-OTHER)`,
      examples,
    });
  }

  // Opener variance
  if (stats.openerVariance && stats.openerVariance.flagged) {
    deductions.push({
      rule: 'opener-variance',
      points: PEN_OPENER_VARIANCE,
      detail: `Opener variance: ${stats.openerVariance.count} of first 5 sentences are ${stats.openerVariance.bucket}`,
    });
  }

  // Abstract-noun ratio -- tiered; extreme values get a larger penalty
  if (stats.abstractRatio > ABSTRACT_HIGH_EXTREME) {
    deductions.push({
      rule: 'abstract-ratio',
      points: 15,
      detail: `Abstract-noun ratio ${stats.abstractRatio.toFixed(1)} / 100 words (target <= ${ABSTRACT_HIGH_FAIL}; pathologically high)`,
    });
  } else if (stats.abstractRatio > ABSTRACT_HIGH_FAIL) {
    deductions.push({
      rule: 'abstract-ratio',
      points: 5,
      detail: `Abstract-noun ratio ${stats.abstractRatio.toFixed(1)} / 100 words (target <= ${ABSTRACT_HIGH_FAIL})`,
    });
  } else if (stats.abstractRatio > ABSTRACT_HIGH_WARN) {
    deductions.push({
      rule: 'abstract-ratio',
      points: 2,
      detail: `Abstract-noun ratio ${stats.abstractRatio.toFixed(1)} / 100 words (target <= ${ABSTRACT_HIGH_WARN})`,
    });
  }

  // Flesch -- standard penalty for long bodies; extreme penalty regardless of length
  const wordCount = bodyWordCount || _estimateWordCount(stats);
  if (stats.flesch < FLESCH_EXTREME) {
    // Pathological readability (Flesch < -10): penalize regardless of body length
    deductions.push({
      rule: 'flesch-extreme',
      points: 8,
      detail: `Flesch reading ease ${stats.flesch} (pathologically low; target >= ${FLESCH_LOW})`,
    });
  } else if (wordCount > BODY_FLESCH_MIN && stats.flesch < FLESCH_LOW) {
    deductions.push({
      rule: 'flesch-low',
      points: 3,
      detail: `Flesch reading ease ${stats.flesch} (target >= ${FLESCH_LOW} for body prose)`,
    });
  }

  // Vocab/phrase-level AI tells (capped to keep this advisory, not dominant)
  if (stats.vocabHits && stats.vocabHits.length > 0) {
    const rawPts = stats.vocabHits.length * PEN_VOCAB;
    const pts = Math.min(rawPts, VOCAB_CAP);
    // Group examples by category for readability
    const byCategory = {};
    for (const h of stats.vocabHits) {
      if (!byCategory[h.category]) byCategory[h.category] = [];
      byCategory[h.category].push(`line ${h.line}: "${h.phrase}"`);
    }
    const examples = [];
    for (const [cat, items] of Object.entries(byCategory)) {
      examples.push(`  - ${cat} (${items.length}): ${items.slice(0, 3).join(', ')}${items.length > 3 ? `, +${items.length - 3} more` : ''}`);
    }
    deductions.push({
      rule: 'vocab',
      points: pts,
      detail: `${stats.vocabHits.length} vocab/phrase AI tell${stats.vocabHits.length > 1 ? 's' : ''}${rawPts > VOCAB_CAP ? ` (capped at -${VOCAB_CAP})` : ''}:`,
      examples,
    });
  }

  // Curly quotes (capped)
  if (stats.curlyQuotes && stats.curlyQuotes > 0) {
    const rawPts = stats.curlyQuotes * PEN_CURLY;
    const pts = Math.min(rawPts, CURLY_CAP);
    deductions.push({
      rule: 'curly-quotes',
      points: pts,
      detail: `${stats.curlyQuotes} curly quote${stats.curlyQuotes > 1 ? 's' : ''}${rawPts > CURLY_CAP ? ` (capped at -${CURLY_CAP})` : ''} (use straight quotes)`,
    });
  }

  // Paragraph-length stdev (only when there are enough paragraphs)
  if (stats.paragraphCount >= 3 && stats.paraStdev < 0.5) {
    deductions.push({
      rule: 'paraStdev-low',
      points: 3,
      detail: `Paragraph-length stdev ${stats.paraStdev.toFixed(2)} sentences (target >= 0.5; all paragraphs same length)`,
    });
  }

  const totalPenalty = deductions.reduce((sum, d) => sum + d.points, 0);
  const score = Math.max(0, Math.min(100, 100 - totalPenalty));

  let verdict;
  if (score >= PASS_MIN) {
    verdict = 'PASS';
  } else if (score >= WARN_MIN) {
    verdict = 'WARN';
  } else {
    verdict = 'FAIL';
  }

  return { score, deductions, verdict };
}

/**
 * Map verdict tier to process exit code.
 *
 * @param {string} verdict - 'PASS' | 'WARN' | 'FAIL'
 * @returns {number} 0, 1, or 2
 */
export function exitCode(verdict) {
  if (verdict === 'PASS') return 0;
  if (verdict === 'WARN') return 1;
  return 2;
}

// Rough word-count estimate from sentMean * sentenceCount when no explicit
// count is passed in. Used only for the Flesch-gate heuristic.
function _estimateWordCount(stats) {
  return Math.round((stats.sentMean || 0) * (stats.sentenceCount || 0));
}
