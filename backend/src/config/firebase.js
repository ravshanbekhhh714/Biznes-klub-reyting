const admin = require('firebase-admin');
const dotenv = require('dotenv');

dotenv.config();

// Firebase Admin SDK initialization
// Agar serviceAccountKey.json mavjud bo'lsa, uni ishlatamiz
// Aks holda environment variables dan olamiz

let serviceAccount;

try {
  serviceAccount = require('../../serviceAccountKey.json');
} catch (e) {
  // serviceAccountKey.json topilmadi, env variables ishlatamiz
  serviceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  };
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();
const auth = admin.auth();

module.exports = { admin, db, auth };
