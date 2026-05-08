/**
 * Database Initialization Script
 * Bazani va jadvallarni yaratadi
 * Ishlatish: node src/config/init-db.js
 */

const { Client } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

// Avval bazani yaratamiz (postgres default bazaga ulanamiz)
async function createDatabase() {
  const connStr = process.env.DATABASE_URL;
  const dbName = connStr.split('/').pop().split('?')[0]; // biznes_klub
  const baseUrl = connStr.substring(0, connStr.lastIndexOf('/')) + '/postgres';

  const client = new Client({ connectionString: baseUrl });
  
  try {
    await client.connect();
    
    // Baza mavjudligini tekshirish
    const res = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]
    );
    
    if (res.rows.length === 0) {
      await client.query(`CREATE DATABASE ${dbName}`);
      console.log(`✅ "${dbName}" bazasi yaratildi`);
    } else {
      console.log(`ℹ️ "${dbName}" bazasi allaqachon mavjud`);
    }
  } finally {
    await client.end();
  }
}

// Jadvallarni yaratamiz
async function createTables() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  
  try {
    await client.connect();

    // Users jadvali
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        uid VARCHAR(50) UNIQUE NOT NULL DEFAULT gen_random_uuid()::varchar(50),
        ism VARCHAR(100) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ users jadvali tayyor');

    // Jadval (darslar) jadvali
    await client.query(`
      CREATE TABLE IF NOT EXISTS jadval (
        id SERIAL PRIMARY KEY,
        speaker_uid VARCHAR(50) NOT NULL,
        speaker_ism VARCHAR(100) NOT NULL,
        sana DATE NOT NULL,
        mavzu VARCHAR(255) NOT NULL,
        holat VARCHAR(30) NOT NULL DEFAULT 'rejalashtirilgan' CHECK (holat IN ('rejalashtirilgan', 'tugallangan')),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ jadval jadvali tayyor');

    // Baholar jadvali
    await client.query(`
      CREATE TABLE IF NOT EXISTS baholar (
        id SERIAL PRIMARY KEY,
        jadval_id INTEGER NOT NULL REFERENCES jadval(id) ON DELETE CASCADE,
        token VARCHAR(50) NOT NULL,
        content INTEGER NOT NULL CHECK (content BETWEEN 1 AND 5),
        delivery INTEGER NOT NULL CHECK (delivery BETWEEN 1 AND 5),
        vaqt INTEGER NOT NULL CHECK (vaqt BETWEEN 1 AND 5),
        yangilik INTEGER NOT NULL CHECK (yangilik BETWEEN 1 AND 5),
        umumiy INTEGER NOT NULL CHECK (umumiy BETWEEN 1 AND 5),
        ortacha DECIMAL(3,2) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ baholar jadvali tayyor');

    // Reyting jadvali
    await client.query(`
      CREATE TABLE IF NOT EXISTS reyting (
        id SERIAL PRIMARY KEY,
        speaker_uid VARCHAR(50) UNIQUE NOT NULL,
        ism VARCHAR(100) NOT NULL,
        jami_darslar INTEGER DEFAULT 0,
        ortacha_ball DECIMAL(3,2) DEFAULT 0,
        jami_baholar INTEGER DEFAULT 0,
        eng_yuqori DECIMAL(3,2) DEFAULT 0,
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ reyting jadvali tayyor');

    console.log('\n🎉 Barcha jadvallar muvaffaqiyatli yaratildi!');
    
  } finally {
    await client.end();
  }
}

async function main() {
  try {
    console.log('🔧 Bazani yaratish...\n');
    await createDatabase();
    console.log('');
    console.log('📋 Jadvallarni yaratish...\n');
    await createTables();
  } catch (err) {
    console.error('❌ Xatolik:', err.message);
    process.exit(1);
  }
}

main();
