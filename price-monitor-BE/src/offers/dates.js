// All offer dates are plain "YYYY-MM-DD" strings in Sri Lanka time. Banks publish
// calendar days, not instants, so strings avoid every timezone off-by-one.
const TZ = 'Asia/Colombo';
const DAY = 86400000;
const pad = n => String(n).padStart(2, '0');

const iso = (y, m, d) => {
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null; // e.g. 31 February
  return `${y}-${pad(m)}-${pad(d)}`;
};
const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
const toUtc = s => Date.parse(`${s}T00:00:00Z`);
const addDays = (s, n) => new Date(toUtc(s) + n * DAY).toISOString().slice(0, 10);
const diffDays = (a, b) => Math.round((toUtc(b) - toUtc(a)) / DAY);
const weekday = s => new Date(toUtc(s)).getUTCDay(); // 0 = Sunday
const isIsoDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(...s.split('-').map(Number)) === s;
// The instant at which a Colombo wall-clock time occurs (Sri Lanka is UTC+05:30, no DST).
const atColombo = (s, hour = 8, minute = 0) => new Date(toUtc(s) + (hour * 60 + minute - 330) * 60000);

module.exports = { TZ, iso, today, addDays, diffDays, weekday, isIsoDate, atColombo };
module.exports.validMonth = s => /^20\d{2}-(0[1-9]|1[0-2])$/.test(s);
