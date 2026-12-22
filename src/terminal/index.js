'use strict';

const fs = require('fs');
const path = require('path');

/**
 * "The same job in a terminal" -- one module per tool, holding the shell,
 * PowerShell or Python commands that do what that tool does. Files are
 * discovered from this directory the same way src/tools/index.js discovers
 * tools, so adding one is purely additive: write src/terminal/<slug>.js.
 *
 * Shape of a module:
 *   slug      the tool's slug
 *   intro     one or two plain sentences
 *   commands  [{ shell: 'bash' | 'powershell' | 'python', needs, code, note }]
 *             needs lists whatever is not already on the machine (pip packages
 *             by their pip name, plus 'poppler', 'git' and 'python3')
 *   gotcha    optional: how the obvious command quietly gets it wrong
 *
 * Every command here is run by test/terminal.test.mjs against small fixture
 * files, and its output is compared with the right answer. A command without
 * a check there fails the suite.
 */

const TERMINAL_BY_SLUG = Object.fromEntries(
  fs
    .readdirSync(__dirname)
    .filter((f) => f.endsWith('.js') && f !== 'index.js')
    .sort()
    .map((f) => require(path.join(__dirname, f)))
    .map((entry) => [entry.slug, entry])
);

/**
 * @param {string} slug a tool slug.
 * @returns {object|null} that tool's terminal module, or null if it has none.
 */
function terminalFor(slug) {
  return Object.hasOwn(TERMINAL_BY_SLUG, slug) ? TERMINAL_BY_SLUG[slug] : null;
}

module.exports = { TERMINAL_BY_SLUG, terminalFor };
