const crypto = require('crypto');
const { status, deliver, normalisePhone, channels } = require('../notify/channels');
const push = require('../notify/push');
const User = require('../models/User');
const { need, str } = require('../utils/http');

const hash = (id, code) => crypto.createHmac('sha256', process.env.JWT_SECRET).update(`${id}:${code}`).digest('hex');

exports.status = async (req, res) => res.json({ ok: true, data: { channels: status(), phone: req.account.phone, devices: req.account.push.length, phoneVerified: req.account.phoneVerified, notify: req.account.notify } });

// Texts are only ever sent to a number whose owner typed back a code.
exports.startPhone = async (req, res) => {
  const user = req.account, phone = normalisePhone(req.body.phone), via = req.body.channel === 'whatsapp' ? 'whatsapp' : 'sms';
  need(phone, 'Enter a Sri Lankan mobile number, such as 077 123 4567');
  need(status()[via], `${via === 'sms' ? 'SMS' : 'WhatsApp'} is not available on this server yet`);
  need(!user.phoneCode?.sentAt || Date.now() - user.phoneCode.sentAt > 60000, 'Wait a minute before asking for another code', 429);
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
  user.phoneCode = { hash: hash(user._id, code), phone, expiresAt: new Date(Date.now() + 10 * 60000), attempts: 0, sentAt: new Date() };
  await user.save();
  try { await channels[via].send({ phone }, { text: `${code} is your Price Monitor code. It expires in 10 minutes.` }); } catch (e) { console.error('Phone code failed:', e.message); need(false, 'The code could not be sent. Check the number and try again.', 502); }
  res.json({ ok: true, message: 'Code sent' });
};

exports.verifyPhone = async (req, res) => {
  const user = req.account, pc = user.phoneCode;
  need(pc?.hash && pc.expiresAt > new Date() && pc.attempts < 5, 'This code has expired. Ask for a new one.');
  user.phoneCode.attempts += 1;
  const ok = crypto.timingSafeEqual(Buffer.from(hash(user._id, str(req.body.code, 10))), Buffer.from(pc.hash));
  if (ok) { user.phone = pc.phone; user.phoneVerified = true; user.phoneCode = undefined; }
  await user.save();
  need(ok, 'That code is not right');
  res.json({ ok: true, user: user.safe() });
};

exports.removePhone = async (req, res) => {
  const u = req.account;
  u.phone = ''; u.phoneVerified = false; u.phoneCode = undefined; u.notify.channels = u.notify.channels.filter(c => ['email', 'push'].includes(c));
  await u.save();
  res.json({ ok: true, user: u.safe() });
};

exports.test = async (req, res) => {
  const channel = req.body.channel;
  need(['email', 'push', 'sms', 'whatsapp'].includes(channel), 'Choose a channel');
  const [r] = await deliver(req.account, [channel], { text: 'Price Monitor: this is a test. Your reminders will arrive here.', push: { title: 'Notifications are on', body: 'Your offer reminders will arrive here.', url: '/reminders' }, email: { type: 'card_offer', data: { name: req.account.name, heading: 'Your reminders are working', lines: ['This is a test. Your offer reminders will arrive at this address.'] } } });
  need(r.ok, r.error, 502);
  res.json({ ok: true });
};

exports.pushKey = async (_req, res) => res.json({ ok: true, data: { key: (await push.vapid()).publicKey } });
exports.addDevice = async (req, res) => {
  const sub = push.readSubscription(req.body), u = req.account;
  need(sub, 'This browser does not support notifications');
  // A browser belongs to whoever signed in last, so notes never reach the previous person.
  await User.updateMany({ 'push.endpoint': sub.endpoint, _id: { $ne: u._id } }, { $pull: { push: { endpoint: sub.endpoint } } });
  u.push = [...u.push.filter(d => d.endpoint !== sub.endpoint), sub].slice(-5);
  if (!u.notify.channels.includes('push')) u.notify.channels.push('push');
  await u.save();
  res.status(201).json({ ok: true, data: { devices: u.push.length } });
};
exports.removeDevice = async (req, res) => {
  const u = req.account, endpoint = str(req.body.endpoint, 1000);
  u.push = u.push.filter(d => d.endpoint !== endpoint);
  if (!u.push.length) u.notify.channels = u.notify.channels.filter(c => c !== 'push');
  await u.save();
  res.json({ ok: true, data: { devices: u.push.length } });
};
