'use strict';

module.exports = {
  slug: 'json-minify-beautify',
  intro: 'Python comes with a JSON formatter you can call straight from the shell.',
  commands: [
    {
      shell: 'bash',
      needs: ['python3'],
      code: String.raw`python3 -m json.tool --no-ensure-ascii orders.json pretty.json
python3 -m json.tool --no-ensure-ascii --compact orders.json small.json`,
      note: 'Add --indent 2 if you prefer two spaces to four. Without --no-ensure-ascii, every accented letter is rewritten as a code such as \\u00e9. These options need Python 3.9 or newer. Python also rewrites 1.50 as 1.5.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$json = [Text.Json.JsonDocument]::Parse((Get-Content orders.json -Raw))
$style = [Text.Json.JsonSerializerOptions]::new()
$style.Encoder = [Text.Encodings.Web.JavaScriptEncoder]::UnsafeRelaxedJsonEscaping
[Text.Json.JsonSerializer]::Serialize($json, $style) | Set-Content small.json

$style = [Text.Json.JsonSerializerOptions]::new($style)
$style.WriteIndented = $true
[Text.Json.JsonSerializer]::Serialize($json, $style) | Set-Content pretty.json`,
      note: 'PowerShell 7. Longer than ConvertFrom-Json and ConvertTo-Json, but it leaves every value exactly as it was. The Encoder line keeps accented letters readable.',
    },
  ],
  gotcha: 'ConvertFrom-Json | ConvertTo-Json looks like a formatter, but it stops three levels down and writes anything deeper as text such as @{c=}. Add -Depth 100. In PowerShell 7 it also moves times with an offset into your own time zone.',
};
