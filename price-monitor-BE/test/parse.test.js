// Every string here was copied from a live Sri Lankan bank page on 26 Dec 2026.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const p = require('../src/offers/parse');
const D = '2026-12-26';
const v = s => { const r = p.parseValidity(s, D); return [r.validFrom, r.validTo, r.validDates.length, r.weekdays.join('')]; };

test('validity: every format the banks use', () => {
  const cases = {
    'Offer valid till 31st December 2026': [null, '2026-12-31', 0, ''],
    'Offer valid from 1st to 31st December 2026': ['2026-12-01', '2026-12-31', 0, ''],
    'Until 30th April 2027': [null, '2027-04-30', 0, ''],
    'Till December 31, 2026': [null, '2026-12-31', 0, ''],
    '30 Dec 2026': [null, '2026-12-30', 0, ''],
    'Valid from 01st November to 31st December 2026': ['2026-11-01', '2026-12-31', 0, ''],
    'Valid on 29 November and 19 & 30 December': ['2026-11-29', '2026-12-30', 3, ''],
    'Valid from Mon to Fri from 1st to 30th December 2026': ['2026-12-01', '2026-12-30', 0, '12345'],
    'Valid on 19 December 2026': ['2026-12-19', '2026-12-19', 1, ''],
    'Every Friday & Saturday until 15 January': [null, '2027-01-15', 0, '56'],
    'Valid from 20 December to 5 January 2027': ['2026-12-20', '2027-01-05', 0, ''],
    'Weekends only': [null, null, 0, '06'],
    '': [null, null, 0, ''],
    'Valid till 31 February 2027': [null, null, 0, '']
  };
  cases['Valid from 09 October to 31 December2026'] = ['2026-10-09', '2026-12-31', 0, ''];
  for (const [s, want] of Object.entries(cases)) assert.deepEqual(v(s), want, s);
});

test('validity: monthly windows', () => {
  const a = p.parseValidity('Offer valid from 20th to 30th of every month till December 2026', D);
  assert.equal(a.validTo, '2026-12-31'); assert.deepEqual([a.monthDays[0], a.monthDays.at(-1)], [20, 30]);
  const b = p.parseValidity('20th - Month end in Every month 2026', D);
  assert.equal(b.validTo, '2026-12-31'); assert.equal(b.monthDays.at(-1), 31);
});

test('discounts', () => {
  const d = s => { const r = p.parseDiscount(s); return [r.discountType, r.discountValue, r.upTo, r.installmentMonths]; };
  assert.deepEqual(d('Up to 50% off on selected jewellery items + Up to 12 Months 0% Installments at Ashadi Jewellers'), ['percent', 50, true, 12]);
  assert.deepEqual(d('Up to 12 months 0% installments at Abdeen Jewellers (Pvt) Ltd'), ['installment', null, false, 12]);
  assert.deepEqual(d('20% savings'), ['percent', 20, false, null]);
  assert.deepEqual(d('Up to 12.5% Off'), ['percent', 12.5, true, null]);
  assert.deepEqual(d('35% Savings on DBL/FB basis & 30% Savings on TPL/FB basis'), ['percent', 35, true, null]);
  assert.deepEqual(d('Get 10% cashback at selected supermarkets'), ['cashback', 10, false, null]);
  assert.deepEqual(d('Companion Dines Free'), ['bogo', null, false, null]);
  assert.deepEqual(d('Rs. 2,500/- off your bill'), ['amount', 2500, false, null]);
  assert.deepEqual(d('0% Instalment plans for 12M with your Seylan Credit Card'), ['installment', null, false, 12]);
  assert.deepEqual(d('Special rates'), ['other', null, false, null]);
});

test('day limits written in the description', () => {
  const d = p.parseDayLimits;
  assert.deepEqual(d('25% off for BOC Credit Cardholders On Thursdays from 03rd to 31st December 2026'), [4]);
  assert.deepEqual(d('20% off on take-away at Solo Bowl (Every Tuesday)'), [2]);
  assert.deepEqual(d('10% off at Hair Avenue on weekdays'), [1, 2, 3, 4, 5]);
  assert.deepEqual(d('Valid on Friday, Saturday & Sunday'), [0, 5, 6]);
  assert.deepEqual(d('Offer is not valid on weekends'), [1, 2, 3, 4, 5]);
  assert.deepEqual(d('Up to 24 months 0% at Sun Ray Energy. 35% off at Sun Siyam - Pasikudah'), []);
  assert.deepEqual(d('Join the Sunday brunch at 20% off'), []);
});

test('spend limits', () => {
  assert.deepEqual(p.parseLimits('Minimum bill value LKR 15,000 Maximum savings LKR 5,000'), { minSpend: 15000, maxDiscount: 5000, maxBill: null });
  assert.deepEqual(p.parseLimits('Min. Bill value LKR 10,000/00 max bill 40,000/00'), { minSpend: 10000, maxDiscount: null, maxBill: 40000 });
  assert.deepEqual(p.parseLimits('Maximum Bill Value: Rs.50,000/-'), { minSpend: null, maxDiscount: null, maxBill: 50000 });
  assert.deepEqual(p.parseLimits('Validity – for all outlets'), { minSpend: null, maxDiscount: null, maxBill: null });
});

test('card eligibility', () => {
  assert.deepEqual(p.parseCards('Credit & Debit Cards'), { cardTypes: ['credit', 'debit'], networks: [], tiers: [] });
  assert.deepEqual(p.parseCards('20% OFF WITH YOUR SEYLAN DEBIT CARD'), { cardTypes: ['debit'], networks: [], tiers: [] });
  assert.deepEqual(p.parseCards('20% savings with American Express & Mastercard Credit Cards').networks, ['mastercard', 'amex']);
  assert.deepEqual(p.parseCards('with ComBank LankaPay JCB Credit and Debit Cards').networks, ['jcb']);
  assert.deepEqual(p.parseCards('ComBank Visa Signature & Infinite Credit Cards').tiers, ['signature', 'infinite']);
  assert.deepEqual(p.parseCards('25% off 22K gold jewellery').tiers, []);
  assert.deepEqual(p.parseCards('World Elite Mastercard').tiers, ['world elite']);
});

test('merchants and categories', () => {
  assert.equal(p.merchantFromTitle('Indulge in fine dining at Hilton Colombo with ComBank Prestige Cards'), 'Hilton Colombo');
  assert.equal(p.merchantFromTitle('Enjoy the best Supermarket deals at Keells with ComBank Credit Cards'), 'Keells');
  assert.equal(p.merchantKey('SPAR Supermarket'), p.merchantKey('Spar'));
  assert.equal(p.merchantKey('Serendip Gems International (Pvt) Ltd'), 'serendip gems international');
  assert.equal(p.parseCategory('travel-and-leisure', ''), 'hotels');
  assert.equal(p.parseCategory('Clothing', ''), 'fashion');
  assert.equal(p.parseCategory('', '30% off at Colombo Steak House'), 'dining');
  assert.equal(p.parseCategory('', 'Toyota Lanka'), 'automotive');
  assert.equal(p.parseCategory('', 'xyz'), 'other');
  // Sister companies are not the supermarket.
  assert.notEqual(p.merchantKey('John Keells Office Automation (JKOA)'), 'keells');
  assert.notEqual(p.merchantKey('Arpico Furniture'), p.merchantKey('Arpico'));
});
