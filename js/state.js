// =========================================================================
// STATE MANAGEMENT (Firebase Real-Time + Local Guest Fallback)
// =========================================================================

import { SEED_LISTINGS, STORAGE_KEY } from './data.js?v=4';
import { showToast } from './utils.js?v=4';

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

const persisted = loadPersisted();

export const state = {
  buyerLocation: persisted?.buyerLocation || { city: 'Ranchi', state: 'Jharkhand' },
  currentUser: null, // Hydrated by Firebase Auth onAuthStateChanged
  authReady: false,
  remoteListings: [], // Live documents from Firestore `listings` collection
  listings: [...SEED_LISTINGS], // Merged: remoteListings + SEED_LISTINGS
  savedIds: new Set(Array.isArray(persisted?.savedIds) ? persisted.savedIds : []),
  chats: persisted?.chats && typeof persisted.chats === 'object' ? persisted.chats : {}, // Local demo chats for seed listings
  remoteChats: [], // Live threads from Firestore `chats` collection
  activeRemoteMessages: [], // Live messages for active remote chat
  activeView: 'browse', // 'browse' | 'saved' | 'myads'
  search: '',
  category: 'All Gear',
  locationScope: 'nearby', // 'nearby' | 'city' | 'state' | 'custom'
  customState: 'Jharkhand',
  customCity: 'All Cities',
  condition: 'all',
  maxPrice: 'all',
  sortBy: 'nearest',
  activeDetailId: null,
  activeChatId: null,
  activeChatIsRemote: false,
  editingListingId: null,
  pendingDeleteId: null,
  uploadedPhotoDataUrl: null,
  lastSearchFuzzyUsed: false,
  lastSearchMatchedTerms: ''
};

export function rebuildMergedListings() {
  const uid = state.currentUser?.uid || null;
  const remoteMapped = state.remoteListings.map(item => ({
    ...item,
    isRemote: true,
    isUserAd: Boolean(uid && item.ownerId === uid)
  }));
  const seedMapped = SEED_LISTINGS.map(item => ({
    ...item,
    isRemote: false,
    isUserAd: false
  }));
  state.listings = [...remoteMapped, ...seedMapped];
}

export function getTotalChatCount() {
  const localIds = Object.keys(state.chats).filter(id =>
    state.listings.some(l => l.id === id)
  );
  return state.remoteChats.length + localIds.length;
}

export function savePersisted() {
  try {
    const payload = {
      buyerLocation: state.buyerLocation,
      savedIds: Array.from(state.savedIds),
      chats: state.chats
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    showToast('Browser storage full — clear older demo chats.', 'error');
    return false;
  }
}
