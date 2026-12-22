// Reading XML with the browser's own parser. It never fetches anything the
// document points at and never runs anything inside it. A <!DOCTYPE> is
// refused before parsing, because entities declared there can be made to
// expand until the tab runs out of memory.

import { containsDoctype, documentToJsonValue, formatXmlParseError } from '../pure/xmlToJson.mjs';

/** @returns {import('../pure/xmlToJson.mjs').PlainXmlNode} comments and processing instructions are dropped. */
function toPlainNode(el) {
  const children = Array.from(el.childNodes).map((n) => {
    if (n.nodeType === 1) return { type: 'element', node: toPlainNode(n) };
    if (n.nodeType === 3 || n.nodeType === 4) return { type: 'text', text: n.nodeValue };
    return null;
  }).filter(Boolean);
  return { tag: el.tagName, attrs: Array.from(el.attributes, (a) => [a.name, a.value]), children };
}

/** @throws {Error} with a message for the visitor. */
export function xmlToValue(text) {
  if (containsDoctype(text)) {
    throw new Error('That XML has a <!DOCTYPE> declaration, which this tool doesn’t process (custom entities there can’t be resolved safely in every browser). Remove the <!DOCTYPE ...> line and try again.');
  }
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const problem = doc.querySelector('parsererror');
  if (problem || !doc.documentElement) throw new Error(formatXmlParseError(problem ? problem.textContent : ''));
  return documentToJsonValue(toPlainNode(doc.documentElement));
}
