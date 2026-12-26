const mongoose = require('mongoose');

// Says what to do about the usual connection problems. Never includes the address, which holds a password.
const explain = e => {
  if (e.syscall === 'querySrv' && ['ENOTFOUND', 'ENODATA'].includes(e.code)) return 'The database address in MONGODB_URI does not exist. The Atlas cluster may have been deleted or paused. Check it at https://cloud.mongodb.com, or use MongoDB on this computer: MONGODB_URI=mongodb://127.0.0.1:27017/price-monitor';
  if (e.syscall?.startsWith('query')) return 'The database address in MONGODB_URI could not be looked up. Check your internet connection, then try again.';
  if (e.name === 'MongooseServerSelectionError') return 'The database did not answer. If it is on this computer, start MongoDB. If it is on Atlas, check that your IP address is allowed under Network Access.';
  return null;
};

module.exports = async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is missing. Copy .env.example to .env and set it.');
  try { await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 }); } catch (e) {
    const help = explain(e);
    throw help ? new Error(`${help}\n(${e.code || e.name})`, { cause: e }) : e;
  }
  console.log('MongoDB connected');
};
