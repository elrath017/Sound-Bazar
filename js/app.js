// =========================================================================
// SOUNDBAZAAR INDIA — APPLICATION BOOTSTRAP & FIREBASE EVENT WIRING
// =========================================================================

import { CATEGORY_IMAGES } from './data.js?v=4';
import { rebuildMergedListings, savePersisted, state } from './state.js?v=4';
import { invalidateListingIndex } from './search.js?v=4';
import { renderAll, renderCategoryPills, renderHeaderBadges, renderListings } from './render.js?v=4';
import {
  clearChatListenersOnLogout,
  deleteChatThread,
  openChatModal,
  renderChatUI,
  selectChatThread,
  sendBuyerMessage
} from './chat.js?v=4';
import {
  createListingDoc,
  deleteListingDoc,
  fetchUserProfile,
  getFriendlyAuthError,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  signupWithEmail,
  subscribeAuth,
  subscribeListings,
  subscribeUserChats,
  syncSavedIds,
  updateListingDoc,
  updateUserProfileDoc
} from './firebase-service.js?v=4';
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
} from './modals.js?v=4';
import {
  compressImageFile,
  copyText,
  debounce,
  populateCitySelect,
  populateStateSelect,
  refreshIcons,
  showToast
} from './utils.js?v=4';

let unsubChats = null;

function setAuthError(message = '') {
  const el = document.getElementById('authErrorMsg');
  if (!el) return;
  if (message) {
    el.textContent = message;
    el.classList.remove('hidden');
  } else {
    el.textContent = '';
    el.classList.add('hidden');
  }
}

function setButtonBusy(btn, busy, busyText) {
  if (!btn) return;
  if (busy) {
    btn.dataset.origText = btn.textContent;
    btn.textContent = busyText;
    btn.disabled = true;
    btn.classList.add('opacity-70', 'cursor-not-allowed');
  } else {
    if (btn.dataset.origText) btn.textContent = btn.dataset.origText;
    btn.disabled = false;
    btn.classList.remove('opacity-70', 'cursor-not-allowed');
  }
}

function requireSignedInForSell(editingId = null) {
  if (!state.currentUser) {
    showToast('Please sign in to post or edit listings.');
    setAuthError('');
    openAuthModal();
    return;
  }
  openSellModal(editingId);
}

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

async function toggleSaved(id) {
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

  if (state.currentUser?.uid) {
    try {
      await syncSavedIds(state.currentUser.uid, Array.from(state.savedIds));
    } catch (err) {
      console.error('Saved sync failed:', err);
    }
  }
}

async function setBuyerLocation(city, stateName) {
  state.buyerLocation = { city, state: stateName };
  savePersisted();
  renderAll();
  showToast(`Location set to ${city}, ${stateName}`, 'success');

  if (state.currentUser?.uid) {
    try {
      await updateUserProfileDoc(state.currentUser.uid, { city, state: stateName });
    } catch (err) {
      console.error('Location profile sync failed:', err);
    }
  }
}

function bindBackdropClose(modalId) {
  const el = document.getElementById(modalId);
  if (!el) return;
  el.addEventListener('click', e => {
    if (e.target.id === modalId) hideModal(modalId);
  });
}

function attachFirebaseListeners() {
  // 1. Public real-time marketplace listings
  subscribeListings(
    remoteItems => {
      state.remoteListings = remoteItems;
      rebuildMergedListings();
      renderAll();

      // Handle shared link once remote listings finish arriving
      if (!attachFirebaseListeners._sharedHandled) {
        const params = new URLSearchParams(window.location.search);
        const sharedId = params.get('listing');
        if (sharedId && state.listings.some(l => l.id === sharedId)) {
          attachFirebaseListeners._sharedHandled = true;
          openDetailModal(sharedId);
        }
      }
    },
    err => {
      console.error('Firestore listings listener error:', err);
      // Still allow browsing local starter listings gracefully
    }
  );

  // 2. Real-time Firebase Authentication state
  subscribeAuth(async user => {
    state.authReady = true;
    if (typeof unsubChats === 'function') {
      unsubChats();
      unsubChats = null;
    }

    if (user) {
      let profile = null;
      try {
        profile = await fetchUserProfile(user.uid);
      } catch (err) {
        console.error('Profile fetch error:', err);
      }

      state.currentUser = {
        uid: user.uid,
        name: profile?.name || user.displayName || user.email?.split('@')[0] || 'DJ Member',
        email: profile?.email || user.email || '',
        phone: profile?.phone || ''
      };

      // Merge remote saved watchlist & location if present
      if (Array.isArray(profile?.savedIds)) {
        profile.savedIds.forEach(id => state.savedIds.add(id));
        savePersisted();
      }
      if (profile?.city && profile?.state) {
        state.buyerLocation = { city: profile.city, state: profile.state };
        savePersisted();
      }

      // Subscribe to live buyer-seller chats for this signed-in user
      unsubChats = subscribeUserChats(
        user.uid,
        threads => {
          state.remoteChats = threads;
          renderHeaderBadges();
          const chatModal = document.getElementById('chatModal');
          if (chatModal && !chatModal.classList.contains('hidden')) {
            renderChatUI();
          }
        },
        err => {
          console.error('Remote chats listener error:', err);
        }
      );
    } else {
      state.currentUser = null;
      clearChatListenersOnLogout();
    }

    rebuildMergedListings();
    renderAll();
  });
}

function init() {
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

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeTopModal();
  });

  document.getElementById('brandHomeBtn').addEventListener('click', () => {
    state.activeView = 'browse';
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  const heroBrowse = document.getElementById('heroBrowseBtn');
  if (heroBrowse) {
    heroBrowse.addEventListener('click', () => {
      document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
    });
  }
  const heroSell = document.getElementById('heroSellBtn');
  if (heroSell) {
    heroSell.addEventListener('click', () => requireSignedInForSell());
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

  document.getElementById('categoryPills').addEventListener('click', e => {
    const btn = e.target.closest('.cat-pill');
    if (!btn) return;
    state.category = btn.dataset.cat;
    renderCategoryPills();
    renderListings();
  });

  document.getElementById('locationScopeGroup').addEventListener('click', e => {
    const btn = e.target.closest('.scope-btn');
    if (!btn) return;
    state.locationScope = btn.dataset.scope;
    state.activeView = 'browse';
    renderAll();
  });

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

  document.getElementById('navSavedBtn').addEventListener('click', () => {
    state.activeView = state.activeView === 'saved' ? 'browse' : 'saved';
    renderAll();
  });
  document.getElementById('navMyAdsBtn').addEventListener('click', () => {
    state.activeView = state.activeView === 'myads' ? 'browse' : 'myads';
    renderAll();
  });
  document
    .getElementById('navChatsBtn')
    .addEventListener('click', () => openChatModal(null, showModal, openAuthModal));
  document.getElementById('openSellBtn').addEventListener('click', () => requireSignedInForSell());
  document.getElementById('openLocationBtn').addEventListener('click', openLocationModal);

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

  // Listings Grid Delegation
  const listingsContainer = document.getElementById('listingsContainer');
  listingsContainer.addEventListener('click', e => {
    if (e.target.closest('#emptySellBtn')) {
      requireSignedInForSell();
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
      openChatModal(chatBtn.dataset.id, showModal, openAuthModal);
      return;
    }
    const editBtn = e.target.closest('.card-edit-btn');
    if (editBtn) {
      e.stopPropagation();
      requireSignedInForSell(editBtn.dataset.id);
      return;
    }
    const delBtn = e.target.closest('.card-delete-btn');
    if (delBtn) {
      e.stopPropagation();
      openConfirmDeleteModal(delBtn.dataset.id);
      return;
    }
    const card = e.target.closest('.listing-card');
    if (card) openDetailModal(card.dataset.id);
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
    openChatModal(id, showModal, openAuthModal);
  });
  document.getElementById('revealPhoneBtn').addEventListener('click', () => {
    document.getElementById('revealPhoneBtn').classList.add('hidden');
    document.getElementById('revealedPhoneBox').classList.remove('hidden');
  });
  document.getElementById('copyPhoneBtn').addEventListener('click', () => {
    const item = state.listings.find(l => l.id === state.activeDetailId);
    if (item) copyText(`+91 ${item.phone}`, 'Phone number copied!');
  });

  // Confirm Delete Modal actions (deletes directly from Firestore!)
  document
    .getElementById('cancelDeleteBtn')
    .addEventListener('click', () => hideModal('confirmDeleteModal'));
  document
    .getElementById('closeConfirmDeleteBtn')
    .addEventListener('click', () => hideModal('confirmDeleteModal'));
  bindBackdropClose('confirmDeleteModal');
  document.getElementById('confirmDeleteBtn').addEventListener('click', async e => {
    const id = state.pendingDeleteId;
    if (!id) return;
    const btn = e.currentTarget;
    setButtonBusy(btn, true, 'Deleting...');
    try {
      await deleteListingDoc(id);
      state.savedIds.delete(id);
      if (state.currentUser?.uid) {
        syncSavedIds(state.currentUser.uid, Array.from(state.savedIds)).catch(() => {});
      }
      hideModal('confirmDeleteModal');
      showToast('Listing deleted from marketplace');
    } catch (err) {
      console.error('Delete listing error:', err);
      showToast('Could not delete listing. Please try again.', 'error');
    } finally {
      setButtonBusy(btn, false);
    }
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

  // Sell / Edit Modal actions (writes directly to Firestore!)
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
  document.getElementById('sellForm').addEventListener('submit', async e => {
    e.preventDefault();
    if (!state.currentUser?.uid) {
      hideModal('sellModal');
      openAuthModal();
      return;
    }

    const category = document.getElementById('sellCategory').value;
    const phoneDigits = document.getElementById('sellPhone').value.replace(/\D/g, '').slice(-10);
    if (phoneDigits.length !== 10) {
      showToast('Please enter a valid 10-digit mobile number', 'error');
      return;
    }

    const submitBtn = document.getElementById('sellSubmitBtn');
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

    setButtonBusy(submitBtn, true, state.editingListingId ? 'Saving...' : 'Publishing...');
    try {
      if (state.editingListingId) {
        const existing = state.listings.find(l => l.id === state.editingListingId && l.isUserAd);
        if (existing) {
          await updateListingDoc(
            existing.id,
            {
              ...commonData,
              postedAt: existing.postedAt,
              image: state.uploadedPhotoDataUrl || existing.image || CATEGORY_IMAGES[category]
            },
            state.currentUser.uid
          );
          invalidateListingIndex(existing);
          hideModal('sellModal');
          showToast('Listing updated across all devices!', 'success');
          return;
        }
      }

      await createListingDoc(
        {
          ...commonData,
          image: state.uploadedPhotoDataUrl || CATEGORY_IMAGES[category] || CATEGORY_IMAGES['Top Speakers']
        },
        state.currentUser.uid
      );

      // Save seller phone to profile for next time if empty
      if (!state.currentUser.phone) {
        state.currentUser.phone = phoneDigits;
        updateUserProfileDoc(state.currentUser.uid, { phone: phoneDigits }).catch(() => {});
      }

      state.activeView = 'browse';
      hideModal('sellModal');
      showToast('Your DJ gear is now live for all buyers!', 'success');
    } catch (err) {
      console.error('Save listing error:', err);
      showToast('Could not publish listing. Please check connection & try again.', 'error');
    } finally {
      setButtonBusy(submitBtn, false);
    }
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
    document.getElementById('chatMainPane').classList.remove('flex');
  });
  document.getElementById('chatThreadList').addEventListener('click', e => {
    const delBtn = e.target.closest('.chat-delete-thread');
    if (delBtn) {
      e.stopPropagation();
      deleteChatThread(delBtn.dataset.id, delBtn.dataset.remote === 'true');
      return;
    }
    const btn = e.target.closest('.chat-thread-item');
    if (!btn) return;
    selectChatThread(btn.dataset.id, btn.dataset.remote === 'true');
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

  // Real Firebase Auth Modal listeners
  document.getElementById('authNavBtn').addEventListener('click', () => {
    setAuthError('');
    openAuthModal();
  });
  document.getElementById('closeAuthBtn').addEventListener('click', () => hideModal('authModal'));
  bindBackdropClose('authModal');
  document.getElementById('tabLoginBtn').addEventListener('click', () => {
    setAuthError('');
    setAuthTab('login');
  });
  document.getElementById('tabSignupBtn').addEventListener('click', () => {
    setAuthError('');
    setAuthTab('signup');
  });

  document.getElementById('googleSignInBtn').addEventListener('click', async e => {
    setAuthError('');
    const btn = e.currentTarget;
    setButtonBusy(btn, true, 'Signing in...');
    try {
      const user = await loginWithGoogle();
      hideModal('authModal');
      showToast(`Welcome, ${user.displayName || 'Member'}!`, 'success');
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError(getFriendlyAuthError(err));
      }
    } finally {
      setButtonBusy(btn, false);
    }
  });

  document.getElementById('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    setAuthError('');
    const email = document.getElementById('loginIdentifier').value.trim();
    const password = document.getElementById('loginPassword').value;
    const btn = document.getElementById('loginSubmitBtn');
    setButtonBusy(btn, true, 'Signing in...');
    try {
      await loginWithEmail(email, password);
      hideModal('authModal');
      showToast('Logged in successfully!', 'success');
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setButtonBusy(btn, false);
    }
  });

  document.getElementById('signupForm').addEventListener('submit', async e => {
    e.preventDefault();
    setAuthError('');
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const phone = document.getElementById('signupPhone').value.replace(/\D/g, '').slice(-10);
    const password = document.getElementById('signupPassword').value;
    const btn = document.getElementById('signupSubmitBtn');
    setButtonBusy(btn, true, 'Creating account...');
    try {
      await signupWithEmail({
        name,
        email,
        password,
        phone,
        city: state.buyerLocation.city,
        state: state.buyerLocation.state
      });
      hideModal('authModal');
      showToast(`Account created! Welcome, ${name}`, 'success');
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setButtonBusy(btn, false);
    }
  });

  const phoneForm = document.getElementById('accountPhoneForm');
  if (phoneForm) {
    phoneForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (!state.currentUser?.uid) return;
      const digits = document.getElementById('accountPhoneInput').value.replace(/\D/g, '').slice(-10);
      if (digits.length !== 10) {
        showToast('Enter a valid 10-digit mobile number', 'error');
        return;
      }
      try {
        await updateUserProfileDoc(state.currentUser.uid, { phone: digits });
        state.currentUser.phone = digits;
        document.getElementById('accountContact').textContent = `+91 ${digits}${
          state.currentUser.email ? ' • ' + state.currentUser.email : ''
        }`;
        showToast('Phone number saved to your profile!', 'success');
      } catch (err) {
        console.error('Save phone failed:', err);
        showToast('Could not save phone number.', 'error');
      }
    });
  }

  document.getElementById('accountGoMyAdsBtn').addEventListener('click', () => {
    hideModal('authModal');
    state.activeView = 'myads';
    renderAll();
  });

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    try {
      await logoutUser();
      hideModal('authModal');
      showToast('Logged out successfully');
    } catch (err) {
      showToast('Could not log out. Please try again.', 'error');
    }
  });

  // Mobile Bottom Nav listeners
  document.getElementById('bnavHomeBtn').addEventListener('click', () => {
    state.activeView = 'browse';
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document
    .getElementById('bnavChatsBtn')
    .addEventListener('click', () => openChatModal(null, showModal, openAuthModal));
  document.getElementById('bnavSellBtn').addEventListener('click', () => requireSignedInForSell());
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

  // Sync mobile/desktop header format & chat layout on resize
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

  // Ensure default controls match Nearby First
  state.locationScope = 'nearby';
  state.sortBy = 'nearest';
  document.getElementById('sortSelect').value = 'nearest';

  // Ensure Lucide icons render once the deferred CDN script finishes loading
  window.addEventListener('load', () => refreshIcons(), { once: true });

  // Render starter catalog immediately, then hydrate live Firebase data
  rebuildMergedListings();
  renderAll();
  attachFirebaseListeners();

  // Open shared seed listing immediately if present
  const params = new URLSearchParams(window.location.search);
  const sharedId = params.get('listing');
  if (sharedId && state.listings.some(l => l.id === sharedId)) {
    attachFirebaseListeners._sharedHandled = true;
    openDetailModal(sharedId);
  }
}

// Run immediately if DOMContentLoaded already fired (e.g., after top-level await in ES modules)
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
