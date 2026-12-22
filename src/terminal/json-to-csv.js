'use strict';

module.exports = {
  slug: 'json-to-csv',
  intro: 'PowerShell is enough when every record is flat. If records have objects inside them, use the Python version.',
  commands: [
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$orders = Get-Content orders.json -Raw -Encoding utf8 | ConvertFrom-Json
$columns = $orders | ForEach-Object { $_.PSObject.Properties.Name } |
  Select-Object -Unique
$orders | Select-Object $columns |
  Export-Csv orders.csv -NoTypeInformation -Encoding utf8`,
      note: 'The second line collects the column names from every record, not only the first. PowerShell 7 rewrites dates with a time in your own regional format, so use Python if you have those. If PowerShell 7 warns about -NoTypeInformation, ignore it; Windows PowerShell 5.1 still needs it.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import csv, json

def flatten(record, prefix=""):
    flat = {}
    for key, value in record.items():
        if isinstance(value, dict):
            flat.update(flatten(value, f"{prefix}{key}."))
        elif isinstance(value, (list, bool)):
            flat[prefix + key] = json.dumps(value, ensure_ascii=False)
        else:
            flat[prefix + key] = value
    return flat

with open("orders.json", encoding="utf-8") as f:
    rows = [flatten(record) for record in json.load(f)]
columns = list(dict.fromkeys(key for row in rows for key in row))
with open("orders.csv", "w", newline="", encoding="utf-8-sig") as f:
    writer = csv.DictWriter(f, columns)
    writer.writeheader()
    writer.writerows(rows)`,
      note: 'A city inside an address becomes a column called address.city. The utf-8-sig is there so Excel shows accented letters properly.',
    },
  ],
  gotcha: 'Pipe the records straight into Export-Csv and it takes its columns from the first one. A field that only turns up later is dropped without a word, and a nested object is written as @{city=Reno}.',
};
