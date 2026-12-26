process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-to-pass';
process.env.CRON_SECRET = 'test-cron-secret-123';
for (const k of Object.keys(process.env)) if (/^(EMAIL_|TWILIO_|NOTIFYLK_|WHATSAPP_|SMS_)/.test(k)) delete process.env[k]; // tests never send for real
const mongoose = require('mongoose');
const request = require('supertest');

let server;
async function start() {
  // Set TEST_MONGODB_URI to use a running MongoDB; otherwise a temporary one is downloaded and started.
  let base = process.env.TEST_MONGODB_URI;
  if (!base) { server = await require('mongodb-memory-server-core').MongoMemoryServer.create(); base = server.getUri(); }
  const u = new URL(base);
  u.pathname = `/pm_test_${process.pid}_${Date.now()}`; // always a new database, never an existing one
  await mongoose.connect(u.href);
  const app = require('../src/app');
  await Promise.all(Object.values(mongoose.models).map(m => m.init()));
  return request(app);
}
async function stop() { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); if (server) await server.stop(); }

module.exports = { start, stop };
