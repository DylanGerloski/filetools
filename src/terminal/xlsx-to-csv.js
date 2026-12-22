'use strict';

module.exports = {
  slug: 'xlsx-to-csv',
  intro: 'An .xlsx file is a zip full of XML, so you need something that knows how to read it. openpyxl is small and works without Excel.',
  commands: [
    {
      shell: 'python',
      needs: ['openpyxl'],
      code: String.raw`import csv
from openpyxl import load_workbook

book = load_workbook("orders.xlsx", data_only=True)
for sheet in book.worksheets:
    if sheet.sheet_state == "visible":
        with open(f"{sheet.title}.csv", "w", newline="", encoding="utf-8-sig") as f:
            csv.writer(f).writerows(sheet.iter_rows(values_only=True))`,
      note: 'One CSV for each visible sheet, named after it.',
    },
    {
      shell: 'python',
      needs: ['pandas', 'openpyxl'],
      code: String.raw`import pandas as pd

table = pd.read_excel("orders.xlsx", sheet_name="Orders", dtype=str,
                      keep_default_na=False)
table.to_csv("orders.csv", index=False, encoding="utf-8-sig")`,
      note: 'One sheet by name. Leave out sheet_name for the first one. Without keep_default_na=False, a cell that says NA or None would come out empty.',
    },
  ],
  gotcha: 'Two silent ones. Without data_only=True, openpyxl gives you the formula, =B2*C2, instead of the answer. Without dtype=str, pandas turns a whole-number column with one empty cell into decimals, so 12 comes out as 12.0.',
};
