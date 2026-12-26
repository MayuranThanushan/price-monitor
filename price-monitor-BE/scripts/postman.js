// Rebuilds the Postman collection from the endpoint list: npm run postman
const fs = require('fs'), path = require('path'), endpoints = require('../src/data/endpoints');
const body = {
  'POST /api/auth/login': { email: 'you@example.com', password: 'your password' }, 'POST /api/auth/register': { name: 'Your name', email: 'you@example.com', password: '8 characters or more' },
  'POST /api/cards': { bankId: 'hnb', type: 'credit', network: 'visa', tier: 'platinum' }, 'POST /api/reminders': { offerId: '', onDate: '2027-01-01', daysBefore: 1, channels: ['email'] },
  'POST /api/savings': { date: '2026-12-26', merchant: 'Keells', spent: 12000, saved: 3000 }, 'POST /api/trackers': { name: 'Phones', baseUrl: 'https://', maxPrice: 50000 }
};
const query = { '/api/offers/compare': 'merchant=Keells&amount=12000', '/api/offers': 'mine=1&today=1' };
const folder = g => ({ name: g, item: endpoints.filter(e => e.group === g).map(e => {
  const b = body[`${e.method} ${e.path}`] || (['POST', 'PUT'].includes(e.method) ? {} : null), q = e.method === 'GET' && query[e.path];
  return { name: e.purpose, request: { method: e.method, header: b ? [{ key: 'Content-Type', value: 'application/json' }] : [], url: `{{baseUrl}}${e.path}${q ? `?${q}` : ''}`, ...(e.path.includes('/cron/') ? { auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{cronSecret}}', type: 'string' }] } } : {}), ...(b ? { body: { mode: 'raw', raw: JSON.stringify(b, null, 2) } } : {}) },
    ...(e.path === '/api/auth/login' ? { event: [{ listen: 'test', script: { type: 'text/javascript', exec: ["pm.collectionVariables.set('token', pm.response.json().token)"] } }] } : {}) };
}) });
const out = { info: { name: 'Price Monitor API', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json', description: 'Run "Sign in" first; it stores the token for the other requests.' }, auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}', type: 'string' }] },
  variable: [{ key: 'baseUrl', value: 'http://localhost:4000' }, { key: 'token', value: '' }, { key: 'cronSecret', value: '' }], item: [...new Set(endpoints.map(e => e.group))].map(folder) };
fs.writeFileSync(path.join(__dirname, '..', 'postman', 'price-monitor.postman_collection.json'), JSON.stringify(out, null, 2) + '\n');
console.log(`${endpoints.length} requests written`);
