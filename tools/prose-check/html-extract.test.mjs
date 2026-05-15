import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractFromHtml } from './html-extract.mjs';

test('extractFromHtml: takes <main> body when present', () => {
  const html = `
    <html><body>
      <nav>nav links</nav>
      <main>
        <h1>Main heading</h1>
        <p>Body prose here.</p>
      </main>
      <footer>footer text</footer>
    </body></html>
  `;
  const out = extractFromHtml(html);
  assert.match(out, /Main heading/);
  assert.match(out, /Body prose here/);
  assert.doesNotMatch(out, /nav links/);
  assert.doesNotMatch(out, /footer text/);
});

test('extractFromHtml: falls back to <article> when no <main>', () => {
  const html = `
    <html><body>
      <nav>nav</nav>
      <article>
        <h2>Article heading</h2>
        <p>Article prose.</p>
      </article>
    </body></html>
  `;
  const out = extractFromHtml(html);
  assert.match(out, /Article heading/);
  assert.match(out, /Article prose/);
  assert.doesNotMatch(out, /^nav$/m);
});

test('extractFromHtml: falls back to <body> when no main/article', () => {
  const html = `<html><body><p>Just body.</p></body></html>`;
  const out = extractFromHtml(html);
  assert.match(out, /Just body/);
});

test('extractFromHtml: strips <script> and <style>', () => {
  const html = `
    <main>
      <script>alert("x")</script>
      <style>.foo { color: red; }</style>
      <p>Real prose.</p>
    </main>
  `;
  const out = extractFromHtml(html);
  assert.match(out, /Real prose/);
  assert.doesNotMatch(out, /alert/);
  assert.doesNotMatch(out, /color: red/);
});

test('extractFromHtml: handles self-closing script tags', () => {
  // The bug from the source-side extractor: a self-closing <script /> followed
  // by an unrelated <script>...</script> later would eat everything in between.
  const html = `
    <main>
      <script src="https://example.com/x.js" type="application/ld+json" />
      <p>First paragraph.</p>
      <p>Second paragraph.</p>
      <script>console.log(1)</script>
      <p>Third paragraph.</p>
    </main>
  `;
  const out = extractFromHtml(html);
  assert.match(out, /First paragraph/);
  assert.match(out, /Second paragraph/);
  assert.match(out, /Third paragraph/);
});

test('extractFromHtml: respects data-prose-check-ignore', () => {
  const html = `
    <main>
      <p>Keep this.</p>
      <section data-prose-check-ignore>Ignore this entire section.</section>
      <p>Keep this too.</p>
    </main>
  `;
  const out = extractFromHtml(html);
  assert.match(out, /Keep this\./);
  assert.match(out, /Keep this too/);
  assert.doesNotMatch(out, /Ignore this/);
});

test('extractFromHtml: preserves paragraph boundaries with double newlines', () => {
  const html = `
    <main>
      <p>First paragraph one.</p>
      <p>Second paragraph two.</p>
    </main>
  `;
  const out = extractFromHtml(html);
  // Two paragraphs separated by at least one blank line
  assert.match(out, /First paragraph one\.\n+Second paragraph two\./);
});

test('extractFromHtml: <br> becomes single newline', () => {
  const html = `<main><p>Line one.<br>Line two.</p></main>`;
  const out = extractFromHtml(html);
  assert.match(out, /Line one\.\nLine two\./);
});

test('extractFromHtml: decodes HTML entities', () => {
  const html = `<main><p>It&#39;s a test &amp; should work &mdash; with &nbsp;spaces.</p></main>`;
  const out = extractFromHtml(html);
  assert.match(out, /It's a test & should work — with  ?spaces/);
});

test('extractFromHtml: strips inline svg', () => {
  const html = `
    <main>
      <p>Before icon.</p>
      <svg viewBox="0 0 24 24"><path d="M0 0L24 24" /></svg>
      <p>After icon.</p>
    </main>
  `;
  const out = extractFromHtml(html);
  assert.match(out, /Before icon/);
  assert.match(out, /After icon/);
  assert.doesNotMatch(out, /viewBox/);
});

test('extractFromHtml: strips form elements (input labels, button text)', () => {
  // Form-internal text is usually UI labels, not editorial prose.
  const html = `
    <main>
      <p>Real prose here.</p>
      <form>
        <label for="email">Email address</label>
        <input id="email" type="email" />
        <button>Submit form</button>
      </form>
      <p>More real prose.</p>
    </main>
  `;
  const out = extractFromHtml(html);
  assert.match(out, /Real prose here/);
  assert.match(out, /More real prose/);
  assert.doesNotMatch(out, /Email address/);
  assert.doesNotMatch(out, /Submit form/);
});

test('extractFromHtml: collapses runs of whitespace', () => {
  const html = `<main><p>  Lots    of   spaces.   </p></main>`;
  const out = extractFromHtml(html);
  assert.equal(out, 'Lots of spaces.');
});
