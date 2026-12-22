'use strict';

module.exports = {
  slug: 'sort-lines',
  intro: 'sort does the work. For a CSV, lift the header off first and tell it which column to look at.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`sort names.txt > names-sorted.txt

{ head -n 1 scores.csv; tail -n +2 scores.csv | sort -t, -k2,2nr; } > scores-sorted.csv`,
      note: '-t, splits on commas, -k2,2 means column 2 and nothing after it, n is for numbers and r puts the biggest first. It splits on every comma, even one inside quotes.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`Import-Csv scores.csv | Sort-Object { [double]$_.score } -Descending |
  Export-Csv scores-sorted.csv -NoTypeInformation -Encoding utf8`,
      note: 'Reads quoted fields properly. For a text column, use Sort-Object name. If PowerShell 7 warns about -NoTypeInformation, ignore it; Windows PowerShell 5.1 still needs it.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import csv

with open("scores.csv", newline="", encoding="utf-8-sig") as f:
    header, *rows = csv.reader(f)
rows.sort(key=lambda row: float(row[1]), reverse=True)
with open("scores-sorted.csv", "w", newline="", encoding="utf-8-sig") as f:
    csv.writer(f).writerows([header, *rows])`,
      note: 'row[1] is the second column. Rows with the same score stay in their original order.',
    },
  ],
  gotcha: 'Sort without the n, or without [double], and the numbers are compared as text: 100 comes before 9 because 1 comes before 9. And plain sort on a CSV moves the header row in among the data.',
};
