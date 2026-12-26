// What a visitor can see before signing up. Cards sent here are compared and forgotten.
const mongoose = require('mongoose');
const Offer = require('../models/Offer');
const { BANKS } = require('../offers/banks');
const { TIERS } = require('../offers/parse');
const { visible } = require('../notify/jobs');
const { today } = require('../offers/dates');
const { findMerchants, compareAt } = require('./offerController');
const { readCard } = require('./cardController');
const { need } = require('../utils/http');

exports.summary = async (_req, res) => {
  const counts = await Offer.aggregate([{ $match: visible(null, today()) }, { $group: { _id: '$bankId', n: { $sum: 1 } } }]), n = Object.fromEntries(counts.map(c => [c._id, c.n]));
  const banks = BANKS.map(b => ({ id: b.id, name: b.name, short: b.short, color: b.color, types: b.types, networks: b.networks, offers: n[b.id] || 0 }));
  res.set('Cache-Control', 'public, max-age=300').json({ ok: true, data: { banks, tiers: TIERS, offers: counts.reduce((t, c) => t + c.n, 0), shops: await findMerchants(null, '') } });
};
exports.merchants = async (req, res) => res.json({ ok: true, data: await findMerchants(null, req.query.q) });
exports.compare = async (req, res) => {
  const list = Array.isArray(req.body.cards) ? req.body.cards : [];
  need(list.length && list.length <= 6, 'Choose between 1 and 6 cards');
  const cards = list.map(c => ({ _id: new mongoose.Types.ObjectId(), ...readCard(c || {}) }));
  res.json({ ok: true, data: { ...await compareAt(req.body, cards, null), cards } });
};
