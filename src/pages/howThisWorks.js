'use strict';

const { renderPage, HOME_CRUMB, escapeHtml, contentSecurityPolicy, REPO_URL } = require('../shell.js');
const { url, absoluteUrl } = require('../site.js');
const adConfig = require('../adConfig.js');

// What each line of the policy means, in the order the browser gets them.
const RULES = [
  ['default-src', 'Start from nothing: whatever is not listed is refused.'],
  ['script-src', 'Code may only come from this site. No outside scripts at all.'],
  ['connect-src', 'The page may only talk to this site and the visit counter. This is the line that keeps your file here.'],
  ['form-action', 'No form on the page may be sent anywhere.'],
];

function policyHtml() {
  const lines = contentSecurityPolicy().split('; ');
  return RULES.map(([name, meaning]) => {
    const line = lines.find((l) => l.startsWith(`${name} `));
    // The hash of our one inline script is long and says nothing to a reader.
    return `<dt><code>${escapeHtml(line.replace(/ 'sha256-[^']+'/, ''))}</code></dt><dd>${escapeHtml(meaning)}</dd>`;
  }).join('\n      ');
}

const LOCKED = () => `
    <h2>The page is not allowed to send your file</h2>
    <p>Most sites ask you to believe them about this. Here your browser does the enforcing. Every page starts with a list of the addresses it may contact, and the browser blocks any request the page makes to anywhere else, even if the site’s own code tried. These are the lines that matter:</p>
    <dl class="policy">
      ${policyHtml()}
    </dl>
    <p>The list is called a Content Security Policy. The real script-src line also carries the fingerprint of one small script inside the page. One page has something added: <a href="${url('data/compare-csv/')}">Compare CSV Files</a> can reach Gumroad, because its paid add-on checks a license key there. It sends the key and the name of the add-on, nothing else.</p>
    <p>The list has limits. It can’t stop a page from taking you to another address, and it doesn’t cover background workers, which a few tools use to keep the page from freezing. That is what the checks below are for.</p>`;

const WITH_ADS = `
    <h2>Your file has no reason to travel</h2>
    <p>The libraries that do the work are downloaded once from this site and then run on your device. None of the tools has any code that sends a file out.</p>`;

function renderHowThisWorksPage() {
  const ads = adConfig.enabled;
  const mainHtml = `    <h1>How this works, and how to check it</h1>
    <p class="deck">Every tool here runs inside your browser, on your own computer. You don’t have to take that on trust. Here is what happens to a file, and three ways to see it for yourself.</p>

    <h2>What happens when you drop a file</h2>
    <p>Your browser reads the file from your disk into its own memory. The code that merges the PDF or converts the spreadsheet is already on your computer by then: it came down with the page. The result is made in memory too, and your browser saves it to your downloads folder. No copy exists anywhere else unless you send the result on to another tool here, and it is gone from memory when you close the tab.</p>
${ads ? WITH_ADS : LOCKED()}

    <h2>Check it yourself</h2>
    <ol class="how-steps">
      <li><strong>Pull the plug.</strong> Open a tool, wait a moment, then turn off your Wi-Fi. It still works. A site that sends your file away can’t do that.</li>
      <li><strong>Watch the traffic.</strong> Press F12, open the Network tab, then drop a file. You will see this site’s own code arrive and nothing go out with your file in it. The line under each tool counts requests to other sites for you as you work.</li>
      <li><strong>Read the code.</strong> Mine is <a href="${escapeHtml(REPO_URL)}">on GitHub</a>, and it is served the way I wrote it, not squeezed into one unreadable file. The libraries for PDF, Excel and HEIC files are other people’s, and they come in the compressed form their makers publish.${ads ? '' : ' Or ask for the policy from a terminal:'}</li>
    </ol>${ads ? '' : `
    <div class="terminal-section"><pre tabindex="0"><code>curl -s ${absoluteUrl('pdf/merge-pdf/')} | grep -o 'Content-Security-Policy[^&gt;]*'</code></pre></div>`}

    <h2 id="offline">Keep the whole toolbox on your computer</h2>
    <p>Every tool you open is saved a few seconds later, so it opens again without a connection. You can also save all of them at once, for a flight, a client site or a locked-down network. In Chrome and Edge, installing the site from the address bar also puts it in your apps, where you can open common files such as .pdf, .csv, .json and .xlsx with it directly.</p>
    <p data-offline-kit></p>

    <h2>What does leave your computer</h2>
    <p>A page-view count. The site uses GoatCounter, which sets no cookies. It is told the address and title of the page, the page that linked to it and how wide your screen is, and like any request it carries your IP address and browser name. It is never told anything about your files, and it cannot see what you type.</p>${ads ? `
    <p>The site also shows ads from Google AdSense, which may set its own cookies under Google’s own policies. That has nothing to do with your files.</p>` : `
    <p>There are no ads, no accounts and no cookies.</p>`}
    <p>The <a href="${url('privacy/')}">privacy page</a> has the detail.</p>

    <h2>Why it is built this way</h2>
    <p>Most free file sites send your file to a server, do the work there and send the result back. That means a copy of your contract or your bank statement sits on a stranger’s machine, for as long as they say or longer. Browsers have been fast enough to do this work themselves for years. So here they do.</p>
`;

  return renderPage({
    slug: 'how-this-works',
    title: 'How filetools Works: No Uploads, and How to Check',
    metaDescription: 'Your files never leave your computer here, and the browser itself enforces it. See what happens to a file and three ways to check it yourself.',
    breadcrumb: [HOME_CRUMB, { name: 'how-this-works' }],
    mainHtml,
    canonical: absoluteUrl('how-this-works/'),
    sheets: ['tool'],
  });
}

module.exports = { renderHowThisWorksPage };
