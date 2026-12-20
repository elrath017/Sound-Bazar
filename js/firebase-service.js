// =========================================================================
// FIREBASE SERVICE LAYER — Non-Blocking Auth, Real-Time Listings & Chats
// =========================================================================

import { auth, db, ensureFirebase, googleProvider, isFirebaseConfigured, sdk } from './firebase-config.js?v=4';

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

async function requireFirebase() {
  const ok = await ensureFirebase();
  if (!ok || !isFirebaseConfigured || !auth || !db || !sdk) {
    const err = new Error(
      'Firebase is not configured in this deployment. Add js/firebase-env.js locally or set Netlify environment variables.'
    );
    err.code = 'app/firebase-not-configured';
    throw err;
  }
}

// ---------- Authentication ----------
export function subscribeAuth(callback) {
  let unsub = null;
  let cancelled = false;

  ensureFirebase().then(ok => {
    if (cancelled) return;
    if (!ok || !auth || !sdk) {
      callback(null);
      return;
    }
    unsub = sdk.onAuthStateChanged(auth, callback);
  });

  return () => {
    cancelled = true;
    if (typeof unsub === 'function') unsub();
  };
}

export async function loginWithEmail(email, password) {
  await requireFirebase();
  const cred = await sdk.signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signupWithEmail({ name, email, password, phone, city, state }) {
  await requireFirebase();
  const cred = await sdk.createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = name.trim().slice(0, 80);
  if (cleanName) {
    await sdk.updateProfile(cred.user, { displayName: cleanName });
  }
  await sdk.setDoc(
    sdk.doc(db, 'users', cred.user.uid),
    {
      name: cleanName,
      email: (email || '').trim().slice(0, 120),
      phone: (phone || '').replace(/\D/g, '').slice(-10),
      city: (city || '').slice(0, 60),
      state: (state || '').slice(0, 60),
      savedIds: [],
      updatedAt: sdk.serverTimestamp()
    },
    { merge: true }
  );
  return cred.user;
}

export async function loginWithGoogle() {
  await requireFirebase();
  const cred = await sdk.signInWithPopup(auth, googleProvider);
  const userRef = sdk.doc(db, 'users', cred.user.uid);
  const snap = await sdk.getDoc(userRef);
  if (!snap.exists()) {
    await sdk.setDoc(userRef, {
      name: (cred.user.displayName || 'DJ Member').slice(0, 80),
      email: (cred.user.email || '').slice(0, 120),
      phone: '',
      savedIds: [],
      updatedAt: sdk.serverTimestamp()
    });
  }
  return cred.user;
}

export async function logoutUser() {
  if (!(await ensureFirebase()) || !auth || !sdk) return;
  await sdk.signOut(auth);
}

// ---------- User Profile & Saved Watchlist ----------
export async function fetchUserProfile(uid) {
  if (!(await ensureFirebase()) || !db || !sdk) return null;
  const snap = await sdk.getDoc(sdk.doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function updateUserProfileDoc(uid, partial) {
  await requireFirebase();
  await sdk.setDoc(
    sdk.doc(db, 'users', uid),
    {
      ...partial,
      updatedAt: sdk.serverTimestamp()
    },
    { merge: true }
  );
}

export async function syncSavedIds(uid, savedIdsArray) {
  if (!(await ensureFirebase()) || !db || !sdk) return;
  const limited = Array.from(new Set(savedIdsArray)).slice(0, 200);
  await sdk.setDoc(
    sdk.doc(db, 'users', uid),
    {
      savedIds: limited,
      updatedAt: sdk.serverTimestamp()
    },
    { merge: true }
  );
}

// ---------- Real-Time Listings ----------
export function subscribeListings(onData, onError) {
  let unsub = null;
  let cancelled = false;

  ensureFirebase().then(ok => {
    if (cancelled || !ok || !db || !sdk) return;
    const q = sdk.query(sdk.collection(db, 'listings'), sdk.orderBy('postedAt', 'desc'));
    unsub = sdk.onSnapshot(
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
  });

  return () => {
    cancelled = true;
    if (typeof unsub === 'function') unsub();
  };
}

export async function createListingDoc(data, ownerUid) {
  await requireFirebase();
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
    createdAt: sdk.serverTimestamp(),
    updatedAt: sdk.serverTimestamp()
  };
  const ref = await sdk.addDoc(sdk.collection(db, 'listings'), payload);
  return { id: ref.id, ...payload, isRemote: true, isUserAd: true };
}

export async function updateListingDoc(listingId, data, ownerUid) {
  await requireFirebase();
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
    updatedAt: sdk.serverTimestamp()
  };
  await sdk.updateDoc(sdk.doc(db, 'listings', listingId), payload);
}

export async function deleteListingDoc(listingId) {
  await requireFirebase();
  await sdk.deleteDoc(sdk.doc(db, 'listings', listingId));
}

// ---------- Real-Time Buyer-Seller Chats ----------
export function makeChatId(listingId, buyerUid) {
  return `${listingId}__${buyerUid}`;
}

export function subscribeUserChats(uid, onData, onError) {
  let unsub = null;
  let cancelled = false;

  ensureFirebase().then(ok => {
    if (cancelled || !ok || !db || !sdk) return;
    const q = sdk.query(
      sdk.collection(db, 'chats'),
      sdk.where('participants', 'array-contains', uid),
      sdk.orderBy('lastMessageAt', 'desc')
    );
    unsub = sdk.onSnapshot(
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
  });

  return () => {
    cancelled = true;
    if (typeof unsub === 'function') unsub();
  };
}

export function subscribeChatMessages(chatId, onData, onError) {
  let unsub = null;
  let cancelled = false;

  ensureFirebase().then(ok => {
    if (cancelled || !ok || !db || !sdk) return;
    const q = sdk.query(
      sdk.collection(db, 'chats', chatId, 'messages'),
      sdk.orderBy('createdAt', 'asc')
    );
    unsub = sdk.onSnapshot(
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
  });

  return () => {
    cancelled = true;
    if (typeof unsub === 'function') unsub();
  };
}

export async function ensureRemoteChatThread(listing, buyerUser) {
  await requireFirebase();
  const chatId = makeChatId(listing.id, buyerUser.uid);
  const chatRef = sdk.doc(db, 'chats', chatId);
  const snap = await sdk.getDoc(chatRef);
  if (!snap.exists()) {
    await sdk.setDoc(chatRef, {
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
      createdAt: sdk.serverTimestamp()
    });
  }
  return chatId;
}

export async function sendRemoteMessage(chatId, { senderUid, senderRole, text, offerAmount = null }) {
  await requireFirebase();
  const cleanText = text.trim().slice(0, 500);
  if (!cleanText) return;
  const now = Date.now();
  await sdk.addDoc(sdk.collection(db, 'chats', chatId, 'messages'), {
    senderUid,
    senderRole,
    text: cleanText,
    offerAmount: offerAmount ? Number(offerAmount) : null,
    createdAt: now
  });
  await sdk.updateDoc(sdk.doc(db, 'chats', chatId), {
    lastMessage: cleanText,
    lastMessageAt: now
  });
}

export async function deleteRemoteChatThread(chatId) {
  await requireFirebase();
  const msgsSnap = await sdk.getDocs(sdk.collection(db, 'chats', chatId, 'messages'));
  await Promise.all(msgsSnap.docs.map(d => sdk.deleteDoc(d.ref)));
  await sdk.deleteDoc(sdk.doc(db, 'chats', chatId));
}
