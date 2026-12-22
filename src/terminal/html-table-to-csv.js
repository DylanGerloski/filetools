'use strict';

module.exports = {
  slug: 'html-table-to-csv',
  intro: 'Save the page as a file first, then let a real HTML parser find the cells. Python has one built in.',
  commands: [
    {
      shell: 'python',
      needs: [],
      code: String.raw`import csv
from html.parser import HTMLParser

class TableReader(HTMLParser):
    rows, in_cell = [], False

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.rows.append([])
        elif tag in ("td", "th"):
            self.rows[-1].append("")
            self.in_cell = True

    def handle_endtag(self, tag):
        if tag in ("td", "th", "table"):
            self.in_cell = False

    def handle_data(self, data):
        if self.in_cell:
            self.rows[-1][-1] += data

reader = TableReader()
with open("report.html", encoding="utf-8") as f:
    reader.feed(f.read())
rows = [[" ".join(cell.split()) for cell in row] for row in reader.rows]
with open("report.csv", "w", newline="", encoding="utf-8-sig") as f:
    csv.writer(f).writerows(rows)`,
      note: 'Nothing to install. Every table on the page goes into the one file, and merged cells are not expanded.',
    },
    {
      shell: 'python',
      needs: ['pandas', 'lxml'],
      code: String.raw`import pandas as pd

tables = pd.read_html("report.html", converters={"ZIP": str},
                      keep_default_na=False)
tables[0].to_csv("report.csv", index=False, encoding="utf-8-sig")`,
      note: 'Shorter, and it repeats a merged cell’s value across the cells it covers. tables[0] is the first table on the page.',
    },
  ],
  gotcha: 'pandas guesses types as it reads, so a ZIP code of 00501 becomes the number 501 with no warning. Name each column like that in converters to keep it as text.',
};
