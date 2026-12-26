const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Reminder = require('../models/Reminder');
const SavedOffer = require('../models/SavedOffer');
const Saving = require('../models/Saving');
const OfferSource = require('../models/OfferSource');
const Category = require('../models/Category');
const Product = require('../models/Product');
const PriceHistory = require('../models/PriceHistory');
const Alert = require('../models/Alert');
const Offer = require('../models/Offer');
const emailService = require('../services/emailService');
const { need, str } = require('../utils/http');

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const emailOf = v => { const e = str(v, 200).toLowerCase(); need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e), 'Enter a valid email address'); return e; };
const checkPassword = v => need(typeof v === 'string' && v.length >= 8 && Buffer.byteLength(v) <= 72, 'Use a password of 8 to 72 characters');

function signToken(user) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured. Please set JWT_SECRET in your environment or .env file');
  return jwt.sign({ id: user._id, role: user.role, tv: user.tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}
const session = user => ({ ok: true, token: signToken(user), user: { id: user._id, email: user.email, name: user.name, role: user.role } });

// Anyone can create a customer account. Admins are made with `npm run create-admin` or by another admin.
exports.register = async (req, res) => {
  need(process.env.ALLOW_REGISTRATION !== 'false', 'New accounts are closed at the moment', 403);
  const email = emailOf(req.body.email);
  checkPassword(req.body.password);
  need(!(await User.exists({ email })), 'An account with this email already exists', 409);
  const user = await User.create({ name: str(req.body.name, 80), email, password: req.body.password });
  res.status(201).json(session(user));
};

exports.login = async (req, res) => {
  const email = str(req.body.email).toLowerCase(), password = typeof req.body.password === 'string' ? req.body.password : '';
  need(email && password, 'Enter your email and password');
  const user = await User.findOne({ email });
  need(user && await user.comparePassword(password), 'That email and password do not match');
  res.json(session(user));
};

exports.me = async (req, res) => res.json({ ok: true, user: req.account.safe() });

exports.update = async (req, res) => {
  const user = req.account, { name, email, password, currentPassword, timeZone, notify } = req.body;
  if (name !== undefined) user.name = str(name, 80);
  if (timeZone !== undefined) user.timeZone = str(timeZone, 60);
  const newEmail = email !== undefined ? emailOf(email) : user.email;
  if (password || newEmail !== user.email) {
    need(typeof currentPassword === 'string' && await user.comparePassword(currentPassword), 'Enter your current password to make this change');
    if (newEmail !== user.email) need(!(await User.exists({ email: newEmail })), 'An account with this email already exists', 409);
    user.email = newEmail;
    if (password) { checkPassword(password); user.password = password; }
  }
  if (notify && typeof notify === 'object') {
    if (Array.isArray(notify.channels)) user.notify.channels = ['email', 'push', 'sms', 'whatsapp'].filter(c => notify.channels.includes(c));
    if (notify.hour !== undefined) { need(Number.isInteger(notify.hour) && notify.hour >= 0 && notify.hour <= 23, 'Choose an hour from 0 to 23'); user.notify.hour = notify.hour; }
    if (notify.digest !== undefined) { need(['off', 'daily', 'weekly'].includes(notify.digest), 'Choose off, daily or weekly'); user.notify.digest = notify.digest; }
  }
  await user.save();
  res.json({ ok: true, user: user.safe(), token: signToken(user) });
};

// Always gives the same answer, so nobody can find out who has an account.
// The old password keeps working until the link is used.
exports.forgotPassword = async (req, res) => {
  const email = emailOf(req.body.email);
  const user = await User.findOne({ email });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.reset = { hash: sha(token), expiresAt: new Date(Date.now() + 30 * 60000) };
    await user.save();
    const link = `${(process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '')}/reset-password#${token}`;
    emailService.sendEmail({ to: email, type: 'reset_link', data: { name: user.name, link } }).catch(e => console.error('Reset email failed:', e.message));
  }
  res.json({ ok: true, message: 'If that email has an account, a reset link is on its way.' });
};

exports.resetPassword = async (req, res) => {
  const token = str(req.body.token, 100);
  checkPassword(req.body.password);
  const user = token && await User.findOne({ 'reset.hash': sha(token), 'reset.expiresAt': { $gt: new Date() } });
  need(user, 'This link has expired or was already used. Ask for a new one.');
  user.password = req.body.password;
  user.reset = undefined;
  await user.save();
  res.json(session(user));
};

async function eraseUser(userId) {
  const cats = await Category.find({ userId }).distinct('_id'), products = await Product.find({ categoryId: { $in: cats } }).distinct('_id');
  await PriceHistory.deleteMany({ productId: { $in: products } });
  await Product.deleteMany({ categoryId: { $in: cats } });
  await Promise.all([Reminder, SavedOffer, Saving, OfferSource, Category, Alert, Offer].map(M => M.deleteMany({ userId })));
  await User.deleteOne({ _id: userId });
}
exports.eraseUser = eraseUser;

exports.removeAccount = async (req, res) => {
  need(typeof req.body.password === 'string' && await req.account.comparePassword(req.body.password), 'Enter your password to delete your account');
  await eraseUser(req.account._id);
  res.json({ ok: true });
};
