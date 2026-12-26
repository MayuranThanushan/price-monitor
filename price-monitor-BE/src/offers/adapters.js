// One adapter per bank site. `parse` is pure (HTML/JSON in, raw offers out) so it can be
// tested against saved pages; `scrape` only decides which pages to request.
const cheerio = require('cheerio');
const { clean, merchantFromTitle } = require('./parse');

const PAUSE = 400; // be polite between requests to the same bank
const abs = (href, base) => { try { return href ? new URL(href.trim(), base).href : null; } catch { return null; } };
const bgUrl = style => (/url\(['"]?([^'")]+)/.exec(style || '') || [])[1] || null;
const slug = u => { try { return new URL(u).pathname.replace(/\/$/, ''); } catch { return ''; } };
const ymd = s => /^\d{8}$/.test(s || '') ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}` : null;

async function pages(ctx, urls, parse) {
  const out = [];
  let failures = 0, last;
  for (const [i, u] of urls.entries()) {
    if (i) await ctx.sleep(PAUSE);
    try { out.push(...parse(await ctx.get(u), u)); } catch (e) {
      failures++; last = e;
      if (e.name === 'BlockedError') break;
    }
  }
  if (!out.length && failures) throw last;
  // Tell the caller the result is incomplete so missing offers are not treated as removed.
  if (failures) out.partial = true;
  return out;
}

const combank = {
  parse(html, base = 'https://www.combank.lk') {
    const $ = cheerio.load(html);
    return $('a.reward').toArray().map(el => {
      const $e = $(el), title = clean($e.find('h3').first().text()), tag = clean($e.find('.offer-tag p').toArray().map(p => $(p).text()).join(' '));
      const url = abs($e.attr('href'), base);
      const category = clean($e.find('.category').text());
      return { key: slug(url), url, title: title, merchant: merchantFromTitle(title), discountText: tag, categoryHint: category, cardText: `${title} ${category} Cards`, validityText: $e.find('.valid-date').text(), image: bgUrl($e.find('.reward-image').attr('style')) };
    });
  },
  async scrape(ctx) { return this.parse(await ctx.get('https://www.combank.lk/rewards-promotions')); }
};

const hnb = {
  parse(json) {
    return (json.data || []).map(o => ({
      key: String(o.id), url: 'https://www.hnb.lk/card-promotions', title: o.title, merchant: o.merchant, discountText: o.title,
      cardText: o.cardType === 'both' ? 'credit and debit' : o.cardType, validTo: o.to || null, image: null
    }));
  },
  async scrape(ctx) {
    const url = p => `https://venus.hnb.lk/api/get_all_web_card_promos?page=${p}&limit=100`;
    const first = await ctx.get(url(1), { json: true });
    const out = this.parse(first);
    for (let p = 2; p <= Math.min(first.totalPages || 1, 40); p++) {
      await ctx.sleep(PAUSE);
      try { out.push(...this.parse(await ctx.get(url(p), { json: true }))); } catch { out.partial = true; }
    }
    return out;
  },
  async detail(ctx, offer) {
    const d = await ctx.get(`https://venus.hnb.lk/api/get_web_card_promo?id=${encodeURIComponent(offer.externalId)}`, { json: true });
    return { text: cheerio.load(String(d.content || '').replace(/<(br|\/p|\/li)[^>]*>/g, ' $&')).root().text(), validFrom: d.from || null };
  }
};

const ndb = {
  parse(html, base = 'https://www.ndbbank.com/cards/card-offers') {
    const $ = cheerio.load(html);
    return $('a[href*="offer-details/"]').toArray().filter(el => $(el).find('.offer-card').length).map(el => {
      const $e = $(el), url = abs($e.attr('href'), base), title = clean($e.find('h5').first().text());
      return { key: slug(url).split('/').pop(), url, title, merchant: clean($e.find('p.card-title').first().text()), discountText: title, cardText: $e.find('p.text-muted').first().text(), validityText: $e.find('.offer-date').text(), image: abs($e.find('img').first().attr('src'), base) };
    });
  },
  async scrape(ctx) { return this.parse(await ctx.get('https://www.ndbbank.com/cards/card-offers')); }
};

const boc = {
  parse(html, base = 'https://www.boc.lk') {
    const $ = cheerio.load(html);
    return $('a.product[href*="/card-offers/"]').toArray().map(el => {
      const $e = $(el), url = abs($e.attr('href'), base), parts = slug(url).split('/');
      const tag = clean($e.find('.offers-panel .offer').text()), description = clean($e.find('.description p').toArray().map(p => $(p).text()).join(' '));
      return { key: parts.slice(3, -1).join('/'), url, title: tag ? `${tag.replace(/\*/g, '')} at ${clean($e.find('h4').text())}` : clean($e.find('h4').text()), merchant: clean($e.find('h4').text()), description, location: clean($e.find('.location-name').text()), discountText: `${tag} ${description}`, categoryHint: parts[3], cardText: `${description} ${/zero-plans/.test(url) ? 'installment' : ''} ${/visa-offers/.test(url) ? 'visa' : ''}`, validityText: $e.find('.highligh-box td').last().text(), image: abs($e.find('img.offer-logo').attr('src'), base) };
    });
  },
  async scrape(ctx) { return this.parse(await ctx.get('https://www.boc.lk/personal-banking/card-offers')); }
};

const ntb = {
  parse(html, base = 'https://www.nationstrust.com') {
    const $ = cheerio.load(html);
    return $('.grid-item .promo-box').toArray().map(el => {
      const $e = $(el), url = abs($e.find('a').first().attr('href'), base), title = clean($e.find('h5').text());
      return { key: slug(url).split('/').pop(), url, title, merchant: clean($e.find('h6').text()), discountText: title, categoryHint: clean($e.find('.tag').text()), cardText: `${title} ${slug(url).replace(/-/g, ' ')}`, validityText: $e.find('small').text(), image: abs($e.find('img').attr('src'), base) };
    }).filter(o => !/general-terms/.test(o.key) && !/^exclusive offers in /i.test(o.title)) // regional index pages, not offers;
  },
  async scrape(ctx) { return this.parse(await ctx.get('https://www.nationstrust.com/promotions')); },
  async detail(ctx, offer) {
    const $ = cheerio.load(String(await ctx.get(offer.url)).replace(/<(br|\/p|\/li)[^>]*>/g, ' $&'));
    return { text: $('.eligibility-info').text() };
  }
};

const seylan = {
  parse(html, base = 'https://www.seylan.lk') {
    const $ = cheerio.load(html);
    return $('.promotion-item').toArray().map(el => {
      const $e = $(el), url = abs($e.find('a.new-promotion-btn').attr('href'), base), merchant = clean($e.find('.new-promotion-title').text());
      const text = clean($e.find('.new-promotion-dis').text()).replace(/\.{3}$/, '');
      const until = (/dates=\d{8}\/(\d{8})/.exec($e.find('a[href*="calendar.google"]').attr('href') || '') || [])[1];
      return { key: slug(url).slice(1), url, title: text || merchant, merchant, discountText: text, cardText: text, validTo: ymd(until), image: abs($e.find('img.new-promotion-img').attr('src'), base) };
    });
  },
  async scrape(ctx) {
    const out = [], seen = new Set();
    const LIMIT = 150;
    for (let p = 1; ; p++) {
      if (p > LIMIT) { out.partial = true; break; }
      if (p > 1) await ctx.sleep(PAUSE);
      let items;
      try { items = this.parse(await ctx.get(`https://www.seylan.lk/promotions/cards?page=${p}`)); } catch (e) { if (p === 1) throw e; out.partial = true; break; }
      const fresh = items.filter(o => o.key && !seen.has(o.key));
      if (!fresh.length) break;
      fresh.forEach(o => { seen.add(o.key); out.push(o); });
    }
    return out;
  }
};

const peoples = {
  parse(html, base = 'https://www.peoplesbank.lk') {
    const $ = cheerio.load(html), type = /cardType=debit/.test(base) ? 'debit' : 'credit', category = (/promotion-category\/([^/?]+)/.exec(base) || [])[1];
    return $('article.offer-card').toArray().map(el => {
      const $e = $(el), url = abs($e.find('a[href*="/promotion/"]').first().attr('href'), base), full = clean($e.find('.calendar-btn').attr('data-title') || '');
      const merchant = clean($e.find('.promo-short').text()), badge = clean($e.find('.discount-badge').text()), description = clean($e.find('.calendar-btn').attr('data-description') || '');
      return { key: slug(url).split('/').pop(), url, title: `${badge ? `${badge}${/%$/.test(badge) ? ' off' : ''} at ` : ''}${merchant}`, merchant, description, discountText: `${badge} ${full}`, categoryHint: category, cardText: `${type} ${full}`, validityText: $e.find('.valid-date').text(), validTo: ymd($e.find('.calendar-btn').attr('data-end')), image: abs($e.find('.offer-image img').attr('src'), base) };
    });
  },
  async scrape(ctx) {
    const $ = cheerio.load(await ctx.get('https://www.peoplesbank.lk/special-offers/'));
    const urls = [...new Set($('a[href*="/promotion-category/"]').toArray().map(a => $(a).attr('href')).filter(h => /promotion-category\/[^/?]+\/\?cardType=(credit|debit)_card$/.test(h) && !/lang=/.test(h)))];
    if (!urls.length) throw new Error('No offer categories found; the page layout may have changed');
    await ctx.sleep(PAUSE);
    return pages(ctx, urls.slice(0, 50), this.parse);
  }
};

const amana = {
  parse(html, base = 'https://www.amanabank.lk/') {
    const $ = cheerio.load(html);
    return $('li.xList-item').toArray().map(el => {
      const $e = $(el);
      let ics = {}; try { ics = JSON.parse($e.find('[data-ics]').attr('data-ics')); } catch { /* card without a calendar entry */ }
      const merchant = clean($e.find('.pop_up_title').text() || ics.summary), text = clean($e.find('.pop-row-2').first().text() || ics.description), img = $e.find('.img-wrapper-box > img').attr('src');
      return { key: `${merchant}|${text}`.toLowerCase().replace(/[^a-z0-9|]+/g, '-').slice(0, 160), url: 'https://www.amanabank.lk/personal/services/visa-debit-card/offers/', title: text, merchant, description: text, location: clean($e.find('.fa-map-marker').first().text()), discountText: text, categoryHint: (/new-offers-logo\/([^/]+)\//.exec(img || '') || [])[1], cardText: 'visa debit', validTo: ics.end || null, image: abs(img, base) };
    });
  },
  async scrape(ctx) { return this.parse(await ctx.get('https://www.amanabank.lk/personal/services/visa-debit-card/offers/')); }
};

const amex = {
  parse(html, base = 'https://www.americanexpress.lk/en/offers') {
    const $ = cheerio.load(html), category = (/offers\/([a-z-]+)/.exec(base) || [])[1];
    return $('.alloffer-box').toArray().map(el => {
      const $e = $(el), url = abs($e.find('a.alloffer-box-inner').attr('href'), base), tag = clean($e.find('.value-limit').text()), merchant = clean($e.find('.alloffer-heading').text());
      return { key: slug(url).replace('/en/offers/', ''), url, title: tag && merchant ? `${tag} at ${merchant}` : merchant || tag, merchant, location: clean($e.find('.offer-location').text()), discountText: tag || merchant, categoryHint: category, cardText: 'amex credit', validityText: $e.find('.alloffer-text > div').last().text(), image: abs($e.find('.alloffer-image img').attr('src'), base) };
    });
  },
  async scrape(ctx) {
    const $ = cheerio.load(await ctx.get('https://www.americanexpress.lk/'));
    const urls = [...new Set($('a[href*="/en/offers/"]').toArray().map(a => $(a).attr('href')).filter(h => /\/en\/offers\/[a-z-]+\/?$/.test(h)))];
    if (!urls.length) throw new Error('No offer categories found; the page layout may have changed');
    await ctx.sleep(PAUSE);
    return pages(ctx, urls.slice(0, 30), this.parse);
  }
};

// Best effort for a page a user adds themselves: find the smallest repeated blocks that mention a deal.
const generic = {
  parse(html, base) {
    const $ = cheerio.load(html);
    $('script,style,noscript,header,nav,footer,svg').remove();
    const deal = /\d+(?:\.\d+)?\s*%|(?:rs|lkr)\.?\s*[\d,]+.{0,20}\boff\b|buy one get/i, seen = new Set(), out = [];
    $('article,li,a,div').each((_i, el) => {
      const $e = $(el), text = clean($e.text());
      if (text.length < 12 || text.length > 500 || !deal.test(text) || !$e.find('h1,h2,h3,h4,h5,h6,strong').length) return;
      if ($e.find('article,li,a,div').toArray().some(c => deal.test($(c).text()) && $(c).find('h1,h2,h3,h4,h5,h6,strong').length)) return;
      const title = clean($e.find('h1,h2,h3,h4,h5,h6,strong').first().text());
      const url = abs($e.is('a') ? $e.attr('href') : $e.find('a').first().attr('href') || $e.closest('a').attr('href'), base) || base;
      const key = `${title}|${text}`.toLowerCase().slice(0, 160);
      if (!title || seen.has(key)) return;
      seen.add(key);
      out.push({ key, url, title: deal.test(title) ? title : text.slice(0, 160), merchant: title, description: text, discountText: text, cardText: text, validityText: text, image: abs($e.find('img').first().attr('src'), base) });
    });
    return out.slice(0, 200);
  }
};

module.exports = { combank, hnb, ndb, boc, ntb, seylan, peoples, amana, amex, generic };
