'use strict';

module.exports = {
  slug: 'merge-pdf',
  category: 'pdf',
  // First shipped this date (matches this file's first commit) -- read by
  // scripts/announce.js to detect new tool launches and by
  // buildFeed.js for feed.xml's per-item pubDate. Set once at launch;
  // don't bump it on later edits to this file.
  launchDate: '2026-08-13',
  navLabel: 'Merge PDF',
  h1: 'Merge PDF Files',
  title: 'Merge PDF Files Free, Without Uploading Them',
  metaDescription: 'Combine PDFs into one file, in the order you choose. The merging happens on your own computer, so contracts and statements stay private.',
  deck: 'Combine two or more PDFs into a single file, in the order you choose. The pages are copied as they are, so nothing loses quality.',
  // One short line for lists, and the place in its folder (lowest first).
  blurb: 'Several PDFs into one, in your order',
  rank: 1,
  clientEntry: 'pdfPages',
  // Registration fragment (2026-08-22 fragment-pattern refactor): this
  // tool's own row in what used to be four hand-maintained shared maps
  // (src/families.js's FAMILY_BY_SLUG, src/icons.js's MARKS,
  // src/pages/toolPage.js + src/browser/dropzone.client.js's
  // MAX_BYTES_BY_CLIENT/PASTE_FILE). src/families.js/icons.js/
  // browserClients.js now assemble those structures FROM the TOOLS
  // registry (src/tools/index.js already auto-discovers this file) --
  // see those three files' own header comments for the assembly step and
  // src/browser/dropzone.client.js's comment for why the browser-facing
  // maps are generated at build time instead. A new tool adds its own
  // src/tools/<slug>.js with these same fields; no existing tool's file
  // changes, so two tool branches can never conflict here.
  //   family: this tool's presentational family (families.js's
  //     familyOf() rule: input format's family, else output's).
  //   folder: this tool's DISPLAY folder for nav/home/folder-pages/footer
  //     (folders.js's folderOf()) -- independent of `category` (the URL
  //     prefix, which never changes) and independent of `family` (the
  //     icon color axis); see folders.js's own header comment for the
  //     full taxonomy and why the two axes are kept separate.
  //   mark: { verb, ink?, motif? } -- icons.js's per-slug MARKS row,
  //     minus `plate` (always === family, see icons.js). `ink` defaults
  //     to `family` when omitted (a same-family tool like this one).
  //   maxBytes: this tool's clientEntry's per-file size cap. Every other
  //     tool sharing this same clientEntry (pdf-split.js, pdf-rotate.js)
  //     must declare the identical value -- browserClients.js asserts
  //     that at build time so a mismatch fails loudly, not silently.
  //   pasteFile: only present on a tool with `pasteInput` below --
  //     name/type of the synthetic File a pasted submission is wrapped
  //     in before it reaches this clientEntry's processor.
  //   sampleInput: optional (the Squoosh "try a sample" pattern). `label`
  //     names the sample in the button's own text ("Try a sample PDF"); `files`
  //     lists the fixture(s) fetched from dist/samples/<this tool's own
  //     slug>/<filename> (see scripts/generate-sample-assets.js, which
  //     writes the real committed files under assets/samples/, and
  //     src/build.js's plain recursive copy into dist/samples/) and handed
  //     to dropzone.client.js's handleFileList() exactly the way a real
  //     drop/choose selection is -- same validation, same processor path.
  //     Present only on the first few highest-traffic upload-only tools
  //     this task shipped (see its own scope note); a tool with no
  //     sampleInput renders no sample button at all.
  family: 'pdf',
  folder: 'pdf',
  mark: { verb: 'merge', ink: 'pdf' },
  maxBytes: 200 * 1024 * 1024,
  mode: 'merge',
  accepts: 'application/pdf',
  multiple: true,
  gathers: Infinity, // files added later join the ones already there
  sampleInput: {
    label: 'sample PDFs',
    files: [
      { filename: 'sample-a.pdf', mimeType: 'application/pdf' },
      { filename: 'sample-b.pdf', mimeType: 'application/pdf' },
    ],
  },
  howSteps: [
    'Choose or drop two or more PDF files. You can keep adding more, a few at a time.',
    'Use the up and down arrows to put them in order.',
    'Click “Merge PDFs”. The combined file downloads right away.',
  ],
  faqs: [
    {
      q: 'Is it safe to merge private PDFs here?',
      answerHtml: 'Yes. The merging happens in your browser, on your computer, and the files are never sent to me or anyone else. You can turn off your Wi-Fi once the page has loaded and it still works.',
    },
    {
      q: 'How many PDFs can I merge at once?',
      answerHtml: 'There is no set number. Each file can be up to 200 MB, and past that the limit is your computer’s memory.',
    },
    {
      q: 'Does merging lower the quality?',
      answerHtml: 'No. Every page is copied across as it is. Nothing is redrawn or compressed again, so text stays sharp and searchable. Bookmarks and fillable form fields don’t carry over, but what’s typed in them still shows.',
    },
    {
      q: 'Can I merge only some pages of a file?',
      answerHtml: 'Take the pages you want out with <a href="/pdf/split-pdf/">Split PDF</a> first, then merge the result.',
    },
    {
      q: 'What about a password-protected PDF?',
      answerHtml: 'A locked PDF can’t be read without its password, so you’ll get a message instead of a broken file. If you know the password, open the PDF in your browser, print it to a new PDF, and merge that one.',
    },
  ],
  relatedSlugs: ['split-pdf', 'rotate-pdf', 'jpg-png-to-pdf'],
};
