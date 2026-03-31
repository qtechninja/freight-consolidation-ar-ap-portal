const UserModel = require('../models/User');

function authenticate(req, res, next) {
  const rawToken = req.headers['x-user-id'];
  if (!rawToken) {
    return res.status(401).json({ error: 'Authentication required. Provide x-user-id header.' });
  }

  let userId;
  try {
    userId = Number(Buffer.from(rawToken, 'base64').toString());
  } catch {
    userId = Number(rawToken);
  }
  if (isNaN(userId)) {
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }

  const db = req.app.locals.db;
  const User = UserModel(db);
  const user = User.getById(userId);

  if (!user) {
    return res.status(401).json({ error: 'Invalid user ID.' });
  }

  req.user = user;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions.' });
    }
    next();
  };
}

module.exports = { authenticate, requireRole };
