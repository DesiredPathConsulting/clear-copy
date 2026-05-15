// Hedge phrase detection for legal/compliance writing.
// Hedges weaken or soften claims and are discouraged in technical documentation.
// Note: "It is important to" is explicitly excluded as it is required for legal disclaimers.

const HEDGES = [
  { name: "landscape", regex: /\bin today's\s+\w+\s+landscape\b/i },
  { name: "when-it-comes-to", regex: /\bwhen it comes to\b/i },
  { name: "worth-noting", regex: /\b(it's|it is)\s+worth\s+noting\b/i },
  { name: "whether-x-or-y", regex: /\bwhether you'?re\s+\w+\s+or\s+\w+/i },
  { name: "end-of-day", regex: /\bat the end of the day\b/i },
];

const OPENER_HEDGES = [
  { name: "moreover", regex: /^moreover\b/i },
  { name: "furthermore", regex: /^furthermore\b/i },
  { name: "additionally", regex: /^additionally\b/i },
];

export function hedgeHits(text) {
  const hits = [];
  const lines = text.split('\n');
  lines.forEach((line, lineIdx) => {
    // Check standard hedges anywhere in the line
    for (const h of HEDGES) {
      const m = line.match(h.regex);
      if (m) hits.push({ name: h.name, phrase: m[0], line: lineIdx + 1 });
    }

    // Check opener hedges at the start of sentences within the line
    // Split line by sentence boundaries (. ! ? followed by space or end)
    const sentences = line.split(/(?<=[.!?])\s+/);
    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      for (const h of OPENER_HEDGES) {
        const m = trimmed.match(h.regex);
        if (m) hits.push({ name: h.name, phrase: m[0], line: lineIdx + 1 });
      }
    }
  });
  return hits;
}
