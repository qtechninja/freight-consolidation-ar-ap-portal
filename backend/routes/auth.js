const express = require('express');
const router = express.Router();
const UserModel = require('../models/User');
const { authenticate } = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const db = req.app.locals.db;
    const User = UserModel(db);
    const user = User.getByEmail(email);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const passwordHash = Buffer.from(password).toString('base64');
    if (user.passwordHash !== passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = Buffer.from(String(user.id)).toString('base64');

    res.json({
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          companyName: user.companyName,
          createdAt: user.createdAt,
        },
        token,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  try {
    res.json({ data: req.user });
  } catch (err) {
    console.error('Get current user error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
