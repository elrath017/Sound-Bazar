// =========================================================================
// FIREBASE CONFIGURATION & INITIALIZATION (Key-Free, Zero-Build ESM)
// Loads credentials in order:
//   1. `window.__FIREBASE_CONFIG__` (runtime injection)
//   2. `./firebase-env.js` (local gitignored file — copy from .example.js)
//   3. `/__/firebase/init.json` (Firebase Hosting auto-config)
// =========================================================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';

async function resolveFirebaseConfig() {
  if (typeof window !== 'undefined' && window.__FIREBASE_CONFIG__?.apiKey) {
    return window.__FIREBASE_CONFIG__;
  }

  try {
    const mod = await import('./firebase-env.js');
    if (mod?.firebaseConfig?.apiKey && !mod.firebaseConfig.apiKey.startsWith('YOUR_')) {
      return mod.firebaseConfig;
    }
  } catch {
    // Local firebase-env.js is optional (gitignored)
  }

  try {
    const res = await fetch('/__/firebase/init.json');
    if (res.ok) {
      const json = await res.json();
      if (json?.apiKey) return json;
    }
  } catch {
    // Not running on Firebase Hosting
  }

  return null;
}

export const firebaseConfig = await resolveFirebaseConfig();
export const isFirebaseConfigured = Boolean(firebaseConfig);

export const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const auth = isFirebaseConfigured ? getAuth(app) : null;
export const db = isFirebaseConfigured ? getFirestore(app) : null;
export const googleProvider = isFirebaseConfigured ? new GoogleAuthProvider() : null;
if (googleProvider) {
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  signOut,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp
};
