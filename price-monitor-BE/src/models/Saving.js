const mongoose = require('mongoose');

// What a customer says they saved. Entered by them, never guessed.
const SavingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true },
  merchant: { type: String, required: true, maxlength: 160 },
  cardLabel: { type: String, default: '', maxlength: 80 },
  spent: { type: Number, required: true, min: 0 },
  saved: { type: Number, required: true, min: 0 }
}, { timestamps: true });
SavingSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('Saving', SavingSchema);
