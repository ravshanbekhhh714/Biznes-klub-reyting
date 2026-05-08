const express = require('express');
const router = express.Router();
const { query } = require('../config/db');

// GET /api/reyting — Umumiy reyting (hammaga ochiq)
router.get('/', async (req, res) => {
  try {
    const { rows } = await query(`
      SELECT 
        speaker_uid as uid, 
        ism, 
        jami_darslar, 
        ortacha_ball::float, 
        jami_baholar, 
        eng_yuqori::float 
      FROM reyting 
      ORDER BY ortacha_ball DESC
    `);

    const reyting = rows.map((doc, index) => ({
      rank: index + 1,
      ...doc
    }));

    res.json({ reyting });
  } catch (error) {
    console.error('Reyting olish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

// GET /api/reyting/:uid — Bitta speaker reytingi
router.get('/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    const { rows } = await query(`
      SELECT 
        speaker_uid as uid, 
        ism, 
        jami_darslar, 
        ortacha_ball::float, 
        jami_baholar, 
        eng_yuqori::float 
      FROM reyting 
      WHERE speaker_uid = $1
    `, [uid]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Speaker reytingi topilmadi' });
    }

    res.json({ reyting: rows[0] });
  } catch (error) {
    console.error('Reyting olish xatosi:', error);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

module.exports = router;
