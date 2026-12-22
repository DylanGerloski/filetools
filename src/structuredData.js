'use strict';

/**
 * schema.org JSON-LD builders. Every function returns a ready-to-embed
 * `<script type="application/ld+json">...</script>` string via
 * jsonLdScript() so escaping happens in exactly one place.
 */

const { SITE_NAME, absoluteUrl } = require('./site.js');
const { CONTACT_EMAIL, X_URL } = require('./links.js');

function jsonLdScript(obj) {
  const json = JSON.stringify(obj).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

function stripHtmlToText(html) {
  return String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * @param {Array<{name:string, url:string}>} crumbs in order, first to last.
 */
function breadcrumbJsonLd(crumbs) {
  return jsonLdScript({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  });
}

/** Who stands behind the site. One object, reused, so the graph agrees with itself. */
const MAKER = {
  '@type': 'Person',
  '@id': absoluteUrl('#maker'),
  name: 'Dylan',
  url: absoluteUrl(),
  email: `mailto:${CONTACT_EMAIL}`,
  sameAs: ['https://github.com/DylanGerloski', X_URL, 'https://builtittheycome.substack.com'],
};

/**
 * @param {{name:string, description:string, url:string, image?:string,
 *   datePublished?:string, dateModified?:string, features?:string[]}} app
 */
function softwareApplicationJsonLd({
  name, description, url, image, datePublished, dateModified, features,
}) {
  return jsonLdScript({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    description,
    url,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires a current web browser with JavaScript.',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    ...(image ? { image } : {}),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
    ...(features && features.length ? { featureList: features } : {}),
    isPartOf: { '@type': 'WebSite', '@id': absoluteUrl('#website') },
    creator: MAKER,
  });
}

/**
 * Google stopped showing FAQ rich results in 2026. The markup stays because it
 * is still a clean, machine-readable copy of what the page says.
 * @param {Array<{q:string, answerHtml:string}>} faqs
 */
function faqPageJsonLd(faqs) {
  return jsonLdScript({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: stripHtmlToText(f.answerHtml) },
    })),
  });
}

function itemList(items) {
  return {
    '@type': 'ItemList',
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem', position: i + 1, name: item.name, url: item.url,
    })),
  };
}

/** @param {{name:string, description:string, url:string, items:Array<{name:string, url:string}>}} page */
function collectionPageJsonLd({
  name, description, url, items,
}) {
  return jsonLdScript({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url,
    isPartOf: { '@type': 'WebSite', '@id': absoluteUrl('#website') },
    mainEntity: itemList(items),
  });
}

/** Tells search engines what to call the site. People type the name both ways. */
function websiteJsonLd() {
  return jsonLdScript({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': absoluteUrl('#website'),
    name: SITE_NAME,
    alternateName: ['File Tools', 'usefiletools', 'usefiletools.com'],
    url: absoluteUrl(),
    inLanguage: 'en',
    publisher: MAKER,
  });
}

/** Every tool, for the home page. @param {object[]} tools the TOOLS registry. */
function toolListJsonLd(tools) {
  return jsonLdScript({
    '@context': 'https://schema.org',
    ...itemList(tools.map((t) => ({ name: t.h1, url: absoluteUrl(`${t.category}/${t.slug}/`) }))),
  });
}

module.exports = {
  jsonLdScript,
  stripHtmlToText,
  breadcrumbJsonLd,
  softwareApplicationJsonLd,
  faqPageJsonLd,
  collectionPageJsonLd,
  websiteJsonLd,
  toolListJsonLd,
};
