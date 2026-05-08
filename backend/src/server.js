const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const { query } = require('./config/db');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? true  // Railway'da barcha origin'larga ruxsat
    : ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json());

// Production'da frontendni statik fayllar sifatida berish
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../frontend')));
}

// Routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const jadvalRoutes = require('./routes/jadval.routes');
const bahoRoutes = require('./routes/baho.routes');
const reytingRoutes = require('./routes/reyting.routes');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/jadval', jadvalRoutes);
app.use('/api/baho', bahoRoutes);
app.use('/api/reyting', reytingRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Biznes Klub API ishlayapti! 🚀' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Server xatosi:', err.message);
  res.status(500).json({ error: 'Server xatosi', message: err.message });
});

async function createInitialAdmin() {
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL;
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    try {
      const { rows } = await query("SELECT id, email, password FROM users WHERE role = 'admin' LIMIT 1");
      if (rows.length === 0) {
        // Admin yo'q — yangi yaratamiz
        const hashedPassword = await bcrypt.hash(adminPassword, 12);
        await query(
          `INSERT INTO users (ism, email, password, role) VALUES ($1, $2, $3, 'admin')`,
          ['Bosh Admin', adminEmail.toLowerCase().trim(), hashedPassword]
        );
        console.log('✅ Bosh admin .env fayldan muvaffaqiyatli yaratildi!');
      } else {
        // Admin bor — parolni .env bilan sinxronlashtirish
        const admin = rows[0];
        const passwordMatch = await bcrypt.compare(adminPassword, admin.password);
        if (!passwordMatch || admin.email !== adminEmail.toLowerCase().trim()) {
          const hashedPassword = await bcrypt.hash(adminPassword, 12);
          await query(
            `UPDATE users SET email = $1, password = $2 WHERE id = $3`,
            [adminEmail.toLowerCase().trim(), hashedPassword, admin.id]
          );
          console.log('🔄 Admin parol/email .env dan yangilandi!');
        }
      }
    } catch (err) {
      console.error('Bosh adminni yaratishda xatolik:', err.message);
    }
  }
}

// Jadvallarni avtomatik yaratish (server boshlanganda)
async function initDatabase() {
  try {
    await query(`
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
    await query(`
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
    await query(`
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
    await query(`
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
    console.log('✅ Barcha jadvallar tayyor');
  } catch (err) {
    console.error('❌ Jadvallar yaratishda xatolik:', err.message);
  }
}

// Production'da SPA catch-all (API route'lardan keyin)
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/index.html'));
  });
}

app.listen(PORT, async () => {
  console.log(`🚀 Biznes Klub API ${PORT}-portda ishlayapti`);
  console.log(`📡 Health: http://localhost:${PORT}/api/health`);
  await initDatabase();
  await createInitialAdmin();
});
