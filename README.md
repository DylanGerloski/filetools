# filetools

The source of [usefiletools.com](https://usefiletools.com): tools for PDF, CSV,
Excel, JSON, text and images that run inside the browser. No upload, no
account.

- **[What is this file?](https://usefiletools.com/data/file-type-identifier/)**
  Drop anything and its first bytes say what it is.
- **[Pipes](https://usefiletools.com/pipes/)** chain steps the way a terminal
  does: `merge | dedupe | sort --by city | to-xlsx`. The link holds the steps,
  never the data.
- Every tool page ends with the same job as a shell, PowerShell or Python
  command. The test suite runs all of them.

## Why nothing is uploaded

Files are read and changed by JavaScript on the visitor's own machine. That is
also enforced: every page carries a Content Security Policy that names the only
two addresses it may talk to, the site itself and the visit counter. One page has
a third: Compare CSV can reach Gumroad, to check the license key of its paid
add-on. More on [How this works](https://usefiletools.com/how-this-works/).

## Build it

Node 24 is what the site is built and tested with.

```
npm install
npm run vendor                       # copies the libraries into vendor/
npm run build                        # writes the site to dist/
npm run serve                        # http://localhost:8080
npx playwright install chromium      # once, for the end-to-end tests
npm test                             # needs a fresh build
```

The build is one plain Node script, `src/build.js`. There is no framework and
no bundler, and the scripts are served the way they are written.

## Where things are

| Folder | What it holds |
|---|---|
| `src/tools/` | One file per tool: its name, its text, its settings. Add a file and the page, the menu, the sitemap and the feed follow. |
| `src/pure/` | The actual work, with no browser in it. This is what most tests cover. |
| `src/browser/` | What connects that work to the page. |
| `src/terminal/` | The commands under "The same job in a terminal". |
| `src/pages/`, `src/styles/` | Templates and CSS. |
| `scripts/build-images.js` | Draws the icons and share images. Run it by hand, then commit them. |

`test/terminal.test.mjs` skips the commands whose programs are missing. Its first
lines say how to install them.

## Libraries

All of them are served from the site itself, never from a CDN.

- [pdf-lib](https://github.com/Hopding/pdf-lib) and [pdf.js](https://github.com/mozilla/pdf.js) for PDF
- [ExcelJS](https://github.com/exceljs/exceljs) and [fflate](https://github.com/101arrowz/fflate) for workbooks and ZIP files
- [js-yaml](https://github.com/nodeca/js-yaml), [libheif-js](https://github.com/catdad-experiments/libheif-js) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)
- [Recursive](https://github.com/arrowtype/recursive), the typeface
- [GoatCounter](https://www.goatcounter.com), the visit counter. No cookies.
