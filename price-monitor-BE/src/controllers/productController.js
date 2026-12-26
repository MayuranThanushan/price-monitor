const Category = require('../models/Category');
const Product = require('../models/Product');
const PriceHistory = require('../models/PriceHistory');
const { need, isId } = require('../utils/http');
const scraperService = require('../services/scraperService');

exports.getByCategory = async (req, res) => {
  const categoryId = req.params.categoryId;
  need(isId(categoryId) && await Category.exists({ _id: categoryId, userId: req.user.id }), 'Tracker not found', 404);
  const products = await Product.find({ categoryId }).sort({ lastChecked: -1 });
  res.json({ ok: true, data: products });
};

exports.getHistory = async (req, res) => {
  const productId = req.params.productId;
  const product = isId(productId) && await Product.findById(productId).lean();
  need(product && await Category.exists({ _id: product.categoryId, userId: req.user.id }), 'Product not found', 404);
  const history = await PriceHistory.find({ productId }).sort({ date: 1 });
  res.json({ ok: true, data: history.map(h => ({ date: h.date, price: h.price })) });
};

exports.scrapeUserCategories = async (req, res) => {
  const categories = await Category.find({ userId: req.user.id, active: true }).lean();
  const summary = [];
  for (const cat of categories) {
    const result = await scraperService.runForCategory(cat, req.user);
    summary.push(result);
  }
  res.json({ ok: true, summary });
};
