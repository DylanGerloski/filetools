'use strict';

module.exports = {
  slug: 'merge-pdf',
  intro: 'Name the files in the order you want them. Both of these copy the pages as they are, with nothing re-compressed.',
  commands: [
    {
      shell: 'bash',
      needs: ['poppler'],
      code: String.raw`pdfunite cover.pdf report.pdf appendix.pdf combined.pdf`,
      note: 'The last name is the file it writes.',
    },
    {
      shell: 'python',
      needs: ['pypdf'],
      code: String.raw`from pypdf import PdfWriter

writer = PdfWriter()
for name in ["cover.pdf", "report.pdf", "appendix.pdf"]:
    writer.append(name)
writer.write("combined.pdf")`,
      note: '',
    },
  ],
  gotcha: 'Never run pdfunite *.pdf. The last name is always the output, so it merges all your files but one and writes the result over that one. Letting the shell list the files also puts page-10.pdf before page-2.pdf.',
};
