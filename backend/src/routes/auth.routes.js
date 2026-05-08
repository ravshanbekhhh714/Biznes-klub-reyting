const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { verifyToken } = require('../middleware/auth.middleware');

// POST /api/auth/login — Tizimga kirish
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email va parol kiritilishi shart' });
    }

    const { rows } = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
    }

    const user = rows[0];

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
    }

    const token = jwt.sign(
      { uid: user.uid, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        uid: user.uid,
        ism: user.ism,
        email: user.email,
        role: user.role,
      }
    });
  } catch (error) {
    console.error('Login xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

// GET /api/auth/me — Joriy foydalanuvchi ma'lumotlari
router.get('/me', verifyToken, (req, res) => {
  const { password, ...userData } = req.user;
  res.json({ user: userData });
});

module.exports = router;
