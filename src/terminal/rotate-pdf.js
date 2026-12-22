'use strict';

module.exports = {
  slug: 'rotate-pdf',
  intro: 'Turning a page only changes one number in the PDF, so it is quick and nothing loses quality.',
  commands: [
    {
      shell: 'python',
      needs: ['pypdf'],
      code: String.raw`from pypdf import PdfWriter

writer = PdfWriter(clone_from="scan.pdf")
for page in writer.pages:
    page.rotate(90)
writer.write("scan-rotated.pdf")`,
      note: 'Clockwise, in steps of 90. Use -90 or 270 to go the other way.',
    },
    {
      shell: 'python',
      needs: ['pypdf'],
      code: String.raw`from pypdf import PdfWriter

writer = PdfWriter(clone_from="scan.pdf")
for number in [2, 5]:
    writer.pages[number - 1].rotate(180)
writer.write("scan-rotated.pdf")`,
      note: 'Only the pages you list. The - 1 is there because Python counts from 0.',
    },
  ],
  gotcha: 'pages[2] is the third page, not the second. It is an easy one to miss, because the script runs without complaint and turns the wrong page.',
};
