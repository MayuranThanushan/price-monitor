const crypto = require('crypto');
const jobs = require('../jobs/scheduler');
const Reminder = require('../models/Reminder');
const ScrapeRun = require('../models/ScrapeRun');
const offers = require('../offers/service');
const { SOURCES, bank: bankOf } = require('../offers/banks');
const parse = require('../offers/parse');
const { isIsoDate, today } = require('../offers/dates');
const { eraseUser } = require('./authController');
const { need, isId, str, amount } = require('../utils/http');
const emailService = require('../services/emailService');
const User = require('../models/User');
const Alert = require('../models/Alert');
const Offer = require('../models/Offer');
const Tracker = require('../models/Category');

// A full run takes minutes, longer than most hosts keep a request open, so it continues in the background.
exports.runScrape = async (req, res) => {
  const started = jobs.start('scrape');
  res.status(started ? 202 : 409).json({ ok: started, ...(started ? { message: 'Refresh started' } : { error: 'A refresh is already running' }) });
};

exports.testEmail = async (req, res) => {
  const { to } = req.body;
  if (!to) return res.status(400).json({ ok: false, error: 'to required' });
  try { await emailService.sendEmail({ to: str(to), type: 'test' }); } catch (e) { return res.status(502).json({ ok: false, error: `Email failed: ${e.message}` }); }
  res.json({ ok: true });
};

// Verify email transport configuration
exports.verifyEmail = async (_req, res) => {
  const result = await emailService.verifyTransport();
  if (!result.ok) return res.status(500).json({ ok: false, error: result.error });
  res.json({ ok: true, message: 'Email transport verified' });
};

// List all users (admin only)
exports.listUsers = async (req, res) => {
  const users = await User.find({}).select('name email role createdAt phoneVerified cards').sort({ createdAt: -1 });
  res.json({ ok: true, data: users });
};

// Aggregate alerts across all users
exports.listAllAlerts = async (req, res) => {
  const alerts = await Alert.find({}).sort({ createdAt: -1 }).limit(500);
  res.json({ ok: true, data: alerts });
};

// Aggregate offers (assuming Offer model holds offers independent of user)
exports.listAllOffers = async (req, res) => {
  const filter = req.query.source === 'manual' ? { source: 'manual' } : {};
  res.json({ ok: true, data: await Offer.find(filter).sort({ createdAt: -1 }).limit(500) });
};

// Aggregate trackers (categories) across all users
exports.listAllTrackers = async (req, res) => {
  const trackers = await Tracker.find({}).sort({ createdAt: -1 }).limit(500);
  res.json({ ok: true, data: trackers });
};

// Reset all users and optionally seed provided users (secured via seedAuth)
exports.resetUsers = async (req, res) => {
  need(process.env.ALLOW_USER_RESET === 'true', 'This is switched off. It deletes every account.', 403);
  const { users = [] } = req.body || {};
  await User.deleteMany({});
  const created = [];
  for (const u of users) {
    if (!u.email || !u.password) continue; // skip invalid entries
    try {
      const doc = await User.create({
        name: u.name,
        email: u.email,
        password: u.password,
        role: u.role === 'admin' ? 'admin' : 'user'
      });
      created.push({ id: doc._id, email: doc.email, role: doc.role });
    } catch (e) {
      // ignore individual creation errors to allow bulk processing
    }
  }
  res.json({ ok: true, deletedAll: true, seededCount: created.length, users: created });
};

// Delete a single user by id (admin only)
exports.deleteUser = async (req, res) => {
  const { id } = req.params;
  if (!id) return res.status(400).json({ ok: false, error: 'id required' });
  if (req.user && String(req.user.id) === String(id)) {
    return res.status(400).json({ ok: false, error: 'Cannot delete your own account via admin endpoint.' });
  }
  const deleted = isId(id) && await User.findById(id);
  if (!deleted) return res.status(404).json({ ok: false, error: 'User not found' });
  await eraseUser(deleted._id);
  res.json({ ok: true, deleted: { id: deleted._id, email: deleted.email } });
};

// Update a user (admin only)
exports.updateUser = async (req, res) => {
  const { id } = req.params;
  if (!id) return res.status(400).json({ ok: false, error: 'id required' });
  const user = await User.findById(id);
  if (!user) return res.status(404).json({ ok: false, error: 'User not found' });
  const { name, email, role, password, timeZone } = req.body || {};
  if (email) { need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(email)), 'Enter a valid email address'); user.email = str(email).toLowerCase(); }
  need(!password || (typeof password === 'string' && password.length >= 8), 'Use a password of 8 characters or more');
  need(!role || role === user.role || String(user._id) !== String(req.user.id), 'You cannot change your own role');
  if (name !== undefined) user.name = name;
  if (role) {
    if (!['user','admin'].includes(role)) return res.status(400).json({ ok: false, error: 'Invalid role' });
    user.role = role;
  }
  if (timeZone !== undefined) user.timeZone = timeZone;
  if (password) user.password = password; // will hash via pre-save hook
  await user.save();
  res.json({ ok: true, user: user.safe() });
};

// Reset a user's password and email them a temporary one (admin only)
exports.resetPassword = async (req, res) => {
  const { id } = req.params;
  if (!id) return res.status(400).json({ ok: false, error: 'id required' });
  const user = await User.findById(id);
  if (!user) return res.status(404).json({ ok: false, error: 'User not found' });
  const temp = 'TMP-' + crypto.randomBytes(9).toString('base64url');
  try {
    // Send first: if the email fails, the old password keeps working.
    await emailService.sendEmail({
      to: user.email,
      type: 'reset_password_admin',
      data: { temp, name: user.name }
    });
  } catch (e) {
    return res.status(500).json({ ok: false, error: 'Email failed to send' });
  }
  user.password = temp;
  await user.save();
  res.json({ ok: true, message: 'Temporary password emailed' });
};

exports.listEndpoints = async (_req, res) => res.json({ ok: true, data: require('../data/endpoints') });

// Force resend latest alert email (admin helper)
exports.resendLatestAlertEmail = async (req, res) => {
  const latest = await Alert.findOne({}).sort({ createdAt: -1 }).populate('userId');
  if (!latest) return res.status(404).json({ ok: false, error: 'No alerts found' });
  const user = latest.userId;
  try {
    const subject = `Price Monitor Alert — ${latest.productTitle}`;
    const to = user?.email || process.env.EMAIL_USER;
    let text;
    if (latest.type === 'drop') {
      text = `Price drop: ${latest.oldPrice} -> ${latest.newPrice}\nLink: ${latest.productUrl}`;
    } else {
      text = `Price below threshold: ${latest.newPrice}\nLink: ${latest.productUrl}`;
    }
    await emailService.sendEmail({ to, type: 'alert_single', data: { title: latest.productTitle, type: latest.type, oldPrice: latest.oldPrice, newPrice: latest.newPrice, url: latest.productUrl, name: user?.name } });
    latest.emailedAt = new Date();
    await latest.save();
    res.json({ ok: true, alertId: latest._id, emailedAt: latest.emailedAt });
  } catch (e) {
    res.status(500).json({ ok: false, error: 'Failed to send email' });
  }
};

// Health of every bank source: last run, last success and what is live now.
exports.listBankSources = async (_req, res) => {
  const [runs, counts] = await Promise.all([
    ScrapeRun.aggregate([{ $sort: { createdAt: -1 } }, { $group: { _id: '$source', last: { $first: '$$ROOT' }, okAt: { $max: { $cond: [{ $in: ['$status', ['ok', 'partial']] }, '$createdAt', null] } } } }]),
    Offer.aggregate([{ $match: { active: true, userId: null, $or: [{ validTo: null }, { validTo: { $gte: today() } }] } }, { $group: { _id: { s: '$source', b: '$bankId' }, n: { $sum: 1 } } }])
  ]);
  const byId = Object.fromEntries(runs.map(r => [r._id, r]));
  const data = SOURCES.map(s => ({ ...s, live: counts.filter(c => c._id.s === s.id).reduce((t, c) => t + c.n, 0), manual: counts.filter(c => c._id.s === 'manual' && c._id.b === s.id).reduce((t, c) => t + c.n, 0), last: byId[s.id]?.last || null, okAt: byId[s.id]?.okAt || null }));
  res.json({ ok: true, data, running: jobs.isRunning('scrape') });
};
exports.runBankSource = async (req, res) => {
  const src = SOURCES.find(s => s.id === req.params.id);
  need(src?.supported, 'This bank cannot be read automatically');
  offers.runSource(src.id).catch(e => console.error('Bank refresh failed:', e.message));
  res.status(202).json({ ok: true, message: 'Refresh started' });
};

// Offers typed in by an admin, for banks whose sites cannot be read.
function readOffer(b) {
  const bank = bankOf(str(b.bankId, 40)), title = str(b.title, 300), merchant = str(b.merchant, 160);
  need(bank, 'Choose a bank'); need(title && merchant, 'Enter the shop and the offer');
  for (const k of ['validFrom', 'validTo']) need(!b[k] || isIsoDate(b[k]), 'Dates must look like 2026-12-31');
  need(!b.validFrom || !b.validTo || b.validFrom <= b.validTo, 'The end date is before the start date');
  need(!b.sourceUrl || /^https?:\/\//i.test(b.sourceUrl), 'The link must start with https://');
  const types = ['credit', 'debit'].filter(t => Array.isArray(b.cardTypes) && b.cardTypes.includes(t));
  return { bankId: bank.id, bank: bank.name, title, merchant, merchantKey: parse.merchantKey(merchant) || merchant.toLowerCase(), description: str(b.description, 1500), category: parse.CATEGORY_LABELS[b.category] ? b.category : parse.parseCategory('', `${merchant} ${title}`),
    ...parse.parseDiscount(title), ...parse.parseCards(title), ...(types.length ? { cardTypes: types } : {}), minSpend: amount(b.minSpend) || null, maxDiscount: amount(b.maxDiscount) || null, validFrom: b.validFrom || null, validTo: b.validTo || null,
    weekdays: Array.isArray(b.weekdays) ? [...new Set(b.weekdays)].filter(d => Number.isInteger(d) && d >= 0 && d <= 6) : [], sourceUrl: str(b.sourceUrl, 500) || null };
}
exports.createOffer = async (req, res) => res.status(201).json({ ok: true, data: await Offer.create({ source: 'manual', externalId: crypto.randomUUID(), ...readOffer(req.body) }) });
exports.updateOffer = async (req, res) => {
  const o = isId(req.params.id) && await Offer.findOneAndUpdate({ _id: req.params.id, source: 'manual' }, readOffer(req.body), { returnDocument: 'after' });
  need(o, 'Only offers added by hand can be edited', 404);
  res.json({ ok: true, data: o });
};
exports.deleteOffer = async (req, res) => {
  const o = isId(req.params.id) && await Offer.findOneAndDelete({ _id: req.params.id, source: 'manual' });
  need(o, 'Only offers added by hand can be deleted', 404);
  await Reminder.deleteMany({ offerId: o._id });
  res.json({ ok: true });
};
