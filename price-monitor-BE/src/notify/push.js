// Free notifications to phones and browsers (Web Push). No provider account is needed: the
// server makes its own key pair on first use and keeps it in the database.
const webpush = require('web-push');
const Setting = require('../models/Setting');

let keys = null;
async function vapid() {
  if (keys) return keys;
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  else {
    // The insert happens once even if two servers start together; both then read the same pair.
    await Setting.updateOne({ _id: 'vapid' }, { $setOnInsert: { value: webpush.generateVAPIDKeys() } }, { upsert: true });
    keys = (await Setting.findById('vapid').lean()).value;
  }
  return keys;
}
const subject = () => { const u = process.env.APP_URL || ''; return u.startsWith('https://') ? u : 'mailto:admin@example.com'; };

// Subscriptions come from the browser, so only the real push services are ever contacted.
const HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.apple\.com$/];
function readSubscription(s) {
  let u;
  try { u = new URL(s.endpoint); } catch { return null; }
  if (u.protocol !== 'https:' || u.port || !HOSTS.some(h => h.test(u.hostname)) || String(s.endpoint).length > 1000) return null;
  const { p256dh, auth } = s.keys || {};
  if (![p256dh, auth].every(k => typeof k === 'string' && /^[\w-]{16,200}=*$/.test(k))) return null;
  return { endpoint: u.href, keys: { p256dh, auth } };
}

const transport = { send: (sub, body, opts) => webpush.sendNotification(sub, body, opts) };

// Sends to every device of one person and forgets devices that no longer exist.
async function send(user, { title, body, url }) {
  const { publicKey, privateKey } = await vapid(), gone = [];
  let ok = 0, problem = 'No device is set up for notifications';
  for (const d of user.push || []) {
    try {
      await transport.send({ endpoint: d.endpoint, keys: { p256dh: d.keys.p256dh, auth: d.keys.auth } }, JSON.stringify({ title, body, url }), { vapidDetails: { subject: subject(), publicKey, privateKey }, TTL: 12 * 3600, timeout: 10000 });
      ok++;
    } catch (e) {
      if ([404, 410].includes(e.statusCode)) { gone.push(d.endpoint); problem = 'This device has turned notifications off'; } else problem = `The notification service answered ${e.statusCode || e.message}`;
    }
  }
  if (gone.length) await user.constructor.updateOne({ _id: user._id }, { $pull: { push: { endpoint: { $in: gone } } } });
  if (!ok) throw new Error(problem);
}

module.exports = { vapid, send, readSubscription, transport };
