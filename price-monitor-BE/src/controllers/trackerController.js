// Trackers and categories are the same thing: a shop page whose prices are watched.
// They used to be two collections, and trackers saved here were never read by the scraper.
const Category = require('../models/Category');
const Product = require('../models/Product');
const PriceHistory = require('../models/PriceHistory');
const { assertPublicUrl } = require('../offers/http');
const { need, isId, str, amount } = require('../utils/http');

const out = c => ({ ...c.toObject(), name: c.label });
function read(b, partial) {
  const u = {};
  if (!partial || b.name !== undefined || b.label !== undefined) { u.label = str(b.name || b.label, 100); need(u.label, 'Enter a name'); }
  if (!partial || b.baseUrl !== undefined) u.baseUrl = assertPublicUrl(str(b.baseUrl, 500));
  if (b.maxPrice !== undefined) { u.maxPrice = b.maxPrice === null || b.maxPrice === '' ? null : amount(b.maxPrice); need(b.maxPrice === null || b.maxPrice === '' || u.maxPrice !== null, 'Enter a valid target price'); }
  if (b.keywords !== undefined) { need(Array.isArray(b.keywords) && b.keywords.length <= 10, 'Use up to 10 keywords'); u.keywords = b.keywords.map(k => str(k, 40)).filter(Boolean); }
  if (b.active !== undefined) { need(typeof b.active === 'boolean', 'active must be true or false'); u.active = b.active; }
  return u;
}
const own = async req => { const c = isId(req.params.id) && await Category.findOne({ _id: req.params.id, userId: req.user.id }); need(c, 'Tracker not found', 404); return c; };

exports.list = async (req, res) => res.json({ ok: true, data: (await Category.find({ userId: req.user.id }).sort({ createdAt: -1 })).map(out) });
exports.get = async (req, res) => res.json({ ok: true, data: out(await own(req)) });
exports.create = async (req, res) => {
  need(await Category.countDocuments({ userId: req.user.id }) < 25, 'You can have up to 25 trackers');
  res.status(201).json({ ok: true, data: out(await Category.create({ userId: req.user.id, ...read(req.body, false) })) });
};
exports.update = async (req, res) => { const c = await own(req); c.set(read(req.body, true)); await c.save(); res.json({ ok: true, data: out(c) }); };
exports.remove = async (req, res) => {
  const c = await own(req), ids = await Product.find({ categoryId: c._id }).distinct('_id');
  await PriceHistory.deleteMany({ productId: { $in: ids } });
  await Product.deleteMany({ categoryId: c._id });
  await c.deleteOne();
  res.json({ ok: true });
};
