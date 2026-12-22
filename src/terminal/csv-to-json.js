'use strict';

module.exports = {
  slug: 'csv-to-json',
  intro: 'PowerShell does this in one line and Python in a few. Both keep every value as text, so a code like 0042 keeps its zeros.',
  commands: [
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`ConvertTo-Json @(Import-Csv orders.csv) | Set-Content orders.json -Encoding utf8`,
      note: 'The @( ) keeps the result a list even when the file has only one row. Windows PowerShell 5.1 puts a byte order mark at the start of the file, which some JSON parsers refuse; PowerShell 7 does not.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import csv, json

with open("orders.csv", newline="", encoding="utf-8-sig") as f:
    rows = list(csv.DictReader(f))
with open("orders.json", "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False, indent=2)`,
      note: '',
    },
  ],
  gotcha: 'When Excel saves “CSV UTF-8” it starts the file with an invisible byte order mark. Open that as plain utf-8 in Python and the first column is no longer called order_id, so looking it up fails. The utf-8-sig above removes the mark.',
};
