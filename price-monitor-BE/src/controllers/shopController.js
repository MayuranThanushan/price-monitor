const Offer = require('../models/Offer');
const { merchantKey, shopName } = require('../offers/parse');
const { need, str } = require('../utils/http');

const list = u => u.shops.map(({ key, name }) => ({ key, name }));
exports.list = async (req, res) => res.json({ ok: true, data: list(req.account) });
exports.add = async (req, res) => {
  const u = req.account, name = str(req.body.merchant, 160), key = merchantKey(name);
  need(key, 'Choose a shop');
  if (!u.shops.some(s => s.key === key)) {
    need(u.shops.length < 12, 'You can follow up to 12 shops');
    const known = await Offer.distinct('merchant', { merchantKey: key, active: true, userId: null });
    u.shops.push({ key, name: shopName(known) || name });
    await u.save();
  }
  res.status(201).json({ ok: true, data: list(u) });
};
exports.remove = async (req, res) => {
  const u = req.account;
  u.shops = u.shops.filter(s => s.key !== req.params.key);
  await u.save();
  res.json({ ok: true, data: list(u) });
};
