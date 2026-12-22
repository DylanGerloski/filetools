'use strict';

module.exports = {
  slug: 'split-csv',
  intro: 'The split command cuts the file but leaves the header behind in the first piece. These put it at the top of every piece.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`awk -v size=1000 '
  NR == 1 { header = $0; next }
  (NR - 2) % size == 0 {
    close(file)
    file = sprintf("orders-part-%02d.csv", ++part)
    print header > file
  }
  { print > file }
' orders.csv`,
      note: 'Change size to the number of rows you want in each file. It counts lines, so use one of the others if any cell has a line break inside it.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$rows = @(Import-Csv orders.csv)
$size = 1000
for ($i = 0; $i -lt $rows.Count; $i += $size) {
  $name = 'orders-part-{0:00}.csv' -f ($i / $size + 1)
  $rows[$i..($i + $size - 1)] | Export-Csv $name -NoTypeInformation -Encoding utf8
}`,
      note: 'Reads quoted cells properly, line breaks included. If PowerShell 7 warns about -NoTypeInformation, ignore it; Windows PowerShell 5.1 still needs it.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import csv
from itertools import islice

size = 1000
with open("orders.csv", newline="", encoding="utf-8-sig") as f:
    rows = csv.reader(f)
    header = next(rows)
    part = 1
    while chunk := list(islice(rows, size)):
        name = f"orders-part-{part:02d}.csv"
        with open(name, "w", newline="", encoding="utf-8-sig") as out:
            csv.writer(out).writerows([header, *chunk])
        part += 1`,
      note: 'Reads one piece at a time, so it copes with a file too big to open. If your importer stumbles over the first column name, write the pieces as plain utf-8.',
    },
  ],
  gotcha: 'split -l counts lines, and a CSV row is not always one line. A cell with a line break in it, such as an address or a comment, can be cut in half, which damages the end of one file and the start of the next.',
};
