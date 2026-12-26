const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async (req, res, next) => {
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) return res.status(401).json({ ok: false, error: 'Please sign in' });
  let decoded;
  try { decoded = jwt.verify(h.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] }); } catch { return res.status(401).json({ ok: false, error: 'Your session has ended. Please sign in again.' }); }
  const user = await User.findById(decoded.id);
  // Changing a password raises tokenVersion, which signs out every older session.
  if (!user || (decoded.tv || 0) !== (user.tokenVersion || 0)) return res.status(401).json({ ok: false, error: 'Your session has ended. Please sign in again.' });
  req.account = user;
  req.user = { _id: user._id, id: user._id, email: user.email, name: user.name, role: user.role };
  next();
};
