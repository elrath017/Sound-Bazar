// =========================================================================
// FIREBASE SERVICE LAYER — Auth, Real-Time Listings, Saved & Live Chats
// =========================================================================

import {
  isFirebaseConfigured,
  auth,
  db,
  googleProvider,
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
} from './firebase-config.js';

export const ALLOWED_AUTH_ERRORS = {
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/invalid-credential': 'Incorrect email or password. Please try again.',
  'auth/user-not-found': 'No account found with this email.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/email-already-in-use': 'An account with this email already exists. Try logging in.',
  'auth/weak-password': 'Password must be at least 6 characters long.',
  'auth/popup-closed-by-user': 'Google sign-in popup was closed.',
  'auth/popup-blocked': 'Browser blocked the sign-in popup. Please allow popups and try again.',
  'auth/unauthorized-domain':
    'This domain is not yet authorized in Firebase Auth settings (add it in Firebase Console → Authentication → Settings → Authorized domains).',
  'auth/network-request-failed': 'Network error. Please check your internet connection.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.'
};

export function getFriendlyAuthError(err) {
  const code = err?.code || '';
  return ALLOWED_AUTH_ERRORS[code] || err?.message || 'Authentication failed. Please try again.';
}

// ---------- Authentication ----------
function assertFirebaseReady() {
  if (!isFirebaseConfigured || !auth || !db) {
    const err = new Error(
      'Firebase is not configured in this deployment. Add js/firebase-env.js locally or deploy on Firebase Hosting.'
    );
    err.code = 'app/firebase-not-configured';
    throw err;
  }
}

export function subscribeAuth(callback) {
  if (!isFirebaseConfigured || !auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function loginWithEmail(email, password) {
  assertFirebaseReady();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signupWithEmail({ name, email, password, phone, city, state }) {
  assertFirebaseReady();
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = name.trim().slice(0, 80);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  await setDoc(
    doc(db, 'users', cred.user.uid),
    {
      name: cleanName,
      email: (email || '').trim().slice(0, 120),
      phone: (phone || '').replace(/\D/g, '').slice(-10),
      city: (city || '').slice(0, 60),
      state: (state || '').slice(0, 60),
      savedIds: [],
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
  return cred.user;
}

export async function loginWithGoogle() {
  assertFirebaseReady();
  const cred = await signInWithPopup(auth, googleProvider);
  const userRef = doc(db, 'users', cred.user.uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    await setDoc(userRef, {
      name: (cred.user.displayName || 'DJ Member').slice(0, 80),
      email: (cred.user.email || '').slice(0, 120),
      phone: '',
      savedIds: [],
      updatedAt: serverTimestamp()
    });
  }
  return cred.user;
}

export async function logoutUser() {
  if (!isFirebaseConfigured || !auth) return;
  await signOut(auth);
}

// ---------- User Profile & Saved Watchlist ----------
export async function fetchUserProfile(uid) {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function updateUserProfileDoc(uid, partial) {
  assertFirebaseReady();
  await setDoc(
    doc(db, 'users', uid),
    {
      ...partial,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

export async function syncSavedIds(uid, savedIdsArray) {
  if (!isFirebaseConfigured || !db) return;
  const limited = Array.from(new Set(savedIdsArray)).slice(0, 200);
  await setDoc(
    doc(db, 'users', uid),
    {
      savedIds: limited,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

// ---------- Real-Time Listings ----------
export function subscribeListings(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }
  const q = query(collection(db, 'listings'), orderBy('postedAt', 'desc'));
  return onSnapshot(
    q,
    snapshot => {
      const items = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data(),
        isRemote: true
      }));
      onData(items);
    },
    err => {
      if (typeof onError === 'function') onError(err);
    }
  );
}

export async function createListingDoc(data, ownerUid) {
  const payload = {
    ownerId: ownerUid,
    title: data.title.slice(0, 120),
    category: data.category,
    brand: data.brand.slice(0, 60),
    power: (data.power || data.category).slice(0, 60),
    condition: data.condition,
    price: Number(data.price),
    negotiable: Boolean(data.negotiable),
    state: data.state.slice(0, 60),
    city: data.city.slice(0, 60),
    area: data.area.slice(0, 80),
    sellerName: data.sellerName.slice(0, 80),
    phone: String(data.phone || '').replace(/\D/g, '').slice(-10),
    description: data.description.slice(0, 1000),
    image: data.image,
    postedAt: Date.now(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  const ref = await addDoc(collection(db, 'listings'), payload);
  return { id: ref.id, ...payload, isRemote: true, isUserAd: true };
}

export async function updateListingDoc(listingId, data, ownerUid) {
  const payload = {
    ownerId: ownerUid,
    title: data.title.slice(0, 120),
    category: data.category,
    brand: data.brand.slice(0, 60),
    power: (data.power || data.category).slice(0, 60),
    condition: data.condition,
    price: Number(data.price),
    negotiable: Boolean(data.negotiable),
    state: data.state.slice(0, 60),
    city: data.city.slice(0, 60),
    area: data.area.slice(0, 80),
    sellerName: data.sellerName.slice(0, 80),
    phone: String(data.phone || '').replace(/\D/g, '').slice(-10),
    description: data.description.slice(0, 1000),
    image: data.image,
    postedAt: data.postedAt || Date.now(),
    updatedAt: serverTimestamp()
  };
  await updateDoc(doc(db, 'listings', listingId), payload);
}

export async function deleteListingDoc(listingId) {
  await deleteDoc(doc(db, 'listings', listingId));
}

// ---------- Real-Time Buyer-Seller Chats ----------
export function makeChatId(listingId, buyerUid) {
  return `${listingId}__${buyerUid}`;
}

export function subscribeUserChats(uid, onData, onError) {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', uid),
    orderBy('lastMessageAt', 'desc')
  );
  return onSnapshot(
    q,
    snapshot => {
      const threads = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data(),
        isRemote: true
      }));
      onData(threads);
    },
    err => {
      if (typeof onError === 'function') onError(err);
    }
  );
}

export function subscribeChatMessages(chatId, onData, onError) {
  const q = query(collection(db, 'chats', chatId, 'messages'), orderBy('createdAt', 'asc'));
  return onSnapshot(
    q,
    snapshot => {
      const messages = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));
      onData(messages);
    },
    err => {
      if (typeof onError === 'function') onError(err);
    }
  );
}

export async function ensureRemoteChatThread(listing, buyerUser) {
  const chatId = makeChatId(listing.id, buyerUser.uid);
  const chatRef = doc(db, 'chats', chatId);
  const snap = await getDoc(chatRef);
  if (!snap.exists()) {
    await setDoc(chatRef, {
      listingId: listing.id.slice(0, 120),
      listingTitle: listing.title.slice(0, 120),
      listingPrice: Number(listing.price) || 0,
      listingImage: (listing.image || '').slice(0, 450000),
      listingCity: (listing.city || '').slice(0, 60),
      sellerPhone: String(listing.phone || '').replace(/\D/g, '').slice(-10),
      sellerName: (listing.sellerName || 'Seller').slice(0, 80),
      buyerUid: buyerUser.uid,
      buyerName: (buyerUser.name || 'Buyer').slice(0, 80),
      sellerUid: listing.ownerId,
      participants: [buyerUser.uid, listing.ownerId],
      lastMessage: 'Started a conversation',
      lastMessageAt: Date.now(),
      createdAt: serverTimestamp()
    });
  }
  return chatId;
}

export async function sendRemoteMessage(chatId, { senderUid, senderRole, text, offerAmount = null }) {
  const cleanText = text.trim().slice(0, 500);
  if (!cleanText) return;
  const now = Date.now();
  await addDoc(collection(db, 'chats', chatId, 'messages'), {
    senderUid,
    senderRole,
    text: cleanText,
    offerAmount: offerAmount ? Number(offerAmount) : null,
    createdAt: now
  });
  await updateDoc(doc(db, 'chats', chatId), {
    lastMessage: cleanText,
    lastMessageAt: now
  });
}

export async function deleteRemoteChatThread(chatId) {
  const msgsSnap = await getDocs(collection(db, 'chats', chatId, 'messages'));
  await Promise.all(msgsSnap.docs.map(d => deleteDoc(d.ref)));
  await deleteDoc(doc(db, 'chats', chatId));
}
