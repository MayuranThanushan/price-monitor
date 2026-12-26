// Decides which cards an offer applies to, what it saves, and which day to use it.
// Pure functions: everything here is unit-tested without a database.
const { addDays, weekday, diffDays, today: todayOf } = require('./dates');

const HORIZON = 62; // how far ahead to look for the next usable day

// certainty: "yes" when the bank's text settles it, "check" when the card tier is unknown.
function cardMatch(offer, card) {
  if (offer.bankId !== card.bankId) return null;
  if (offer.cardTypes?.length && !offer.cardTypes.includes(card.type)) return null;
  if (offer.networks?.length && !offer.networks.includes(card.network)) return null;
  if (offer.tiers?.length) {
    if (!card.tier) return { certainty: 'check', note: `Only for ${offer.tiers.join(', ')} cards` };
    if (!offer.tiers.includes(card.tier)) return null;
  }
  return { certainty: 'yes' };
}

function validOn(offer, date) {
  if (offer.validFrom && date < offer.validFrom) return false;
  if (offer.validTo && date > offer.validTo) return false;
  if (offer.validDates?.length && !offer.validDates.includes(date)) return false;
  if (offer.weekdays?.length && !offer.weekdays.includes(weekday(date))) return false;
  if (offer.monthDays?.length && !offer.monthDays.includes(Number(date.slice(8)))) return false;
  return true;
}

function nextValidDate(offer, from = todayOf(), horizon = HORIZON) {
  let d = offer.validFrom && offer.validFrom > from ? offer.validFrom : from;
  for (let i = 0; i <= horizon; i++, d = addDays(d, 1)) {
    if (offer.validTo && d > offer.validTo) return null;
    if (validOn(offer, d)) return d;
  }
  return null;
}

function estimate(offer, amount) {
  if (!amount || amount <= 0) return { saving: null, approximate: false, note: null };
  if (offer.minSpend && amount < offer.minSpend) return { saving: 0, approximate: false, note: `Needs a bill of at least Rs. ${offer.minSpend.toLocaleString('en-US')}` };
  let saving = null, note = null, approximate = !!offer.upTo;
  if (['percent', 'cashback'].includes(offer.discountType) && offer.discountValue) {
    const base = offer.maxBill ? Math.min(amount, offer.maxBill) : amount;
    if (base < amount) note = `Applies to the first Rs. ${offer.maxBill.toLocaleString('en-US')}`;
    saving = base * offer.discountValue / 100;
  } else if (offer.discountType === 'amount' && offer.discountValue) saving = Math.min(offer.discountValue, amount);
  if (saving != null && offer.maxDiscount && saving > offer.maxDiscount) { saving = offer.maxDiscount; note = `Capped at Rs. ${offer.maxDiscount.toLocaleString('en-US')}`; }
  if (offer.upTo && !note) note = '"Up to" offer: the real saving may be lower';
  return { saving: saving == null ? null : Math.round(saving), approximate, note };
}

// A rough strength for sorting when the customer has not entered an amount.
function strength(offer) {
  const v = offer.discountValue || 0;
  switch (offer.discountType) {
    case 'percent': case 'cashback': return offer.upTo ? v * 0.7 : v;
    case 'bogo': return 45;
    case 'amount': return Math.min(40, v / 250);
    case 'installment': return Math.min(8, (offer.installmentMonths || 0) / 6);
    default: return 3;
  }
}

function evaluate(offer, cards, { today = todayOf(), amount = null, date = null } = {}) {
  const matches = cards.map(card => ({ card, match: cardMatch(offer, card) })).filter(m => m.match);
  const bestDate = date ? (validOn(offer, date) ? date : null) : nextValidDate(offer, today);
  const est = estimate(offer, amount);
  return {
    offer, bestDate, usableToday: validOn(offer, today), daysLeft: offer.validTo ? diffDays(today, offer.validTo) : null,
    cards: matches.map(({ card, match }) => ({ id: String(card._id || card.id), ...match })), strength: strength(offer), ...est
  };
}

// Higher saving first; for equal savings the sooner day, then the more certain match.
function rank(a, b) {
  const amount = (b.saving ?? -1) - (a.saving ?? -1);
  if (amount) return amount;
  if (b.strength !== a.strength) return b.strength - a.strength;
  if (a.bestDate !== b.bestDate) return (a.bestDate || '9') < (b.bestDate || '9') ? -1 : 1;
  const sure = r => r.cards.some(c => c.certainty === 'yes') ? 0 : 1;
  return sure(a) - sure(b);
}

// One answer per card for a shop, plus the best pick for today and overall.
function compareCards(offers, cards, opts = {}) {
  const evaluated = offers.map(o => evaluate(o, cards, opts)).filter(e => e.cards.length && e.bestDate).sort(rank);
  const perCard = cards.map(card => {
    const id = String(card._id || card.id);
    const own = evaluated.filter(e => e.cards.some(c => c.id === id));
    return { cardId: id, best: own[0] || null, others: own.slice(1, 4) };
  }).sort((a, b) => (a.best ? 0 : 1) - (b.best ? 0 : 1) || (a.best ? rank(a.best, b.best) : 0));
  return { perCard, best: evaluated[0] || null, bestToday: evaluated.find(e => e.usableToday) || null };
}

// The best card for each of the next days at one shop.
function dayPlan(offers, cards, { today = todayOf(), amount = null, days = 14 } = {}) {
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i);
    const best = offers.map(o => evaluate(o, cards, { today, amount, date })).filter(e => e.cards.length && e.bestDate).sort(rank)[0];
    return { date, best: best || null };
  });
}

module.exports = { dayPlan, cardMatch, validOn, nextValidDate, estimate, strength, evaluate, rank, compareCards };
