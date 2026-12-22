'use strict';

module.exports = {
  slug: 'xlsx-to-json',
  intro: 'Read the sheet with openpyxl, use the first row as the field names, and write the rest out as records.',
  commands: [
    {
      shell: 'python',
      needs: ['openpyxl'],
      code: String.raw`import json
from openpyxl import load_workbook

book = load_workbook("orders.xlsx", data_only=True)
result = {}
for sheet in book.worksheets:
    if sheet.sheet_state == "visible":
        header, *rows = sheet.iter_rows(values_only=True)
        result[sheet.title] = [dict(zip(header, row)) for row in rows]
with open("orders.json", "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=2, default=lambda d: d.isoformat())`,
      note: 'Every visible sheet, each under its own name. Numbers stay numbers, and dates come out as 2026-08-15T00:00:00.',
    },
    {
      shell: 'python',
      needs: ['pandas', 'openpyxl'],
      code: String.raw`import pandas as pd

table = pd.read_excel("orders.xlsx", sheet_name="Orders",
                      keep_default_na=False, na_values=[""])
table.to_json("orders.json", orient="records", date_format="iso",
              force_ascii=False, indent=2)`,
      note: 'One sheet, as a plain list of records. The keep_default_na part keeps a cell that says NA from turning into null.',
    },
  ],
  gotcha: 'A cell that shows 00501 in Excel often holds the number 501 with a display format that adds the zeros. Every script reads what the cell holds, so the zeros vanish. If they matter, set the column to Text in Excel before you type the codes in.',
};
