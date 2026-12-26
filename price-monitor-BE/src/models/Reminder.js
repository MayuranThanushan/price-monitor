const mongoose = require('mongoose');

const ReminderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  offerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer', required: true },
  onDate: { type: String, required: true },  // the day the customer plans to use the offer
  sendAt: { type: Date, required: true },
  channels: { type: [String], required: true },
  status: { type: String, enum: ['pending', 'sending', 'sent', 'failed', 'missed'], default: 'pending' },
  attempts: { type: Number, default: 0 },
  claimedAt: { type: Date },
  sentAt: { type: Date },
  results: { type: [{ _id: false, channel: String, ok: Boolean, error: String }], default: [] }
}, { timestamps: true });
ReminderSchema.index({ status: 1, sendAt: 1 });
ReminderSchema.index({ userId: 1, offerId: 1, onDate: 1 }, { unique: true });

module.exports = mongoose.model('Reminder', ReminderSchema);
