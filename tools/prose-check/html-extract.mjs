// Extract visible prose from a built HTML page so the prose-check engine
// can score what users actually see. Operates on rendered HTML in dist/,
// not on source .astro/.tsx files. Source-side regex extraction is a
// heuristic that misses prose passed via component props or slots.
//
// Strategy:
// 1. Take <main> body if present, else <article>, else <body>.
// 2. Strip <script>, <style>, <nav>, <footer>, <header>, and any
//    [data-prose-check-ignore] regions.
// 3. Replace block-level closing tags with paragraph breaks so
//    segmentParagraphs() sees real paragraph boundaries.
// 4. Strip remaining tags; decode HTML entities; collapse whitespace.

const MAIN_RE = /<main\b[^>]*>([\s\S]*?)<\/main>/i;
const ARTICLE_RE = /<article\b[^>]*>([\s\S]*?)<\/article>/i;
const BODY_RE = /<body\b[^>]*>([\s\S]*?)<\/body>/i;

const STRIP_BLOCKS = [
  /<script\b[^>]*\/>/gi,
  /<style\b[^>]*\/>/gi,
  /<script\b[^>]*>[\s\S]*?<\/script>/gi,
  /<style\b[^>]*>[\s\S]*?<\/style>/gi,
  /<nav\b[^>]*>[\s\S]*?<\/nav>/gi,
  /<footer\b[^>]*>[\s\S]*?<\/footer>/gi,
  /<header\b[^>]*>[\s\S]*?<\/header>/gi,
  /<aside\b[^>]*>[\s\S]*?<\/aside>/gi,
  /<form\b[^>]*>[\s\S]*?<\/form>/gi,
  /<svg\b[^>]*>[\s\S]*?<\/svg>/gi,
  /<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi,
  // Honor an opt-out attribute so authors can mark UI/decorative blocks
  // for exclusion. Mirrors Pagefind's data-pagefind-ignore convention.
  /<([a-z][a-z0-9]*)[^>]*\bdata-prose-check-ignore\b[^>]*>[\s\S]*?<\/\1>/gi,
];

// Closing tags that signal a paragraph or block break. Replacing them with
// double newlines lets segmentParagraphs() see real boundaries.
const PARA_BREAK_TAGS = /<\/(?:p|h[1-6]|li|blockquote|tr|dt|dd|figcaption|details|summary|section|article|div)>/gi;
const BR_TAG = /<br\s*\/?\s*>/gi;

const ENTITIES = [
  ['&nbsp;', ' '],
  ['&amp;', '&'],
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&#39;', "'"],
  ['&apos;', "'"],
  ['&mdash;', '—'],
  ['&ndash;', '–'],
  ['&hellip;', '…'],
  ['&rsquo;', '’'],
  ['&lsquo;', '‘'],
  ['&rdquo;', '”'],
  ['&ldquo;', '“'],
];

/**
 * Extract visible prose from a rendered HTML page.
 *
 * @param {string} html - Full HTML document or fragment.
 * @returns {string} Plain text with paragraph breaks preserved as \n\n.
 */
export function extractFromHtml(html) {
  // Pick the most specific container available.
  let body = html;
  const main = MAIN_RE.exec(html);
  if (main) {
    body = main[1];
  } else {
    const article = ARTICLE_RE.exec(html);
    if (article) {
      body = article[1];
    } else {
      const bodyMatch = BODY_RE.exec(html);
      if (bodyMatch) body = bodyMatch[1];
    }
  }

  // Strip boilerplate blocks (nav, footer, etc.) inside the chosen container.
  // Order matters: self-closing forms first to avoid eating later content.
  let text = body;
  for (const re of STRIP_BLOCKS) {
    text = text.replace(re, '');
  }

  // Drop HTML comments.
  text = text.replace(/<!--[\s\S]*?-->/g, '');

  // Convert <br> to a single newline, paragraph-ish closers to a blank line.
  text = text.replace(BR_TAG, '\n');
  text = text.replace(PARA_BREAK_TAGS, '\n\n');

  // Strip remaining tags (keep their inner text).
  text = text.replace(/<[^>]+>/g, '');

  // Decode entities (limited set; modern HTML rarely needs more).
  for (const [pat, sub] of ENTITIES) {
    text = text.split(pat).join(sub);
  }

  // Collapse runs of whitespace within a line, then runs of blank lines.
  text = text.replace(/[ \t]+/g, ' ');
  text = text.replace(/ *\n */g, '\n');
  text = text.replace(/\n{3,}/g, '\n\n');

  return text.trim();
}
