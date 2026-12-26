const Reminder = require('../models/Reminder');
const { findVisible } = require('./offerController');
const { validOn } = require('../offers/engine');
const { today, addDays, isIsoDate, atColombo } = require('../offers/dates');
const { status } = require('../notify/channels');
const { need, isId } = require('../utils/http');

const OFFER = 'merchant title bank bankId validTo active category image';
exports.list = async (req, res) => {
  const data = await Reminder.find({ userId: req.user.id }).sort({ onDate: -1 }).limit(200).populate('offerId', OFFER).lean();
  res.json({ ok: true, data: data.filter(r => r.offerId) });
};

exports.create = async (req, res) => {
  const { offerId, onDate, daysBefore = 0 } = req.body, user = req.account;
  const offer = await findVisible({ params: { id: offerId }, user: req.user });
  need(isIsoDate(onDate) && onDate >= today(), 'Choose today or a later date');
  need(validOn(offer, onDate), 'This offer does not run on that day');
  need([0, 1, 2, 3, 7].includes(daysBefore), 'Choose when to be reminded');
  const ready = status(), channels = ['email', 'push', 'sms', 'whatsapp'].filter(c => (Array.isArray(req.body.channels) ? req.body.channels : user.notify.channels).includes(c));
  need(channels.length, 'Choose at least one way to be reminded');
  for (const c of channels) {
    need(ready[c], `${{ email: 'Email', push: 'Phone notifications', sms: 'SMS', whatsapp: 'WhatsApp' }[c]} is not available on this server yet`);
    need(c !== 'push' || user.push.length, 'Turn on phone notifications in Settings first');
    need(['email', 'push'].includes(c) || user.phoneVerified, 'Verify your phone number in Settings first');
  }
  let sendAt = atColombo(addDays(onDate, -daysBefore), user.notify.hour);
  if (sendAt < new Date()) sendAt = new Date(); // the chosen hour has already passed: send now
  need(await Reminder.countDocuments({ userId: user._id, status: 'pending' }) < 100, 'You can have up to 100 active reminders');
  const r = await Reminder.findOneAndUpdate({ userId: user._id, offerId: offer._id, onDate }, { $set: { sendAt, channels, status: 'pending', attempts: 0, results: [] } }, { upsert: true, returnDocument: 'after' }).populate('offerId', OFFER);
  res.status(201).json({ ok: true, data: r });
};

exports.remove = async (req, res) => {
  const r = isId(req.params.id) && await Reminder.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  need(r, 'Reminder not found', 404);
  res.json({ ok: true });
};
