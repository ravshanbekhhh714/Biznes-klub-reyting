# Biznes-klub-reyting

Biznes Klub - Speaker Rating System. O'qituvchilar va spikerlar uchun reyting tizimi.

## Tech Stack
- **Backend:** Node.js, Express, PostgreSQL
- **Frontend:** Vanilla HTML/CSS/JS

## Local Development

```bash
# Backend
cd backend
npm install
npm run db:init
npm run dev

# Frontend (boshqa terminalda)
cd frontend
npx serve -l 3000 .
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | JWT token uchun maxfiy kalit |
| `NODE_ENV` | `development` yoki `production` |
| `PORT` | Server porti (default: 5000) |
| `INITIAL_ADMIN_EMAIL` | Birinchi admin email |
| `INITIAL_ADMIN_PASSWORD` | Birinchi admin paroli |

## Railway Deployment

1. PostgreSQL plugin qo'shing
2. Environment variables sozlang
3. `NODE_ENV=production` qo'ying
