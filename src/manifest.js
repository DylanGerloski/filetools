'use strict';

const { url } = require('./site.js');
const { LIGHT } = require('./tokens.js');

/** What the site is called and can open once somebody installs it. */
function manifest() {
  return {
    id: '/',
    name: 'filetools',
    short_name: 'filetools',
    description: 'Convert, merge, compare and fix files on your own computer. Works offline.',
    start_url: url(),
    scope: url(),
    display: 'standalone',
    background_color: LIGHT['--color-bg'],
    theme_color: LIGHT['--color-bg'],
    categories: ['utilities', 'productivity', 'developer'],
    icons: [
      { src: url('icon-192.png'), sizes: '192x192', type: 'image/png' },
      { src: url('icon-512.png'), sizes: '512x512', type: 'image/png' },
      { src: url('icon-maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    // "Open with filetools" lands on the bench, which says what the file is.
    file_handlers: [{
      action: url(),
      accept: {
        'application/pdf': ['.pdf'],
        'text/csv': ['.csv', '.tsv'],
        'application/json': ['.json'],
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
        'image/heic': ['.heic', '.heif'],
        'application/xml': ['.xml'],
        'application/yaml': ['.yaml', '.yml'],
        'application/sql': ['.sql'],
        'text/plain': ['.txt', '.log'],
        'application/octet-stream': ['.dat', '.bin'],
      },
    }],
    launch_handler: { client_mode: 'focus-existing' },
    shortcuts: [
      { name: 'Merge PDF files', url: url('pdf/merge-pdf/') },
      { name: 'Compare two texts', url: url('data/text-diff/') },
      { name: 'Pipes', url: url('pipes/') },
    ],
  };
}

module.exports = { manifest };
