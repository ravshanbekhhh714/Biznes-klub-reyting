const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

// JWT token tekshirish
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token topilmadi' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Foydalanuvchi ma'lumotlarini olish
    const { rows } = await query('SELECT * FROM users WHERE uid = $1', [decoded.uid]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Foydalanuvchi topilmadi' });
    }

    req.user = rows[0];
    next();
  } catch (error) {
    console.error('Auth xatosi:', error.message);
    return res.status(401).json({ error: 'Noto\'g\'ri token' });
  }
};

// Admin rolini tekshirish
const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Faqat admin uchun' });
  }
  next();
};

// User yoki Admin
const isUser = (req, res, next) => {
  if (!['admin', 'user'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Ruxsat yo\'q' });
  }
  next();
};

module.exports = { verifyToken, isAdmin, isUser };
