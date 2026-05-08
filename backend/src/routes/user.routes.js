const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { verifyToken, isAdmin } = require('../middleware/auth.middleware');

// GET /api/users — Barcha foydalanuvchilarni olish (admin)
router.get('/', verifyToken, isAdmin, async (req, res) => {
  try {
    const { rows } = await query('SELECT uid, ism, email, role, created_at as "createdAt" FROM users ORDER BY created_at DESC');
    res.json({ users: rows });
  } catch (error) {
    console.error('Users olish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

// POST /api/users — Yangi a'zo qo'shish (admin)
router.post('/', verifyToken, isAdmin, async (req, res) => {
  try {
    const { ism, email, password, role = 'user' } = req.body;

    if (!ism || !email || !password) {
      return res.status(400).json({ error: 'Ism, email va parol kerak' });
    }

    const { rows: existing } = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);

    if (existing.length > 0) {
      return res.status(400).json({ error: 'Bu email allaqachon ro\'yxatdan o\'tgan' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const { rows } = await query(
      `INSERT INTO users (ism, email, password, role) 
       VALUES ($1, $2, $3, $4) RETURNING uid, ism, email, role, created_at as "createdAt"`,
      [ism, email.toLowerCase().trim(), hashedPassword, role]
    );

    res.status(201).json({
      message: 'A\'zo muvaffaqiyatli qo\'shildi',
      user: rows[0]
    });
  } catch (error) {
    console.error('User qo\'shish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

// DELETE /api/users/:uid — A'zoni o'chirish (admin)
router.delete('/:uid', verifyToken, isAdmin, async (req, res) => {
  try {
    const { uid } = req.params;

    if (uid === req.user.uid) {
      return res.status(400).json({ error: 'O\'zingizni o\'chira olmaysiz' });
    }

    const { rowCount } = await query('DELETE FROM users WHERE uid = $1', [uid]);
    
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    }

    res.json({ message: 'A\'zo muvaffaqiyatli o\'chirildi' });
  } catch (error) {
    console.error('User o\'chirish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

// GET /api/users/speakers — Speakerlar ro'yxati
router.get('/speakers', verifyToken, async (req, res) => {
  try {
    const { rows } = await query("SELECT uid, ism FROM users WHERE role = 'user'");
    res.json({ speakers: rows });
  } catch (error) {
    console.error('Speakers olish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

module.exports = router;
