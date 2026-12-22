'use strict';

// Ad slots and the AdSense loader, both gated by src/adConfig.js. Placement
// rule: never above or beside the drop zone. Callers only place a slot after
// the FAQ (in-content) or in the footer.

const adConfig = require('./adConfig.js');

/**
 * @param {'inContent'|'footer'} slotName
 * @returns {string} an <aside class="ad-slot"> block when adConfig.enabled
 *   is true and this slot has a real slot id, with the standard responsive
 *   AdSense unit. Otherwise an empty string -- a disabled build renders no
 *   ad markup at all rather than an empty placeholder box.
 */
function adSlot(slotName) {
  const slotId = adConfig.slots[slotName];
  if (!adConfig.enabled || !slotId) return '';
  return `<aside class="ad-slot" aria-label="Advertisement">
  <span class="ad-slot-label">Advertisement</span>
  <ins class="adsbygoogle" style="display:block" data-ad-client="${adConfig.client}" data-ad-slot="${slotId}" data-ad-format="auto" data-full-width-responsive="true"></ins>
  <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
</aside>`;
}

/**
 * @returns {string} the async adsbygoogle.js Auto ads loader <script> tag,
 *   or an empty string while ads are switched off in src/adConfig.js.
 */
function adsScriptTag() {
  if (!adConfig.enabled) return '';
  return `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adConfig.client}" crossorigin="anonymous"></script>`;
}

module.exports = { adSlot, adsScriptTag };
