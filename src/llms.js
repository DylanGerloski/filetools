'use strict';

/**
 * /llms.txt: the site described for language models that read pages on
 * somebody's behalf, in the format of llmstxt.org.
 */

const { TOOLS } = require('./tools/index.js');
const { FOLDERS, toolsInFolder } = require('./folders.js');
const { absoluteUrl } = require('./site.js');

function renderLlmsTxt() {
  const folders = FOLDERS.map((f) => `## ${f.label}

${toolsInFolder(f.key).map((t) => `- [${t.navLabel}](${absoluteUrl(`${t.category}/${t.slug}/`)}): ${t.deck}`).join('\n')}`).join('\n\n');
  return `# filetools

> ${TOOLS.length} free tools for converting, merging, comparing and fixing files. Each one runs inside the visitor's browser. Files are never uploaded, and a Content Security Policy on every page blocks its requests to other sites, apart from a page-view counter. No account.

Every tool page also lists shell, PowerShell or Python commands that do the same job, under "The same job in a terminal".

- [Pipes](${absoluteUrl('pipes/')}): chain steps such as merge, dedupe, sort and convert into one line and share it as a link. The link holds the steps, never the data.
- [How this works](${absoluteUrl('how-this-works/')}): what happens to a file and how to check it.
- [Source code](https://github.com/DylanGerloski/filetools)

${folders}
`;
}

module.exports = { renderLlmsTxt };
