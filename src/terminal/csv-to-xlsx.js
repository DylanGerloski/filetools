'use strict';

module.exports = {
  slug: 'csv-to-xlsx',
  intro: 'Nothing that comes with your system writes a real .xlsx file, but one small Python package does. The choice to make is whether numbers should become numbers.',
  commands: [
    {
      shell: 'python',
      needs: ['openpyxl'],
      code: String.raw`import csv
from openpyxl import Workbook

book = Workbook()
with open("orders.csv", newline="", encoding="utf-8-sig") as f:
    for row in csv.reader(f):
        book.active.append(row)
book.save("orders.xlsx")`,
      note: 'Every cell stays text, so ZIP codes and IDs like 0042 arrive intact, but Excel will not add up a column until you convert it.',
    },
    {
      shell: 'python',
      needs: ['openpyxl'],
      code: String.raw`import csv, re
from openpyxl import Workbook

with open("orders.csv", newline="", encoding="utf-8-sig") as f:
    header, *rows = csv.reader(f)

number = re.compile(r"-?(0|[1-9]\d{0,14})(\.\d+)?")
for i in range(len(header)):
    if all(number.fullmatch(row[i]) for row in rows):
        for row in rows:
            row[i] = float(row[i]) if "." in row[i] else int(row[i])

book = Workbook()
for row in [header, *rows]:
    book.active.append(row)
book.save("orders.xlsx")`,
      note: 'A column becomes real numbers only when every value in it is a plain number. One leading zero, or one whole number of more than 15 digits, keeps that whole column as text.',
    },
  ],
  gotcha: 'openpyxl treats any text that starts with = as a formula. A cell holding =SUM(1,2) in the CSV becomes a live formula in the workbook, so check for those before you convert a file from someone you do not know.',
};
