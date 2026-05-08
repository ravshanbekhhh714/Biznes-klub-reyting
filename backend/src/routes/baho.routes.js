const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { verifyToken, isAdmin } = require('../middleware/auth.middleware');
const { updateReyting } = require('../utils/reyting.util');

// POST /api/baho — Anonim baho yuborish (user)
router.post('/', verifyToken, async (req, res) => {
  try {
    const { jadval_id, content, delivery, vaqt, yangilik, umumiy } = req.body;

    if (!jadval_id) {
      return res.status(400).json({ error: 'Jadval ID kerak' });
    }

    const baholar = { content, delivery, vaqt, yangilik, umumiy };
    for (const [key, val] of Object.entries(baholar)) {
      if (!val || val < 1 || val > 5) {
        return res.status(400).json({ error: `${key} bahosi 1-5 orasida bo'lishi kerak` });
      }
    }

    const { rows: jadvalRows } = await query('SELECT speaker_uid, speaker_ism FROM jadval WHERE id = $1', [jadval_id]);
    if (jadvalRows.length === 0) {
      return res.status(404).json({ error: 'Dars topilmadi' });
    }
    const jadvalData = jadvalRows[0];

    const token = 'anon_' + uuidv4().replace(/-/g, '').substring(0, 16);
    const ortacha = parseFloat(((content + delivery + vaqt + yangilik + umumiy) / 5).toFixed(2));

    await query(
      `INSERT INTO baholar (jadval_id, token, content, delivery, vaqt, yangilik, umumiy, ortacha) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [jadval_id, token, content, delivery, vaqt, yangilik, umumiy, ortacha]
    );

    await updateReyting(jadvalData.speaker_uid, jadvalData.speaker_ism);

    res.status(201).json({
      message: 'Baho muvaffaqiyatli qabul qilindi',
      ortacha
    });
  } catch (error) {
    console.error('Baho yuborish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

// O'rtacha hisoblash helper
function avg(arr) {
  if (arr.length === 0) return 0;
  return parseFloat((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2));
}

// GET /api/baho/:jadval_id — Dars bo'yicha baholar (admin)
router.get('/:jadval_id', verifyToken, isAdmin, async (req, res) => {
  try {
    const { jadval_id } = req.params;

    const { rows: baholar } = await query('SELECT * FROM baholar WHERE jadval_id = $1 ORDER BY created_at DESC', [jadval_id]);

    if (baholar.length > 0) {
      const stats = {
        jami: baholar.length,
        content_avg: avg(baholar.map(b => b.content)),
        delivery_avg: avg(baholar.map(b => b.delivery)),
        vaqt_avg: avg(baholar.map(b => b.vaqt)),
        yangilik_avg: avg(baholar.map(b => b.yangilik)),
        umumiy_avg: avg(baholar.map(b => b.umumiy)),
        ortacha_avg: avg(baholar.map(b => parseFloat(b.ortacha))),
      };

      return res.json({ baholar, stats });
    }

    res.json({ baholar: [], stats: null });
  } catch (error) {
    console.error('Baholar olish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

module.exports = router;
