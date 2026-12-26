// The banks customers can pick, and how (or whether) each offer page can be read.
// `source` names an adapter in adapters.js. Banks without one say why, and an admin can
// still publish their offers by hand.
const V = 'visa', M = 'mastercard', A = 'amex', J = 'jcb', U = 'unionpay', L = 'lankapay';

const BANKS = [
  { id: 'combank', name: 'Commercial Bank', short: 'ComBank', color: '#0054a6', types: ['credit', 'debit'], networks: [V, M, U, J, L], source: 'combank', url: 'https://www.combank.lk/rewards-promotions' },
  { id: 'hnb', name: 'Hatton National Bank', short: 'HNB', color: '#1b3f8b', types: ['credit', 'debit'], networks: [V, M, L], source: 'hnb', url: 'https://www.hnb.lk/card-promotions' },
  { id: 'boc', name: 'Bank of Ceylon', short: 'BOC', color: '#8a6508', types: ['credit', 'debit'], networks: [V, M, L, J], source: 'boc', url: 'https://www.boc.lk/personal-banking/card-offers' },
  { id: 'peoples', name: "People's Bank", short: "People's", color: '#9b1c31', types: ['credit', 'debit'], networks: [V, M, L, J], source: 'peoples', url: 'https://www.peoplesbank.lk/special-offers/' },
  { id: 'ntb', name: 'Nations Trust Bank', short: 'NTB', color: '#0f7c8f', types: ['credit', 'debit'], networks: [A, M, V], source: 'ntb', url: 'https://www.nationstrust.com/promotions' },
  { id: 'ndb', name: 'NDB Bank', short: 'NDB', color: '#c8102e', types: ['credit', 'debit'], networks: [V, M], source: 'ndb', url: 'https://www.ndbbank.com/cards/card-offers' },
  { id: 'seylan', name: 'Seylan Bank', short: 'Seylan', color: '#d3222a', types: ['credit', 'debit'], networks: [V, M], source: 'seylan', url: 'https://www.seylan.lk/promotions/cards' },
  { id: 'amana', name: 'Amana Bank', short: 'Amana', color: '#00695c', types: ['debit'], networks: [V], source: 'amana', url: 'https://www.amanabank.lk/personal/services/visa-debit-card/offers/' },
  { id: 'sampath', name: 'Sampath Bank', short: 'Sampath', color: '#b35309', types: ['credit', 'debit'], networks: [V, M, U, J, L], source: null, reason: 'The site requires a browser challenge and its public feed returns no offers.', url: 'https://www.sampath.lk/sampath-cards/credit-card-offer' },
  { id: 'dfcc', name: 'DFCC Bank', short: 'DFCC', color: '#a6192e', types: ['credit', 'debit'], networks: [V, M], source: null, reason: 'Offers are drawn in the browser and are not in the page source.', url: 'https://www.dfcc.lk/cards/card-offers' },
  { id: 'panasia', name: 'Pan Asia Bank', short: 'Pan Asia', color: '#5b2c83', types: ['credit', 'debit'], networks: [V, M], source: null, reason: 'The site refuses automated visitors.', url: 'https://www.pabcbank.com/card-offers/' },
  { id: 'union', name: 'Union Bank', short: 'Union', color: '#1f4e79', types: ['credit', 'debit'], networks: [V, M], source: null, reason: 'The site refuses automated visitors.', url: 'https://www.unionb.com/card-offers/' },
  { id: 'cargills', name: 'Cargills Bank', short: 'Cargills', color: '#b71c1c', types: ['credit', 'debit'], networks: [M], source: null, reason: 'The site refuses automated visitors.', url: 'https://www.cargillsbank.com/' },
  { id: 'nsb', name: 'National Savings Bank', short: 'NSB', color: '#00529b', types: ['debit'], networks: [V, M, L], source: null, reason: 'No card offer page was found on the site.', url: 'https://www.nsb.lk/' }
];
// American Express cards in Sri Lanka are issued by Nations Trust and have their own site.
const EXTRA_SOURCES = [{ id: 'amex', name: 'American Express (Nations Trust)', bankId: 'ntb', url: 'https://www.americanexpress.lk/en/offers' }];

const byId = Object.fromEntries(BANKS.map(b => [b.id, b]));
const SOURCES = [
  ...BANKS.map(b => ({ id: b.id, name: b.name, bankId: b.id, url: b.url, supported: !!b.source, reason: b.reason || null })),
  ...EXTRA_SOURCES.map(s => ({ ...s, supported: true, reason: null }))
];

module.exports = { BANKS, SOURCES, bank: id => byId[id] || null };
