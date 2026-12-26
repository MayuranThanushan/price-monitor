const rateLimit = require('express-rate-limit');

const make = (minutes, limit, message) => rateLimit({
  windowMs: minutes * 60000, limit, standardHeaders: true, legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test' && process.env.TEST_LIMITS !== '1',
  message: { ok: false, error: message }
});

module.exports = {
  api: make(15, 1500, 'Too many requests. Wait a few minutes and try again.'),
  visitor: make(15, 200, 'Too many requests. Wait a few minutes and try again.'),
  auth: make(15, 20, 'Too many attempts. Wait 15 minutes and try again.'),
  send: make(60, 10, 'Too many messages requested. Try again in an hour.')
};
