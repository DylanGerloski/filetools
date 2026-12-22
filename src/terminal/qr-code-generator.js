'use strict';

module.exports = {
  slug: 'qr-code-generator',
  intro: 'One Python package makes the code on your own machine, so a Wi-Fi password never has to go through somebody else’s website.',
  commands: [
    {
      shell: 'bash',
      needs: ['qrcode', 'pillow'],
      code: String.raw`qr --output=menu.png "https://example.com/menu"
qr --factory=svg-path --output=menu.svg "https://example.com/menu"`,
      note: 'Installing the qrcode package gives you the qr command. The SVG stays sharp at any size, so use that one for print.',
    },
    {
      shell: 'python',
      needs: ['qrcode', 'pillow'],
      code: String.raw`import re
import qrcode

def escape(text):
    return re.sub(r'([\\;,:"])', r"\\\1", text)

name, password = "Cafe; Guests", 'mocha:12"oz'
code = qrcode.make(f"WIFI:T:WPA;S:{escape(name)};P:{escape(password)};;")
code.save("wifi.png")`,
      note: 'A code that phones offer to join when they scan it.',
    },
  ],
  gotcha: 'In a Wi-Fi code, a semicolon, comma, colon, quote or backslash in the name or password needs a backslash in front of it. Without that the code still scans, but the phone reads only part of your password and fails to connect.',
};
