// Turns the free text banks publish into structured fields. Pure functions only.
const { iso, addDays, diffDays, today: todayOf } = require('./dates');

const clean = s => String(s || '').replace(/&nbsp;|\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const MON = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])\\.?';
const monthNo = m => MONTHS[m.slice(0, 3).toLowerCase()];
const DAYS = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const DAY_RE = '(sun|mon|tue|wed|thu|fri|sat)(?:day|sday|nesday|rsday|urday)?s?\\b';

// When a page leaves out the year, take the reading nearest to today.
function guessYear(month, day, today) {
  const y = Number(today.slice(0, 4));
  const candidate = iso(y, month, day);
  if (candidate && diffDays(candidate, today) > 180) return y + 1;
  if (candidate && diffDays(today, candidate) > 270) return y - 1;
  return y;
}

function parseWeekdays(text) {
  const t = text.toLowerCase();
  const out = new Set();
  if (/\bweekends?\b/.test(t)) [6, 0].forEach(d => out.add(d));
  if (/\bweekdays?\b/.test(t)) [1, 2, 3, 4, 5].forEach(d => out.add(d));
  const range = new RegExp(`\\b${DAY_RE}\\s*(?:to|-|–)\\s*${DAY_RE}`, 'g');
  const rest = t.replace(range, (_m, a, b) => {
    for (let d = DAYS[a], i = 0; i < 7; i++, d = (d + 1) % 7) { out.add(d); if (d === DAYS[b]) break; }
    return ' ';
  });
  for (const m of rest.matchAll(new RegExp(`\\b${DAY_RE}`, 'g'))) out.add(DAYS[m[1]]);
  return out.size === 7 ? [] : [...out].sort();
}

// Day limits hidden in a description ("25% off ... on Thursdays"). Only clear phrases count, so a
// shop called "Sun Siyam" or "Sunday Roast" is not mistaken for a day.
const FULL = '(?:sun|mon|tues|wednes|thurs|fri|satur)day';
const LIST = `(?:weekends?|weekdays?|${FULL}s?(?:\\s*(?:,|/|&|and|to|-|–)\\s*${FULL}s?)*)`;
function parseDayLimits(input) {
  const t = clean(input).toLowerCase(), only = new Set(), never = new Set();
  const phrases = new RegExp(`\\b(?:every|each|on|between|from)\\s+(${LIST})|\\b(${FULL}s\\b(?:\\s*(?:,|/|&|and)\\s*${FULL}s?)*|weekdays|weekends)|\\b(${LIST})\\s+only\\b`, 'g');
  for (const m of t.matchAll(phrases)) {
    const before = t.slice(Math.max(0, m.index - 40), m.index).split(/[.;(]/).pop();
    const target = /\b(?:not|except|exclud\w*|unavailable|closed)\b/.test(before) ? never : only;
    parseWeekdays(m[1] || m[2] || m[3]).forEach(d => target.add(d));
  }
  const days = (only.size ? [...only] : never.size ? [0, 1, 2, 3, 4, 5, 6] : []).filter(d => !never.has(d)).sort();
  return days.length === 7 ? [] : days;
}

function parseValidity(input, today = todayOf()) {
  const empty = { validFrom: null, validTo: null, validDates: [], weekdays: [], monthDays: [] };
  let t = clean(input);
  if (!t) return empty;
  const weekdays = parseWeekdays(t);
  t = t.replace(/(\d{1,2})\s*(?:st|nd|rd|th)\b/gi, '$1')
    .replace(/(\d{1,2})\s+of\s+(?!every)/gi, '$1 ')
    .replace(new RegExp(`\\b${MON}\\s+(\\d{1,2})\\s*,?\\s*(\\d{4})`, 'gi'), '$2 $1 $3');

  // "20 to 30 of every month till December 2026", "20 - month end in every month 2026"
  const monthly = /(\d{1,2})\s*(?:to|-|–)\s*(\d{1,2}|month end|end of the month).{0,12}every month/i.exec(t);
  if (monthly) {
    const from = Number(monthly[1]), to = Number(monthly[2]) || 31;
    const end = new RegExp(`${MON}\\s*(\\d{4})`, 'i').exec(t), yearOnly = /\b(20\d{2})\b/.exec(t);
    const y = end ? Number(end[2]) : yearOnly ? Number(yearOnly[1]) : null, m = end ? monthNo(end[1]) : 12;
    const validTo = y ? new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) : null;
    if (from <= to && to <= 31) return { ...empty, validTo, weekdays, monthDays: Array.from({ length: to - from + 1 }, (_, i) => from + i) };
  }

  const range = new RegExp(`(\\d{1,2})\\s*(?:${MON})?\\s*,?\\s*(\\d{4})?\\s*(?:to|-|–|until|till)\\s*(\\d{1,2})\\s+${MON}\\s*,?\\s*(\\d{4})?`, 'i').exec(t);
  if (range) {
    const [, d1, m1, y1, d2, m2, y2] = range;
    const toMonth = monthNo(m2), fromMonth = m1 ? monthNo(m1) : toMonth;
    const toYear = y2 ? Number(y2) : guessYear(toMonth, Number(d2), today);
    const fromYear = y1 ? Number(y1) : (fromMonth > toMonth ? toYear - 1 : toYear);
    const validFrom = iso(fromYear, fromMonth, Number(d1)), validTo = iso(toYear, toMonth, Number(d2));
    if (validFrom && validTo && validFrom <= validTo) return { validFrom, validTo, validDates: [], weekdays, monthDays: [] };
  }

  const groups = [...t.matchAll(new RegExp(`((?:\\d{1,2}\\s*(?:,|&|and)\\s*)*\\d{1,2})\\s+${MON}\\s*,?\\s*(\\d{4})?`, 'gi'))];
  if (!groups.length) return { ...empty, weekdays };
  let year = null;
  const dates = [];
  for (const g of groups.slice().reverse()) { // a trailing year applies to earlier dates too
    if (g[3]) year = Number(g[3]);
    const month = monthNo(g[2]);
    for (const d of g[1].match(/\d+/g)) {
      const s = iso(year || guessYear(month, Number(d), today), month, Number(d));
      if (s) dates.push(s);
    }
  }
  const list = [...new Set(dates)].sort();
  if (!list.length) return { ...empty, weekdays };
  if (list.length > 1) return { validFrom: list[0], validTo: list[list.length - 1], validDates: list, weekdays, monthDays: [] };
  const before = t.slice(0, groups[0].index).toLowerCase();
  if (/\bfrom\s*$/.test(before)) return { validFrom: list[0], validTo: null, validDates: [], weekdays, monthDays: [] };
  if (/\bon\s*$/.test(before)) return { validFrom: list[0], validTo: list[0], validDates: list, weekdays, monthDays: [] };
  return { validFrom: null, validTo: list[0], validDates: [], weekdays, monthDays: [] };
}

const money = s => Number(String(s).replace(/,/g, '').replace(/\/.*$/, ''));

function parseDiscount(input) {
  const t = clean(input);
  const low = t.toLowerCase();
  const out = { discountType: 'other', discountValue: null, upTo: false, installmentMonths: null };

  if (/instal?ment|interest[- ]free|0\s*%|easy pay|pay plan|\d\s*m\b/.test(low)) {
    const months = [...low.matchAll(/(\d{1,2})\s*(?:-\s*)?m(?:onths?)?\b/g)].map(m => Number(m[1])).filter(n => n >= 2 && n <= 60);
    if (months.length) out.installmentMonths = Math.max(...months);
  }
  const pct = [...low.matchAll(/(\d{1,3}(?:\.\d+)?)\s*%/g)].map(m => Number(m[1])).filter(n => n > 0 && n <= 100);
  if (pct.length) {
    out.discountValue = Math.max(...pct);
    out.discountType = /cash\s?back/.test(low) ? 'cashback' : 'percent';
    out.upTo = /up\s?to/.test(low) || new Set(pct).size > 1;
    return out;
  }
  const amt = /(?:rs|lkr)\.?\s*([\d,]{3,})(?:\/-|\.00)?\s*(?:\w+\s+)?(off|discount|savings?|cash\s?back)/i.exec(t);
  if (amt) return { ...out, discountType: 'amount', discountValue: money(amt[1]), upTo: /up\s?to/.test(low) };
  if (/buy\s+(?:one|\d).{0,25}get|\b1\s*\+\s*1\b|companion.{0,20}free|dines?\s+(?:for\s+)?free|\bbogo\b/.test(low)) return { ...out, discountType: 'bogo' };
  if (out.installmentMonths) out.discountType = 'installment';
  return out;
}

const AMOUNT = '(?:rs|lkr)?\\.?\\s*:?\\s*([\\d,]{3,})';
function parseLimits(input) {
  const t = clean(input);
  const find = re => { const m = new RegExp(re, 'i').exec(t); const n = m && money(m[1]); return n >= 100 ? n : null; };
  return {
    minSpend: find(`min(?:imum)?\\.?\\s*(?:bill|spend|transaction|purchase)[^\\d%]{0,25}?${AMOUNT}`)
      || find(`(?:above|over|more than|exceeding)\\s*(?:rs|lkr)\\.?\\s*([\\d,]{3,})`),
    maxDiscount: find(`max(?:imum)?\\.?\\s*(?:savings?|discount|cash\\s?back)[^\\d%]{0,25}?${AMOUNT}`),
    maxBill: find(`max(?:imum)?\\.?\\s*(?:bill|spend|transaction)[^\\d%]{0,25}?${AMOUNT}`)
  };
}

const NETWORKS = [['visa', /\bvisa\b/], ['mastercard', /master\s?card/], ['amex', /american express|\bamex\b/], ['unionpay', /union\s?pay/], ['jcb', /\bjcb\b/], ['lankapay', /lanka\s?pay/]];
const CARD_WORD = '(?:\\s+(?:visa|master\\s?card|credit|debit|cards?|amex|american express))';
const TIERS = ['classic', 'gold', 'titanium', 'platinum', 'signature', 'infinite', 'world', 'world elite', 'prestige'];

function parseCards(input) {
  const t = clean(input).toLowerCase();
  const credit = /\bcredit\b/.test(t), debit = /\bdebit\b/.test(t);
  let cardTypes = credit === debit ? ['credit', 'debit'] : [credit ? 'credit' : 'debit'];
  if (!credit && !debit && /instal?ment/.test(t)) cardTypes = ['credit'];
  let networks = NETWORKS.filter(([, re]) => re.test(t)).map(([n]) => n);
  // "LankaPay JCB" is one co-branded scheme, so a JCB holder qualifies.
  if (networks.includes('jcb')) networks = networks.filter(n => n !== 'lankapay');
  const tiers = TIERS.filter(tier => new RegExp(`\\b${tier}(?:\\s*(?:,|&|and|/)\\s*(?:${TIERS.join('|')}))*${CARD_WORD}|visa ${tier}\\b|master\\s?card ${tier}\\b`).test(t));
  if (tiers.includes('world elite') && !/\bworld(?! elite)/.test(t)) tiers.splice(tiers.indexOf('world'), tiers.includes('world') ? 1 : 0);
  return { cardTypes, networks, tiers };
}

const CATEGORIES = [
  ['supermarket', 'Supermarkets', /super\s?market|grocer|(?<!john )keells|food city|arpico(?! furniture)|\bspar\b|glomark|(?:laugfs|sampath) super/],
  ['fuel', 'Fuel', /\bfuel\b|filling station|\bioc\b|petrol/],
  ['dining', 'Dining', /dining|restaurant|\bpubs?\b|caf[eé]|bakery|buffet|pizza|burger|\bfood\b|\bdine|coffee|grill|kitchen|steak|\btea\b|cake|subway|\bpickle|ice cream|baskin/],
  ['hotels', 'Hotels', /hotel|lodging|resort|\bvilla|leisure|\bstay|reservation|room rate|bungalow|half board|full board|\b[hfb]b basis|regency|ratnadipa|hilton|cinnamon|residence|suites|\binn\b|\blodge/],
  ['travel', 'Travel', /travel|airline|flight|air ticket|holiday|\btours?\b|transport|duty free|airways|\bjets\b|journey|malaysia|singapore|\bkorea|taiwan|hong kong/],
  ['jewellery', 'Jewellery', /jewel|\bgems?\b|diamond/],
  ['electronics', 'Electronics', /electronic|home appliance|\bmobile|computer|laptop|phone|gadget|singer|abans|softlogic|singhagiri|\btech|technolog|\bfono|ktronics|cellular|electrical/],
  ['health', 'Health', /health|hospital|pharmac|medical|clinic|optical|optician|dental|eye care|laborator|ayurved|\bvision\b|\bdent|aftercare|hearing/],
  ['beauty', 'Beauty & wellness', /beauty|salon|\bspa\b|wellness|cosmetic|fitness|\bgym\b|\bhair\b/],
  ['fashion', 'Fashion', /cloth|fashion|textile|footwear|shoe|style|apparel|leather|accessor|retail|dress|\bwear\b|saree|draper|hameedia|elegance|stadium|casual|dapper/],
  ['insurance', 'Insurance', /insurance|assurance|insure/],
  ['online', 'Online', /online|e-?commerce|\bapp\b|daraz|mintpay|\bkoko\b|payhere|\.lk\b/],
  ['education', 'Education', /education|school|campus|\bbooks?\b|bookshop|stationer|course|institute|british council|academy|\bcpa\b|\bcima\b|\bpte\b|a\.?p\.?i\.?i\.?t/],
  ['automotive', 'Automotive', /auto|vehicle|toyota|toyotsu|\btyres?\b|car care|car wash|motor|\bbikes?\b|cycle|wheel/],
  ['home', 'Home & solar', /home|furniture|solar|construction|hardware|housing|interior|mattress|bathware|tile|bedding|sleep|ceramic|rocell|hafele|damro|porcelain|shutter|\bpower\b|energy|renewable|suntastic|\bjat\b|designers/],
  ['kids', 'Kids', /\bkids?\b|\bbaby|\btoys?\b/],
  ['entertainment', 'Entertainment', /entertain|cinema|movie|event|ticket|lifestyle/]
];
const CATEGORY_LABELS = Object.fromEntries([...CATEGORIES.map(([id, label]) => [id, label]), ['other', 'Other']]);

function parseCategory(hint, text = '') {
  const h = clean(hint).toLowerCase().replace(/[-_/]/g, ' ');
  for (const s of [h, clean(text).toLowerCase()]) {
    if (!s) continue;
    const hit = CATEGORIES.find(([, , re]) => re.test(s));
    if (hit) return hit[0];
  }
  return 'other';
}

// Big brands are spelled differently by each bank; a shared key lets us compare them.
const ALIASES = [
  ['cargills food city', /cargills|food\s?city/], ['keells', /(?<!john )keells/], ['arpico', /arpico(?! furniture)/], ['spar', /\bspar\b/],
  ['glomark', /glomark/], ['laugfs super', /laugfs super/], ['daraz', /daraz/], ['pizza hut', /pizza hut/], ['dominos', /domino/],
  ['burger king', /burger king/], ['odel', /^odel\b/], ['fashion bug', /fashion bug/], ['nolimit', /no\s?limit/], ['pickme', /pick\s?me/],
  ['uber eats', /uber eats/], ['singer', /^singer\b/], ['abans', /^abans\b/], ['damro', /^damro\b/]
];
function merchantKey(name) {
  const n = clean(name).toLowerCase();
  const alias = ALIASES.find(([, re]) => re.test(n));
  if (alias) return alias[0];
  return n.replace(/\(.*?\)/g, ' ').replace(/['’`.]/g, '').replace(/&/g, ' and ')
    .replace(/\b(pvt|private|ltd|limited|plc|sri lanka)\b/g, ' ').replace(/[^a-z0-9\u0D80-\u0DFF\u0B80-\u0BFF]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// ComBank titles are sentences: "Enjoy … deals at Keells with ComBank Credit Cards".
function merchantFromTitle(title) {
  const t = clean(title);
  const m = /\b(?:at|from|with)\s+(?!com\s?bank)(.+?)\s+(?:with|using|when|and|for|via)\s+(?:your\s+)?(?:com\s?bank\b|you\b|q\+)/i.exec(t);
  return m ? m[1].trim().replace(/^\p{Ll}/u, c => c.toUpperCase()) : null;
}

// Banks write one shop many ways. Show the most common spelling, then the shortest, and avoid shouting.
function shopName(names) {
  const n = {}, loud = s => s.length > 5 && s === s.toUpperCase();
  for (const x of names) n[x] = (n[x] || 0) + 1;
  const best = Object.keys(n).sort((a, b) => loud(a) - loud(b) || n[b] - n[a] || a.length - b.length)[0] || '';
  return loud(best) ? best.toLowerCase().replace(/(^|[\s(&-])\p{L}/gu, c => c.toUpperCase()) : best;
}

module.exports = { shopName, clean, parseValidity, parseDayLimits, parseDiscount, parseLimits, parseCards, parseCategory, merchantKey, merchantFromTitle, CATEGORY_LABELS, TIERS, NETWORK_IDS: NETWORKS.map(n => n[0]), addDays };
