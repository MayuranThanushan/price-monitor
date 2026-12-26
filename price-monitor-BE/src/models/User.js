const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Only what is needed to match offers. Card numbers are never asked for or stored.
const CardSchema = new mongoose.Schema({
  bankId: { type: String, required: true },
  type: { type: String, enum: ['credit', 'debit'], required: true },
  network: { type: String, required: true },
  tier: { type: String, default: '' },
  nickname: { type: String, default: '', maxlength: 40 }
});

const UserSchema = new mongoose.Schema({
  name: { type: String, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  timeZone: { type: String },
  cards: { type: [CardSchema], default: [] },
  phone: { type: String, default: '' }, // 947XXXXXXXX
  phoneVerified: { type: Boolean, default: false },
  phoneCode: { hash: String, phone: String, expiresAt: Date, attempts: Number, sentAt: Date },
  notify: {
    channels: { type: [{ type: String, enum: ['email', 'push', 'sms', 'whatsapp'] }], default: ['email'] },
    hour: { type: Number, default: 8, min: 0, max: 23 },
    digest: { type: String, enum: ['off', 'daily', 'weekly'], default: 'off' }
  },
  shops: { type: [{ _id: false, key: String, name: String }], default: [] }, // shops shown on the Today page
  push: { type: [{ _id: false, endpoint: String, keys: { p256dh: String, auth: String }, addedAt: { type: Date, default: Date.now } }], default: [] },
  shopNewsAt: { type: Date },
  lastDigestOn: { type: String, default: '' },
  reset: { hash: String, expiresAt: Date },
  tokenVersion: { type: Number, default: 0 } // raised to sign out every session
}, { timestamps: true });

// Accounts from version 1 may hold free-text cards that cannot be matched to a bank.
UserSchema.pre('validate', function () {
  const usable = this.cards.filter(c => c.bankId);
  if (usable.length !== this.cards.length) this.cards = usable;
});

UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
  if (!this.isNew) this.tokenVersion = (this.tokenVersion || 0) + 1;
});

UserSchema.methods.comparePassword = function (password) { return bcrypt.compare(password, this.password); };
UserSchema.methods.safe = function () {
  const o = this.toObject();
  o.devices = o.push.length;
  for (const k of ['password', 'phoneCode', 'reset', 'tokenVersion', 'lastDigestOn', 'push', 'shopNewsAt', '__v']) delete o[k];
  return { ...o, id: o._id };
};

module.exports = mongoose.model('User', UserSchema);
