'use strict';

module.exports = {
  slug: 'split-pdf',
  intro: 'Pull out the pages you want as one file, or give every page a file of its own.',
  commands: [
    {
      shell: 'bash',
      needs: ['poppler'],
      code: String.raw`pdfseparate report.pdf page-%03d.pdf
pdfseparate -f 2 -l 4 report.pdf part-%03d.pdf`,
      note: 'Every page, then only pages 2 to 4. The %03d becomes the page number: page-001.pdf, page-002.pdf, and so on.',
    },
    {
      shell: 'python',
      needs: ['pypdf'],
      code: String.raw`from pypdf import PdfWriter

wanted = [1, 2, 3, 7]
writer = PdfWriter()
writer.append("report.pdf", pages=[number - 1 for number in wanted])
writer.write("report-extract.pdf")`,
      note: 'Pages 1 to 3 and page 7, together in one new file.',
    },
    {
      shell: 'python',
      needs: ['pypdf'],
      code: String.raw`from pypdf import PdfReader, PdfWriter

for number, page in enumerate(PdfReader("report.pdf").pages, start=1):
    writer = PdfWriter()
    writer.add_page(page)
    writer.write(f"report-page-{number:03d}.pdf")`,
      note: 'Every page as its own file.',
    },
  ],
  gotcha: 'Write %d rather than %03d and page-10.pdf sorts before page-2.pdf. You only find out later, when you put the pages back together in the wrong order.',
};
