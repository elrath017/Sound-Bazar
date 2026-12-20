// =========================================================================
// STATE MANAGEMENT (with safe localStorage persistence)
// =========================================================================

import { SEED_LISTINGS, STORAGE_KEY } from './data.js';
import { showToast } from './utils.js';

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
  currentUser: persisted?.currentUser || null,
  listings: [...(Array.isArray(persisted?.userAds) ? persisted.userAds : []), ...SEED_LISTINGS],
  savedIds: new Set(Array.isArray(persisted?.savedIds) ? persisted.savedIds : []),
  chats: persisted?.chats && typeof persisted.chats === 'object' ? persisted.chats : {},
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
  editingListingId: null,
  pendingDeleteId: null,
  uploadedPhotoDataUrl: null,
  lastSearchFuzzyUsed: false,
  lastSearchMatchedTerms: ''
};

export function savePersisted() {
  try {
    const payload = {
      buyerLocation: state.buyerLocation,
      currentUser: state.currentUser,
      userAds: state.listings.filter(l => l.isUserAd),
      savedIds: Array.from(state.savedIds),
      chats: state.chats
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    showToast('Storage full — remove older photos or ads to save changes.', 'error');
    return false;
  }
}
