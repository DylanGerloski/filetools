'use strict';

module.exports = {
  slug: 'uuid-generator',
  intro: 'PowerShell and Python both have this built in. Change the number to get as many as you need.',
  commands: [
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`1..10 | ForEach-Object { [guid]::NewGuid().ToString() }`,
      note: 'Random version 4 IDs, the right choice for most things.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`1..10 | ForEach-Object { [guid]::CreateVersion7().ToString() }`,
      note: 'PowerShell 7.5 or newer. Version 7 IDs start with the time, so they sort in roughly the order you made them. That suits a database key.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import uuid

for _ in range(10):
    print(uuid.uuid4())

print(uuid.uuid5(uuid.NAMESPACE_URL, "https://example.com/menu"))`,
      note: 'The last line is version 5: the same name always gives the same ID, on any machine.',
    },
  ],
  gotcha: 'Python’s uuid.uuid1() builds the ID from the time and, on most computers, the hardware address of your network card. Anyone who sees the ID can read both back out of it, so prefer uuid4 for anything public.',
};
