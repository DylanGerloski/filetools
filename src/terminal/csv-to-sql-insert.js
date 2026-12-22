'use strict';

module.exports = {
  slug: 'csv-to-sql-insert',
  intro: 'A few lines of script turn each row into an INSERT. The one thing to get right is the quoting.',
  commands: [
    {
      shell: 'python',
      needs: [],
      code: String.raw`import csv

def literal(value):
    return "NULL" if value == "" else "'" + value.replace("'", "''") + "'"

with open("customers.csv", newline="", encoding="utf-8-sig") as f, \
     open("customers.sql", "w", encoding="utf-8") as out:
    rows = csv.reader(f)
    columns = ", ".join(f'"{name}"' for name in next(rows))
    for row in rows:
        values = ", ".join(literal(value) for value in row)
        print(f"INSERT INTO customers ({columns}) VALUES ({values});", file=out)`,
      note: 'Every value goes in as quoted text, and the database converts it for number and date columns. On MySQL, swap the double quotes around the column names for backticks.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`Import-Csv customers.csv | ForEach-Object {
  $names = ($_.PSObject.Properties.Name | ForEach-Object { '"' + $_ + '"' }) -join ', '
  $values = ($_.PSObject.Properties.Value | ForEach-Object {
    if ($_ -eq '') { 'NULL' } else { "'" + $_.Replace("'", "''") + "'" }
  }) -join ', '
  "INSERT INTO customers ($names) VALUES ($values);"
} | Set-Content customers.sql -Encoding utf8`,
      note: 'Windows PowerShell 5.1 starts the file with a byte order mark, which some database tools refuse; PowerShell 7 does not.',
    },
  ],
  gotcha: 'Paste values between quotes without escaping them and the first customer called O’Brien ends the string early, so the statement fails. Doubling the apostrophe, as both scripts do, is the standard fix. MySQL also reads a backslash as an escape, so double those as well if your data has Windows paths in it.',
};
