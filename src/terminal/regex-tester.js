'use strict';

module.exports = {
  slug: 'regex-tester',
  intro: 'To try a pattern on a real file, search with it and print only what matched. Each of these has its own dialect, and that is where most surprises come from.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`grep -noE '[0-9]{4}-[0-9]{2}-[0-9]{2}' server.log`,
      note: 'Prints the line number and then each match. Drop the o to see the whole line.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$pattern = '(?<day>\d{4}-\d{2}-\d{2}) (?<level>ERROR|WARN)'
Select-String -Path server.log -Pattern $pattern -AllMatches -CaseSensitive |
  ForEach-Object { $_.Matches } |
  ForEach-Object { '{0}  {1}' -f $_.Groups['day'].Value, $_.Groups['level'].Value }`,
      note: 'Shows named groups. Select-String ignores case unless you add -CaseSensitive, and finds only the first match on each line unless you add -AllMatches.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import re
from pathlib import Path

text = Path("server.log").read_text(encoding="utf-8")
for match in re.finditer(r"(?P<day>\d{4}-\d{2}-\d{2}) (?P<level>ERROR|WARN)", text):
    print(match.start(), match.group(0), match.groupdict())`,
      note: 'Python writes a named group as (?P<name>...). JavaScript and PowerShell leave out the P.',
    },
  ],
  gotcha: 'On Linux, grep -E does not know \\d. It reads it as the letter d, so \\d finds the d in “upload” and misses every number. Write [0-9] instead, which works everywhere.',
};
