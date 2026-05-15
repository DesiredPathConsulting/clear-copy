#!/usr/bin/env node
// prose-check.mjs
//
// Reads markdown files from argv, runs the prose-check engine, prints a
// stats block per file, exits with the max exit code across all files.
// Files with `prose_check: skip` frontmatter are skipped with a notice.
// Files with fewer than 5 sentences are skipped silently.
//
// Usage:
//   node scripts/prose-check.mjs path/to/file.md path/to/another.md
//   WARN_ONLY=1 node scripts/prose-check.mjs ...   (caps exit code at 1)
//   INCLUDE_CORPUS=1 node scripts/prose-check.mjs ...  (appends corpus sidebar)
//
// Output modes (mutually exclusive):
//   --triage   one-line summary per file, sorted worst-first; suppress full reports
//   --diff     per-file offending spans only (long sentences, prep chains, vocab)
//
// Register selection:
//   --register=legal      bar-journal / disclaimer thresholds (default)
//   --register=marketing  landing-page / consultant-prose thresholds
//
// Input modes:
//   default    Markdown source. Strips YAML frontmatter and markdown formatting.
//              Honors `prose_check: skip` in frontmatter.
//   --html     Built HTML pages (e.g., dist/**/*.html). Extracts <main> content,
//              strips boilerplate (nav, footer, scripts, styles, forms, svg).
//              Use for marketing pages authored as .astro/.tsx; run after build.

import { runFile, runHtmlFile } from './prose-check/cli-helpers.mjs';

function parseArgs(argv) {
  const flags = { triage: false, diff: false, html: false, register: 'legal' };
  const files = [];
  for (const a of argv) {
    if (a === '--triage') flags.triage = true;
    else if (a === '--diff') flags.diff = true;
    else if (a === '--html') flags.html = true;
    else if (a.startsWith('--register=')) flags.register = a.slice('--register='.length);
    else files.push(a);
  }
  return { flags, files };
}

async function main() {
  const { flags, files } = parseArgs(process.argv.slice(2));
  if (!files.length) {
    console.error('usage: prose-check.mjs [--triage|--diff] [--html] [--register=legal|marketing] FILE [FILE...]');
    process.exit(64);
  }
  if (flags.triage && flags.diff) {
    console.error('error: --triage and --diff are mutually exclusive');
    process.exit(64);
  }
  if (flags.register !== 'legal' && flags.register !== 'marketing') {
    console.error(`error: unknown register "${flags.register}". Use legal or marketing.`);
    process.exit(64);
  }

  const runner = flags.html ? runHtmlFile : runFile;
  let maxCode = 0;
  const results = [];
  for (const file of files) {
    const r = await runner(file, flags.register);
    results.push({ file, r });
    if (!r.skipped && r.code > maxCode) maxCode = r.code;
  }

  if (flags.triage) {
    printTriage(results);
  } else if (flags.diff) {
    printDiff(results);
  } else {
    printDefault(results);
  }

  if (process.env.WARN_ONLY && maxCode > 1) maxCode = 1;
  process.exit(maxCode);
}

function printDefault(results) {
  for (const { file, r } of results) {
    if (r.skipped) {
      if (r.reason === 'frontmatter:skip') {
        console.log(`SKIP ${file} (frontmatter prose_check: skip)`);
      } else if (r.reason === 'html-skip-list') {
        console.log(`SKIP ${file} (legal/utility page)`);
      }
      continue;
    }
    const verdictTag = r.code === 0 ? 'PASS' : r.code === 1 ? 'WARN' : 'FAIL';
    console.log(`\n=== ${verdictTag} [score: ${r.score}] ${file} ===`);
    console.log(r.report);
  }
}

function printTriage(results) {
  const ranked = results
    .filter((x) => !x.r.skipped)
    .sort((a, b) => a.r.score - b.r.score);  // worst first

  const passCount = ranked.filter((x) => x.r.code === 0).length;
  const warnCount = ranked.filter((x) => x.r.code === 1).length;
  const failCount = ranked.filter((x) => x.r.code === 2).length;
  const skipCount = results.filter((x) => x.r.skipped).length;

  console.log(`=== Triage (worst-first) ===`);
  console.log(`${ranked.length} scored / ${skipCount} skipped (FAIL ${failCount}, WARN ${warnCount}, PASS ${passCount})\n`);

  for (const { file, r } of ranked) {
    if (r.code === 0) continue;  // omit PASS in triage to focus attention
    const verdictTag = r.code === 1 ? 'WARN' : 'FAIL';
    // Top 3 deductions by points
    const top = (r.deductions || [])
      .slice()
      .sort((a, b) => b.points - a.points)
      .slice(0, 3)
      .map((d) => `${d.rule} (-${d.points})`)
      .join(', ');
    console.log(`${String(r.score).padStart(3)} ${verdictTag.padEnd(4)} ${file}`);
    if (top) console.log(`     ${top}`);
  }

  if (passCount > 0) {
    console.log(`\n(${passCount} PASS files omitted)`);
  }
}

function printDiff(results) {
  for (const { file, r } of results) {
    if (r.skipped) continue;
    const longs = (r.deductions || []).find((d) => d.rule === 'long-sentences');
    const preps = (r.deductions || []).find((d) => d.rule === 'prep-chains');
    const vocab = (r.deductions || []).find((d) => d.rule === 'vocab');
    const hedges = (r.deductions || []).find((d) => d.rule === 'hedges');
    const repeated = (r.deductions || []).find((d) => d.rule === 'repeated-shape');

    const hasContent = longs || preps || vocab || hedges || repeated;
    if (!hasContent) continue;

    const verdictTag = r.code === 0 ? 'PASS' : r.code === 1 ? 'WARN' : 'FAIL';
    console.log(`\n=== diff: ${verdictTag} [${r.score}] ${file} ===`);

    if (longs) {
      console.log(`[long-sentences -${longs.points}]`);
      // Examples already include the sentence text from decision.mjs
      for (const ex of longs.examples || []) console.log(ex);
    }
    if (preps) {
      console.log(`[prep-chains -${preps.points}]`);
      for (const ex of preps.examples || []) console.log(ex);
    }
    if (repeated) {
      console.log(`[repeated-shape -${repeated.points}]`);
      for (const ex of repeated.examples || []) console.log(ex);
    }
    if (vocab) {
      console.log(`[vocab -${vocab.points}]`);
      for (const ex of vocab.examples || []) console.log(ex);
    }
    if (hedges) {
      console.log(`[hedges -${hedges.points}]`);
      for (const ex of hedges.examples || []) console.log(ex);
    }
  }
}

main().catch(err => {
  console.error(err);
  process.exit(70);
});
