'use strict';

module.exports = {
  slug: 'word-character-counter',
  intro: 'wc has been counting words since the early 1970s and is still the quickest way to do it.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`wc -w essay.txt
wc -m essay.txt
grep -oE '[.!?]+([[:space:]]|$)' essay.txt | wc -l
echo "$(( ($(wc -w < essay.txt) + 199) / 200 )) min"`,
      note: 'Words, characters, a rough count of sentences, and reading time at 200 words a minute. The line break at the end of the file counts as a character.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`Get-Content essay.txt -Raw -Encoding utf8 | Measure-Object -Word -Character`,
      note: 'Keep -Raw. Without it the line breaks are left out of the character count.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import re
from pathlib import Path

text = Path("essay.txt").read_text(encoding="utf-8")
words = len(text.split())
print("words", words)
print("characters", len(text))
print("without spaces", len("".join(text.split())))
print("sentences", len(re.findall(r"[.!?]+(?=\s|$)", text)))
print("minutes to read", -(-words // 200))`,
      note: '',
    },
  ],
  gotcha: 'wc -c is the option everyone remembers, but the c stands for bytes. An é counts as 2 and most emoji count as 4, so a text with accents looks longer than it is. Use -m for characters.',
};
