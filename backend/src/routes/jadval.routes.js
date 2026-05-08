const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { verifyToken, isAdmin } = require('../middleware/auth.middleware');
const { updateReyting } = require('../utils/reyting.util');

// GET /api/jadval — Barcha jadval (hammaga)
router.get('/', verifyToken, async (req, res) => {
  try {
    const { rows } = await query("SELECT id::text, speaker_uid, speaker_ism, to_char(sana, 'YYYY-MM-DD') as sana, mavzu, holat, created_at as \"createdAt\" FROM jadval ORDER BY sana DESC");
    res.json({ jadval: rows });
  } catch (error) {
    console.error('Jadval olish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

// GET /api/jadval/joriy — Joriy (eng yaqin) dars
router.get('/joriy', verifyToken, async (req, res) => {
  try {
    // 1. Bugungi dars
    let { rows } = await query(`
      SELECT id::text, speaker_uid, speaker_ism, to_char(sana, 'YYYY-MM-DD') as sana, mavzu, holat 
      FROM jadval 
      WHERE sana = CURRENT_DATE
      LIMIT 1
    `);

    // 2. Eng yaqin kelajakdagi REJALASHTIRILGAN dars
    if (rows.length === 0) {
      const { rows: futureRows } = await query(`
        SELECT id::text, speaker_uid, speaker_ism, to_char(sana, 'YYYY-MM-DD') as sana, mavzu, holat 
        FROM jadval 
        WHERE sana > CURRENT_DATE AND holat = 'rejalashtirilgan'
        ORDER BY sana ASC LIMIT 1
      `);
      rows = futureRows;
    }

    // 3. Agar kelajakda dars bo'lmasa, eng oxirgi TUGALLANGAN darsni (masalan, hozirgina tugaganini) ko'rsatish
    if (rows.length === 0) {
      const { rows: pastRows } = await query(`
        SELECT id::text, speaker_uid, speaker_ism, to_char(sana, 'YYYY-MM-DD') as sana, mavzu, holat 
        FROM jadval 
        WHERE holat = 'tugallangan'
        ORDER BY sana DESC LIMIT 1
      `);
      rows = pastRows;
    }

    // 4. Umuman hech nima topilmasa, eng oxirgi qo'shilganini olamiz
    if (rows.length === 0) {
      const { rows: lastRows } = await query(`
        SELECT id::text, speaker_uid, speaker_ism, to_char(sana, 'YYYY-MM-DD') as sana, mavzu, holat 
        FROM jadval 
        ORDER BY created_at DESC LIMIT 1
      `);
      rows = lastRows;
    }

    if (rows.length === 0) {
      return res.json({ joriy: null });
    }

    res.json({ joriy: rows[0] });
  } catch (error) {
    console.error('Joriy dars olish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

// POST /api/jadval — Yangi dars qo'shish (admin)
router.post('/', verifyToken, isAdmin, async (req, res) => {
  try {
    const { speaker_uid, speaker_ism, sana, mavzu } = req.body;

    if (!speaker_uid || !speaker_ism || !sana || !mavzu) {
      return res.status(400).json({ error: 'Barcha maydonlar to\'ldirilishi shart' });
    }

    const { rows } = await query(
      `INSERT INTO jadval (speaker_uid, speaker_ism, sana, mavzu, holat) 
       VALUES ($1, $2, $3, $4, 'rejalashtirilgan') RETURNING id::text, speaker_uid, speaker_ism, to_char(sana, 'YYYY-MM-DD') as sana, mavzu, holat`,
      [speaker_uid, speaker_ism, sana, mavzu]
    );

    res.status(201).json({
      message: 'Dars muvaffaqiyatli qo\'shildi',
      jadval: rows[0]
    });
  } catch (error) {
    console.error('Jadval qo\'shish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

// PUT /api/jadval/:id — Dars holati yangilash (admin)
router.put('/:id', verifyToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { holat } = req.body;

    const { rows } = await query(
      "UPDATE jadval SET holat = $1 WHERE id = $2 RETURNING id::text, speaker_uid, speaker_ism, to_char(sana, 'YYYY-MM-DD') as sana, mavzu, holat",
      [holat, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Dars topilmadi' });
    }

    res.json({ message: 'Dars yangilandi', jadval: rows[0] });
  } catch (error) {
    console.error('Jadval yangilash xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

// DELETE /api/jadval/:id — Dars o'chirish (admin)
router.delete('/:id', verifyToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Darsni o'chirishdan oldin kimning darsi ekanligini olamiz
    const { rows: jadvalRows } = await query('SELECT speaker_uid, speaker_ism FROM jadval WHERE id = $1', [id]);
    
    if (jadvalRows.length === 0) {
      return res.status(404).json({ error: 'Dars topilmadi' });
    }

    const { speaker_uid, speaker_ism } = jadvalRows[0];

    // Darsni o'chiramiz (baholar ON DELETE CASCADE orqali o'chib ketadi)
    await query('DELETE FROM jadval WHERE id = $1', [id]);

    // O'chganidan keyin shu spikerning reytingini qayta hisoblaymiz
    await updateReyting(speaker_uid, speaker_ism);

    res.json({ message: 'Dars o\'chirildi va reyting yangilandi' });
  } catch (error) {
    console.error('Jadval o\'chirish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

module.exports = router;
