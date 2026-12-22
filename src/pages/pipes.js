'use strict';

/**
 * /pipes/: several steps on one line. Everything on the page is made by the
 * same code the visitor's own pipe runs through (src/pure/pipeline.mjs), so
 * the first view, each recipe's result and the list of steps cannot drift
 * from what the page really does.
 */

const { renderPage, escapeHtml, HOME_CRUMB, ogImageFor } = require('../shell.js');
const { breadcrumbJsonLd, softwareApplicationJsonLd, faqPageJsonLd } = require('../structuredData.js');
const { url, absoluteUrl } = require('../site.js');

const TITLE = 'Pipes: Merge, Clean and Convert CSV Files in One Line';
const DESCRIPTION = 'Chain steps like merge, dedupe, sort and to-xlsx into one line and run it on your CSV, Excel or JSON files in the browser. Save the line as a link and reuse it.';

const FAQS = [
  {
    q: 'What is a pipe?',
    a: 'An idea from Unix, from 1973: small programs that each do one thing, joined so that what comes out of one goes into the next. The | sign is the join. Here the small programs are the tools on this site.',
  },
  {
    q: 'Is my data in the link?',
    a: 'No. The link holds the steps and nothing else. It sits after the # sign, a part of the address that browsers never send to a server. Column names and anything you typed into a step, such as a name to filter by, do appear in it.',
  },
  {
    q: 'What files can I use?',
    a: 'CSV, tab or semicolon separated text, Excel (.xlsx, every sheet), JSON, JSON Lines, YAML, XML and plain text, up to 50 MB each. A zip of those works too. Files are recognized by what is in them, so a wrong extension does not matter.',
  },
  {
    q: 'Can I run the same steps on many files at once?',
    a: 'Yes. Drop them all in. Without merge, every file goes through the steps by itself and they come back together in one zip.',
  },
  {
    q: 'Do ZIP codes keep their leading zeros?',
    a: 'Yes. Values stay exactly as they were written unless a step changes them. In an Excel file a column is only saved as numbers when every value in it is a plain number that survives the trip, so 00501 stays 00501.',
  },
  {
    q: 'Can I use this in a script?',
    a: `Not from a script, because it runs in a page. Each tool on this site has a section called “The same job in a terminal” with commands for Bash, PowerShell or Python that do.`,
  },
];

/** Colours the | signs. The words come from us or from the address bar, so they are escaped. */
function paintLine(line) {
  return escapeHtml(line).split(' | ').join(' <b>|</b> ');
}

function link(line) {
  return `${url('pipes/')}#r=${encodeURIComponent(line)}`;
}

/** @returns {Promise<string>} the finished page. */
async function renderPipesPage() {
  const { OPS, parsePipe, runPipe, parseDelimited, toFile } = await import('../pure/pipeline.mjs');
  const { RECIPES, SAMPLES, FIRST } = await import('../pure/pipeRecipes.mjs');
  const {
    renderSteps, renderAddStep, renderPreview, renderPrompt, renderCaption,
  } = await import('../pure/pipeView.mjs');

  const inputsFor = (name) => SAMPLES[name].map((f) => ({
    file: f.name,
    name: f.name.replace(/\.[^.]+$/, ''),
    ...(f.type === 'text/csv' ? { kind: 'table', rows: parseDelimited(f.text) }
      : f.type === 'application/json' ? { kind: 'json', value: JSON.parse(f.text) }
        : { kind: 'lines', lines: f.text.trimEnd().split('\n') }),
  }));
  const go = (sample, line) => {
    const run = runPipe(inputsFor(sample), parsePipe(line));
    if (run.error) throw new Error(`${line}: ${run.error.message}`);
    return run;
  };

  const first = go(FIRST.sample, FIRST.line);
  const out = first.stages.at(-1).streams;

  const recipes = RECIPES.map((r) => {
    const streams = go(r.sample, r.line).stages.at(-1).streams;
    const names = streams.map((s) => `${s.name}.${toFile(s).ext}`);
    // Several files come out of a split: show the first, name them all.
    const shown = streams.length > 1 ? `<p class="recipe-files">${names.map((n) => `<code>${escapeHtml(n)}</code>`).join(' ')}</p>` : '';
    return `<li class="recipe">
          <h3>${escapeHtml(r.title)}</h3>
          <p>${escapeHtml(r.why)}</p>
          <a class="pipe-line" href="${escapeHtml(link(r.line))}">${paintLine(r.line)}</a>
          ${shown || renderPreview(streams.map((s) => (s.rows && s.kind === 'file' ? { ...s, kind: 'table' } : s)))}
        </li>`;
  }).join('\n        ');

  const groups = [...new Set(OPS.map((o) => o.group))];
  const usage = (op) => [
    op.name,
    ...op.args.map((a) => (a.optional || a.fallback !== undefined ? `[${a.key}]` : a.key)),
    ...op.flags.map((f) => `[--${f.key}${f.type === 'bool' ? '' : f.type === 'column' ? ' column' : f.choices ? ` ${f.choices.join('/')}` : ' value'}]`),
  ].join(' ');
  const reference = groups.map((g) => `<h3>${escapeHtml(g)}</h3>
        <dl class="ops">${OPS.filter((o) => o.group === g).map((op) => `
          <div><dt id="step-${op.name}"><code>${escapeHtml(usage(op))}</code></dt><dd>${escapeHtml(op.does)}</dd></div>`).join('')}
        </dl>`).join('\n        ');

  const faqs = FAQS.map((f) => ({ q: f.q, answerHtml: escapeHtml(f.a) }));

  const mainHtml = `    <div class="tool-head">
      <h1>Do the whole job in one line</h1>
      <p class="deck">Drop in your files, say what should happen to them, one step after another, and look at the data after every step. When it’s right, keep the link. Next month it’s one drop.</p>
    </div>

    <section class="pipes" data-pipes aria-labelledby="pipes-h">
      <h2 id="pipes-h" class="sr-only">Pipe builder</h2>
      <div class="pipe-term">
        <label for="pipe-line" class="sr-only">The pipe, one step after another, with a | between them</label>
        <span class="pipe-prompt" aria-hidden="true">${renderPrompt(first.inputs)}</span>
        <textarea id="pipe-line" rows="1" spellcheck="false" autocomplete="off" autocapitalize="off" aria-describedby="pipe-problem">${escapeHtml(FIRST.line)}</textarea>
      </div>
      <p id="pipe-problem" class="pipe-problem" role="alert"></p>
      <div class="pipe-files">
        <label class="btn-primary" for="pipe-files">Use my files</label>
        <input id="pipe-files" type="file" class="sr-only" multiple>
        <p data-input-note>This is sample data. Drop your own files anywhere on the page to use them instead.</p>
      </div>
      <div class="pipe-work">
        <div class="pipe-steps">
          <div data-steps>${renderSteps(first, first.stages.length)}</div>
          ${renderAddStep()}
        </div>
        <div class="pipe-out">
          <h3 class="pipe-caption" data-caption>${renderCaption(first, first.steps.length)}</h3>
          <div data-preview>${renderPreview(out)}</div>
          <div class="pipe-actions">
            <button type="button" class="btn-primary" data-save>Download ${escapeHtml(`${out[0].name}.${toFile(out[0]).ext}`)}</button>
            <button type="button" class="btn-secondary" data-link>Copy link to this pipe</button>
          </div>
        </div>
      </div>
    </section>
    <p class="lock-line" data-lock-line>Your files stay on this device. The link holds the steps, never the data. <a href="${escapeHtml(url('how-this-works/'))}">See how that is enforced</a>.</p>

    <section aria-labelledby="recipes-h">
      <h2 id="recipes-h">Pipes worth stealing</h2>
      <p>Open one, then swap in your own files and column names. The results shown were made by running each line on the sample data.</p>
      <ul class="recipes">
        ${recipes}
      </ul>
    </section>

    <div class="pipe-notes">
      <section aria-labelledby="steps-h">
        <h2 id="steps-h">Every step there is</h2>
        <p>Square brackets mean you can leave it out. Put quotes around anything with a space in it: <code>filter "New York" --in city</code>.</p>
        ${reference}
      </section>
      <section class="faq" aria-labelledby="faq-h">
        <h2 id="faq-h">Questions people ask</h2>
        ${faqs.map((f, i) => `<details class="faq-item"${i < 2 ? ' open' : ''}>
          <summary><h3>${escapeHtml(f.q)}</h3></summary>
          <p>${f.answerHtml}</p>
        </details>`).join('\n        ')}
      </section>
    </div>
    <script type="module" src="${escapeHtml(url('js/pipes.client.js'))}"></script>
`;

  const canonical = absoluteUrl('pipes/');
  return renderPage({
    slug: 'pipes',
    title: TITLE,
    metaDescription: DESCRIPTION,
    breadcrumb: [HOME_CRUMB, { name: 'pipes' }],
    mainHtml,
    jsonLd: [
      softwareApplicationJsonLd({ name: 'Pipes', description: DESCRIPTION, url: canonical, image: ogImageFor('pipes'), datePublished: '2026-12-22' }),
      breadcrumbJsonLd([{ name: 'Home', url: absoluteUrl() }, { name: 'Pipes', url: canonical }]),
      faqPageJsonLd(faqs),
    ],
    canonical,
    wide: true,
    sheets: ['tool', 'bench', 'pipes'],
  });
}

module.exports = { renderPipesPage };
