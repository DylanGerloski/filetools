'use strict';

module.exports = {
  slug: 'url-encode-decode',
  intro: 'Encode the piece that goes into the URL, not the whole URL. Encode it all and the slashes and the colon after https are encoded too.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`printf '%s' 'tea & cake 24/7' |
  perl -pe 's/([^A-Za-z0-9._~-])/sprintf("%%%02X", ord($1))/ge'

printf '%s' 'tea%20%26%20cake' | perl -pe 's/%([0-9A-Fa-f]{2})/chr(hex($1))/ge'`,
      note: 'Perl is already there on a Mac, on most Linux systems and in Git Bash. Accented letters work in both directions.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`[Uri]::EscapeDataString('tea & cake 24/7')
[Uri]::UnescapeDataString('tea%20%26%20cake')`,
      note: '',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`from urllib.parse import quote, unquote, unquote_plus

print(quote("tea & cake 24/7", safe=""))
print(unquote("tea%20%26%20cake"))
print(unquote_plus("tea+%26+cake"))`,
      note: 'Use unquote_plus for text from a web form or a query string, where a space is often written as +.',
    },
  ],
  gotcha: 'Without safe="", Python’s quote leaves every / as it is, because it assumes you are encoding a path. A value such as 24/7 then goes into your URL with a real slash in it.',
};
