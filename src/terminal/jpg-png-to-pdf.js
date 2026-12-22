'use strict';

module.exports = {
  slug: 'jpg-png-to-pdf',
  intro: 'img2pdf is made for this: one page per image, in the order you name them, and the photos are not re-compressed.',
  commands: [
    {
      shell: 'bash',
      needs: ['img2pdf'],
      code: String.raw`img2pdf receipt-1.jpg receipt-2.png --output receipts.pdf`,
      note: 'A JPEG goes in exactly as it is, byte for byte, and a photo taken with the phone upright gets an upright page.',
    },
    {
      shell: 'python',
      needs: ['pillow'],
      code: String.raw`from PIL import Image, ImageOps

pages = []
for name in ["receipt-1.jpg", "logo.png"]:
    image = ImageOps.exif_transpose(Image.open(name)).convert("RGBA")
    page = Image.new("RGB", image.size, "white")
    page.paste(image, mask=image)
    pages.append(page)
pages[0].save("receipts.pdf", save_all=True, append_images=pages[1:], resolution=144)`,
      note: 'Puts each image on a white background, so transparent parts come out white. Unlike img2pdf, it does re-compress photos.',
    },
  ],
  gotcha: 'The short version most people copy, Image.open(name).convert("RGB"), throws the transparency away rather than filling it in, and a logo on a clear background often lands in the PDF on a black one.',
};
