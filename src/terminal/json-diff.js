'use strict';

module.exports = {
  slug: 'json-diff',
  intro: 'Sort the keys on both sides, print them the same way, and an ordinary diff becomes a JSON diff.',
  commands: [
    {
      shell: 'bash',
      needs: ['python3'],
      code: String.raw`diff <(python3 -m json.tool --sort-keys old.json) \
     <(python3 -m json.tool --sort-keys new.json)`,
      note: 'No output means the two are the same, whatever order their keys were in.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import json

def compare(old, new, path="$"):
    if isinstance(old, dict) and isinstance(new, dict):
        for key in sorted(old.keys() | new.keys()):
            if key not in new:
                print(f"removed {path}.{key}")
            elif key not in old:
                print(f"added {path}.{key} = {json.dumps(new[key])}")
            else:
                compare(old[key], new[key], f"{path}.{key}")
    elif old != new:
        print(f"changed {path}: {json.dumps(old)} -> {json.dumps(new)}")

with open("old.json", encoding="utf-8") as a, open("new.json", encoding="utf-8") as b:
    compare(json.load(a), json.load(b))`,
      note: 'Prints the path to each difference. A list that changed is shown whole, before and after. Python counts true and 1 as equal, and false and 0, so a change between those does not show.',
    },
  ],
  gotcha: 'With the diff version, adding a key at the end of an object also marks the line above it as changed, because that line gained a comma. The value on it is the same as before.',
};
