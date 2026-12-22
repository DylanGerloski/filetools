'use strict';

module.exports = {
  slug: 'image-resize-compress',
  intro: 'Pillow does this well on any system. On a Windows PC where you cannot install anything, PowerShell can manage a JPEG on its own.',
  commands: [
    {
      shell: 'python',
      needs: ['pillow'],
      code: String.raw`from PIL import Image, ImageOps

photo = ImageOps.exif_transpose(Image.open("photo.jpg"))
photo.thumbnail((1200, 1200))
photo.convert("RGB").save("photo-small.jpg", quality=80, optimize=True)`,
      note: 'This fits the photo inside 1200 by 1200, keeps its shape, and never makes a small photo bigger. End the name in .webp for a WebP; for a PNG, take out convert("RGB") so it keeps its transparency.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`Add-Type -AssemblyName System.Drawing
$photo = [Drawing.Image]::FromFile("$PWD/photo.jpg")
if ($photo.PropertyIdList -contains 274) {      # which way up the phone was held
  $turn = @{ 3 = 'Rotate180FlipNone'; 6 = 'Rotate90FlipNone'; 8 = 'Rotate270FlipNone' }
  $side = [int]$photo.GetPropertyItem(274).Value[0]
  if ($turn[$side]) { $photo.RotateFlip($turn[$side]) }
}
$scale = [Math]::Min(1.0, 1200 / [Math]::Max($photo.Width, $photo.Height))
$width, $height = [int]($photo.Width * $scale), [int]($photo.Height * $scale)
$small = New-Object Drawing.Bitmap $photo, $width, $height
$small.Save("$PWD/photo-small.jpg", [Drawing.Imaging.ImageFormat]::Jpeg)`,
      note: 'Windows only, with nothing to install. It fits the photo inside 1200 by 1200 as well, at the quality Windows uses by default.',
    },
  ],
  gotcha: 'Phones save a photo sideways and add a tag saying which way up it goes. Most resizing scripts drop that tag, and the small copy comes out lying on its side. The exif_transpose above turns the picture itself first.',
};
