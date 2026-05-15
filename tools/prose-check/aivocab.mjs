// Vocabulary- and phrase-level AI-tell detection.
// Sourced from Wikipedia's "Signs of AI writing" via the blader/humanizer
// skill, plus the project-specific cliche blocklist in CLAUDE.md.
//
// Detection is deliberately conservative: each pattern is high-precision
// (low false-positive rate) so it can run as a CI signal without flooding
// legitimate prose. Lower-precision patterns (negative parallelisms, -ing
// tacking, false ranges) live in the SKILL.md drafting guidance only.

// Single-word AI vocabulary. Word-boundary anchored, case-insensitive.
// Conjugation handled inline where the verb form is the tell.
export const AI_VOCAB = [
  // High-signal AI-era vocabulary
  { name: 'delve', regex: /\bdelv(?:e|es|ing|ed)\b/i, category: 'vocab' },
  { name: 'testament', regex: /\btestament\b/i, category: 'vocab' },
  { name: 'enduring', regex: /\benduring\b/i, category: 'vocab' },
  { name: 'intricate', regex: /\bintricate\b/i, category: 'vocab' },
  { name: 'intricacies', regex: /\bintricacies\b/i, category: 'vocab' },
  { name: 'tapestry', regex: /\btapestry\b/i, category: 'vocab' },
  { name: 'pivotal', regex: /\bpivotal\b/i, category: 'vocab' },
  { name: 'vibrant', regex: /\bvibrant\b/i, category: 'vocab' },
  { name: 'underscore', regex: /\bunderscor(?:e|es|ing|ed)\b/i, category: 'vocab' },
  { name: 'showcase', regex: /\bshowcas(?:e|es|ing|ed)\b/i, category: 'vocab' },
  { name: 'garner', regex: /\bgarner(?:s|ing|ed)?\b/i, category: 'vocab' },
  { name: 'foster', regex: /\bfoster(?:s|ing|ed)?\b/i, category: 'vocab' },
  { name: 'groundbreaking', regex: /\bgroundbreaking\b/i, category: 'vocab' },
  { name: 'nestled', regex: /\bnestled\b/i, category: 'vocab' },
  { name: 'breathtaking', regex: /\bbreathtaking\b/i, category: 'vocab' },
  // Additional high-signal AI vocabulary (from the-humanizer v2.4 review)
  { name: 'transformative', regex: /\btransformative\b/i, category: 'vocab' },
  { name: 'game-changing', regex: /\bgame[-\s]?chang(?:ing|er)\b/i, category: 'vocab' },
  { name: 'streamline', regex: /\bstreamlin(?:e|es|ing|ed)\b/i, category: 'vocab' },
  { name: 'synergy', regex: /\bsynerg(?:y|ies)\b/i, category: 'vocab' },
  { name: 'holistic', regex: /\bholistic(?:ally)?\b/i, category: 'vocab' },
  { name: 'multifaceted', regex: /\bmulti-?faceted\b/i, category: 'vocab' },
  { name: 'thought-leader', regex: /\bthought[-\s]leader(?:s|ship)?\b/i, category: 'vocab' },
  { name: 'elevate', regex: /\belevat(?:e|es|ing|ed)\b/i, category: 'vocab' },
  { name: 'utilize', regex: /\butiliz(?:e|es|ing|ed|ation)\b/i, category: 'vocab' },
  { name: 'realm', regex: /\brealm\b/i, category: 'vocab' },
  // Project-specific blocklist (from CLAUDE.md)
  { name: 'leverage', regex: /\bleverag(?:e|es|ing|ed)\b/i, category: 'vocab' },
  { name: 'robust', regex: /\brobust\b/i, category: 'vocab' },
  { name: 'seamless', regex: /\bseamless(?:ly)?\b/i, category: 'vocab' },
  { name: 'best-in-class', regex: /\bbest-in-class\b/i, category: 'vocab' },
  { name: 'cutting-edge', regex: /\bcutting-edge\b/i, category: 'vocab' },
  { name: 'future-proof', regex: /\bfuture-proof\b/i, category: 'vocab' },
  { name: 'unlock', regex: /\bunlock(?:s|ing|ed)?\b/i, category: 'vocab' },
  { name: 'empower', regex: /\bempower(?:s|ing|ed)?\b/i, category: 'vocab' },
  { name: 'navigate-complexities', regex: /\bnavigate the complexities of\b/i, category: 'vocab' },
  { name: 'ever-changing-landscape', regex: /\bever-changing\s+(?:regulatory\s+)?landscape\b/i, category: 'vocab' },
];

// Copula-avoidance phrases: "serves as a", "stands as the" etc.
// Pattern: verb + "as" + article. High precision.
export const COPULA_AVOIDANCE = [
  { name: 'serves-as', regex: /\bserves?\s+as\s+(?:a|an|the)\b/i, category: 'copula' },
  { name: 'stands-as', regex: /\bstands?\s+as\s+(?:a|an|the)\b/i, category: 'copula' },
  { name: 'functions-as', regex: /\bfunctions?\s+as\s+(?:a|an|the)\b/i, category: 'copula' },
  // "marks a pivotal" / "marks the beginning" (verb form). Past-tense "marked"
  // is excluded because it's commonly used literally ("the order was marked").
  { name: 'marks-a', regex: /\bmarks?\s+(?:a|an|the)\s+\w+\s+(?:moment|shift|turning point|chapter|era)\b/i, category: 'copula' },
  // "represents a shift / a move / a step" (same family).
  { name: 'represents-a', regex: /\brepresents?\s+(?:a|an|the)\s+(?:shift|move|step|turning point|departure|paradigm)\b/i, category: 'copula' },
];

// Vague attributions. Directly opposes the project's "primary sources only" rule.
export const VAGUE_ATTRIBUTION = [
  { name: 'experts-believe', regex: /\bexperts (?:believe|argue|note|say|contend)\b/i, category: 'attribution' },
  { name: 'industry-observers', regex: /\bindustry (?:observers|experts|analysts)\b/i, category: 'attribution' },
  { name: 'observers-noted', regex: /\bobservers (?:have noted|note|noted)\b/i, category: 'attribution' },
  { name: 'critics-argue', regex: /\b(?:some |many )?critics (?:argue|contend|note|say)\b/i, category: 'attribution' },
  { name: 'sources-suggest', regex: /\bsources (?:suggest|indicate|say)\b/i, category: 'attribution' },
  { name: 'according-to-many', regex: /\baccording to (?:many|some|most)\b/i, category: 'attribution' },
];

// Knowledge-cutoff disclaimers. AI-chat artifacts that should never ship.
export const KNOWLEDGE_CUTOFF = [
  { name: 'last-training', regex: /\b(?:as of|up to)\s+my\s+last\s+(?:training|update|knowledge)\b/i, category: 'cutoff' },
  { name: 'specific-details-limited', regex: /\bspecific details (?:are limited|are scarce|are not extensively)\b/i, category: 'cutoff' },
  { name: 'based-on-available', regex: /\bbased on (?:the\s+)?available information\b/i, category: 'cutoff' },
  { name: 'readily-available-sources', regex: /\breadily available sources\b/i, category: 'cutoff' },
];

// Generic positive conclusions. Marketing-flavor ending fluff.
export const POSITIVE_CONCLUSIONS = [
  { name: 'future-bright', regex: /\bthe future (?:looks|is)\s+bright\b/i, category: 'positive' },
  { name: 'exciting-times', regex: /\bexciting times (?:lie ahead|are ahead|await)\b/i, category: 'positive' },
  { name: 'right-direction', regex: /\b(?:major |significant )?step in the right direction\b/i, category: 'positive' },
  { name: 'journey-toward', regex: /\bjourney (?:toward|towards) excellence\b/i, category: 'positive' },
];

// Persuasive authority tropes. "At its core" etc.
export const PERSUASIVE_TROPES = [
  { name: 'real-question', regex: /\bthe real question is\b/i, category: 'trope' },
  { name: 'at-its-core', regex: /\bat its core,/i, category: 'trope' },
  { name: 'what-really-matters', regex: /\bwhat really matters\b/i, category: 'trope' },
  { name: 'deeper-issue', regex: /\bthe deeper (?:issue|truth|question)\b/i, category: 'trope' },
  { name: 'heart-of-matter', regex: /\bthe heart of the matter\b/i, category: 'trope' },
  // Filler opener that front-loads candor before a generic claim. Distinct from
  // "It's important to" alone, which is load-bearing in legal disclaimers and
  // explicitly excluded from the hedge list.
  { name: 'important-to-note', regex: /\bit'?s important to note that\b/i, category: 'trope' },
  // "The truth is" as a sentence-initial filler opener. Front-loads candor.
  { name: 'the-truth-is', regex: /(?:^|\.\s+|\n)\s*the truth is[,]/i, category: 'trope' },
  // Fake-insider framing: signals access without earning it.
  { name: 'nobody-tells-you', regex: /\bhere'?s what nobody tells you\b/i, category: 'trope' },
  // Parallelism construction AI uses to simulate thoroughness.
  // Constrained to within a single sentence (no period in the gap).
  { name: 'not-only-but-also', regex: /\bnot only [^.\n]{1,60}\bbut also\b/i, category: 'trope' },
];

// Signposting / announcement filler. "Let's dive in" etc.
export const SIGNPOSTING = [
  { name: 'lets-dive', regex: /\blet'?s dive (?:in|into)\b/i, category: 'signpost' },
  { name: 'lets-explore', regex: /\blet'?s explore\b/i, category: 'signpost' },
  { name: 'lets-break-down', regex: /\blet'?s break (?:this|it) down\b/i, category: 'signpost' },
  { name: 'heres-what-you-need', regex: /\bhere'?s what you need to know\b/i, category: 'signpost' },
  { name: 'without-further-ado', regex: /\bwithout further ado\b/i, category: 'signpost' },
  // List-pivot tells: AI announces a list rather than just giving it.
  { name: 'in-summary', regex: /\bin summary,/i, category: 'signpost' },
  { name: 'heres-a-breakdown', regex: /\bhere(?:'s| is) a breakdown\b/i, category: 'signpost' },
  { name: 'below-is-list', regex: /\bbelow is (?:a|an|the)\s+(?:\w+\s+)?(?:breakdown|overview|summary|list|guide|table)\b/i, category: 'signpost' },
];

const ALL_PATTERNS = [
  ...AI_VOCAB,
  ...COPULA_AVOIDANCE,
  ...VAGUE_ATTRIBUTION,
  ...KNOWLEDGE_CUTOFF,
  ...POSITIVE_CONCLUSIONS,
  ...PERSUASIVE_TROPES,
  ...SIGNPOSTING,
];

/**
 * Scan text for vocab/phrase-level AI tells.
 *
 * @param {string} text
 * @returns {Array<{name: string, category: string, phrase: string, line: number}>}
 */
export function vocabHits(text) {
  const hits = [];
  const lines = text.split('\n');
  lines.forEach((line, lineIdx) => {
    for (const p of ALL_PATTERNS) {
      const m = line.match(p.regex);
      if (m) {
        hits.push({
          name: p.name,
          category: p.category,
          phrase: m[0],
          line: lineIdx + 1,
        });
      }
    }
  });
  return hits;
}

/**
 * Count curly (smart) quotes. ChatGPT defaults to U+2018-U+201D.
 *
 * @param {string} text
 * @returns {number}
 */
export function curlyQuoteCount(text) {
  const matches = text.match(/[‘’“”]/g);
  return matches ? matches.length : 0;
}
