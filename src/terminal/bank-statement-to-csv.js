'use strict';

module.exports = {
  slug: 'bank-statement-to-csv',
  intro: 'Statements rarely draw lines around their tables, so the dependable way is to say where each column starts. You do that once per bank.',
  commands: [
    {
      shell: 'python',
      needs: ['pdfplumber'],
      code: String.raw`import csv, re
import pdfplumber

columns = [50, 110, 300, 380, 460, 550]    # where each column starts, then the right edge
layout = {
    "vertical_strategy": "explicit",
    "explicit_vertical_lines": columns,
    "horizontal_strategy": "text",
    "intersection_x_tolerance": 50,
}
with pdfplumber.open("statement.pdf") as pdf, \
     open("transactions.csv", "w", newline="", encoding="utf-8-sig") as f:
    writer = csv.writer(f)
    for page in pdf.pages:
        for row in page.extract_table(layout) or []:
            if re.match(r"\d{1,2}/\d{1,2}", row[0] or ""):
                writer.writerow(row)`,
      note: 'Distances are in points, 72 to the inch, from the left of the page. Only rows that start with a date are kept, which also drops the header repeated on every page.',
    },
    {
      shell: 'bash',
      needs: ['poppler'],
      code: String.raw`pdftotext -layout statement.pdf - |
  awk -F'  +' -v OFS='\t' '/^ *[0-9][0-9]?\/[0-9]/ { sub(/^ +/, ""); $1 = $1; print }' \
  > transactions.tsv`,
      note: 'Quick, and fine when every row has every column filled in.',
    },
  ],
  gotcha: 'If money in and money out are separate columns, one of them is blank on every row. Splitting on spaces, as the second command does, closes that gap, so deposits and payments land in the same column with nothing to tell them apart.',
};
