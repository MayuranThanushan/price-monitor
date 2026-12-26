const Saving = require('../models/Saving');
const { today, isIsoDate, addDays } = require('../offers/dates');
const { need, isId, str, amount } = require('../utils/http');

exports.list = async (req, res) => {
  const items = await Saving.find({ userId: req.user.id }).sort({ date: -1, createdAt: -1 }).limit(1000).lean();
  const months = [];
  let m = today().slice(0, 7);
  for (let i = 0; i < 6; i++) { months.unshift(m); m = addDays(`${m}-01`, -1).slice(0, 7); }
  const sum = list => list.reduce((t, x) => t + x.saved, 0);
  res.json({ ok: true, data: { items: items.slice(0, 100), total: sum(items), thisMonth: sum(items.filter(x => x.date.startsWith(today().slice(0, 7)))), months: months.map(k => ({ month: k, saved: sum(items.filter(x => x.date.startsWith(k))) })) } });
};
exports.create = async (req, res) => {
  const date = str(req.body.date) || today(), merchant = str(req.body.merchant, 160), spent = amount(req.body.spent), saved = amount(req.body.saved);
  need(merchant, 'Enter the shop name');
  need(isIsoDate(date) && date <= today(), 'Choose today or an earlier date');
  need(spent !== null && saved !== null, 'Enter the bill and the amount you saved');
  need(saved <= spent, 'The amount saved cannot be more than the bill');
  res.status(201).json({ ok: true, data: await Saving.create({ userId: req.user.id, date, merchant, spent, saved, cardLabel: str(req.body.cardLabel, 80) }) });
};
exports.remove = async (req, res) => {
  const r = isId(req.params.id) && await Saving.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  need(r, 'Entry not found', 404);
  res.json({ ok: true });
};
