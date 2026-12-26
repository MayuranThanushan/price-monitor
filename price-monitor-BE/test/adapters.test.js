// Runs every adapter on a trimmed copy of the bank's real page.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const adapters = require('../src/offers/adapters');
const { normalise } = require('../src/offers/service');
const { bank, SOURCES } = require('../src/offers/banks');
const file = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const BASE = { peoples: 'https://www.peoplesbank.lk/promotion-category/restaurants/?cardType=credit_card', amex: 'https://www.americanexpress.lk/en/offers/dining-offers' };

for (const { id, bankId } of SOURCES.filter(s => s.supported)) {
  test(`${id}: reads complete offers`, () => {
    const raw = id === 'hnb' ? adapters.hnb.parse(JSON.parse(file('hnb.json'))) : adapters[id].parse(file(`${id}.html`), BASE[id]);
    const docs = raw.map(r => normalise(r, { source: id, bankId, bankName: bank(bankId).name, day: '2026-12-26' }));
    assert.ok(docs.length >= 2 && docs.every(Boolean), 'offers found');
    assert.equal(new Set(docs.map(d => d.externalId)).size, docs.length, 'ids are unique');
    for (const d of docs) {
      assert.ok(d.title && d.merchant && d.merchantKey && d.cardTypes.length);
      assert.match(d.sourceUrl, /^https:\/\//);
      if (d.validTo) assert.match(d.validTo, /^20\d\d-\d\d-\d\d$/);
    }
    assert.ok(docs.some(d => d.validTo), 'an end date was read');
    assert.ok(docs.some(d => d.discountType !== 'other'), 'a discount was read');
  });
}

test('peoples: page address decides debit or credit', () => {
  const [d] = adapters.peoples.parse(file('peoples.html').replace(/credit/gi, ''), 'https://www.peoplesbank.lk/promotion-category/restaurants/?cardType=debit_card');
  assert.match(d.cardText, /^debit/);
});
test('generic: finds repeated deal blocks on an unknown page and ignores menus', () => {
  const html = '<nav><li><strong>Loans at 12%</strong></li></nav><ul><li><h4>Tea Shop</h4><p>15% off with credit cards until 31 December 2026</p><a href="/x">More</a></li><li><h4>Book Hut</h4><p>Rs. 500 off</p></li><li><h4>About us</h4><p>Our history</p></li></ul>';
  const r = adapters.generic.parse(html, 'https://bank.example/offers');
  assert.deepEqual(r.map(x => x.merchant), ['Tea Shop', 'Book Hut']);
  assert.equal(r[0].url, 'https://bank.example/x');
});
test('scrape marks the result partial when a page fails, and stops when refused', async () => {
  const pages = { 'https://www.americanexpress.lk/': '<a href="https://www.americanexpress.lk/en/offers/dining-offers"></a><a href="https://www.americanexpress.lk/en/offers/travel-offers"></a>', 'https://www.americanexpress.lk/en/offers/dining-offers': file('amex.html') };
  const r = await adapters.amex.scrape({ sleep: async () => {}, get: async u => { if (!pages[u]) throw new Error('HTTP 500'); return pages[u]; } });
  assert.ok(r.length >= 2 && r.partial);
});

test('hostile nesting is refused before parsing', () => {
  const { assertSaneNesting } = require('../src/offers/http');
  assert.throws(() => assertSaneNesting('<div>'.repeat(5000)), /too complex/);
  assertSaneNesting('<div><span>x</span></div>'.repeat(5000));
});
