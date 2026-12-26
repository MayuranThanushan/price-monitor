require('express-async-errors');
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const mongoose = require('mongoose');
const requestLogger = require('./middleware/requestLogger');
const limits = require('./middleware/limits');

const app = express();
const test = process.env.NODE_ENV === 'test';
app.disable('x-powered-by');
// Behind one proxy (Railway, Render, Fly, nginx) this makes req.ip the visitor's address.
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? 1 : 0)));
app.use(helmet({ contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'https:'], 'connect-src': ["'self'", 'https:'], 'upgrade-insecure-requests': null } } }));
const origins = (process.env.CORS_ORIGIN || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : {}));
app.use(express.json({ limit: '100kb' }));
if (!test) { app.use(morgan(process.env.NODE_ENV === 'production' ? 'tiny' : 'dev')); app.use(requestLogger); }

app.get('/api/health', (_req, res) => {
  const db = mongoose.connection.readyState === 1;
  res.status(db ? 200 : 503).json({ ok: db, database: db ? 'connected' : 'disconnected', uptime: process.uptime() });
});
app.use('/api', limits.api);
for (const name of ['auth', 'public', 'cards', 'shops', 'offers', 'reminders', 'notifications', 'savings', 'categories', 'products', 'trackers', 'alerts', 'metrics', 'admin', 'cron']) app.use(`/api/${name}`, require(`./routes/${name}`));
app.use('/api', (_req, res) => res.status(404).json({ ok: false, error: 'Not found' }));

// In the single-container build the API also serves the website.
const web = process.env.WEB_DIR || path.join(__dirname, '..', 'public');
app.hasWebsite = fs.existsSync(path.join(web, 'index.html'));
if (app.hasWebsite) {
  app.use('/assets', express.static(path.join(web, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(web, { setHeaders: (res, file) => { if (/(sw\.js|index\.html)$/.test(file)) res.set('Cache-Control', 'no-cache'); } }));
  app.get('*', (_req, res) => res.sendFile(path.join(web, 'index.html')));
}

app.use((err, _req, res, _next) => {
  let status = err.status || err.statusCode || 500, message = err.message;
  if (err.name === 'ValidationError' || err.name === 'CastError') { status = 400; message = 'Some of the details are not valid'; }
  if (err.code === 11000) { status = 409; message = 'That already exists'; }
  if (err.type === 'entity.parse.failed') message = 'The request is not valid JSON';
  if (status >= 500) { if (!err.status) message = 'Something went wrong on the server'; console.error(err); }
  res.status(status).json({ ok: false, error: message });
});

module.exports = app;
