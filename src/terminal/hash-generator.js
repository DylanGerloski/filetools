'use strict';

module.exports = {
  slug: 'hash-generator',
  intro: 'Every system ships with this. Most of the time you are checking a download against the hash its maker published, so there is a line for that too.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`shasum -a 256 installer.dmg
openssl md5 installer.dmg
printf '%s' 'hello' | shasum -a 256

published=2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824
echo "$published  installer.dmg" | shasum -a 256 -c`,
      note: 'A file, the same file in MD5, and a piece of text; -a also takes 1, 384 and 512. The last line prints OK when the download matches what was published, and it needs both spaces before the file name. If your Linux has no shasum, sha256sum does the same job.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`Get-FileHash installer.dmg -Algorithm SHA256 | Format-List

$published = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'
(Get-FileHash installer.dmg).Hash -eq $published`,
      note: 'The last line prints True when the file matches. PowerShell shows hashes in capitals, but -eq does not mind. SHA1, SHA384, SHA512 and MD5 work the same way.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import hashlib
from pathlib import Path

data = Path("installer.dmg").read_bytes()
for name in ("md5", "sha1", "sha256", "sha384", "sha512"):
    print(name, hashlib.new(name, data).hexdigest())`,
      note: 'All five at once. This reads the whole file into memory, so for a file of many gigabytes use one of the others.',
    },
  ],
  gotcha: 'echo hello | shasum -a 256 gives the hash of “hello” plus a newline, which is a completely different value. That is the usual reason a hash from a terminal does not match one from a website.',
};
