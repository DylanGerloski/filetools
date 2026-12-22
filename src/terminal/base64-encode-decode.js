'use strict';

module.exports = {
  slug: 'base64-encode-decode',
  intro: 'Every system can already do this. The part that catches people is the newline that echo adds without saying so.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`base64 < logo.png | tr -d '\n' > logo.b64
base64 --decode < logo.b64 > logo-copy.png
printf '%s' 'hello' | base64`,
      note: 'A file to base64, back to a file, and a piece of text. The tr part keeps the result on one line: Linux wraps it every 76 characters, a Mac does not.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$bytes = [IO.File]::ReadAllBytes("$PWD/logo.png")
[Convert]::ToBase64String($bytes) | Set-Content logo.b64

$text = Get-Content logo.b64 -Raw
[IO.File]::WriteAllBytes("$PWD/logo-copy.png", [Convert]::FromBase64String($text))`,
      note: 'Keep the $PWD. These .NET calls do not follow cd, so a bare file name can point at a different folder.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import base64

text = "eyJuYW1lIjoiWm_DqyBNIn0"     # URL-safe base64, with its padding stripped
padded = text + "=" * (-len(text) % 4)
print(base64.urlsafe_b64decode(padded).decode("utf-8"))`,
      note: 'For the URL-safe kind, with - and _ in place of + and /, which usually arrives without its trailing = signs.',
    },
  ],
  gotcha: 'echo hello | base64 encodes six bytes, not five. The newline goes in too, so you get aGVsbG8K where the other side expects aGVsbG8=. Use printf instead.',
};
