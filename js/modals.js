// =========================================================================
// ACCESSIBLE MODAL MANAGER (Escape Key, Body Scroll Lock, Focus Restore)
// =========================================================================

import { QUICK_CITIES } from './data.js?v=4';
import { getTotalChatCount, state } from './state.js?v=4';
import {
  buildWhatsAppUrl,
  copyText,
  escapeHtml,
  formatINR,
  formatPhoneDisplay,
  formatRelativeTime,
  getInitials,
  getProximityBadgeMeta,
  populateCitySelect,
  populateStateSelect,
  refreshIcons,
  sanitizeImageSrc
} from './utils.js?v=4';

const openStack = [];
const lastFocusedMap = new Map();

function syncBodyScroll() {
  document.body.classList.toggle('modal-open', openStack.length > 0);
}

export function showModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  if (!openStack.includes(modalId)) {
    lastFocusedMap.set(modalId, document.activeElement);
    openStack.push(modalId);
  }
  modal.classList.remove('hidden');
  syncBodyScroll();
  refreshIcons(modal);

  const focusTarget = modal.querySelector(
    'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])'
  );
  if (focusTarget && typeof focusTarget.focus === 'function') {
    setTimeout(() => focusTarget.focus(), 40);
  }
}

export function hideModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.add('hidden');
  const idx = openStack.indexOf(modalId);
  if (idx !== -1) openStack.splice(idx, 1);
  syncBodyScroll();

  if (modalId === 'detailModal') state.activeDetailId = null;
  if (modalId === 'sellModal') state.editingListingId = null;
  if (modalId === 'confirmDeleteModal') state.pendingDeleteId = null;

  const prevFocus = lastFocusedMap.get(modalId);
  lastFocusedMap.delete(modalId);
  if (prevFocus && typeof prevFocus.focus === 'function' && document.contains(prevFocus)) {
    prevFocus.focus();
  }
}

export function closeTopModal() {
  if (openStack.length === 0) return false;
  hideModal(openStack[openStack.length - 1]);
  return true;
}

// ---------- Listing Detail Modal ----------
export function openDetailModal(id) {
  const item = state.listings.find(l => l.id === id);
  if (!item) return;
  state.activeDetailId = id;

  const badge = getProximityBadgeMeta(item, state.buyerLocation);
  const badgeEl = document.getElementById('detailProximityBadge');
  badgeEl.textContent = badge.label;
  badgeEl.className = `inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${badge.classes}`;

  const img = document.getElementById('detailImg');
  img.src = sanitizeImageSrc(item.image);
  img.alt = item.title;

  document.getElementById('detailCategoryTag').textContent = item.category;
  document.getElementById('detailBrand').textContent = item.brand;
  document.getElementById('detailCondition').textContent = item.condition;
  document.getElementById('detailPower').textContent = item.power || item.category;
  document.getElementById('detailDesc').textContent = item.description;
  document.getElementById('detailPrice').textContent = formatINR(item.price);

  const negEl = document.getElementById('detailNegotiable');
  negEl.textContent = item.negotiable ? 'Negotiable' : 'Fixed Price';
  negEl.className = item.negotiable
    ? 'text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200'
    : 'text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200';

  document.getElementById('detailTitle').textContent = item.title;
  document.getElementById('detailLocation').textContent = `${item.area}, ${item.city}, ${item.state}`;
  document.getElementById('detailPosted').textContent = formatRelativeTime(item.postedAt, item.postedLabel);
  document.getElementById('detailSellerAvatar').textContent = getInitials(item.sellerName);
  document.getElementById('detailSellerName').textContent = item.sellerName;
  document.getElementById('detailWhatsappLink').href = buildWhatsAppUrl(item);

  document.getElementById('revealedPhoneBox').classList.add('hidden');
  document.getElementById('revealPhoneBtn').classList.remove('hidden');
  const telLink = document.getElementById('telLink');
  const digits = String(item.phone || '').replace(/\D/g, '').slice(-10);
  telLink.textContent = formatPhoneDisplay(digits);
  telLink.href = `tel:+91${digits}`;

  updateDetailSaveIcon();
  showModal('detailModal');
}

export function updateDetailSaveIcon() {
  const btn = document.getElementById('detailSaveBtn');
  if (!btn) return;
  const saved = state.savedIds.has(state.activeDetailId);
  btn.setAttribute('aria-pressed', String(saved));
  btn.setAttribute('aria-label', saved ? 'Remove from Saved' : 'Save listing');
  btn.innerHTML = `<i data-lucide="heart" class="w-5 h-5 ${saved ? 'fill-current text-rose-600' : 'text-slate-600'}"></i>`;
  refreshIcons(btn);
}

export function shareActiveListing() {
  if (!state.activeDetailId) return;
  const url = new URL(window.location.href);
  url.searchParams.set('listing', state.activeDetailId);
  copyText(url.toString(), 'Listing link copied!');
}

// ---------- Sell / Edit Gear Modal ----------
export function openSellModal(editingId = null) {
  state.uploadedPhotoDataUrl = null;
  state.editingListingId = editingId;

  const form = document.getElementById('sellForm');
  const prev = document.getElementById('sellPhotoPreview');
  const titleEl = document.getElementById('sellModalTitle');
  const subEl = document.getElementById('sellModalSubtitle');
  const submitBtn = document.getElementById('sellSubmitBtn');

  form.reset();
  prev.classList.add('hidden');

  const existing = editingId ? state.listings.find(l => l.id === editingId && l.isUserAd) : null;

  if (existing) {
    titleEl.textContent = 'Edit Your DJ Gear Listing';
    subEl.textContent = 'Update details, price, or photo for local buyers';
    submitBtn.textContent = 'Save Changes';

    document.getElementById('sellTitle').value = existing.title;
    document.getElementById('sellCategory').value = existing.category;
    document.getElementById('sellBrand').value = existing.brand;
    document.getElementById('sellPrice').value = existing.price;
    document.getElementById('sellCondition').value = existing.condition;
    document.getElementById('sellPower').value = existing.power || '';
    document.getElementById('sellNegotiable').checked = Boolean(existing.negotiable);
    populateStateSelect(document.getElementById('sellState'), existing.state);
    populateCitySelect(document.getElementById('sellCity'), existing.state, existing.city);
    document.getElementById('sellArea').value = existing.area;
    document.getElementById('sellSellerName').value = existing.sellerName;
    document.getElementById('sellPhone').value = String(existing.phone || '').replace(/\D/g, '').slice(-10);
    document.getElementById('sellDesc').value = existing.description;

    if (existing.image) {
      prev.src = sanitizeImageSrc(existing.image);
      prev.classList.remove('hidden');
    }
  } else {
    state.editingListingId = null;
    titleEl.textContent = 'Sell Your Old DJ Sound Gear';
    subEl.textContent = 'List speakers, bass bins, amps, or full setups for local buyers';
    submitBtn.textContent = 'Post Listing Free';

    populateStateSelect(document.getElementById('sellState'), state.buyerLocation.state);
    populateCitySelect(document.getElementById('sellCity'), state.buyerLocation.state, state.buyerLocation.city);
    if (state.currentUser) {
      document.getElementById('sellSellerName').value = state.currentUser.name || '';
      document.getElementById('sellPhone').value = (state.currentUser.phone || '').replace(/\D/g, '').slice(-10);
    }
  }

  showModal('sellModal');
}

// ---------- Delete Confirmation Modal ----------
export function openConfirmDeleteModal(listingId) {
  const item = state.listings.find(l => l.id === listingId && l.isUserAd);
  if (!item) return;
  state.pendingDeleteId = listingId;
  const label = document.getElementById('confirmDeleteListingName');
  if (label) label.textContent = item.title;
  showModal('confirmDeleteModal');
}

// ---------- Location Picker Modal ----------
export function openLocationModal() {
  const stSel = document.getElementById('buyerStateSelect');
  const ctSel = document.getElementById('buyerCitySelect');
  populateStateSelect(stSel, state.buyerLocation.state);
  populateCitySelect(ctSel, state.buyerLocation.state, state.buyerLocation.city);

  const quickGrid = document.getElementById('quickCitiesGrid');
  quickGrid.innerHTML = QUICK_CITIES.map(loc => {
    const active = loc.city === state.buyerLocation.city && loc.state === state.buyerLocation.state;
    return `<button type="button" class="quick-city-btn px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
      active
        ? 'bg-orange-50 border-orange-300 text-orange-700 font-semibold'
        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-orange-300 hover:bg-orange-50/40'
    }" data-city="${escapeHtml(loc.city)}" data-state="${escapeHtml(loc.state)}">${escapeHtml(loc.city)}</button>`;
  }).join('');

  showModal('locationModal');
}

// ---------- Auth / Account Modal ----------
export function setAuthTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const tabLogin = document.getElementById('tabLoginBtn');
  const tabSignup = document.getElementById('tabSignupBtn');
  const isLogin = tab === 'login';
  loginForm.classList.toggle('hidden', !isLogin);
  signupForm.classList.toggle('hidden', isLogin);
  tabLogin.setAttribute('aria-selected', String(isLogin));
  tabSignup.setAttribute('aria-selected', String(!isLogin));
  tabLogin.className = isLogin
    ? 'py-1.5 rounded-lg text-xs font-semibold bg-white text-orange-700 shadow-sm transition'
    : 'py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition';
  tabSignup.className = !isLogin
    ? 'py-1.5 rounded-lg text-xs font-semibold bg-white text-orange-700 shadow-sm transition'
    : 'py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition';
}

export function openAuthModal() {
  const loggedOut = document.getElementById('authLoggedOutView');
  const loggedIn = document.getElementById('authLoggedInView');
  const titleEl = document.getElementById('authModalTitle');

  if (state.currentUser) {
    titleEl.textContent = 'My Account';
    loggedOut.classList.add('hidden');
    loggedIn.classList.remove('hidden');
    document.getElementById('accountAvatar').textContent = getInitials(state.currentUser.name);
    document.getElementById('accountName').textContent = state.currentUser.name;
    document.getElementById('accountContact').textContent = state.currentUser.phone
      ? `+91 ${state.currentUser.phone}${state.currentUser.email ? ' • ' + state.currentUser.email : ''}`
      : state.currentUser.email || 'SoundBazaar Member';
    document.getElementById('accountCity').textContent = `Signed in via Firebase • ${state.buyerLocation.city}, ${state.buyerLocation.state}`;
    document.getElementById('accMyAdsCount').textContent = String(
      state.listings.filter(l => l.isUserAd).length
    );
    document.getElementById('accSavedCount').textContent = String(state.savedIds.size);
    document.getElementById('accChatsCount').textContent = String(getTotalChatCount());
    const phoneInput = document.getElementById('accountPhoneInput');
    if (phoneInput) phoneInput.value = state.currentUser.phone || '';
  } else {
    titleEl.textContent = 'Login to SoundBazaar';
    loggedIn.classList.add('hidden');
    loggedOut.classList.remove('hidden');
    setAuthTab('login');
  }

  showModal('authModal');
}

// ---------- Mobile Filter Bottom Sheet ----------
export function openMobileFilterModal() {
  document.getElementById('mobileSortSelect').value = state.sortBy;
  document.getElementById('mobileConditionFilter').value = state.condition;
  document.getElementById('mobilePriceFilter').value = state.maxPrice;
  showModal('mobileFilterModal');
}
