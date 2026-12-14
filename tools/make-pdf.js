#!/usr/bin/env node
// Render the article as The Capital-AI - Capitalism as an Unaligned Artificial Superintelligence.pdf (named after the
// article, so that it saves under its title however the browser fetches it),
// the file the PDF icon on the Article page downloads.
//
// Usage (from the repository root): node tools/make-pdf.js
// Needs Playwright (NODE_PATH=$(npm root -g) where it is installed globally)
// and a Chromium (PLAYWRIGHT_BROWSERS_PATH, or CHROMIUM=/path/to/chromium).
//
// The article's header and sections are lifted out of index.html into a
// plain document set for print: one column, the site's typefaces, no bands,
// buttons or menus, the site's name and page numbers in the margins. Run it again whenever the
// article changes (after each sync from the Live doc).
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'The Capital-AI - Capitalism as an Unaligned Artificial Superintelligence.pdf');

const CSS = `
  @font-face { font-family: 'ET Bembo'; src: url('fonts/ETBembo-RomanOSF.woff2') format('woff2'); font-weight: 400; font-style: normal; }
  @font-face { font-family: 'ET Bembo'; src: url('fonts/ETBembo-SemiBoldOSF.woff2') format('woff2'); font-weight: 600; font-style: normal; }
  @font-face { font-family: 'ET Bembo'; src: url('fonts/et-book-bold-line-figures.woff') format('woff'); font-weight: 700; font-style: normal; }
  @font-face { font-family: 'ET Bembo'; src: url('fonts/ETBembo-DisplayItalic.woff2') format('woff2'); font-weight: 400; font-style: italic; }
  /* the site's name and page numbers in the page margins, in IBM Plex as
     on the site; on the first page its name in the top right corner too */
  @page {
    size: A4;
    margin: 24mm 24mm 22mm;
    @bottom-left { content: 'capital.ai'; font-family: 'IBM Plex Sans', sans-serif; font-size: 8pt; color: #438453; vertical-align: middle; }
    @bottom-right { content: counter(page); font-family: 'IBM Plex Sans', sans-serif; font-size: 8pt; color: #777; vertical-align: middle; }
  }
  @page :first {
    @top-right { content: 'The\\A Capital-AI'; white-space: pre; font-family: 'IBM Plex Sans', sans-serif; font-weight: 500; font-size: 10pt; line-height: 1.15; letter-spacing: 0.06em; text-transform: uppercase; text-align: right; vertical-align: bottom; padding-bottom: 2mm; color: #000; }
  }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: 'ET Bembo', Georgia, serif; font-size: 14.5pt; line-height: 1.42; color: #000; }
  a { color: #438453; text-decoration: none; }
  .amp { font-style: normal; }
  /* the title on a page of its own, a little below the middle */
  .title-page { padding-top: 92mm; break-after: page; }
  /* set as on the site, in proportion: the author in grey IBM Plex, the
     title in Inter Bold (its second line the width of the text), the
     subtitle in semibold ET Bembo */
  .author { margin: 0 0 18pt; font-family: 'IBM Plex Sans', sans-serif; font-size: 10pt; color: #8c8c8c; }
  .author a { color: inherit; }
  h1 { margin: 0 0 14pt; font-family: 'Inter', sans-serif; font-weight: 700; letter-spacing: -0.02em; font-size: 29pt; line-height: 1.08; }
  h1 .title-line { display: block; white-space: nowrap; }
  .subtitle { margin: 0; font-weight: 600; font-size: 14.5pt; line-height: 1.3; }
  section { margin: 0 0 8pt; }
  h2 { margin: 28pt 0 9pt; font-size: 22pt; font-weight: 600; line-height: 1.2; break-after: avoid; }
  h3 { margin: 28pt 0 7pt; font-size: 17pt; font-weight: 600; break-after: avoid; }
  h4, h5 { margin: 22pt 0 5pt; font-size: 14.5pt; font-weight: 600; break-after: avoid; }
  #part-3 h4 { font-size: 16pt; margin-top: 28pt; }
  h5 { font-family: 'IBM Plex Sans', sans-serif; font-weight: 500; font-size: 9pt; letter-spacing: 0.06em; text-transform: uppercase; }
  /* epigraphs: italic, set in, the source below in small grey IBM Plex */
  .epigraph { margin: 28pt 0 28pt 1.6em; break-inside: avoid; }
  .epigraph blockquote { margin: 0; }
  .epigraph blockquote p { margin: 0; font-style: italic; }
  .epigraph figcaption { margin-top: 3pt; font-family: 'IBM Plex Sans', sans-serif; font-size: 8.5pt; color: #438453; }
  /* longer quotations: set in, with a thin rule */
  .block-quote { margin: 16pt 0 16pt; padding-left: 1em; border-left: 1pt solid #438453; }
  .block-quote p { margin: 0; font-size: 13pt; line-height: 1.38; }
  /* quotes together: closer to each other than to the text around them */
  .epigraph:has(+ .epigraph) { margin-bottom: 9pt; }
  .epigraph + .epigraph { margin-top: 9pt; }
  .block-quote:has(+ .block-quote) { margin-bottom: 7pt; }
  .block-quote + .block-quote { margin-top: 7pt; }
  /* two images side by side, the same height, a caption below */
  .article-figure { margin: 14pt 0 18pt; break-inside: avoid; }
  .article-figure .figure-images { display: flex; gap: 6pt; align-items: flex-start; }
  .article-figure .figure-images img { display: block; flex-basis: 0; min-width: 0; width: 100%; height: auto; }
  .article-figure .figure-images img:first-child { border-radius: 3pt 0 0 3pt; }
  .article-figure .figure-images img:last-child { border-radius: 0 3pt 3pt 0; }
  .article-figure figcaption { margin-top: 13pt; text-align: center; font-family: 'IBM Plex Sans', sans-serif; font-size: 8.5pt; color: #8c8c8c; }
  /* a black line across the whole page between the Parts (above Parts 2 and 3) */
  :is(#part-2, #part-3) { border-top: 1.5pt solid #438453; margin: 26pt -24mm 0; padding: 24pt 24mm 0; }
  :is(#part-2, #part-3) > h2:first-child { margin-top: 0; }
  /* lists with a bold label for each item, an em dash before each */
  .label-list { list-style: none; margin: 0 0 9pt; padding: 0; }
  .label-list li { margin: 0 0 6pt; padding-left: 1.3em; text-indent: -1.3em; break-inside: avoid; }
  .label-list li::before { content: '\\2014\\00a0\\00a0'; }
  p { margin: 0 0 9pt; orphans: 3; widows: 3; }
  /* a box set apart from the text in the band's black, slightly rounded */
  .callout { margin: 16pt 0; padding: 12pt 14pt; border-radius: 4pt; background: #03130a; color: #7df59a; font-size: 13pt; line-height: 1.38; }
  .callout h4 { font-size: 13pt; }
  .callout > :first-child { margin-top: 0; }
  .callout > :last-child { margin-bottom: 0; }
  /* a passage set in from the left, its subheading in italics */
  .aside-indent { margin: 14pt 0; padding-left: 1.6em; }
  .aside-indent h4 { margin-top: 0; font-style: italic; }
  .aside-indent > :last-child { margin-bottom: 0; }
  /* the sections in the site's band (the Overview, then Basis and Contents
     together) on pages of their own in its midnight green, edge to edge,
     their text centred on the page */
  @page band { margin: 0; background: #03130a; @bottom-left { content: none; } @bottom-right { content: none; } }
  .band-page {
    page: band; break-before: page; break-inside: avoid;
    box-sizing: border-box; min-height: 296.5mm; padding: 24mm;
    display: flex; flex-direction: column; justify-content: center;
    background: #03130a; color: #7df59a;
  }
  .band-page a { color: inherit; text-decoration: underline; text-underline-offset: 2pt; }
  /* a little smaller than the article's text, so that the Overview keeps to its page */
  .band-page { font-size: 12pt; line-height: 1.38; }
  .band-page h2 { font-size: 18pt; }
  .band-page section + section { margin-top: 26pt; }
  .band-page h2 { margin-top: 0; }
  .band-page section > :last-child { margin-bottom: 0; }
  /* the darker band of the site (Basis): edge to edge across its page, in
     the darker shade of the midnight green */
  .band-page section.band-alt { margin: 0 -24mm; padding: 16mm 24mm; background: #03130a; border-top: 0.75pt solid #7df59a; }
  /* first on its page, it runs up to the top edge: the top of the page, not
     a band across it, and what follows sits below it rather than centred */
  .band-page:has(> section.band-alt:first-child) { justify-content: flex-start; }
  .band-page > section.band-alt:first-child { margin-top: -24mm; padding-top: 30mm; padding-bottom: 20mm; }
  .band-page section.band-alt + section { margin-top: 38pt; }
  /* last on its page (Contents), it runs down to the bottom edge, filling
     the page below the section before it */
  .band-page:has(> section.band-alt:last-child) { justify-content: flex-start; padding-top: 18mm; }
  .band-page > section.band-alt:last-child { flex-grow: 1; margin-top: 14pt; margin-bottom: -24mm; padding: 10mm 24mm 20mm; }
  /* the Introduction (the site's Overview) on the page's own white, as on
     the site, starting a page of its own */
  .intro-page { break-before: page; }
  .intro-page h2 { margin-top: 0; }
  /* a page of its own for each pair of images, centred top to bottom */
  .figure-page { break-before: page; break-after: page; height: 248mm; display: flex; flex-direction: column; justify-content: center; }
  .figure-page .article-figure { margin: 0; }
  .figure-page + section { break-before: page; }
  /* the opening quotes, and the box, each on a page of their own, centred */
  .quote-page, .callout-page { break-before: page; break-after: page; min-height: 248mm; display: flex; flex-direction: column; justify-content: center; }
  .quote-page .epigraph:first-child { margin-top: 0; }
  .intro-heading { margin-top: 0; }
  .quote-page .epigraph:last-child { margin-bottom: 0; }
  /* the box's page: the box's dark green across the whole page, edge to
     edge (no margins' name or number on it), its text set as on the others */
  @page boxpage { margin: 0; background: #03130a; @bottom-left { content: none; } @bottom-right { content: none; } }
  .callout-page { page: boxpage; box-sizing: border-box; min-height: 296.5mm; padding: 24mm; background: #03130a; }
  .callout-page .callout { margin: 0; padding: 0; border-radius: 0; background: none; }
  /* each Part's heading alone on its page, a little larger, centred top to
     bottom; the Part's text starts the page after (so no dividing line) */
  .part-page { break-before: page; break-after: page; min-height: 248mm; display: flex; flex-direction: column; justify-content: center; }
  .part-page h2 { margin: 0; font-size: 28pt; line-height: 1.2; }
  .part-bar { color: #438453; }
  .part-page + section { break-before: page; border-top: 0 !important; margin-top: 0 !important; padding-top: 0 !important; }
  .part-page + section > h3:first-child { margin-top: 0; }
  /* the article proper starts on a page of its own */
  .article-start { break-before: page; }
  .article-start > h2:first-child { margin-top: 0; }
  .overview-keywords { margin-top: 26pt; font-family: 'IBM Plex Sans', sans-serif; font-size: 9pt; letter-spacing: 0.02em; }
  ul { margin: 6pt 0 10pt; padding: 0; list-style: none; }
  li { margin: 0 0 4pt; padding-left: 1.3em; text-indent: -1.3em; }
  .live-list > li::before { content: '\\2014\\00a0\\00a0'; }
  .live-sub { margin: 4pt 0 0; }
  .live-sub li::before { content: '\\25CB\\00a0\\00a0'; font-size: 0.75em; vertical-align: 0.1em; }
  #contents .live-list:not(.live-sub) { font-family: 'IBM Plex Sans', sans-serif; font-size: 10.5pt; }
  #contents .live-sub { font-size: 9pt; }
  hr { border: 0; border-top: 0.75pt solid #999; margin: 16pt 0; }
`;

(async () => {
  const exe = process.env.CHROMIUM || (process.env.PLAYWRIGHT_BROWSERS_PATH ? path.join(process.env.PLAYWRIGHT_BROWSERS_PATH, 'chromium') : undefined);
  const browser = await chromium.launch(exe ? { executablePath: exe } : {});
  const page = await browser.newPage();
  // read the article out of the page as it is written, before any script runs
  await page.goto('file://' + path.join(ROOT, 'index.html'), { waitUntil: 'domcontentloaded' });
  const parts = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const body = q('.article-body').cloneNode(true);
    body.querySelectorAll('button, .sidenote, .sidenote-label').forEach((n) => n.remove());
    // headings lose their self-links, keeping their text
    body.querySelectorAll('.heading-link').forEach((a) => a.replaceWith(...a.childNodes));
    // each pair of images on a page of its own, centred on it; where the
    // images open a Part (after only its headings), their page comes before
    // the Part, so its headings start the page after
    body.querySelectorAll('figure.article-figure').forEach((f) => {
      const wrap = document.createElement('div');
      wrap.className = 'figure-page';
      const section = f.closest('section');
      let prev = f.previousElementSibling, onlyHeadings = true;
      for (; prev; prev = prev.previousElementSibling) if (!/^H[1-6]$/.test(prev.tagName)) { onlyHeadings = false; break; }
      f.replaceWith(wrap);
      wrap.appendChild(f);
      if (section && section.id !== 'overview' && onlyHeadings) section.before(wrap);
    });
    // the Introduction's opening quotes together on a page of their own
    const intro = body.querySelector('#overview');
    if (intro) {
      const quotes = Array.from(intro.children).filter((e) => e.matches('figure.epigraph') && !e.previousElementSibling.matches('p'));
      if (quotes.length) {
        const wrap = document.createElement('div');
        wrap.className = 'quote-page';
        quotes[0].before(wrap);
        quotes.forEach((q) => wrap.appendChild(q));
      }
      // the Introduction's heading (left out on the site) above its first
      // paragraph
      const first = intro.querySelector(':scope > p');
      if (first) {
        const h = document.createElement('h2');
        h.className = 'intro-heading';
        h.innerHTML = 'Introduction: Artificial Intelligence, Capitalism <span class="amp">&amp;</span> Existential Risk';
        first.before(h);
      }
    }
    // each Part's heading on a page of its own, before the Part (and after
    // any images that open it)
    body.querySelectorAll('section[id^="part-"]').forEach((section) => {
      const h = section.querySelector(':scope > h2');
      if (!h) return;
      const wrap = document.createElement('div');
      wrap.className = 'part-page';
      section.before(wrap);
      wrap.appendChild(h);
    });
    // each box (the Instrumental Convergent Goals) on a page of its own
    body.querySelectorAll('.callout').forEach((c) => {
      const wrap = document.createElement('div');
      wrap.className = 'callout-page';
      c.before(wrap);
      wrap.appendChild(c);
    });
    const sections = Array.from(body.children);
    // the sections in the Overview's band, kept together as the lead-in
    let n = 0;
    while (n < sections.length && (sections[n].id === 'overview' || sections[n].classList.contains('in-band'))) n++;
    const html = (els) => els.map((e) => e.outerHTML).join('\n');
    const title = q('.article-title').cloneNode(true);
    title.querySelectorAll('.heading-link').forEach((a) => a.replaceWith(...a.childNodes));
    return {
      author: (() => { const a = q('.article-author').cloneNode(true); a.querySelectorAll('.author-info').forEach((n) => n.remove()); return a.innerHTML; })(),
      title: title.innerHTML,
      titleText: q('.article-title').textContent.replace(/\s+/g, ' ').trim(),
      subtitle: q('.article-subtitle').innerHTML,
      // the Overview on one page, the sections after it in the band on another
      bandPages: n ? [html(sections.slice(0, 1))].concat(n > 1 ? [html(sections.slice(1, n))] : []) : [],
      rest: html(sections.slice(n)),
    };
  });
  const doc = '<!doctype html><html><head><meta charset="utf-8"><base href="file://' + ROOT + '/">' +
    '<title>' + parts.titleText + '</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=Inter:wght@700&display=swap" rel="stylesheet">' +
    '<style>' + CSS + '</style></head><body>' +
    '<div class="title-page"><p class="author">' + parts.author + '</p><h1>' + parts.title + '</h1><p class="subtitle">' + parts.subtitle + '</p></div>' +
    parts.bandPages.map((h, i) => '<div class="' + (i === 0 ? 'intro-page' : 'band-page') + '">' + h + '</div>').join('') +
    parts.rest.replace('<section', '<section class="article-start"') + '</body></html>';
  await page.setContent(doc, { waitUntil: 'load', timeout: 20000 }).catch(() => page.setContent(doc, { waitUntil: 'domcontentloaded' }));
  // the margins' type is not in the page itself, so load it by name
  await page.evaluate(() => Promise.all(['400 8pt "IBM Plex Sans"', '500 10pt "IBM Plex Sans"', '700 29pt "Inter"'].map((f) => document.fonts.load(f))).then(() => document.fonts.ready));
  await page.pdf({
    path: OUT,
    format: 'A4',
    preferCSSPageSize: true,
    printBackground: true,
  });
  await browser.close();
  console.log('Wrote ' + path.relative(ROOT, OUT));
})().catch((e) => { console.error(e); process.exit(1); });
