const mongoose = require('mongoose');

const ScrapeRunSchema = new mongoose.Schema({
  source: { type: String, required: true },
  status: { type: String, enum: ['ok', 'partial', 'suspect', 'blocked', 'error'], required: true },
  count: { type: Number, default: 0 },
  added: { type: Number, default: 0 },
  removed: { type: Number, default: 0 },
  message: { type: String, default: '' },
  ms: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 60 }
});
ScrapeRunSchema.index({ source: 1, createdAt: -1 });

module.exports = mongoose.model('ScrapeRun', ScrapeRunSchema);
