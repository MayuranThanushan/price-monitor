// Delivery channels. Each is switched on by its environment variables; until then the app
// says the channel is not set up instead of pretending to send.
const axios = require('axios');
const email = require('../services/emailService');
const push = require('./push');

const env = k => (process.env[k] || '').trim();
const has = (...keys) => keys.every(k => env(k));
const post = async (url, body, opts = {}) => {
  try { return (await axios.post(url, body, { timeout: 15000, ...opts })).data; } catch (e) {
    const d = e.response?.data;
    throw new Error(String(d?.error?.message || d?.message || d?.errors || e.message).slice(0, 200));
  }
};
const twilio = body => post(`https://api.twilio.com/2010-04-01/Accounts/${env('TWILIO_ACCOUNT_SID')}/Messages.json`, new URLSearchParams(body), { auth: { username: env('TWILIO_ACCOUNT_SID'), password: env('TWILIO_AUTH_TOKEN') } });

const smsProviders = {
  // https://developer.notify.lk/api-endpoints/ (Sri Lankan gateway)
  notifylk: {
    ready: () => has('NOTIFYLK_USER_ID', 'NOTIFYLK_API_KEY', 'NOTIFYLK_SENDER_ID'),
    send: async (to, text) => {
      const r = await post('https://app.notify.lk/api/v1/send', new URLSearchParams({ user_id: env('NOTIFYLK_USER_ID'), api_key: env('NOTIFYLK_API_KEY'), sender_id: env('NOTIFYLK_SENDER_ID'), to, message: text }));
      if (r?.status !== 'success') throw new Error('The SMS gateway rejected the message');
    }
  },
  twilio: { ready: () => has('TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_SMS_FROM'), send: (to, text) => twilio({ From: env('TWILIO_SMS_FROM'), To: `+${to}`, Body: text }) }
};
const oneLine = s => s.replace(/\s+/g, ' ').trim().slice(0, 900); // template values cannot contain line breaks
const whatsappProviders = {
  // WhatsApp only lets a business start a chat with an approved template, so a template name is required.
  meta: {
    ready: () => has('WHATSAPP_TOKEN', 'WHATSAPP_PHONE_ID', 'WHATSAPP_TEMPLATE'),
    send: (to, text) => post(`https://graph.facebook.com/${env('WHATSAPP_API_VERSION') || 'v21.0'}/${env('WHATSAPP_PHONE_ID')}/messages`, {
      messaging_product: 'whatsapp', to, type: 'template',
      template: { name: env('WHATSAPP_TEMPLATE'), language: { code: env('WHATSAPP_TEMPLATE_LANG') || 'en' }, components: [{ type: 'body', parameters: [{ type: 'text', text: oneLine(text) }] }] }
    }, { headers: { Authorization: `Bearer ${env('WHATSAPP_TOKEN')}` } })
  },
  twilio: {
    ready: () => has('TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_WHATSAPP_FROM', 'TWILIO_WHATSAPP_CONTENT_SID'),
    send: (to, text) => twilio({ From: `whatsapp:${env('TWILIO_WHATSAPP_FROM')}`, To: `whatsapp:+${to}`, ContentSid: env('TWILIO_WHATSAPP_CONTENT_SID'), ContentVariables: JSON.stringify({ 1: oneLine(text) }) })
  }
};
const pick = (providers, chosen) => (chosen ? [providers[chosen]] : Object.values(providers)).find(x => x?.ready()) || null;

const channels = {
  email: { ready: () => email.isConfigured(), send: (user, msg) => email.sendEmail({ to: user.email, ...msg.email }) },
  push: { ready: () => true, send: (user, msg) => push.send(user, msg.push || { title: 'Price Monitor', body: msg.text }) },
  sms: { ready: () => !!pick(smsProviders, env('SMS_PROVIDER')), send: (user, msg) => pick(smsProviders, env('SMS_PROVIDER')).send(user.phone, msg.text) },
  whatsapp: { ready: () => !!pick(whatsappProviders, env('WHATSAPP_PROVIDER')), send: (user, msg) => pick(whatsappProviders, env('WHATSAPP_PROVIDER')).send(user.phone, msg.text) }
};

const status = () => Object.fromEntries(Object.entries(channels).map(([k, c]) => [k, c.ready()]));

// Sends to every requested channel and reports each result. Never throws.
async function deliver(user, wanted, msg) {
  return Promise.all([...new Set(wanted)].map(async channel => {
    const c = channels[channel];
    if (!c?.ready()) return { channel, ok: false, error: 'This channel is not set up on the server' };
    if (['sms', 'whatsapp'].includes(channel) && !(user.phone && user.phoneVerified)) return { channel, ok: false, error: 'Phone number is not verified' };
    try { await c.send(user, msg); return { channel, ok: true }; } catch (e) { return { channel, ok: false, error: String(e.message).slice(0, 200) }; }
  }));
}

// Accepts 077 123 4567, +94 77 123 4567 and similar. Returns 947XXXXXXXX, or null.
function normalisePhone(raw) {
  const d = String(raw || '').replace(/\D/g, '').replace(/^0094/, '94').replace(/^0/, '94');
  return /^947[0-8]\d{7}$/.test(d) ? d : /^7[0-8]\d{7}$/.test(d) ? `94${d}` : null;
}

module.exports = { channels, status, deliver, normalisePhone };
