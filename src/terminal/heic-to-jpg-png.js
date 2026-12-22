'use strict';

module.exports = {
  slug: 'heic-to-jpg-png',
  intro: 'Two Python packages open iPhone photos on any system, and then a whole folder is a short loop.',
  commands: [
    {
      shell: 'python',
      needs: ['pillow', 'pillow-heif'],
      code: String.raw`from pathlib import Path
from PIL import Image
from pillow_heif import register_heif_opener

register_heif_opener()
for path in Path(".").iterdir():
    if path.suffix.lower() in (".heic", ".heif"):
        Image.open(path).convert("RGB").save(path.with_suffix(".jpg"), quality=90)`,
      note: 'Change .jpg to .png for lossless copies. The date and location stored in the photo are left behind.',
    },
    {
      shell: 'python',
      needs: ['pillow', 'pillow-heif'],
      code: String.raw`from PIL import Image
from pillow_heif import register_heif_opener

register_heif_opener()
photo = Image.open("IMG_0412.HEIC")
photo.convert("RGB").save("IMG_0412.jpg", quality=90, exif=photo.getexif())`,
      note: 'The same for one photo, keeping the date it was taken, the camera and the location. Leave exif out before you post it anywhere public.',
    },
  ],
  gotcha: 'iPhones name their files IMG_0412.HEIC, in capitals. On Linux a search for *.heic does not match those, so the script runs, finds nothing and says nothing. That is why the first one lowers the ending before it looks.',
};
