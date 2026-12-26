const mongoose = require('mongoose');

// A page a user adds for themselves. Offers read from it are visible only to that user.
const OfferSourceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bank: { type: String, required: true },
  bankId: { type: String, default: null }, // links the page to one of the user's cards
  cardType: { type: String, enum: ['credit', 'debit', 'both'], default: 'both' },
  url: { type: String },
  urlCredit: { type: String },
  urlDebit: { type: String },
  active: { type: Boolean, default: true },
  lastRunAt: { type: Date },
  lastCount: { type: Number },
  lastError: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('OfferSource', OfferSourceSchema);
