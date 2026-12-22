'use strict';

module.exports = {
  slug: 'word-frequency-counter',
  intro: 'This is the classic shell pipeline. Doug McIlroy published one much like it in 1986, six short commands in answer to a program that ran to several pages.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`tr -s '[:space:][:punct:]' '\n' < essay.txt | grep . |
  tr '[:upper:]' '[:lower:]' |
  sort | uniq -c | sort -k1,1nr -k2 | head -n 20`,
      note: 'One word per line, lower case, sort so that copies sit together, count them, biggest first. It splits a word at a straight apostrophe or a hyphen. Curly quotes can stay stuck to a word on Linux, so use one of the others if your text has them.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$text = (Get-Content essay.txt -Raw -Encoding utf8).ToLower()
[regex]::Matches($text, "[\p{L}\p{N}]+(['\u2019-][\p{L}\p{N}]+)*") |
  Group-Object Value |
  Sort-Object @{ Expression = 'Count'; Descending = $true }, Name |
  Select-Object -First 20 Count, Name`,
      note: 'Keeps don’t and well-known as single words.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import re
from collections import Counter
from pathlib import Path

text = Path("essay.txt").read_text(encoding="utf-8").lower()
words = re.findall(r"[^\W_]+(?:['\u2019-][^\W_]+)*", text)
for word, count in Counter(words).most_common(20):
    print(count, word)`,
      note: '',
    },
  ],
  gotcha: 'Many copies of this pipeline start with tr -cs A-Za-z, which treats everything outside plain English letters as a gap. café is counted as caf, and naïve becomes two words, na and ve.',
};
