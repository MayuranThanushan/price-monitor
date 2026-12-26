const mongoose = require('mongoose');

const fail = (status, message) => Object.assign(new Error(message), { status });
const need = (ok, message, status = 400) => { if (!ok) throw fail(status, message); };
const isId = v => typeof v === 'string' && mongoose.isValidObjectId(v) && v.length === 24;
const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const amount = v => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 1e9 ? n : null; };
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { fail, need, isId, str, amount, escapeRe };
