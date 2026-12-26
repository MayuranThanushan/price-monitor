const axios = require('axios');
const dns = require('dns');
const http = require('http');
const https = require('https');
const net = require('net');

const UA = () => process.env.SCRAPER_USER_AGENT || 'Mozilla/5.0 (compatible; PriceMonitorLK/2.0)';

class BlockedError extends Error { constructor(m) { super(m); this.name = 'BlockedError'; } }

const privateNets = new net.BlockList();
[['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24],
  ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]].forEach(([a, p]) => privateNets.addSubnet(a, p, 'ipv4'));
[['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['64:ff9b::', 96], ['2002::', 16]].forEach(([a, p]) => privateNets.addSubnet(a, p, 'ipv6'));

function isPrivateAddress(ip) {
  const mapped = /^::ffff:(?:(\d+\.\d+\.\d+\.\d+)|([0-9a-f]{1,4}):([0-9a-f]{1,4}))$/i.exec(ip);
  if (mapped) {
    if (mapped[1]) return isPrivateAddress(mapped[1]);
    const n = (parseInt(mapped[2], 16) << 16 | parseInt(mapped[3], 16)) >>> 0;
    return isPrivateAddress([n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255].join('.'));
  }
  const fam = net.isIP(ip);
  return !fam || privateNets.check(ip, fam === 6 ? 'ipv6' : 'ipv4');
}

function assertPublicUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw Object.assign(new Error('Enter a full web address, starting with https://'), { status: 400 }); }
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const bad = !['http:', 'https:'].includes(u.protocol) || u.username || u.password || host === 'localhost' || host.endsWith('.localhost') || (net.isIP(host) && isPrivateAddress(host));
  if (bad) throw Object.assign(new Error('Only public http(s) addresses are allowed'), { status: 400 });
  return u.href;
}

// Checked at connection time, so redirects and DNS tricks cannot reach internal hosts.
function guardedLookup(hostname, options, cb) {
  dns.lookup(hostname, { ...options, all: true }, (err, list) => {
    if (err) return cb(err);
    if (list.some(a => isPrivateAddress(a.address))) return cb(new Error('Address is not public'));
    return options.all ? cb(null, list) : cb(null, list[0].address, list[0].family);
  });
}
const agents = { httpAgent: new http.Agent({ lookup: guardedLookup }), httpsAgent: new https.Agent({ lookup: guardedLookup }) };

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Pathologically nested pages can hang an HTML parser. Real pages stay well under 200 levels.
function assertSaneNesting(html) {
  let depth = 0;
  for (const m of html.matchAll(/<(\/?)(div|span|section|article|ul|ol|table|a|b|i|em|strong|font|blockquote|main|header|footer|nav|aside|form|dl|figure|[a-z]+-[a-z-]+)\b[^>]*?(\/?)>/gi)) {
    if (m[1]) depth = Math.max(0, depth - 1); else if (!m[3]) depth++;
    if (depth > 1500) throw new Error('This page is too complex to read');
  }
}

async function get(url, { json = false, retries = 1 } = {}) {
  assertPublicUrl(url);
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await axios.get(url, {
        ...agents, proxy: false, timeout: 30000, maxRedirects: 5, maxContentLength: 15 * 1024 * 1024, responseType: json ? 'json' : 'text',
        headers: { 'User-Agent': UA(), Accept: json ? 'application/json' : 'text/html,*/*' }, validateStatus: () => true,
        beforeRedirect: o => assertPublicUrl(o.href || `${o.protocol}//${o.hostname}${o.path}`)
      });
    } catch (e) {
      if (attempt >= retries) throw e;
      await sleep(1000 * (attempt + 1));
      continue;
    }
    if (res.status === 200) {
      const head = typeof res.data === 'string' ? res.data.slice(0, 3000) : '';
      if (/_Incapsula_Resource|Request Rejected|cf-challenge/i.test(head)) throw new BlockedError('The site refused an automated visit');
      if (typeof res.data === 'string') assertSaneNesting(res.data);
      return res.data;
    }
    if ([401, 403, 429].includes(res.status)) throw new BlockedError(`The site refused the request (HTTP ${res.status})`);
    if (res.status < 500 || attempt >= retries) throw new Error(`HTTP ${res.status}`);
    await sleep(1000 * (attempt + 1));
  }
}

module.exports = { get, assertSaneNesting, sleep, assertPublicUrl, isPrivateAddress, BlockedError };
