'use strict';

module.exports = {
  slug: 'pdf-to-csv',
  intro: 'A PDF does not store tables, only text at positions on a page. These work the table out again, so check the result against the original.',
  commands: [
    {
      shell: 'python',
      needs: ['pdfplumber'],
      code: String.raw`import csv
import pdfplumber

with pdfplumber.open("report.pdf") as pdf, \
     open("report.csv", "w", newline="", encoding="utf-8-sig") as f:
    writer = csv.writer(f)
    for page in pdf.pages:
        for table in page.extract_tables():
            writer.writerows(table)`,
      note: 'For tables with lines drawn around the cells.',
    },
    {
      shell: 'python',
      needs: ['pdfplumber'],
      code: String.raw`import csv
import pdfplumber

by_text = {"vertical_strategy": "text", "horizontal_strategy": "text"}
with pdfplumber.open("prices.pdf") as pdf, \
     open("prices.csv", "w", newline="", encoding="utf-8-sig") as f:
    writer = csv.writer(f)
    for page in pdf.pages:
        for row in page.extract_table(by_text) or []:
            if any(row):
                writer.writerow(row)`,
      note: 'For tables with no lines. It goes by how the words line up, so a heading above the table can end up in the first rows.',
    },
    {
      shell: 'bash',
      needs: ['poppler'],
      code: String.raw`pdftotext -layout prices.pdf - |
  awk -F'  +' -v OFS='\t' 'NF > 1 { sub(/^ +/, ""); $1 = $1; print }' > prices.tsv`,
      note: 'Treats two or more spaces in a row as a column break. The result uses tabs, which Excel and Sheets both open.',
    },
  ],
  gotcha: 'pdfplumber looks for drawn lines unless you tell it otherwise. On a table that has none, the first script finds nothing, writes an empty file and reports no error.',
};
