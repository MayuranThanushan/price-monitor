// Most banks publish the shop's logo with an offer, but not all. One bank's logo is reused for the
// same shop at the others.
const Offer = require('../models/Offer');

const BEST = ['peoples', 'boc', 'ntb', 'amex', 'amana', 'seylan']; // these publish logos; the rest publish photos
let map = new Map(), readAt = 0;
async function load() {
  if (Date.now() - readAt < 10 * 60000 && process.env.NODE_ENV !== 'test') return map;
  const rows = await Offer.find({ active: true, userId: null, image: /^https:/, source: { $in: BEST } }).select('merchantKey image source').lean();
  const next = new Map();
  for (const r of rows.sort((a, b) => BEST.indexOf(a.source) - BEST.indexOf(b.source))) if (!next.has(r.merchantKey)) next.set(r.merchantKey, r.image);
  map = next; readAt = Date.now();
  return map;
}
const logoOf = o => (BEST.includes(o.source) && /^https:/.test(o.image || '') ? o.image : map.get(o.merchantKey)) || null;
module.exports = { load, logoOf };
