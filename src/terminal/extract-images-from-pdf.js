'use strict';

module.exports = {
  slug: 'extract-images-from-pdf',
  intro: 'Poppler has a command for exactly this, and it hands back photos as the original JPEGs rather than new copies of them.',
  commands: [
    {
      shell: 'bash',
      needs: ['poppler'],
      code: String.raw`pdfimages -list brochure.pdf
pdfimages -all brochure.pdf image`,
      note: 'The first line lists what is in there. The second saves it as image-000.jpg, image-001.png and so on, and a photo stored as a JPEG comes out as that same JPEG.',
    },
    {
      shell: 'python',
      needs: ['pypdf', 'pillow'],
      code: String.raw`from pypdf import PdfReader

for number, page in enumerate(PdfReader("brochure.pdf").pages, start=1):
    for image in page.images:
        with open(f"page-{number}-{image.name}", "wb") as out:
            out.write(image.data)`,
      note: 'The page number goes in each file name. A logo used on every page is saved once per page.',
    },
  ],
  gotcha: 'A picture with a transparent background is stored in a PDF as two images: the colors, and a separate gray mask. pdfimages writes both, so an extra gray picture next to your logo is its transparency, not a mistake.',
};
