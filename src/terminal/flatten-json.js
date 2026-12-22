'use strict';

module.exports = {
  slug: 'flatten-json',
  intro: 'It takes one small function that calls itself. If you want a spreadsheet of records at the end, pandas has it built in.',
  commands: [
    {
      shell: 'python',
      needs: [],
      code: String.raw`import json

def flatten(value, path=""):
    if isinstance(value, dict) and value:
        children = value.items()
    elif isinstance(value, list) and value:
        children = enumerate(value)
    else:
        return {path: value}
    flat = {}
    for key, child in children:
        flat.update(flatten(child, f"{path}.{key}" if path else str(key)))
    return flat

with open("order.json", encoding="utf-8") as f:
    print(json.dumps(flatten(json.load(f)), ensure_ascii=False, indent=2))`,
      note: 'List items get their position as a key, so the first role becomes roles.0.',
    },
    {
      shell: 'python',
      needs: ['pandas'],
      code: String.raw`import json
import pandas as pd

with open("orders.json", encoding="utf-8") as f:
    table = pd.json_normalize(json.load(f))
table.to_csv("orders.csv", index=False, encoding="utf-8-sig")`,
      note: 'For a list of records: one row each, one column per nested field. Lists stay together in a single cell.',
    },
  ],
  gotcha: 'If a single record is missing a whole-number field, pandas turns that entire column into decimals, so a quantity of 3 comes out as 3.0.',
};
