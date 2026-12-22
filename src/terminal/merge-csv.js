'use strict';

module.exports = {
  slug: 'merge-csv',
  intro: 'If every file has the same columns in the same order, one line of awk does it. If they differ, match the columns by name.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`awk 'FNR > 1 || NR == 1' january.csv february.csv > all.csv`,
      note: 'Keeps the first file’s header and skips the header of every file after it. It does not look at the names, so the columns have to match.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$rows = Import-Csv january.csv, february.csv
$columns = $rows | ForEach-Object { $_.PSObject.Properties.Name } |
  Select-Object -Unique
$rows | Select-Object $columns |
  Export-Csv all.csv -NoTypeInformation -Encoding utf8`,
      note: 'Matches columns by name and leaves a blank where a file does not have one. PowerShell ignores case here, so Email and email end up in one column. It prints a red “already exists” error for each row when that happens, but the file is right. If PowerShell 7 warns about -NoTypeInformation, ignore it; Windows PowerShell 5.1 still needs it.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import csv

rows = []
for name in ["january.csv", "february.csv"]:
    with open(name, newline="", encoding="utf-8-sig") as f:
        rows += csv.DictReader(f)
columns = list(dict.fromkeys(column for row in rows for column in row))
with open("all.csv", "w", newline="", encoding="utf-8-sig") as f:
    writer = csv.DictWriter(f, columns)
    writer.writeheader()
    writer.writerows(rows)`,
      note: 'Matches columns by name too, and here Email and email are different columns. utf-8-sig helps Excel show accented letters; write plain utf-8 if another program stumbles over the first column name.',
    },
  ],
  gotcha: 'cat january.csv february.csv leaves the second header sitting in the middle of your data. Worse, if the first file does not end with a line break, its last row and that header are joined into one line. In PowerShell, Import-Csv piped straight into Export-Csv drops any column the first file does not have.',
};
