const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const User = require('../models/User');
const { createSession, destroySession, authMiddleware } = require('../middleware/auth');

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const userModel = new User(req.app.locals.db);
    const user = userModel.getByEmail(email);
    if (!user || user.passwordHash !== hashPassword(password)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = createSession(user);
    res.json({
      data: {
        token,
        user: { id: user.id, email: user.email, role: user.role, companyName: user.companyName }
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', authMiddleware, (req, res) => {
  try {
    const userModel = new User(req.app.locals.db);
    const user = userModel.getById(req.user.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ data: user });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

router.post('/logout', authMiddleware, (req, res) => {
  const token = req.headers.authorization.slice(7);
  destroySession(token);
  res.json({ data: { message: 'Logged out' } });
});

module.exports = router;
