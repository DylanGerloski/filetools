'use strict';

module.exports = {
  slug: 'xml-to-json',
  intro: 'There is no single right way to turn XML into JSON. These follow the most common habit: attributes get an @ in front, and repeated tags become a list.',
  commands: [
    {
      shell: 'python',
      needs: ['xmltodict'],
      code: String.raw`import json
import xmltodict

with open("orders.xml", "rb") as f:
    data = xmltodict.parse(f)
with open("orders.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)`,
      note: '',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`$xml = New-Object Xml.XmlDocument
$xml.Load("$PWD/orders.xml")
[Newtonsoft.Json.JsonConvert]::SerializeXmlNode($xml.DocumentElement, 'Indented') |
  Set-Content orders.json`,
      note: 'PowerShell 7, which comes with the library this uses.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import json
import xml.etree.ElementTree as ET

def convert(node):
    result = {"@" + name: value for name, value in node.attrib.items()}
    for child in node:
        value = convert(child)
        if child.tag not in result:
            result[child.tag] = value
        elif isinstance(result[child.tag], list):
            result[child.tag].append(value)
        else:
            result[child.tag] = [result[child.tag], value]
    text = (node.text or "").strip()
    if text and result:
        result["#text"] = text
    return result or text

root = ET.parse("orders.xml").getroot()
print(json.dumps({root.tag: convert(root)}, ensure_ascii=False, indent=2))`,
      note: 'Nothing to install. Text that comes after a nested tag is left out, so it suits data rather than documents.',
    },
  ],
  gotcha: 'An order with two items gives you a list, and an order with one item gives you a single object. Code written against the first breaks on the second. With xmltodict, pass force_list=("item",) to get a list every time.',
};
