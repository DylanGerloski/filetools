'use strict';

module.exports = {
  slug: 'file-type-identifier',
  intro: 'On a Mac or Linux there has been a command for this since the seventies. It is called file, and it is where this page got the idea.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`file mystery
file --brief --mime-type mystery
head -c 16 mystery | od -An -tx1`,
      note: 'What it is in words, the same thing as a MIME type, and the first 16 bytes for you to look up in the table on this page.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$bytes = [IO.File]::ReadAllBytes("$PWD\mystery")
[BitConverter]::ToString($bytes, 0, 16)`,
      note: 'Windows has nothing like file, so this prints the first 16 bytes to look up. If it starts with 25-50-44-46, it is a PDF.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`with open("mystery", "rb") as f:
    head = f.read(16)
print(head.hex(" "))
print(head)`,
      note: 'The second line shows the readable characters, which often spell out the answer.',
    },
  ],
  gotcha: 'The type column in a file manager, and mimetypes in Python, only look at the name. Call a PDF photo.jpg and both will tell you it is a picture.',
};
