// =========================================================================
// SOUNDBAZAAR INDIA — APPLICATION BOOTSTRAP & EVENT WIRING
// =========================================================================

import { CATEGORY_IMAGES } from './data.js';
import { state, savePersisted } from './state.js';
import { invalidateListingIndex } from './search.js';
import { renderAll, renderCategoryPills, renderHeaderBadges, renderListings } from './render.js';
import {
  deleteChatThread,
  openChatModal,
  renderChatUI,
  sendBuyerMessage
} from './chat.js';
import {
  closeTopModal,
  hideModal,
  openAuthModal,
  openConfirmDeleteModal,
  openDetailModal,
  openLocationModal,
  openMobileFilterModal,
  openSellModal,
  setAuthTab,
  shareActiveListing,
  showModal,
  updateDetailSaveIcon
} from './modals.js';
import {
  compressImageFile,
  copyText,
  debounce,
  populateCitySelect,
  populateStateSelect,
  showToast
} from './utils.js';

function resetAllFilters() {
  state.activeView = 'browse';
  state.search = '';
  state.category = 'All Gear';
  state.locationScope = 'nearby';
  state.condition = 'all';
  state.maxPrice = 'all';
  state.sortBy = 'nearest';
  document.getElementById('desktopSearchInput').value = '';
  document.getElementById('mobileSearchInput').value = '';
  document.getElementById('conditionFilter').value = 'all';
  document.getElementById('priceFilter').value = 'all';
  document.getElementById('sortSelect').value = 'nearest';
  renderAll();
}

function toggleSaved(id) {
  if (state.savedIds.has(id)) {
    state.savedIds.delete(id);
    showToast('Removed from Saved');
  } else {
    state.savedIds.add(id);
    showToast('Saved to Watchlist', 'success');
  }
  savePersisted();
  renderHeaderBadges();
  renderListings();
}

function setBuyerLocation(city, stateName) {
  state.buyerLocation = { city, state: stateName };
  savePersisted();
  renderAll();
  showToast(`Location set to ${city}, ${stateName}`, 'success');
}

function bindBackdropClose(modalId) {
  const el = document.getElementById(modalId);
  if (!el) return;
  el.addEventListener('click', e => {
    if (e.target.id === modalId) hideModal(modalId);
  });
}

function init() {
  // Initial custom state/city filter dropdowns
  const fState = document.getElementById('filterStateSelect');
  const fCity = document.getElementById('filterCitySelect');
  populateStateSelect(fState, state.customState, true);
  populateCitySelect(fCity, state.customState, state.customCity, true);

  fState.addEventListener('change', () => {
    state.customState = fState.value;
    state.customCity = 'All Cities';
    populateCitySelect(fCity, state.customState, state.customCity, true);
    renderListings();
  });
  fCity.addEventListener('change', () => {
    state.customCity = fCity.value;
    renderListings();
  });

  // Global keyboard Escape handler for active modal
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeTopModal();
    }
  });

  // Brand Home
  document.getElementById('brandHomeBtn').addEventListener('click', () => {
    state.activeView = 'browse';
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Hero CTAs
  const heroBrowse = document.getElementById('heroBrowseBtn');
  if (heroBrowse) {
    heroBrowse.addEventListener('click', () => {
      document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
    });
  }
  const heroSell = document.getElementById('heroSellBtn');
  if (heroSell) {
    heroSell.addEventListener('click', () => openSellModal());
  }

  // Synced, debounced search inputs
  const runSearch = debounce(() => {
    renderHeaderBadges();
    renderListings();
  }, 110);

  const handleSearchInput = val => {
    state.search = val;
    const dInput = document.getElementById('desktopSearchInput');
    const mInput = document.getElementById('mobileSearchInput');
    if (dInput.value !== val) dInput.value = val;
    if (mInput.value !== val) mInput.value = val;
    runSearch();
  };
  document
    .getElementById('desktopSearchInput')
    .addEventListener('input', e => handleSearchInput(e.target.value));
  document
    .getElementById('mobileSearchInput')
    .addEventListener('input', e => handleSearchInput(e.target.value));

  // Category pills delegation
  document.getElementById('categoryPills').addEventListener('click', e => {
    const btn = e.target.closest('.cat-pill');
    if (!btn) return;
    state.category = btn.dataset.cat;
    renderCategoryPills();
    renderListings();
  });

  // Location scope segmented buttons
  document.getElementById('locationScopeGroup').addEventListener('click', e => {
    const btn = e.target.closest('.scope-btn');
    if (!btn) return;
    state.locationScope = btn.dataset.scope;
    state.activeView = 'browse';
    renderAll();
  });

  // Filters & Sort
  document.getElementById('conditionFilter').addEventListener('change', e => {
    state.condition = e.target.value;
    renderListings();
  });
  document.getElementById('priceFilter').addEventListener('change', e => {
    state.maxPrice = e.target.value;
    renderListings();
  });
  document.getElementById('sortSelect').addEventListener('change', e => {
    state.sortBy = e.target.value;
    renderListings();
  });
  document.getElementById('resetFiltersBtn').addEventListener('click', resetAllFilters);

  // Header Nav buttons
  document.getElementById('navSavedBtn').addEventListener('click', () => {
    state.activeView = state.activeView === 'saved' ? 'browse' : 'saved';
    renderAll();
  });
  document.getElementById('navMyAdsBtn').addEventListener('click', () => {
    state.activeView = state.activeView === 'myads' ? 'browse' : 'myads';
    renderAll();
  });
  document.getElementById('navChatsBtn').addEventListener('click', () => openChatModal(null, showModal));
  document.getElementById('openSellBtn').addEventListener('click', () => openSellModal());
  document.getElementById('openLocationBtn').addEventListener('click', openLocationModal);

  // Footer quick links (categories & cities)
  document.querySelectorAll('[data-footer-cat]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeView = 'browse';
      state.category = btn.dataset.footerCat;
      renderAll();
      document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
    });
  });
  document.querySelectorAll('[data-footer-city]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeView = 'browse';
      state.locationScope = 'nearby';
      setBuyerLocation(btn.dataset.footerCity, btn.dataset.footerState);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // Listings Grid Delegation (Detail, Save, Chat, Edit, Delete, Empty CTAs)
  const listingsContainer = document.getElementById('listingsContainer');
  listingsContainer.addEventListener('click', e => {
    if (e.target.closest('#emptySellBtn')) {
      openSellModal();
      return;
    }
    if (e.target.closest('#emptyResetBtn')) {
      resetAllFilters();
      return;
    }
    const waBtn = e.target.closest('.card-wa-btn');
    if (waBtn) {
      e.stopPropagation();
      showToast('Opening WhatsApp chat with seller...');
      return;
    }
    const saveBtn = e.target.closest('.card-save-btn');
    if (saveBtn) {
      e.stopPropagation();
      toggleSaved(saveBtn.dataset.id);
      return;
    }
    const chatBtn = e.target.closest('.card-chat-btn');
    if (chatBtn) {
      e.stopPropagation();
      openChatModal(chatBtn.dataset.id, showModal);
      return;
    }
    const editBtn = e.target.closest('.card-edit-btn');
    if (editBtn) {
      e.stopPropagation();
      openSellModal(editBtn.dataset.id);
      return;
    }
    const delBtn = e.target.closest('.card-delete-btn');
    if (delBtn) {
      e.stopPropagation();
      openConfirmDeleteModal(delBtn.dataset.id);
      return;
    }
    const card = e.target.closest('.listing-card');
    if (card) {
      openDetailModal(card.dataset.id);
    }
  });

  listingsContainer.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      const card = e.target.closest('.listing-card');
      if (card && e.target === card) {
        e.preventDefault();
        openDetailModal(card.dataset.id);
      }
    }
  });

  // Detail Modal actions
  document.getElementById('closeDetailBtn').addEventListener('click', () => hideModal('detailModal'));
  bindBackdropClose('detailModal');
  document.getElementById('detailShareBtn').addEventListener('click', shareActiveListing);
  document.getElementById('detailSaveBtn').addEventListener('click', () => {
    if (!state.activeDetailId) return;
    toggleSaved(state.activeDetailId);
    updateDetailSaveIcon();
  });
  document.getElementById('detailChatBtn').addEventListener('click', () => {
    const id = state.activeDetailId;
    hideModal('detailModal');
    openChatModal(id, showModal);
  });
  document.getElementById('revealPhoneBtn').addEventListener('click', () => {
    document.getElementById('revealPhoneBtn').classList.add('hidden');
    document.getElementById('revealedPhoneBox').classList.remove('hidden');
  });
  document.getElementById('copyPhoneBtn').addEventListener('click', () => {
    const item = state.listings.find(l => l.id === state.activeDetailId);
    if (item) copyText(`+91 ${item.phone}`, 'Phone number copied!');
  });

  // Confirm Delete Modal actions
  document
    .getElementById('cancelDeleteBtn')
    .addEventListener('click', () => hideModal('confirmDeleteModal'));
  document
    .getElementById('closeConfirmDeleteBtn')
    .addEventListener('click', () => hideModal('confirmDeleteModal'));
  bindBackdropClose('confirmDeleteModal');
  document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
    const id = state.pendingDeleteId;
    if (!id) return;
    state.listings = state.listings.filter(l => l.id !== id);
    state.savedIds.delete(id);
    delete state.chats[id];
    if (state.activeChatId === id) state.activeChatId = null;
    savePersisted();
    hideModal('confirmDeleteModal');
    renderAll();
    showToast('Listing deleted successfully');
  });

  // Location Modal actions
  document
    .getElementById('closeLocationBtn')
    .addEventListener('click', () => hideModal('locationModal'));
  bindBackdropClose('locationModal');
  document.getElementById('buyerStateSelect').addEventListener('change', e => {
    populateCitySelect(document.getElementById('buyerCitySelect'), e.target.value, '');
  });
  document.getElementById('quickCitiesGrid').addEventListener('click', e => {
    const btn = e.target.closest('.quick-city-btn');
    if (!btn) return;
    hideModal('locationModal');
    setBuyerLocation(btn.dataset.city, btn.dataset.state);
  });
  document.getElementById('applyLocationBtn').addEventListener('click', () => {
    const st = document.getElementById('buyerStateSelect').value;
    const ct = document.getElementById('buyerCitySelect').value;
    hideModal('locationModal');
    setBuyerLocation(ct, st);
  });

  // Sell / Edit Modal actions
  document.getElementById('closeSellBtn').addEventListener('click', () => hideModal('sellModal'));
  document.getElementById('cancelSellBtn').addEventListener('click', () => hideModal('sellModal'));
  bindBackdropClose('sellModal');
  document.getElementById('sellState').addEventListener('change', e => {
    populateCitySelect(document.getElementById('sellCity'), e.target.value, '');
  });
  document.getElementById('sellPhotoInput').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressedUrl = await compressImageFile(file);
      state.uploadedPhotoDataUrl = compressedUrl;
      const prev = document.getElementById('sellPhotoPreview');
      prev.src = compressedUrl;
      prev.classList.remove('hidden');
      showToast('Photo attached & optimized', 'success');
    } catch (err) {
      e.target.value = '';
      showToast(err.message || 'Could not attach image', 'error');
    }
  });
  document.getElementById('sellForm').addEventListener('submit', e => {
    e.preventDefault();
    const category = document.getElementById('sellCategory').value;
    const phoneDigits = document.getElementById('sellPhone').value.replace(/\D/g, '').slice(-10);
    if (phoneDigits.length !== 10) {
      showToast('Please enter a valid 10-digit mobile number', 'error');
      return;
    }

    const commonData = {
      title: document.getElementById('sellTitle').value.trim(),
      category,
      brand: document.getElementById('sellBrand').value.trim(),
      power: document.getElementById('sellPower').value.trim() || category,
      condition: document.getElementById('sellCondition').value,
      price: Number(document.getElementById('sellPrice').value),
      negotiable: document.getElementById('sellNegotiable').checked,
      state: document.getElementById('sellState').value,
      city: document.getElementById('sellCity').value,
      area: document.getElementById('sellArea').value.trim(),
      sellerName: document.getElementById('sellSellerName').value.trim(),
      phone: phoneDigits,
      description: document.getElementById('sellDesc').value.trim()
    };

    if (state.editingListingId) {
      const existing = state.listings.find(l => l.id === state.editingListingId && l.isUserAd);
      if (existing) {
        Object.assign(existing, commonData, {
          image: state.uploadedPhotoDataUrl || existing.image || CATEGORY_IMAGES[category]
        });
        invalidateListingIndex(existing);
        savePersisted();
        hideModal('sellModal');
        renderAll();
        showToast('Listing updated successfully!', 'success');
        return;
      }
    }

    const newAd = {
      id: 'user-' + Date.now(),
      ...commonData,
      postedAt: Date.now(),
      image: state.uploadedPhotoDataUrl || CATEGORY_IMAGES[category] || CATEGORY_IMAGES['Top Speakers'],
      isUserAd: true
    };
    state.listings.unshift(newAd);
    state.activeView = 'browse';
    savePersisted();
    hideModal('sellModal');
    renderAll();
    showToast('Your DJ gear listing is now live!', 'success');
  });

  // Chat Modal actions
  document.getElementById('closeChatBtn').addEventListener('click', () => hideModal('chatModal'));
  document
    .getElementById('closeChatSidebarBtn')
    .addEventListener('click', () => hideModal('chatModal'));
  bindBackdropClose('chatModal');
  document.getElementById('chatBackMobileBtn').addEventListener('click', () => {
    document.getElementById('chatSidebar').classList.remove('hidden');
    document.getElementById('chatMainPane').classList.add('hidden');
  });
  document.getElementById('chatThreadList').addEventListener('click', e => {
    const delBtn = e.target.closest('.chat-delete-thread');
    if (delBtn) {
      e.stopPropagation();
      deleteChatThread(delBtn.dataset.id);
      return;
    }
    const btn = e.target.closest('.chat-thread-item');
    if (!btn) return;
    state.activeChatId = btn.dataset.id;
    renderChatUI();
  });
  document.querySelectorAll('.quick-msg-chip').forEach(chip => {
    chip.addEventListener('click', () => sendBuyerMessage(chip.dataset.msg));
  });
  document.getElementById('toggleOfferBtn').addEventListener('click', () => {
    const row = document.getElementById('offerInputRow');
    row.classList.toggle('hidden');
    if (!row.classList.contains('hidden')) {
      document.getElementById('offerAmountInput').focus();
    }
  });
  document.getElementById('sendOfferBtn').addEventListener('click', () => {
    const input = document.getElementById('offerAmountInput');
    const amt = Number(input.value);
    if (!amt || amt < 500) {
      showToast('Enter a valid offer amount (₹500+)', 'error');
      return;
    }
    sendBuyerMessage(`I would like to offer ₹${amt.toLocaleString('en-IN')} for this.`, amt);
    input.value = '';
    document.getElementById('offerInputRow').classList.add('hidden');
  });
  document.getElementById('chatSendForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = document.getElementById('chatMessageInput');
    if (!input.value.trim()) return;
    sendBuyerMessage(input.value);
    input.value = '';
  });

  // Auth Modal listeners
  document.getElementById('authNavBtn').addEventListener('click', openAuthModal);
  document.getElementById('closeAuthBtn').addEventListener('click', () => hideModal('authModal'));
  bindBackdropClose('authModal');
  document.getElementById('tabLoginBtn').addEventListener('click', () => setAuthTab('login'));
  document.getElementById('tabSignupBtn').addEventListener('click', () => setAuthTab('signup'));

  document.getElementById('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const identifier = document.getElementById('loginIdentifier').value.trim();
    if (!identifier) return;
    const digits = identifier.replace(/\D/g, '');
    const isPhone = digits.length === 10 && !identifier.includes('@');
    const derivedName = isPhone
      ? `DJ Member ${digits.slice(-4)}`
      : identifier
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, c => c.toUpperCase());
    state.currentUser = {
      name: derivedName,
      phone: isPhone ? digits : '9835100000',
      email: identifier.includes('@') ? identifier : ''
    };
    savePersisted();
    hideModal('authModal');
    renderHeaderBadges();
    showToast(`Welcome back, ${state.currentUser.name}!`, 'success');
  });

  document.getElementById('signupForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('signupName').value.trim();
    const phone = document.getElementById('signupPhone').value.replace(/\D/g, '').slice(-10);
    const email = document.getElementById('signupEmail').value.trim();
    state.currentUser = { name, phone, email };
    savePersisted();
    hideModal('authModal');
    renderHeaderBadges();
    showToast(`Account created! Welcome, ${name}`, 'success');
  });

  document.getElementById('demoLoginBtn').addEventListener('click', () => {
    state.currentUser = {
      name: 'Rahul DJ & Sound',
      phone: '9835199402',
      email: 'rahul.dj@soundbazaar.in'
    };
    savePersisted();
    hideModal('authModal');
    renderHeaderBadges();
    showToast('Logged in as Rahul DJ & Sound', 'success');
  });

  document.getElementById('accountGoMyAdsBtn').addEventListener('click', () => {
    hideModal('authModal');
    state.activeView = 'myads';
    renderAll();
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    state.currentUser = null;
    savePersisted();
    hideModal('authModal');
    renderHeaderBadges();
    showToast('Logged out successfully');
  });

  // Mobile Bottom Nav listeners
  document.getElementById('bnavHomeBtn').addEventListener('click', () => {
    state.activeView = 'browse';
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document
    .getElementById('bnavChatsBtn')
    .addEventListener('click', () => openChatModal(null, showModal));
  document.getElementById('bnavSellBtn').addEventListener('click', () => openSellModal());
  document.getElementById('bnavSavedBtn').addEventListener('click', () => {
    state.activeView = state.activeView === 'saved' ? 'browse' : 'saved';
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('bnavMyAdsBtn').addEventListener('click', () => {
    state.activeView = state.activeView === 'myads' ? 'browse' : 'myads';
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Mobile Filter Bottom Sheet listeners
  document.getElementById('openMobileFilterBtn').addEventListener('click', openMobileFilterModal);
  document
    .getElementById('closeMobileFilterBtn')
    .addEventListener('click', () => hideModal('mobileFilterModal'));
  bindBackdropClose('mobileFilterModal');
  document.getElementById('mobileApplyFilterBtn').addEventListener('click', () => {
    state.sortBy = document.getElementById('mobileSortSelect').value;
    state.condition = document.getElementById('mobileConditionFilter').value;
    state.maxPrice = document.getElementById('mobilePriceFilter').value;
    document.getElementById('sortSelect').value = state.sortBy;
    document.getElementById('conditionFilter').value = state.condition;
    document.getElementById('priceFilter').value = state.maxPrice;
    hideModal('mobileFilterModal');
    renderAll();
  });
  document.getElementById('mobileClearFilterBtn').addEventListener('click', () => {
    resetAllFilters();
    hideModal('mobileFilterModal');
  });

  // Keep header location format & chat pane layout synced on resize/orientation change
  window.addEventListener(
    'resize',
    debounce(() => {
      renderHeaderBadges();
      const chatModal = document.getElementById('chatModal');
      if (chatModal && !chatModal.classList.contains('hidden')) {
        renderChatUI();
      }
    }, 150)
  );

  renderAll();

  // Open shared listing directly if URL contains ?listing=<id>
  const params = new URLSearchParams(window.location.search);
  const sharedId = params.get('listing');
  if (sharedId && state.listings.some(l => l.id === sharedId)) {
    openDetailModal(sharedId);
  }
}

window.addEventListener('DOMContentLoaded', init);
