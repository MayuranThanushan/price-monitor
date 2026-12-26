const Offer = require('../models/Offer');
const OfferSource = require('../models/OfferSource');
const SavedOffer = require('../models/SavedOffer');
const Reminder = require('../models/Reminder');
const Saving = require('../models/Saving');
const { evaluate, compareCards, dayPlan } = require('../offers/engine');
const { visible } = require('../notify/jobs');
const service = require('../offers/service');
const { assertPublicUrl } = require('../offers/http');
const { bank: bankOf } = require('../offers/banks');
const { merchantKey, shopName } = require('../offers/parse');
const { today, addDays, isIsoDate, validMonth } = require('../offers/dates');
const { validOn } = require('../offers/engine');
const logos = require('../offers/logos');
const { need, isId, str, amount: num, escapeRe } = require('../utils/http');

const monthSaving = async (userId, day) => (await Saving.aggregate([{ $match: { userId, date: { $gte: `${day.slice(0, 7)}-01` } } }, { $group: { _id: null, n: { $sum: '$saved' } } }]))[0]?.n || 0;
const PUBLIC = '-terms -externalId -lastSeenAt -enrichedAt -createdAt -updatedAt -__v -active -userId';
const savedSet = async userId => new Set((await SavedOffer.find({ userId }).distinct('offerId')).map(String));
const flat = (e, saved) => { const { offer, ...rest } = e; return { ...offer, logo: logos.logoOf(offer), ...rest, saved: saved.has(String(offer._id)) }; };

exports.list = async (req, res) => {
  await logos.load();
  const day = today(), q = req.query, cards = req.account.cards, filter = visible(req.user.id, day);
  if (str(q.bank)) filter.bankId = str(q.bank, 40);
  if (str(q.q)) { const re = new RegExp(escapeRe(str(q.q, 60)), 'i'); filter.$and.push({ $or: [{ merchant: re }, { title: re }, { location: re }, { merchantKey: re }] }); }
  if (['credit', 'debit'].includes(q.type)) filter.cardTypes = q.type;
  if (['percent', 'cashback', 'amount', 'bogo', 'installment'].includes(q.discount)) filter.discountType = q.discount;
  const [offers, saved] = await Promise.all([Offer.find(filter).select(PUBLIC).lean(), savedSet(req.user.id)]);
  let list = offers.map(o => evaluate(o, cards, { today: day }));
  if (q.mine === '1') list = list.filter(e => e.cards.length);
  if (q.saved === '1') list = list.filter(e => saved.has(String(e.offer._id)));
  if (q.today === '1') list = list.filter(e => e.usableToday);
  const categories = {};
  for (const e of list) categories[e.offer.category] = (categories[e.offer.category] || 0) + 1;
  if (str(q.category)) list = list.filter(e => e.offer.category === q.category);
  const by = {
    best: (a, b) => b.strength - a.strength || (a.daysLeft ?? 999) - (b.daysLeft ?? 999),
    ending: (a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999) || b.strength - a.strength,
    new: (a, b) => b.offer.firstSeenAt - a.offer.firstSeenAt || b.strength - a.strength
  };
  list.sort(by[q.sort] || by.best);
  const limit = 24, pages = Math.max(1, Math.ceil(list.length / limit)), page = Math.min(pages, Math.max(1, parseInt(q.page) || 1));
  res.json({ ok: true, data: list.slice((page - 1) * limit, page * limit).map(e => flat(e, saved)), total: list.length, page, pages, categories });
};

// Some banks state "Thursdays only" on the detail page alone, so read it before recommending an
// offer. Results are stored, so each page is read once. A slow bank delays us 5 s at most.
async function confirmed(offers) {
  const docs = await Offer.find({ _id: { $in: offers.filter(o => ['hnb', 'ntb'].includes(o.source)).map(o => o._id) }, enrichedAt: null }).limit(12);
  if (!docs.length) return offers;
  let timer;
  await Promise.race([Promise.all(docs.map(d => service.enrich(d))), new Promise(r => { timer = setTimeout(r, 5000); })]);
  clearTimeout(timer);
  const fresh = new Map((await Offer.find({ _id: { $in: docs.map(d => d._id) } }).select(PUBLIC).lean()).map(o => [String(o._id), o]));
  return offers.map(o => fresh.get(String(o._id)) || o);
}
const confirmToday = async (picks, cards, day) => (await confirmed(picks.map(e => e.offer))).map(o => evaluate(o, cards, { today: day })).filter(e => e.usableToday && e.cards.length);

// For each shop someone follows: the best card today, and a better one later if there is one.
async function shopBoard(shops, offers, cards, day, saved) {
  const keys = new Set(shops.map(s => s.key)), here = await confirmed(offers.filter(o => keys.has(o.merchantKey)));
  return shops.map(s => {
    const r = compareCards(here.filter(o => o.merchantKey === s.key), cards, { today: day }), later = r.best && (!r.bestToday || r.best.strength > r.bestToday.strength) ? r.best : null;
    return { key: s.key, name: s.name, logo: logos.logoOf({ merchantKey: s.key }), today: r.bestToday && flat(r.bestToday, saved), later: later && flat(later, saved) };
  });
}

// Everything the home screen needs in one request.
exports.home = async (req, res) => {
  await logos.load();
  const day = today(), cards = req.account.cards;
  const [offers, saved, reminders, total] = await Promise.all([
    cards.length ? Offer.find({ ...visible(req.user.id, day), bankId: { $in: cards.map(c => c.bankId) } }).select(PUBLIC).lean() : [], savedSet(req.user.id),
    Reminder.find({ userId: req.user.id, status: 'pending' }).sort({ onDate: 1 }).limit(4).populate('offerId', 'merchant title bank bankId').lean(), Offer.countDocuments(visible(req.user.id, day))
  ]);
  const mine = offers.map(o => evaluate(o, cards, { today: day })).filter(e => e.cards.length && e.bestDate).sort((a, b) => b.strength - a.strength);
  // One offer per shop and at most two per category, so the list is not all hotels.
  const pick = (list, n) => { const shops = new Set(), cats = {}; return list.filter(e => { const { merchantKey: k, category: c } = e.offer; if (shops.has(k) || (cats[c] || 0) >= 2) return false; shops.add(k); cats[c] = (cats[c] || 0) + 1; return true; }).slice(0, n); };
  const limited = e => e.offer.validDates.length || e.offer.weekdays.length || e.offer.monthDays.length;
  const picks = (await confirmToday(pick(mine.filter(e => e.usableToday), 9), cards, day)).slice(0, 6);
  const shops = await shopBoard(req.account.shops, offers, cards, day, saved);
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  res.json({ ok: true, data: {
    today: day, shops, savedThisMonth: await monthSaving(req.user.id, day), cardCount: cards.length, totalOffers: total, myOffers: mine.length,
    endingCount: mine.filter(e => e.daysLeft != null && e.daysLeft <= 7).length, newCount: mine.filter(e => e.offer.firstSeenAt > weekAgo).length,
    picks: picks.map(e => flat(e, saved)),
    onlyToday: pick(mine.filter(e => e.usableToday && limited(e)), 4).map(e => flat(e, saved)),
    ending: pick(mine.filter(e => e.daysLeft != null && e.daysLeft <= 7), 5).map(e => flat(e, saved)),
    reminders: reminders.filter(r => r.offerId)
  } });
};

async function findMerchants(userId, query) {
  await logos.load();
  const q = str(query, 60);
  const match = { ...visible(userId, today()) };
  if (q) { const re = new RegExp(escapeRe(q), 'i'); match.$and.push({ $or: [{ merchant: re }, { merchantKey: re }] }); }
  const rows = await Offer.aggregate([{ $match: match }, { $group: { _id: '$merchantKey', names: { $push: '$merchant' }, category: { $first: '$category' }, banks: { $addToSet: '$bankId' }, offers: { $sum: 1 } } }, { $addFields: { bankCount: { $size: '$banks' } } }, { $sort: { bankCount: -1, offers: -1, _id: 1 } }, { $limit: 12 }]);
  return rows.map(r => ({ key: r._id, name: shopName(r.names), logo: logos.logoOf({ merchantKey: r._id }), category: r.category, offers: r.offers, banks: r.bankCount }));
}
exports.findMerchants = findMerchants;
exports.merchants = async (req, res) => res.json({ ok: true, data: await findMerchants(req.user._id, req.query.q) });

async function compareAt(query, cards, userId) {
  await logos.load();
  const key = merchantKey(str(query.merchant, 160)), day = today(), auto = query.date === 'auto';
  let date = auto ? null : str(query.date) || null;
  need(key, 'Choose a shop to compare');
  need(!date || (isIsoDate(date) && date >= day), 'Choose today or a later date');
  const amount = num(query.amount) || null;
  const [docs, saved] = await Promise.all([Offer.find({ ...visible(userId, day), merchantKey: key }), userId ? savedSet(userId) : new Set()]);
  // Minimum bills and caps live on detail pages, so read them for the few offers being compared.
  await Promise.all(docs.filter(d => cards.some(c => c.bankId === d.bankId)).slice(0, 6).map(d => service.enrich(d)));
  const offers = docs.map(d => { const o = d.toObject(); for (const k of ['terms', 'externalId', 'userId', '__v']) delete o[k]; return o; }), any = compareCards(offers, cards, { today: day, amount });
  // "auto" answers for someone at the till: today when a card works today, otherwise the best day.
  if (auto) date = any.bestToday ? day : any.best?.bestDate || null;
  const r = date ? compareCards(offers, cards, { today: day, amount, date }) : any, nextOf = id => any.perCard.find(c => c.cardId === id)?.best;
  const f = e => e && flat(e, saved);
  const have = new Set(r.perCard.filter(c => c.best).map(c => String(c.best.offer._id)));
  const missed = offers.filter(o => !cards.some(c => c.bankId === o.bankId) && !have.has(String(o._id))).map(o => evaluate(o, [], { today: day, amount, date })).filter(e => e.bestDate).sort((a, b) => (b.saving ?? 0) - (a.saving ?? 0) || b.strength - a.strength);
  const days = dayPlan(offers, cards, { today: day, amount }).map(({ date: on, best: b }) => ({ date: on, best: b && { offerId: b.offer._id, bankId: b.offer.bankId, cardId: (b.cards.find(c => c.certainty === 'yes') || b.cards[0]).id, saving: b.saving, strength: b.strength, discountType: b.offer.discountType, discountValue: b.offer.discountValue, upTo: b.offer.upTo, installmentMonths: b.offer.installmentMonths } }));
  return { key, logo: logos.logoOf({ merchantKey: key }), days, merchant: shopName(docs.map(d => d.merchant)) || str(query.merchant, 160), offerCount: docs.length, amount, date, best: f(r.best), bestToday: f(any.bestToday), bestAnyDay: f(any.best), perCard: r.perCard.map(c => ({ cardId: c.cardId, best: f(c.best), next: c.best ? null : f(nextOf(c.cardId)), others: c.others.map(f) })), otherBanks: missed.slice(0, 3).map(f) };
}
exports.compareAt = compareAt;
exports.compare = async (req, res) => { const data = await compareAt(req.query, req.account.cards, req.user.id); res.json({ ok: true, data: { ...data, following: req.account.shops.some(s => s.key === data.key) } }); };

// Days that matter: offers that run only on certain days, offers ending, and reminders.
exports.calendar = async (req, res) => {
  await logos.load();
  const month = str(req.query.month, 7) || today().slice(0, 7);
  need(validMonth(month), 'Month must look like 2026-12');
  const first = `${month}-01`, cards = req.account.cards;
  const [offers, reminders] = await Promise.all([
    cards.length ? Offer.find({ ...visible(req.user.id, first > today() ? first : today()), bankId: { $in: cards.map(c => c.bankId) } }).select(PUBLIC).lean() : [],
    Reminder.find({ userId: req.user.id, onDate: { $gte: first, $lte: `${month}-31` } }).populate('offerId', 'merchant title bank bankId').lean()
  ]);
  const mine = offers.map(o => evaluate(o, cards, {})).filter(e => e.cards.length).sort((a, b) => b.strength - a.strength);
  const brief = e => ({ _id: e.offer._id, merchant: e.offer.merchant, title: e.offer.title, bank: e.offer.bank, bankId: e.offer.bankId, logo: logos.logoOf(e.offer) });
  const days = [];
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) {
    const past = d < today();
    const special = past ? [] : mine.filter(e => (e.offer.validDates.length || e.offer.weekdays.length || e.offer.monthDays.length) && validOn(e.offer, d));
    const ending = past ? [] : mine.filter(e => e.offer.validTo === d);
    days.push({ date: d, special: { count: special.length, top: special.slice(0, 8).map(brief) }, ending: { count: ending.length, top: ending.slice(0, 8).map(brief) }, reminders: reminders.filter(r => r.onDate === d && r.offerId).map(r => ({ _id: r._id, status: r.status, offer: r.offerId })) });
  }
  res.json({ ok: true, data: { month, days } });
};

async function findVisible(req) {
  need(isId(req.params.id), 'Offer not found', 404);
  const o = await Offer.findOne({ _id: req.params.id, $or: [{ userId: null }, { userId: req.user.id }] });
  need(o, 'Offer not found', 404);
  return o;
}
exports.findVisible = findVisible;

exports.detail = async (req, res) => {
  await logos.load();
  const o = await service.enrich(await findVisible(req));
  const [saved, reminders, same] = await Promise.all([savedSet(req.user.id), Reminder.find({ userId: req.user.id, offerId: o._id }).lean(), Offer.countDocuments({ ...visible(req.user.id, today()), merchantKey: o.merchantKey, _id: { $ne: o._id } })]);
  res.json({ ok: true, data: { ...flat(evaluate(o.toObject(), req.account.cards, {}), saved), reminders, alsoAtShop: same } });
};

exports.save = async (req, res) => {
  const o = await findVisible(req);
  await SavedOffer.updateOne({ userId: req.user.id, offerId: o._id }, {}, { upsert: true });
  res.json({ ok: true });
};
exports.unsave = async (req, res) => {
  need(isId(req.params.id), 'Offer not found', 404);
  await SavedOffer.deleteOne({ userId: req.user.id, offerId: req.params.id });
  res.json({ ok: true });
};

exports.listGroupedByShop = async (req, res) => {
  const offers = await Offer.find(visible(req.user.id, today())).select(PUBLIC).sort({ highlighted: -1, createdAt: -1 }).limit(500).lean();
  const data = {};
  for (const o of offers) (data[o.merchant] = data[o.merchant] || []).push(o);
  res.json({ ok: true, data });
};

// ---- Pages a user adds for themselves ----
function readSource(b) {
  const cardType = b.cardType || 'both', out = { bank: str(b.bank, 80), cardType, bankId: bankOf(b.bankId)?.id || null, active: b.active !== false };
  need(out.bank, 'Enter the bank name');
  need(['credit', 'debit', 'both'].includes(cardType), 'Choose credit, debit or both');
  for (const k of cardType === 'both' ? ['urlCredit', 'urlDebit'] : ['url']) out[k] = assertPublicUrl(str(b[k], 500));
  return out;
}
exports.listSources = async (req, res) => res.json({ ok: true, data: await OfferSource.find({ userId: req.user.id }).sort({ createdAt: -1 }) });
exports.createSource = async (req, res) => {
  need(await OfferSource.countDocuments({ userId: req.user.id }) < 10, 'You can add up to 10 pages');
  res.status(201).json({ ok: true, data: await OfferSource.create({ userId: req.user.id, ...readSource(req.body) }) });
};
const ownSource = async req => { const s = isId(req.params.id) && await OfferSource.findOne({ _id: req.params.id, userId: req.user.id }); need(s, 'Offer source not found', 404); return s; };
exports.updateSource = async (req, res) => {
  const s = await ownSource(req);
  s.set({ url: undefined, urlCredit: undefined, urlDebit: undefined, ...readSource({ ...s.toObject(), ...req.body }) });
  await s.save();
  res.json({ ok: true, data: s });
};
exports.runSource = async (req, res) => { const s = await ownSource(req); const result = await service.runCustomSource(s); res.json({ ok: true, result, data: await OfferSource.findById(s._id) }); };
exports.removeSource = async (req, res) => {
  const s = await ownSource(req);
  await Offer.deleteMany({ source: `custom:${s._id}` });
  await s.deleteOne();
  res.json({ ok: true });
};
