'use strict';

module.exports = {
  slug: 'text-case-converter',
  intro: 'Upper and lower case are built in everywhere. The naming styles need a rule for where one word ends and the next begins.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`tr '[:lower:]' '[:upper:]' < columns.txt

sed -E -e 's/([a-z0-9])([A-Z])/\1_\2/g' \
       -e 's/[^A-Za-z0-9]+/_/g' -e 's/^_+|_+$//g' columns.txt |
  tr '[:upper:]' '[:lower:]'`,
      note: 'The first is UPPERCASE and the second is snake_case, for names in plain English letters.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$text = (Get-Culture).TextInfo
Get-Content columns.txt -Encoding utf8 | ForEach-Object {
  $text.ToTitleCase($_.ToLower())
}`,
      note: 'Title Case. Without ToLower first, a word already in capitals is taken for an acronym and left alone.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import re

edge = re.compile(r"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])")
with open("columns.txt", encoding="utf-8") as f:
    for line in f:
        words = re.findall(r"[^\W_]+", edge.sub(" ", line).lower())
        titled = [word.capitalize() for word in words]
        print("_".join(words))                           # snake_case
        print("-".join(words))                           # kebab-case
        print("".join(words[:1] + titled[1:]))           # camelCase
        print(" ".join(titled))                          # Title Case`,
      note: 'Splits customerID, order_date and “Ship To” into words the same way, and keeps accented letters.',
    },
  ],
  gotcha: 'On Linux, tr works one byte at a time and skips accented letters, so café becomes CAFé. In Python, the built-in .title() has its own habit: don’t turns into Don’T.',
};
