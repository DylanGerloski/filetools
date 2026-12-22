'use strict';

// One switch for all advertising.
//
// enabled: false  no Google script loads anywhere, every page ships the
//                 strict Content-Security-Policy in src/shell.js, and the
//                 how-this-works and privacy pages say there are no ads.
// enabled: true   the AdSense Auto ads loader comes back on every page, the
//                 policy loosens to let it run, any slot id below renders,
//                 and those two pages describe the ads instead.
//
// ads.txt and the google-adsense-account meta tag stay either way, so the
// approved AdSense account keeps recognising the site while this is off.
module.exports = {
  enabled: false,
  client: 'ca-pub-9767914878112531',
  slots: {
    inContent: null,
    footer: null,
  },
};
