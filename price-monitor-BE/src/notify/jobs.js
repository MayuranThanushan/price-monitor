const User = require('../models/User');
const Offer = require('../models/Offer');
const Reminder = require('../models/Reminder');
const SavedOffer = require('../models/SavedOffer');
const { deliver } = require('./channels');
const { evaluate } = require('../offers/engine');
const { today, addDays, weekday } = require('../offers/dates');

const appUrl = () => (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
const dayName = d => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));

function reminderMessage(user, offer, reminder) {
  const link = `${appUrl()}/offers?offer=${offer._id}`;
  const when = reminder.onDate === today() ? 'today' : `on ${dayName(reminder.onDate)}`;
  const min = offer.minSpend ? ` Min bill Rs. ${offer.minSpend.toLocaleString('en-US')}.` : '';
  const ended = offer.active ? '' : ' The bank no longer lists this offer, so check before you pay.';
  const text = `Price Monitor: ${offer.title}${offer.title.includes(offer.merchant) ? '' : ` at ${offer.merchant}`} with ${offer.bank}, ${when}.${min}${ended} ${link}`;
  return {
    text,
    push: { title: `${offer.merchant}: use ${offer.bank} ${when}`, body: `${offer.title}.${min}${ended}`, url: `/offers?offer=${offer._id}` },
    email: { subject: `Reminder: ${offer.merchant} offer ${when}`, type: 'card_offer', data: { name: user.name, heading: `Your ${offer.merchant} offer is ${when}`, lines: [offer.title, `Pay with your ${offer.bank} card.${min}`, offer.validTo ? `Ends ${dayName(offer.validTo)}.` : '', ended.trim()], link, linkText: 'Open the offer' } }
  };
}

// Each reminder is claimed atomically, so two servers never send the same one twice.
async function runReminders(now = new Date()) {
  const stale = new Date(now - 10 * 60000);
  await Reminder.updateMany({ status: 'sending', claimedAt: { $lt: stale }, attempts: { $gte: 3 } }, { status: 'failed' });
  await Reminder.updateMany({ status: 'sending', claimedAt: { $lt: stale } }, { status: 'pending' });
  const out = { sent: 0, failed: 0, missed: 0 };
  for (let i = 0; i < 500; i++) {
    const r = await Reminder.findOneAndUpdate({ status: 'pending', sendAt: { $lte: now } }, { $set: { status: 'sending', claimedAt: now }, $inc: { attempts: 1 } }, { returnDocument: 'after', sort: { sendAt: 1 } });
    if (!r) break;
    const [user, offer] = await Promise.all([User.findById(r.userId), Offer.findById(r.offerId)]);
    if (!user || !offer) { await r.deleteOne(); continue; }
    if (r.onDate < today(now)) { r.status = 'missed'; out.missed++; await r.save(); continue; }
    // A retry only goes to channels that have not worked yet.
    const done = r.results.filter(x => x.ok), left = r.channels.filter(c => !done.some(x => x.channel === c));
    r.results = [...done, ...await deliver(user, left, reminderMessage(user, offer, r))];
    const anyFailed = r.results.some(x => !x.ok);
    if (anyFailed && r.attempts < 3) { r.status = 'pending'; r.sendAt = new Date(now.getTime() + r.attempts * 5 * 60000); }
    else if (r.results.some(x => x.ok)) { r.status = 'sent'; r.sentAt = now; out.sent++; }
    else { r.status = 'failed'; out.failed++; }
    await r.save();
  }
  return out;
}

const visible = (userId, day) => ({ active: true, $and: [{ $or: [{ userId: null }, { userId }] }, { $or: [{ validTo: null }, { validTo: { $gte: day } }] }] });

async function runDigest(now = new Date()) {
  const day = today(now), monday = weekday(day) === 1;
  const users = await User.find({ 'notify.digest': { $in: monday ? ['daily', 'weekly'] : ['daily'] }, 'cards.0': { $exists: true }, lastDigestOn: { $ne: day } });
  let sent = 0;
  for (const user of users) {
    const claimed = await User.updateOne({ _id: user._id, lastDigestOn: { $ne: day } }, { lastDigestOn: day });
    if (!claimed.modifiedCount) continue;
    const since = new Date(now - (user.notify.digest === 'weekly' ? 7 : 1) * 86400000);
    const [offers, saved] = await Promise.all([Offer.find({ ...visible(user._id, day), bankId: { $in: user.cards.map(c => c.bankId) } }).lean(), SavedOffer.find({ userId: user._id }).lean()]);
    const savedIds = new Set(saved.map(s => String(s.offerId)));
    const mine = offers.map(o => evaluate(o, user.cards, { today: day })).filter(e => e.cards.length && e.bestDate).sort((a, b) => b.strength - a.strength);
    const fresh = mine.filter(e => e.offer.firstSeenAt >= since).slice(0, 5);
    const ending = mine.filter(e => savedIds.has(String(e.offer._id)) && e.offer.validTo && e.offer.validTo <= addDays(day, 3)).slice(0, 5);
    if (!fresh.length && !ending.length) continue;
    const line = e => `${e.offer.merchant}: ${e.offer.title} (${e.offer.bank}${e.offer.validTo ? `, until ${dayName(e.offer.validTo)}` : ''})`;
    const lines = [...(fresh.length ? ['New for your cards:', ...fresh.map(line)] : []), ...(ending.length ? ['Saved offers ending soon:', ...ending.map(line)] : [])];
    const [r] = await deliver(user, ['email'], { text: '', email: { subject: 'Card offers for you', type: 'card_offer', data: { name: user.name, heading: 'Card offers for you', lines, link: `${appUrl()}/dashboard`, linkText: 'See all offers' } } });
    if (r.ok) sent++;
  }
  return { sent };
}

// Tells people about new offers at the shops they follow. Runs after the bank sites are read.
async function runShopNews(now = new Date()) {
  const day = today(now);
  let sent = 0;
  for (const user of await User.find({ 'shops.0': { $exists: true }, 'push.0': { $exists: true }, 'cards.0': { $exists: true }, 'notify.channels': 'push' })) {
    const since = user.shopNewsAt || user.createdAt;
    await User.updateOne({ _id: user._id }, { shopNewsAt: now });
    const offers = await Offer.find({ ...visible(user._id, day), merchantKey: { $in: user.shops.map(s => s.key) }, firstSeenAt: { $gt: since } }).lean();
    const mine = offers.map(o => evaluate(o, user.cards, { today: day })).filter(e => e.cards.length && e.bestDate).sort((a, b) => b.strength - a.strength);
    if (!mine.length) continue;
    const top = mine[0].offer, more = mine.length - 1;
    const [r] = await deliver(user, ['push'], { push: { title: `New at ${top.merchant}`, body: `${top.title} with ${top.bank}${more ? `, and ${more} more at your shops` : ''}`, url: more ? '/dashboard' : `/offers?offer=${top._id}` } });
    if (r.ok) sent++;
  }
  return { sent };
}

module.exports = { runReminders, runDigest, runShopNews, reminderMessage, visible };
