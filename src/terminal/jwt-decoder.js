'use strict';

module.exports = {
  slug: 'jwt-decoder',
  intro: 'A JWT is two pieces of JSON in URL-safe base64, then a signature. You can read it without any key, and so can anyone else who has it.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: `payload=$(cut -d. -f2 token.txt | tr '_-' '/+')
while [ $(( \${#payload} % 4 )) -ne 0 ]; do payload="$payload="; done
printf '%s' "$payload" | base64 --decode`,
      note: 'Use -f1 for the header.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$part = (Get-Content token.txt -Raw).Trim().Split('.')[1]
$part = $part.Replace('-', '+').Replace('_', '/')
while ($part.Length % 4) { $part += '=' }
[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($part))`,
      note: '',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import base64, json
from datetime import datetime, timezone
from pathlib import Path

parts = Path("token.txt").read_text().strip().split(".")
header, claims = (
    json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))
    for part in parts[:2]
)
print(json.dumps([header, claims], ensure_ascii=False, indent=2))
if "exp" in claims:
    print("expires", datetime.fromtimestamp(claims["exp"], tz=timezone.utc))`,
      note: 'None of these check the signature. They tell you what a token says, not whether to believe it.',
    },
  ],
  gotcha: 'Pipe the middle part straight into base64 --decode and it often stops with “invalid input”, or cuts the end off. JWTs use - and _ where base64 has + and /, and they leave off the = padding, so both have to be put back first.',
};
