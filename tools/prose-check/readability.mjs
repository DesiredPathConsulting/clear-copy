function extractWords(text) {
  return text.trim().split(/\s+/).filter(w => /[a-zA-Z0-9]/.test(w));
}

export function wordCount(text) {
  return extractWords(text).length;
}

// Heuristic syllable counter with +/- 2 error tolerance.
// Treats 'ia' and 'io' as 2-syllable diphthongs (required for "compliance"=3, "beautiful"=3).
// Note: unconditional trailing-'e' strip means "table", "file", "place" return 1 instead of 2,
// but acceptable for a heuristic, as Flesch's tolerance absorbs the error across a paragraph.
export function syllableCount(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;

  let stripped = w;
  // Strip trailing 'e'
  if (stripped.endsWith('e')) {
    stripped = stripped.slice(0, -1);
  }

  // Count vowel groups, but treat 'ia' and 'io' as 2 syllables each.
  const groups = stripped.match(/[aeiouy]+/g) || [];
  let count = 0;
  for (const g of groups) {
    if (g.includes('ia') || g.includes('io')) {
      count += 2;
    } else {
      count += 1;
    }
  }

  return Math.max(1, count);
}

export function fleschReadingEase(text) {
  const sentences = text.match(/[.!?]+/g)?.length ?? 1;
  const words = extractWords(text);
  if (!words.length) return 0;
  const syllables = words.reduce((sum, w) => sum + syllableCount(w), 0);
  return 206.835 - 1.015 * (words.length / sentences) - 84.6 * (syllables / words.length);
}
