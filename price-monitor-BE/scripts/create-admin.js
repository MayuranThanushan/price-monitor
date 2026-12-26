// Usage: npm run create-admin -- admin@example.com "a long password" "Name"
// Creates the account, or makes an existing account an admin (its password is then left alone).
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');

(async () => {
  const [email, password, name = 'Admin'] = process.argv.slice(2);
  if (!email) throw new Error('Usage: npm run create-admin -- email password [name]');
  await connectDB();
  const user = await User.findOne({ email: email.toLowerCase() });
  if (user) { user.role = 'admin'; await user.save(); console.log(`${user.email} is now an admin`); } else {
    if (!password || password.length < 8) throw new Error('Use a password of 8 characters or more');
    await User.create({ email, password, name, role: 'admin' });
    console.log(`Admin ${email} created`);
  }
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
