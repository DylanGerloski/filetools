'use strict';

/** Where to reach the maker and how to chip in. Every page takes them from here. */

const CONTACT_EMAIL = 'kilnend2@gmail.com';
const REPO_URL = 'https://github.com/DylanGerloski/filetools';
const X_HANDLE = 'AnnealKiln';
const X_URL = `https://x.com/${X_HANDLE}`;

// src/browser/supportNote.js repeats these, because a browser cannot load this
// file. test/links.test.mjs keeps the two alike.
const SUPPORT_LINKS = [
  { name: 'PayPal', href: 'https://www.paypal.com/donate/?business=BFB6PNMNNCWZ6&no_recurring=0&currency_code=USD' },
  { name: 'Ko-fi', href: 'https://ko-fi.com/flavaa' },
  { name: 'Buy Me a Coffee', href: 'https://buymeacoffee.com/dylanger254' },
];

module.exports = { CONTACT_EMAIL, REPO_URL, X_HANDLE, X_URL, SUPPORT_LINKS };
