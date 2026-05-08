# 🏆 Biznes Klub — Tizim Arxitekturasi v2.0

> **Stack:** Vanilla HTML/CSS/JS + Firebase (bepul Spark tier)  
> **Rollar:** Admin · User · Anonim baholovchi

---

## 👥 Rol Tizimi

| Rol | Kim | Nima qila oladi |
|---|---|---|
| **Admin** | Klub rahbari | Foydalanuvchi qo'shish, speaker tayinlash, hamma statistikani ko'rish |
| **User** | Klub a'zolari | Joriy speakerni anonim baholash, umumiy reytingni ko'rish |
| **Mehmon** | Tashqi kishi | Faqat umumiy reytingni ko'rish |

---

## 📁 Fayl Tuzilmasi

```
biznes-klub/
├── index.html            # Login sahifasi
├── admin.html            # Admin panel
├── user.html             # User panel
├── css/
│   └── style.css
├── js/
│   ├── firebase.js       # Config + init
│   ├── auth.js           # Login / logout / rol tekshirish
│   ├── admin.js          # Speaker tayinlash, a'zo boshqarish
│   └── user.js           # Anonim baholash, reyting ko'rish
└── README.md
```

---

## 🗄️ Firestore Tuzilmasi

### `users/{uid}`
```
ism:        "Alisher Karimov"
email:      "alisher@gmail.com"
role:       "admin" | "user"
createdAt:  timestamp
```

### `jadval/{docId}` — Haftalik dars jadvali
```
speaker_uid:   "abc123"
speaker_ism:   "Murod Toshmatov"
sana:          "2025-01-12"
mavzu:         "Marketing asoslari"
holat:         "rejalashtirilgan" | "tugallangan"
createdAt:     timestamp
```

### `baholar/{docId}` — Anonim baholar
```
jadval_id:    "xyz789"          // qaysi darsga
token:        "anon_a3f9..."    // foydalanuvchi identifikatori (ism yo'q)
content:      3                 // Kontent sifati 1-5
delivery:     4                 // Taqdimot uslubi 1-5
vaqt:         5                 // Vaqtni boshqarish 1-5
yangilik:     4                 // Yangililik darajasi 1-5
umumiy:       4                 // Umumiy taassurot 1-5
ortacha:      4.0               // avtomatik
createdAt:    timestamp
```

### `reyting/{speaker_uid}` — Agregirlangan reyting
```
ism:            "Murod Toshmatov"
jami_darslar:   5
ortacha_ball:   4.2
jami_baholar:   23
eng_yuqori:     4.8
```

---

## 🔒 Firestore Xavfsizlik Qoidalari

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Foydalanuvchilar — faqat admin boshqaradi
    match /users/{uid} {
      allow read: if request.auth != null;
      allow write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    // Jadval — admin yozadi, userlar o'qiydi
    match /jadval/{docId} {
      allow read: if true;
      allow write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    // Baholar — login bo'lgan user yozadi (anonim token bilan)
    // Kim yozganini boshqalar ko'rmaydi
    match /baholar/{docId} {
      allow read: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
      allow create: if request.auth != null
                    && request.resource.data.token != null
                    && !('uid' in request.resource.data);  // uid saqlanmaydi!
    }

    // Reyting — hammaga ochiq
    match /reyting/{uid} {
      allow read: if true;
      allow write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
  }
}
```

---

## 🖥️ Sahifalar

### `index.html` — Login
- Email + parol kirish
- Kirgandan so'ng rol tekshiriladi → admin.html yoki user.html ga yo'naltirish

### `admin.html` — Admin Panel (4 bo'lim)

**1. A'zolar boshqaruvi**
- Yangi a'zo qo'shish (ism, email, parol)
- A'zolar ro'yxati + o'chirish

**2. Jadval boshqaruvi**
- Sana tanlash + speaker dropdown + mavzu
- "Speaker tayinla" tugmasi
- Kelgusi darslar jadvali

**3. Baholar statistikasi** *(admin ko'radi, userlar ko'rmaydi)*
- Har bir dars uchun anonim baholar o'rtachasi
- 5 ta mezon bo'yicha breakdown grafigi
- Kim necha marta baholagan (token, ism emas)

**4. Umumiy reyting**
- To'liq speaker reytingi
- Export (CSV)

### `user.html` — User Panel (3 tab)

**Tab 1: 🎯 Joriy Dars**
- Hafta speaker kim? (karta ko'rinishida)
- "Baholash" tugmasi → modal ochiladi
- 5 ta mezon bo'yicha yulduz baholash (anonim)
- Baholagan bo'lsa: "Baholadingiz ✅" xabari

**Tab 2: 🏅 Reyting**
- Barcha speakerlar reytingi
- O'rtacha ball + foiz + dars soni
- Faqat agregirlangan ma'lumot (individual baholar ko'rinmaydi)

**Tab 3: 📅 Jadval**
- Kelgusi darslar jadvali (sana + speaker + mavzu)

---

## 🔑 Anonimlik Mexanizmi

```
User login qiladi (Firebase Auth orqali)
        ↓
Baho yuborishda uid o'rniga
localStorage dan noyob token olinadi:
  token = "anon_" + randomHex(16)
        ↓
Firestore ga faqat token + baholar saqlanadi
UID hech qachon saqlanmaydi
        ↓
Admin faqat "X ta kishi baholadi" ko'radi
Kim baholadi — ko'rinmaydi
```

**Ikki marta baholashdan himoya:**
```javascript
// LocalStorage da tekshiriladi
const key = `voted_${jadvalId}`
if (localStorage.getItem(key)) {
  // "Allaqachon baholadingiz" ko'rsatiladi
}
```

---

## 🔄 Ma'lumot Oqimi

```
ADMIN:
  Jadval yaratadi → Firestore jadval/
                           ↓
USER:
  Joriy speakerni ko'radi ← onSnapshot()
  Anonim baholaydi → Firestore baholar/
                           ↓
CLOUD FUNCTION (yoki admin trigger):
  Baholarni agregirlaydi → Firestore reyting/
                           ↓
HAMMAGA:
  Reyting real-time yangilanadi
```

---

## 🚀 Firebase Bepul Limitlar

| Xizmat | Limit/kun | Klub uchun taxmin | Yetarlimi? |
|---|---|---|---|
| Firestore o'qish | 50,000 | ~500/kun | ✅ 100x ortiq |
| Firestore yozish | 20,000 | ~50/kun | ✅ 400x ortiq |
| Auth foydalanuvchi | Cheksiz | 20-30 kishi | ✅ |
| Hosting | 10 GB/oy | ~50 MB | ✅ |
| Saqlash hajmi | 1 GB | ~10 MB | ✅ |

---

## 🛠️ Ishga Tushirish

```bash
# 1. Firebase CLI
npm install -g firebase-tools
firebase login

# 2. Loyihani ulash
firebase init        # Firestore + Hosting tanlang

# 3. Qoidalarni yuklash
firebase deploy --only firestore:rules

# 4. Saytni deploy qilish
firebase deploy --only hosting
```

**Birinchi admin yaratish:**
```javascript
// Firebase Console → Firestore → users kolleksiyasiga qo'lda qo'shing:
{
  uid: "Firebase Auth dan olingan UID",
  ism: "Klub Rahbari",
  role: "admin"
}
```

---

## 📌 Keyingi Bosqichlar

- [ ] Telegram bot: baholash eslatmasi har hafta
- [ ] Email xabarnomasi: "Bu hafta speaker — Alisher!"
- [ ] PWA: telefonga o'rnatish imkoniyati
- [ ] Grafik: oylik dinamika chart.js bilan
