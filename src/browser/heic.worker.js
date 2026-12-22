// Turns one HEIC photo into plain pixels, away from the page, so a big photo
// does not freeze it. libheif is the decoder most of the open-source world uses.

import libheif from '../vendor/libheif/libheif-bundle.mjs';
import { displayP3ToSrgb, isDisplayP3 } from '../pure/displayP3.mjs';

const ready = libheif();

self.onmessage = async ({ data: { id, bytes } }) => {
  try {
    const { HeifDecoder } = await ready;
    const file = new Uint8Array(bytes);
    const photos = new HeifDecoder().decode(file);
    const photo = photos.find((p) => p.is_primary()) || photos[0];
    if (!photo) throw new Error('unreadable');
    const width = photo.get_width();
    const height = photo.get_height();
    const pixels = await new Promise((resolve, reject) => {
      photo.display({ data: new Uint8ClampedArray(width * height * 4), width, height }, (done) => (done ? resolve(done.data) : reject(new Error('unreadable'))));
    });
    photos.forEach((p) => p.free());
    if (isDisplayP3(file)) displayP3ToSrgb(pixels);
    self.postMessage({ id, width, height, pixels }, [pixels.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};
