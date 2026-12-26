const { BANKS, bank } = require('../offers/banks');
const { TIERS, CATEGORY_LABELS } = require('../offers/parse');
const Offer = require('../models/Offer');
const { today } = require('../offers/dates');
const { need, str } = require('../utils/http');

exports.catalog = async (_req, res) => {
  const counts = await Offer.aggregate([{ $match: { active: true, userId: null, $or: [{ validTo: null }, { validTo: { $gte: today() } }] } }, { $group: { _id: '$bankId', n: { $sum: 1 } } }]);
  const n = Object.fromEntries(counts.map(c => [c._id, c.n]));
  res.json({ ok: true, data: { banks: BANKS.map(({ source, ...b }) => ({ ...b, automatic: !!source, offers: n[b.id] || 0 })), tiers: TIERS, categories: CATEGORY_LABELS } });
};

exports.readCard = readCard;
function readCard(body) {
  const b = bank(str(body.bankId, 40));
  need(b, 'Choose a bank from the list');
  need(b.types.includes(body.type), `${b.name} card type must be ${b.types.join(' or ')}`);
  need(b.networks.includes(body.network), 'Choose the logo printed on your card');
  need(!body.tier || TIERS.includes(body.tier), 'Choose a card level from the list');
  const nickname = str(body.nickname, 40);
  need(!/(?:\d[ -]?){12,}/.test(nickname), 'Do not enter your card number. A name such as "Blue HNB card" is enough.');
  return { bankId: b.id, type: body.type, network: body.network, tier: body.tier || '', nickname };
}

exports.list = async (req, res) => res.json({ ok: true, data: req.account.cards });
exports.create = async (req, res) => {
  need(req.account.cards.length < 20, 'You can add up to 20 cards');
  const card = readCard(req.body);
  need(!req.account.cards.some(c => ['bankId', 'type', 'network', 'tier'].every(k => c[k] === card[k])), 'You already added this card', 409);
  req.account.cards.push(card);
  await req.account.save();
  res.status(201).json({ ok: true, data: req.account.cards });
};
exports.update = async (req, res) => {
  const c = req.account.cards.id(req.params.id);
  need(c, 'Card not found', 404);
  c.set(readCard(req.body));
  await req.account.save();
  res.json({ ok: true, data: req.account.cards });
};
exports.remove = async (req, res) => {
  const c = req.account.cards.id(req.params.id);
  need(c, 'Card not found', 404);
  c.deleteOne();
  await req.account.save();
  res.json({ ok: true, data: req.account.cards });
};
