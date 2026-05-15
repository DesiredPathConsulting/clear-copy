// Report formatter for prose-check output.
// Takes (stats, scoreResult) instead of (stats, corpus).
// Corpus comparison block is optional: set INCLUDE_CORPUS=1 env var to append it.

import { LEGAL_THRESHOLDS } from './thresholds.mjs';

/**
 * Format a human-readable prose report.
 *
 * @param {object} stats - Output of analyze()
 * @param {object} scoreResult - Output of scoreText(): { score, deductions, verdict }
 * @param {object} [corpus] - Optional corpus data for sidebar (only shown when INCLUDE_CORPUS=1)
 * @param {object} [thresholds] - Threshold config (defaults to LEGAL_THRESHOLDS)
 * @returns {string}
 */
export function formatReport(stats, scoreResult, corpus, thresholds = LEGAL_THRESHOLDS) {
  const T = thresholds;
  const { score, deductions, verdict } = scoreResult;
  const totalPenalty = deductions.reduce((sum, d) => sum + d.points, 0);

  // Stdev detail line
  const stdevLine = (() => {
    if (stats.sentStdev < T.STDEV_LOW_FAIL) {
      return `- Sentence-length stdev: ${stats.sentStdev.toFixed(1)}  (target >= ${T.STDEV_LOW_WARN}; -10 pts)`;
    } else if (stats.sentStdev < T.STDEV_LOW_WARN) {
      return `- Sentence-length stdev: ${stats.sentStdev.toFixed(1)}  (target >= ${T.STDEV_LOW_WARN}; -5 pts)`;
    }
    return `- Sentence-length stdev: ${stats.sentStdev.toFixed(1)}  (within target)`;
  })();

  // Mean length detail line
  const meanLine = (() => {
    const range = `${T.MEAN_LOW}-${T.MEAN_HIGH_WARN}`;
    if (stats.sentMean > T.MEAN_HIGH_FAIL) {
      return `- Mean sentence length: ${stats.sentMean.toFixed(1)} words  (target ${range}; -8 pts)`;
    } else if (stats.sentMean > T.MEAN_HIGH_WARN) {
      return `- Mean sentence length: ${stats.sentMean.toFixed(1)} words  (target ${range}; -3 pts)`;
    } else if (stats.sentMean < T.MEAN_LOW) {
      return `- Mean sentence length: ${stats.sentMean.toFixed(1)} words  (target ${range}; -3 pts)`;
    }
    return `- Mean sentence length: ${stats.sentMean.toFixed(1)} words  (within target)`;
  })();

  // Abstract noun ratio detail line
  const abstractLine = (() => {
    if (stats.abstractRatio > T.ABSTRACT_HIGH_FAIL) {
      return `- Abstract-noun ratio: ${stats.abstractRatio.toFixed(1)} / 100 words  (target <= ${T.ABSTRACT_HIGH_FAIL}; -5 pts)`;
    } else if (stats.abstractRatio > T.ABSTRACT_HIGH_WARN) {
      return `- Abstract-noun ratio: ${stats.abstractRatio.toFixed(1)} / 100 words  (target <= ${T.ABSTRACT_HIGH_WARN}; -2 pts)`;
    }
    return `- Abstract-noun ratio: ${stats.abstractRatio.toFixed(1)} / 100 words  (within target)`;
  })();

  const statsBlock = [
    `Stats for this draft:`,
    `- Score: ${score} / 100  (${verdict})`,
    stdevLine,
    meanLine,
    `- Flesch reading ease: ${stats.flesch}`,
    abstractLine,
    `- Paragraph-length stdev: ${stats.paraStdev.toFixed(2)} sentences`,
  ].join('\n');

  // Mechanical flags section
  const mechanicalDeductions = deductions.filter(
    (d) => d.rule === 'long-sentences' || d.rule === 'prep-chains' || d.rule === 'repeated-shape' || d.rule === 'opener-variance'
  );
  const mechanicalPts = mechanicalDeductions.reduce((s, d) => s + d.points, 0);

  const mechanicalLines = [`\nMechanical flags (-${mechanicalPts} pts):`];
  if (mechanicalDeductions.length === 0) {
    mechanicalLines.push('- None.');
  } else {
    for (const d of mechanicalDeductions) {
      mechanicalLines.push(`- ${d.detail}`);
      if (d.examples) {
        for (const ex of d.examples) mechanicalLines.push(ex);
      }
    }
  }

  // Hedges section
  const hedgeDed = deductions.find((d) => d.rule === 'hedges');
  const hedgePts = hedgeDed ? hedgeDed.points : 0;
  const hedgeLines = [`\nHedges (-${hedgePts} pts):`];
  if (!hedgeDed) {
    hedgeLines.push('- None.');
  } else {
    hedgeLines.push(`- ${hedgeDed.detail}`);
    if (hedgeDed.examples) {
      for (const ex of hedgeDed.examples) hedgeLines.push(ex);
    }
  }

  // Vocab / phrase-level AI tells section
  const vocabDed = deductions.find((d) => d.rule === 'vocab');
  const curlyDed = deductions.find((d) => d.rule === 'curly-quotes');
  const vocabPts = (vocabDed ? vocabDed.points : 0) + (curlyDed ? curlyDed.points : 0);
  const vocabLines = [`\nVocab and phrasing (-${vocabPts} pts):`];
  if (!vocabDed && !curlyDed) {
    vocabLines.push('- None.');
  } else {
    if (vocabDed) {
      vocabLines.push(`- ${vocabDed.detail}`);
      if (vocabDed.examples) {
        for (const ex of vocabDed.examples) vocabLines.push(ex);
      }
    }
    if (curlyDed) {
      vocabLines.push(`- ${curlyDed.detail}`);
    }
  }

  const totalsLine = `\nTotal deductions: ${totalPenalty}. Score: ${score} (${verdict}).`;

  const parts = [statsBlock, mechanicalLines.join('\n'), hedgeLines.join('\n'), vocabLines.join('\n'), totalsLine];

  // Optional corpus sidebar
  if (process.env.INCLUDE_CORPUS && corpus) {
    parts.push(_corpusSidebar(stats, corpus));
  }

  return parts.join('\n');
}

function _corpusSidebar(stats, corpus) {
  const h = corpus.human, a = corpus.ai;
  const row = (label, value, human, ai, unit = '') =>
    `- ${label}: ${value}${unit} (human range: ${human.min}-${human.max}, median ${human.median}; AI: ${ai.min}-${ai.max})`;

  return [
    '\n--- Corpus comparison (informational) ---',
    row('Sentence-length stdev', stats.sentStdev, h.sentStdev, a.sentStdev),
    row('Mean sentence length', stats.sentMean, h.sentMean, a.sentMean, ' words'),
    row('Paragraph-length stdev', stats.paraStdev, h.paraStdev, a.paraStdev, ' sentences'),
    row('Flesch reading ease', stats.flesch, h.flesch, a.flesch),
    row('Abstract-noun ratio', stats.abstractRatio, h.abstractRatio, a.abstractRatio, ' per 100 words'),
  ].join('\n');
}
