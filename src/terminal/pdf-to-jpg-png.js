'use strict';

module.exports = {
  slug: 'pdf-to-jpg-png',
  intro: 'Both of these draw every page and save it as a picture. The number to think about is the resolution.',
  commands: [
    {
      shell: 'bash',
      needs: ['poppler'],
      code: String.raw`pdftoppm -r 144 -png report.pdf page
pdftoppm -r 144 -jpeg report.pdf page`,
      note: 'Use -r 300 for something you are going to print.',
    },
    {
      shell: 'python',
      needs: ['pypdfium2', 'pillow'],
      code: String.raw`import pypdfium2

for number, page in enumerate(pypdfium2.PdfDocument("report.pdf"), start=1):
    page.render(scale=2).to_pil().save(f"page-{number:03d}.png")`,
      note: 'A scale of 1 is 72 dots per inch, which looks blurry. 2 is good on a screen and 4 is close to print quality.',
    },
  ],
  gotcha: 'pdftoppm pads its numbers to suit the document. A 9-page PDF gives you page-1.png, but a 10-page one gives you page-01.png, so a script that asks for page-1.png works until the day the report gets longer.',
};
