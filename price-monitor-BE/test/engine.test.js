const { test } = require('node:test');
const assert = require('node:assert/strict');
const e = require('../src/offers/engine');
const T = '2026-12-26'; // a Saturday
const offer = o => ({ bankId: 'hnb', cardTypes: ['credit'], networks: [], tiers: [], validDates: [], weekdays: [], monthDays: [], discountType: 'percent', discountValue: 20, ...o });
const card = c => ({ id: 'c1', bankId: 'hnb', type: 'credit', network: 'visa', tier: '', ...c });

test('cards match on bank, type, network and tier', () => {
  assert.equal(e.cardMatch(offer(), card()).certainty, 'yes');
  assert.equal(e.cardMatch(offer(), card({ bankId: 'boc' })), null);
  assert.equal(e.cardMatch(offer(), card({ type: 'debit' })), null);
  assert.equal(e.cardMatch(offer({ networks: ['mastercard'] }), card()), null);
  assert.equal(e.cardMatch(offer({ tiers: ['signature'] }), card()).certainty, 'check');
  assert.equal(e.cardMatch(offer({ tiers: ['signature'] }), card({ tier: 'gold' })), null);
  assert.equal(e.cardMatch(offer({ tiers: ['signature'] }), card({ tier: 'signature' })).certainty, 'yes');
});

test('best date respects ranges, weekdays, single dates and monthly windows', () => {
  assert.equal(e.nextValidDate(offer({ validTo: '2026-12-31' }), T), T);
  assert.equal(e.nextValidDate(offer({ validTo: '2026-12-25' }), T), null);
  assert.equal(e.nextValidDate(offer({ weekdays: [5] }), T), '2027-01-01');
  assert.equal(e.nextValidDate(offer({ validDates: ['2026-12-19', '2026-12-30'], validFrom: '2026-12-19', validTo: '2026-12-30' }), T), '2026-12-30');
  assert.equal(e.nextValidDate(offer({ monthDays: [20, 21] }), T), '2027-01-20');
  assert.equal(e.nextValidDate(offer({ validFrom: '2027-06-01' }), T), '2027-06-01');
});

test('savings honour minimum bill, caps and bill limits', () => {
  assert.equal(e.estimate(offer(), 10000).saving, 2000);
  assert.equal(e.estimate(offer({ minSpend: 15000 }), 10000).saving, 0);
  assert.equal(e.estimate(offer({ maxDiscount: 1500 }), 10000).saving, 1500);
  assert.equal(e.estimate(offer({ maxBill: 5000 }), 10000).saving, 1000);
  assert.equal(e.estimate(offer({ discountType: 'amount', discountValue: 500 }), 300).saving, 300);
  assert.equal(e.estimate(offer({ discountType: 'installment', discountValue: null }), 10000).saving, null);
  assert.equal(e.estimate(offer({ upTo: true }), 10000).approximate, true);
  assert.equal(e.estimate(offer(), null).saving, null);
});

test('comparison picks the best card, and separates today from later', () => {
  const cards = [card({ id: 'hnb' }), card({ id: 'boc', bankId: 'boc' }), card({ id: 'ndb', bankId: 'ndb' })];
  const r = e.compareCards([
    offer({ title: 'today', discountValue: 10 }),
    offer({ title: 'later', bankId: 'boc', discountValue: 30, validDates: ['2026-12-30'] }),
    offer({ title: 'expired', bankId: 'boc', discountValue: 90, validTo: '2026-12-01' })
  ], cards, { today: T, amount: 10000 });
  assert.equal(r.best.offer.title, 'later'); assert.equal(r.best.bestDate, '2026-12-30'); assert.equal(r.best.saving, 3000);
  assert.equal(r.bestToday.offer.title, 'today');
  assert.deepEqual(r.perCard.map(c => c.cardId), ['boc', 'hnb', 'ndb']); assert.equal(r.perCard[2].best, null);
  // A big headline discount that needs a larger bill must not win.
  const m = e.compareCards([offer({ title: 'big', discountValue: 50, minSpend: 50000 }), offer({ title: 'small', discountValue: 5 })], [cards[0]], { today: T, amount: 10000 });
  assert.equal(m.best.offer.title, 'small');
  // Asking about a specific day only considers offers that run that day.
  assert.equal(e.compareCards([offer({ weekdays: [5] })], [cards[0]], { today: T, date: '2026-12-28' }).best, null);
});
