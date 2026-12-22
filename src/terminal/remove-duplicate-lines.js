'use strict';

module.exports = {
  slug: 'remove-duplicate-lines',
  intro: 'One short awk line keeps the first copy of each line and leaves the order alone. It is worth memorizing.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`awk '!seen[$0]++' emails.txt > unique.txt

awk '!seen[tolower($0)]++' emails.txt > unique-any-case.txt`,
      note: 'The second line also treats Ada@example.com and ada@example.com as the same.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$seen = New-Object 'Collections.Generic.HashSet[string]'
Get-Content emails.txt -Encoding utf8 | Where-Object { $seen.Add($_) } |
  Set-Content unique.txt -Encoding utf8`,
      note: 'Sort-Object -Unique looks simpler, but it reorders the list and ignores case.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`with open("emails.txt", encoding="utf-8") as f:
    lines = f.read().splitlines()
with open("unique.txt", "w", encoding="utf-8") as f:
    f.write("\n".join(dict.fromkeys(lines)) + "\n")`,
      note: '',
    },
  ],
  gotcha: 'uniq on its own only removes copies that sit right next to each other. sort -u catches them all, but it puts the file in a new order, and on a CSV the header row gets sorted in with the data.',
};
