'use strict';

module.exports = {
  slug: 'transpose-csv',
  intro: 'In Python this is one function call. awk can do it too, as long as no cell has a comma inside quotes.',
  commands: [
    {
      shell: 'python',
      needs: [],
      code: String.raw`import csv
from itertools import zip_longest

with open("survey.csv", newline="", encoding="utf-8-sig") as f:
    rows = list(csv.reader(f))
with open("survey-flipped.csv", "w", newline="", encoding="utf-8-sig") as f:
    csv.writer(f).writerows(zip_longest(*rows, fillvalue=""))`,
      note: '',
    },
    {
      shell: 'bash',
      needs: [],
      code: String.raw`awk -F, '
  { sub(/\r$/, ""); for (i = 1; i <= NF; i++) cell[i, NR] = $i }
  NF > width { width = NF }
  END {
    for (i = 1; i <= width; i++) {
      line = cell[i, 1]
      for (r = 2; r <= NR; r++) line = line "," cell[i, r]
      print line
    }
  }
' survey.csv > survey-flipped.csv`,
      note: 'For simple files only. The sub at the start removes Windows line endings, which would otherwise end up in the middle of a row.',
    },
  ],
  gotcha: 'The version you will see most often is zip(*rows), and it stops at the shortest row. If one row is missing its last cell, that whole column disappears from the result with no error. zip_longest fills the gap with a blank instead.',
};
