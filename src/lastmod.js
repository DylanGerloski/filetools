'use strict';

/**
 * When each page last really changed, taken from the git history of the files
 * it is made of. Search engines stop trusting a sitemap whose dates move with
 * every deploy, so a page whose date is not known gets none.
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { FOLDERS, toolsInFolder } = require('./folders.js');
const { TOOLS } = require('./tools/index.js');
const { GUIDES } = require('./guides.js');

const ROOT = path.join(__dirname, '..');

/** @returns {Map<string, string>} file -> date of its latest commit. Empty without a full history. */
function datesFromGit() {
  const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
  const dates = new Map();
  try {
    if (git('rev-parse', '--is-shallow-repository').trim() !== 'false') return dates;
    let date = '';
    for (const line of git('log', '--format=@%cs', '--name-only', '--no-renames', '--', 'src').split('\n')) {
      if (line.startsWith('@')) date = line.slice(1);
      else if (line && !dates.has(line)) dates.set(line, date);
    }
  } catch {
    dates.clear(); // no git here, such as in a downloaded zip
  }
  return dates;
}

/** @returns {Record<string, string[]>} site path -> the files that hold what it says. */
function sourcesByPath() {
  const toolFile = Object.fromEntries(fs.readdirSync(path.join(__dirname, 'tools'))
    .filter((f) => f !== 'index.js')
    .map((f) => [require(path.join(__dirname, 'tools', f)).slug, `src/tools/${f}`]));
  const listOf = (tools) => tools.map((t) => toolFile[t.slug]);
  return {
    '': ['src/pages/home.js', 'src/pages/bench.js', ...listOf(TOOLS)],
    'how-this-works/': ['src/pages/howThisWorks.js'],
    'privacy/': ['src/pages/privacy.js'],
    'pipes/': ['src/pages/pipes.js', 'src/pure/pipeRecipes.mjs'],
    ...Object.fromEntries(FOLDERS.map((f) => [`${f.slug}/`, ['src/pages/folder.js', ...listOf(toolsInFolder(f.key))]])),
    ...Object.fromEntries(TOOLS.map((t) => [`${t.category}/${t.slug}/`, [
      toolFile[t.slug], `src/terminal/${t.slug}.js`, `src/examples/${t.slug}.mjs`, ...(GUIDES[t.slug] ? ['src/guides.js'] : []),
    ]])),
  };
}

/** @returns {Record<string, string>} site path -> YYYY-MM-DD, for every page whose date is known. */
function lastModified() {
  const dates = datesFromGit();
  const found = {};
  for (const [page, files] of Object.entries(sourcesByPath())) {
    const known = files.map((f) => dates.get(f)).filter(Boolean).sort();
    if (known.length) found[page] = known[known.length - 1];
  }
  return found;
}

module.exports = { lastModified, sourcesByPath };
