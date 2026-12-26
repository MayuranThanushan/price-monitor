const mongoose = require('mongoose');

const SavedOfferSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  offerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer', required: true }
}, { timestamps: true });
SavedOfferSchema.index({ userId: 1, offerId: 1 }, { unique: true });

module.exports = mongoose.model('SavedOffer', SavedOfferSchema);
