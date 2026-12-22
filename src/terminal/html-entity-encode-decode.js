'use strict';

module.exports = {
  slug: 'html-entity-encode-decode',
  intro: 'Encoding is five replacements in the right order. Decoding has more than two thousand names to know, so let a library do that half.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g' \
    -e 's/"/\&quot;/g' -e "s/'/\&#39;/g" snippet.html > escaped.html`,
      note: 'Encoding only. The ampersand has to go first.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`[Net.WebUtility]::HtmlEncode((Get-Content snippet.html -Raw -Encoding utf8))
[Net.WebUtility]::HtmlDecode('&lt;b&gt;Caf&eacute;&lt;/b&gt; &copy; 2026')`,
      note: 'Western European letters such as é are encoded as well, as numbers: &#233;. Others, such as ł, are left alone.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import html
from pathlib import Path

source = Path("snippet.html").read_text(encoding="utf-8")
escaped = html.escape(source)
Path("escaped.html").write_text(escaped, encoding="utf-8")
print(html.unescape("&lt;b&gt;Caf&eacute;&lt;/b&gt; &copy; 2026"))`,
      note: '',
    },
  ],
  gotcha: 'Replace < before & and you encode your own encoding: the &lt; you just wrote turns into &amp;lt;, and readers see the characters &lt; on the page instead of a <.',
};
