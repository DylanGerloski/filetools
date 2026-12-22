'use strict';

module.exports = {
  slug: 'compare-csv',
  intro: 'For a quick look, sort both files and diff them. To see which cell changed in which row, match the rows by a key column first.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`diff <(sort old.csv) <(sort new.csv)`,
      note: 'Lines marked < are only in the old file, lines marked > only in the new one. Sorting first means a row that just moved is not reported.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$old = Import-Csv old.csv
$new = Import-Csv new.csv
Compare-Object $old $new -Property sku, name, price -CaseSensitive |
  Sort-Object sku, SideIndicator |
  Export-Csv changes.csv -NoTypeInformation -Encoding utf8`,
      note: 'List every column you care about after -Property. Leave out -CaseSensitive and a change from Rent to rent goes unreported. If PowerShell 7 warns about -NoTypeInformation, ignore it; Windows PowerShell 5.1 still needs it.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import csv

def load(name):
    with open(name, newline="", encoding="utf-8-sig") as f:
        return {row["sku"]: row for row in csv.DictReader(f)}

old, new = load("old.csv"), load("new.csv")
for sku in sorted(old.keys() | new.keys()):
    if sku not in new:
        print("removed", sku)
    elif sku not in old:
        print("added", sku)
    else:
        for column, before in old[sku].items():
            after = new[sku].get(column)
            if after != before:
                print(f"changed {sku} {column}: {before} -> {after}")`,
      note: 'Swap sku for a column whose value is different in every row, such as an ID or an email address.',
    },
  ],
  gotcha: 'diff compares text, not data. If one program writes "Mug" in quotes and another writes Mug without them, diff calls every row changed even though no value is different.',
};
