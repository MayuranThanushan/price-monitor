const Offer = require('../models/Offer');
const OfferSource = require('../models/OfferSource');
const ScrapeRun = require('../models/ScrapeRun');
const adapters = require('./adapters');
const http = require('./http');
const p = require('./parse');
const { bank: bankOf, SOURCES } = require('./banks');
const { today, isIsoDate } = require('./dates');

const cut = (s, n) => p.clean(s).slice(0, n);
const httpUrl = u => /^https?:\/\//i.test(u || '') ? u.slice(0, 1000) : null;

function normalise(raw, { source, bankId, bankName, userId = null, day = today() }) {
  const title = cut(raw.title, 300), merchant = cut(raw.merchant || raw.title, 160);
  if (!raw.key || !title || !merchant) return null;
  const text = `${raw.discountText || ''} ${raw.description || ''}`;
  const cardText = `${raw.cardText || ''}`;
  const validity = p.parseValidity(raw.validityText, day);
  if (!validity.weekdays.length && !validity.validDates.length) validity.weekdays = p.parseDayLimits(`${title}. ${text}`);
  return {
    userId, source, externalId: cut(raw.key, 200), bankId, bank: bankName, merchant, merchantKey: p.merchantKey(merchant) || merchant.toLowerCase(), title,
    description: cut(raw.description, 1500), location: cut(raw.location, 200), category: p.parseCategory(raw.categoryHint, `${merchant} ${title}`),
    ...p.parseCards(/credit|debit/i.test(cardText) ? cardText : `${cardText} ${title}`),
    ...p.parseDiscount(raw.discountText || title), ...p.parseLimits(text),
    ...validity, ...(isIsoDate(raw.validFrom) ? { validFrom: raw.validFrom } : {}), ...(isIsoDate(raw.validTo) ? { validTo: raw.validTo } : {}),
    image: httpUrl(raw.image), sourceUrl: httpUrl(raw.url)
  };
}

// Writes one source's offers. If a page suddenly shows far fewer offers than before, its layout
// has probably changed, so nothing is removed and the run is marked "suspect".
async function store(source, docs, { partial = false } = {}) {
  const now = new Date();
  const unique = [...new Map(docs.filter(Boolean).map(d => [d.externalId, d])).values()];
  const before = await Offer.countDocuments({ source, active: true });
  const suspect = !unique.length || (before >= 10 && unique.length < before * 0.4);
  const known = await Offer.find({ source, externalId: { $in: unique.map(d => d.externalId) } }).select('externalId title discountValue validTo enrichedAt').lean();
  const old = new Map(known.map(k => [k.externalId, k]));
  const ops = unique.map(d => {
    const prev = old.get(d.externalId), set = { ...d, active: true, lastSeenAt: now };
    if (prev?.enrichedAt) {
      if (prev.title === d.title && prev.validTo === d.validTo) {
        // Keep limits and cards read from the detail page; the list page is less precise.
        for (const k of ['minSpend', 'maxDiscount', 'maxBill', 'cardTypes', 'networks', 'tiers', 'validFrom', 'validDates']) delete set[k];
        if (!set.weekdays?.length) delete set.weekdays;
      } else set.enrichedAt = null; // the offer changed, so read its details again
    }
    return { updateOne: { filter: { source, externalId: d.externalId }, update: { $set: set, $setOnInsert: { firstSeenAt: now } }, upsert: true } };
  });
  const res = ops.length ? await Offer.bulkWrite(ops, { ordered: false }) : { upsertedCount: 0 };
  let removed = 0;
  if (!suspect && !partial) removed = (await Offer.updateMany({ source, active: true, lastSeenAt: { $lt: now } }, { $set: { active: false } })).modifiedCount;
  return { status: suspect ? 'suspect' : partial ? 'partial' : 'ok', count: unique.length, added: res.upsertedCount, removed };
}

const running = new Set();
async function runSource(id, ctx = http) {
  const src = SOURCES.find(s => s.id === id);
  if (!src || !src.supported) throw Object.assign(new Error('This bank cannot be read automatically'), { status: 400 });
  if (running.has(id)) throw Object.assign(new Error('This bank is already being refreshed'), { status: 409 });
  running.add(id);
  const t0 = Date.now();
  let out;
  try {
    const raw = await adapters[id].scrape(ctx), b = bankOf(src.bankId);
    out = await store(id, raw.map(r => normalise(r, { source: id, bankId: b.id, bankName: b.name })), { partial: !!raw.partial });
    out.message = out.status === 'suspect' ? 'Far fewer offers than usual. Existing offers were kept; the page layout may have changed.' : out.status === 'partial' ? 'Some pages could not be read.' : '';
  } catch (e) {
    out = { status: e.name === 'BlockedError' ? 'blocked' : 'error', count: 0, added: 0, removed: 0, message: String(e.message).slice(0, 300) };
  } finally { running.delete(id); }
  await ScrapeRun.create({ source: id, ...out, ms: Date.now() - t0 });
  return { source: id, ...out };
}

async function runCustomSource(src, ctx = http) {
  const pages = src.cardType === 'both' ? [[src.urlCredit, 'credit'], [src.urlDebit, 'debit']] : [[src.url, src.cardType]];
  const docs = [];
  let error = null;
  for (const [url, type] of pages) {
    if (!url) continue;
    try {
      const raw = adapters.generic.parse(await ctx.get(url), url);
      docs.push(...raw.map(r => normalise({ ...r, key: `${type}|${r.key}`, cardText: `${type} ${r.cardText.replace(/credit|debit/gi, '')}` }, { source: `custom:${src._id}`, bankId: src.bankId || `custom-${src._id}`, bankName: src.bank, userId: src.userId })));
    } catch (e) { error = e.message; }
  }
  const result = await store(`custom:${src._id}`, docs, { partial: !!error });
  await OfferSource.updateOne({ _id: src._id }, { lastRunAt: new Date(), lastCount: result.count, lastError: error || (result.count ? '' : 'No offers were recognised on this page') });
  return { source: src.bank, ...result, message: error || '' };
}

async function expireOld(day = today()) {
  return (await Offer.updateMany({ active: true, validTo: { $ne: null, $lt: day } }, { $set: { active: false } })).modifiedCount;
}

async function runAll() {
  const ids = SOURCES.filter(s => s.supported).map(s => s.id), summary = [];
  // Different banks in parallel (3 at a time); pages of one bank stay sequential.
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (ids.length) { const id = ids.shift(); try { summary.push(await runSource(id)); } catch (e) { summary.push({ source: id, status: 'error', message: e.message }); } }
  }));
  for (const s of await OfferSource.find({ active: true })) summary.push(await runCustomSource(s));
  return { summary, expired: await expireOld() };
}

// Reads the bank's detail page the first time someone opens an offer.
async function enrich(offer, ctx = http) {
  const adapter = adapters[offer.source];
  if (!adapter?.detail || offer.enrichedAt) return offer;
  try {
    const d = await adapter.detail(ctx, offer), text = p.clean(d.text);
    if (!text) return offer;
    offer.terms = text.slice(0, 4000);
    const limits = p.parseLimits(text);
    for (const k of Object.keys(limits)) if (limits[k]) offer[k] = limits[k];
    // The opening sentence names the cards; later terms mention every card the bank has.
    const cards = p.parseCards((/eligib\w*:?\s*(.{0,120})/i.exec(text) || [])[1] || text.slice(0, 160));
    if (cards.cardTypes.length === 1) offer.cardTypes = cards.cardTypes;
    if (cards.networks.length) offer.networks = cards.networks;
    if (!offer.weekdays.length && !offer.validDates.length) offer.weekdays = p.parseDayLimits(text);
    if (isIsoDate(d.validFrom)) offer.validFrom = d.validFrom;
    offer.enrichedAt = new Date();
    await offer.save();
  } catch { /* the list data still stands */ }
  return offer;
}

module.exports = { normalise, store, runSource, runCustomSource, runAll, expireOld, enrich };
