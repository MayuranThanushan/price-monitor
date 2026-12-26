const mongoose = require('mongoose');

// Dates are "YYYY-MM-DD" strings in Sri Lanka time (see offers/dates.js).
const OfferSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // set only for a user's private source
  source: { type: String, required: true },      // adapter id, "manual", or "custom:<OfferSource id>"
  externalId: { type: String, required: true },
  bankId: { type: String, required: true },
  bank: { type: String, required: true },
  merchant: { type: String, required: true },
  merchantKey: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  terms: { type: String, default: '' },
  location: { type: String, default: '' },
  category: { type: String, default: 'other' },
  cardTypes: { type: [String], default: ['credit', 'debit'] },
  networks: { type: [String], default: [] },
  tiers: { type: [String], default: [] },
  discountType: { type: String, enum: ['percent', 'amount', 'cashback', 'bogo', 'installment', 'other'], default: 'other' },
  discountValue: { type: Number, default: null },
  upTo: { type: Boolean, default: false },
  installmentMonths: { type: Number, default: null },
  minSpend: { type: Number, default: null },
  maxDiscount: { type: Number, default: null },
  maxBill: { type: Number, default: null },
  validFrom: { type: String, default: null },
  validTo: { type: String, default: null },
  validDates: { type: [String], default: [] },
  weekdays: { type: [Number], default: [] },
  monthDays: { type: [Number], default: [] },
  image: { type: String, default: null },
  sourceUrl: { type: String, default: null },
  highlighted: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
  firstSeenAt: { type: Date, default: Date.now },
  lastSeenAt: { type: Date, default: Date.now },
  enrichedAt: { type: Date, default: null }
}, { timestamps: true });

OfferSchema.index({ source: 1, externalId: 1 }, { unique: true });
OfferSchema.index({ active: 1, validTo: 1, bankId: 1, category: 1 });
OfferSchema.index({ merchantKey: 1 });

module.exports = mongoose.model('Offer', OfferSchema);
