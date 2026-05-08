const { query } = require('../config/db');

function avg(arr) {
  if (arr.length === 0) return 0;
  return parseFloat((arr.reduce((sum, v) => sum + v, 0) / arr.length).toFixed(2));
}

async function updateReyting(speaker_uid, speaker_ism) {
  try {
    const { rows: jadvalRows } = await query('SELECT id FROM jadval WHERE speaker_uid = $1', [speaker_uid]);
    
    if (jadvalRows.length === 0) {
      // Darslar umuman qolmagan bo'lsa, reyting jadvalidan butunlay o'chiramiz
      await query('DELETE FROM reyting WHERE speaker_uid = $1', [speaker_uid]);
      return;
    }
    
    const jadvalIds = jadvalRows.map(row => row.id);

    const { rows: allBaholar } = await query('SELECT ortacha FROM baholar WHERE jadval_id = ANY($1::int[])', [jadvalIds]);

    if (allBaholar.length === 0) {
      // Baholar qolmagan bo'lsa (lekin darslari bor bo'lsa), reytingni 0 qilib qo'yamiz
      await query(
        `INSERT INTO reyting (speaker_uid, ism, jami_darslar, ortacha_ball, jami_baholar, eng_yuqori) 
         VALUES ($1, $2, $3, 0, 0, 0) 
         ON CONFLICT (speaker_uid) 
         DO UPDATE SET ism = $2, jami_darslar = $3, ortacha_ball = 0, jami_baholar = 0, eng_yuqori = 0, updated_at = NOW()`,
        [speaker_uid, speaker_ism, jadvalIds.length]
      );
      return;
    }

    const ortachaArr = allBaholar.map(b => parseFloat(b.ortacha));
    const ortacha_ball = avg(ortachaArr);
    const eng_yuqori = Math.max(...ortachaArr);

    await query(
      `INSERT INTO reyting (speaker_uid, ism, jami_darslar, ortacha_ball, jami_baholar, eng_yuqori) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       ON CONFLICT (speaker_uid) 
       DO UPDATE SET ism = $2, jami_darslar = $3, ortacha_ball = $4, jami_baholar = $5, eng_yuqori = $6, updated_at = NOW()`,
      [speaker_uid, speaker_ism, jadvalIds.length, ortacha_ball, allBaholar.length, eng_yuqori]
    );
  } catch (error) {
    console.error('Reyting yangilash xatosi:', error);
  }
}

module.exports = { updateReyting };
