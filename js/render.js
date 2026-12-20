// =========================================================================
// RENDERING (XSS-Safe Template Rendering)
// =========================================================================

import { CATEGORIES, CATEGORY_ICONS, INDIA_LOCATIONS } from './data.js?v=4';
import { getTotalChatCount, state } from './state.js?v=4';
import { getFilteredListings } from './search.js?v=4';
import {
  buildWhatsAppUrl,
  escapeHtml,
  formatINR,
  formatRelativeTime,
  getConditionBadgeClasses,
  getProximityBadgeMeta,
  getProximityTier,
  refreshIcons,
  sanitizeImageSrc
} from './utils.js?v=4';

export function renderHeaderBadges() {
  const locLabel = document.getElementById('headerLocationLabel');
  if (locLabel) {
    const isNarrow = window.innerWidth < 640;
    locLabel.textContent = isNarrow
      ? state.buyerLocation.city
      : `${state.buyerLocation.city}, ${state.buyerLocation.state}`;
  }

  const savedBadge = document.getElementById('savedCountBadge');
  if (savedBadge) {
    savedBadge.textContent = String(state.savedIds.size);
    savedBadge.classList.toggle('hidden', state.savedIds.size === 0);
  }

  const chatCount = getTotalChatCount();
  const chatBadge = document.getElementById('chatCountBadge');
  if (chatBadge) {
    chatBadge.textContent = String(chatCount);
    chatBadge.classList.toggle('hidden', chatCount === 0);
  }

  const savedBtn = document.getElementById('navSavedBtn');
  const myAdsBtn = document.getElementById('navMyAdsBtn');
  if (savedBtn) {
    savedBtn.classList.toggle('bg-orange-50', state.activeView === 'saved');
    savedBtn.classList.toggle('text-orange-700', state.activeView === 'saved');
  }
  if (myAdsBtn) {
    myAdsBtn.classList.toggle('bg-orange-50', state.activeView === 'myads');
    myAdsBtn.classList.toggle('text-orange-700', state.activeView === 'myads');
  }

  const authBtn = document.getElementById('authNavBtn');
  const authLabel = document.getElementById('authNavLabel');
  if (authBtn && authLabel) {
    if (state.currentUser) {
      const firstName = state.currentUser.name.split(/\s+/)[0];
      authLabel.textContent = firstName;
      authBtn.classList.add('bg-orange-50', 'border-orange-300', 'text-orange-700');
    } else {
      authLabel.textContent = 'Login';
      authBtn.classList.remove('bg-orange-50', 'border-orange-300', 'text-orange-700');
    }
  }

  // Mobile Bottom Nav sync
  const bChat = document.getElementById('bnavChatBadge');
  const bSaved = document.getElementById('bnavSavedBadge');
  if (bChat) {
    bChat.textContent = String(chatCount);
    bChat.classList.toggle('hidden', chatCount === 0);
  }
  if (bSaved) {
    bSaved.textContent = String(state.savedIds.size);
    bSaved.classList.toggle('hidden', state.savedIds.size === 0);
  }

  const bHome = document.getElementById('bnavHomeBtn');
  const bSavedBtn = document.getElementById('bnavSavedBtn');
  const bMyAdsBtn = document.getElementById('bnavMyAdsBtn');
  if (bHome && bSavedBtn && bMyAdsBtn) {
    bHome.className = `flex flex-col items-center justify-center gap-0.5 py-1 transition ${
      state.activeView === 'browse' ? 'text-orange-600 font-semibold' : 'text-slate-500 font-medium'
    }`;
    bSavedBtn.className = `relative flex flex-col items-center justify-center gap-0.5 py-1 transition ${
      state.activeView === 'saved' ? 'text-orange-600 font-semibold' : 'text-slate-500 font-medium'
    }`;
    bMyAdsBtn.className = `flex flex-col items-center justify-center gap-0.5 py-1 transition ${
      state.activeView === 'myads' ? 'text-orange-600 font-semibold' : 'text-slate-500 font-medium'
    }`;
  }

  const filterCount =
    (state.condition !== 'all' ? 1 : 0) +
    (state.maxPrice !== 'all' ? 1 : 0) +
    (state.sortBy !== 'nearest' ? 1 : 0);
  const mfBadge = document.getElementById('mobileFilterCountBadge');
  if (mfBadge) {
    mfBadge.textContent = String(filterCount);
    mfBadge.classList.toggle('hidden', filterCount === 0);
  }

  // Toggle compact hero strip: show only on default browse without active search
  const heroBanner = document.getElementById('heroBanner');
  if (heroBanner) {
    const showHero = state.activeView === 'browse' && !state.search.trim();
    heroBanner.classList.toggle('hidden', !showHero);
  }
}

export function renderCategoryPills() {
  const wrap = document.getElementById('categoryPills');
  if (!wrap) return;
  wrap.innerHTML = CATEGORIES.map(cat => {
    const active = state.category === cat;
    const iconName = CATEGORY_ICONS[cat] || 'tag';
    return `<button type="button" data-cat="${escapeHtml(cat)}" aria-pressed="${active}" class="cat-pill shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
      active
        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
        : 'bg-white text-slate-700 border-slate-200 hover:border-orange-300 hover:bg-orange-50/40 hover:text-orange-700'
    }">
      <i data-lucide="${iconName}" class="w-3.5 h-3.5 ${active ? 'text-orange-400' : 'text-slate-400'}"></i>
      <span>${escapeHtml(cat)}</span>
    </button>`;
  }).join('');
  refreshIcons(wrap);
}

export function renderLocationScopes() {
  document.querySelectorAll('.scope-btn').forEach(btn => {
    const active = btn.dataset.scope === state.locationScope;
    btn.setAttribute('aria-pressed', String(active));
    btn.className = `scope-btn px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition text-center whitespace-nowrap ${
      active ? 'bg-white text-orange-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
    }`;
  });
  const customBox = document.getElementById('customLocationFilters');
  if (customBox) {
    customBox.classList.toggle('hidden', state.locationScope !== 'custom');
  }
}

function createCardHTML(item, index = 0) {
  const badge = getProximityBadgeMeta(item, state.buyerLocation);
  const isSaved = state.savedIds.has(item.id);
  const waUrl = buildWhatsAppUrl(item);
  const safeImg = sanitizeImageSrc(item.image);
  const safeId = escapeHtml(item.id);
  const safeTitle = escapeHtml(item.title);
  const safeBrand = escapeHtml(item.brand);
  const safePower = escapeHtml(item.power || item.category);
  const safeCondition = escapeHtml(item.condition);
  const safeCity = escapeHtml(item.city);
  const safeArea = escapeHtml(item.area);
  const safeSeller = escapeHtml(item.sellerName);
  const timeLabel = escapeHtml(formatRelativeTime(item.postedAt, item.postedLabel));
  const condClasses = getConditionBadgeClasses(item.condition);

  return `
    <article class="listing-card group bg-white rounded-2xl border border-slate-200/90 hover:border-orange-300 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col cursor-pointer" data-id="${safeId}" tabindex="0" role="button" aria-label="View ${safeTitle}, ${formatINR(item.price)}">
      <div class="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        <img src="${safeImg}" alt="${safeTitle}" loading="${index < 4 ? 'eager' : 'lazy'}" decoding="async" class="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300" />
        <div class="card-img-scrim"></div>
        <span class="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 text-[9.5px] sm:text-[11px] font-semibold px-2 sm:px-2.5 py-0.5 rounded-full shadow-sm backdrop-blur-sm max-w-[calc(100%-3rem)] truncate ${badge.classes}">
          <span class="sm:hidden">${escapeHtml(safeCity)}</span>
          <span class="hidden sm:inline">${escapeHtml(badge.label)}</span>
        </span>
        <button type="button" class="card-save-btn absolute top-2 right-2 sm:top-2.5 sm:right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center transition active:scale-95 ${
          isSaved ? 'text-rose-600' : 'text-slate-500 hover:text-rose-500'
        }" data-id="${safeId}" aria-label="${isSaved ? 'Remove from Saved' : 'Save listing'}" aria-pressed="${isSaved}" title="${
          isSaved ? 'Remove from Saved' : 'Save listing'
        }">
          <i data-lucide="heart" class="w-3.5 h-3.5 sm:w-4 sm:h-4 ${isSaved ? 'fill-current' : ''}"></i>
        </button>
        <div class="absolute bottom-2 left-2 right-2 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 flex items-center justify-between gap-1 pointer-events-none">
          ${
            item.isUserAd
              ? `<span class="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider px-1.5 sm:px-2 py-0.5 rounded-md bg-orange-600 text-white shadow-sm">Your Ad</span>`
              : `<span class="hidden sm:inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-900/70 text-white backdrop-blur-sm items-center gap-1 truncate max-w-[75%]">
                   <i data-lucide="badge-check" class="w-3 h-3 text-emerald-400 shrink-0"></i>
                   <span class="truncate">${safeSeller}</span>
                 </span>`
          }
          ${
            item.negotiable
              ? `<span class="ml-auto text-[9.5px] sm:text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-50/95 text-emerald-800 border border-emerald-200/70 shrink-0">Neg.</span>`
              : ''
          }
        </div>
      </div>

      <div class="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between gap-2 sm:gap-2.5">
        <div>
          <div class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1">
            <div class="text-[15px] sm:text-lg font-extrabold font-display tracking-tight text-slate-900 leading-tight">${formatINR(item.price)}</div>
            <span class="text-[9.5px] sm:text-[11px] font-semibold px-1.5 sm:px-2 py-0.5 rounded-md border shrink-0 ${condClasses}">${safeCondition}</span>
          </div>
          <h3 class="font-semibold text-[12px] sm:text-sm text-slate-900 mt-1 sm:mt-1.5 line-clamp-2 group-hover:text-orange-700 transition leading-snug">${safeTitle}</h3>
          <div class="text-[10.5px] sm:text-xs text-slate-500 mt-1 flex items-center gap-1 truncate">
            <span class="font-medium text-slate-600 truncate">${safeBrand}</span>
            <span aria-hidden="true">•</span>
            <span class="truncate">${safePower}</span>
          </div>
        </div>

        <div class="space-y-2 pt-2 border-t border-slate-100">
          <div class="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] text-slate-500">
            <span class="truncate flex items-center gap-1 min-w-0">
              <i data-lucide="map-pin" class="w-3 h-3 text-orange-500 shrink-0"></i>
              <span class="truncate">${safeCity}<span class="hidden sm:inline">, ${safeArea}</span></span>
            </span>
            <span class="shrink-0 hidden sm:inline">${timeLabel}</span>
          </div>

          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" class="card-chat-btn py-2 sm:py-1.5 px-1.5 sm:px-2.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 font-semibold text-[11px] sm:text-xs flex items-center justify-center gap-1 transition whitespace-nowrap" data-id="${safeId}">
              <i data-lucide="message-circle" class="w-3.5 h-3.5 shrink-0"></i>
              <span>${item.isUserAd ? 'Inbox' : 'Chat'}</span>
            </button>
            <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="card-wa-btn py-2 sm:py-1.5 px-1.5 sm:px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-[11px] sm:text-xs flex items-center justify-center gap-1 transition whitespace-nowrap" aria-label="Chat on WhatsApp">
              <i data-lucide="phone-forwarded" class="w-3.5 h-3.5 shrink-0"></i>
              <span class="sm:hidden">WA</span>
              <span class="hidden sm:inline">WhatsApp</span>
            </a>
          </div>

          ${
            item.isUserAd
              ? `
                <div class="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button type="button" class="card-edit-btn py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition flex items-center justify-center gap-1" data-id="${safeId}">
                    <i data-lucide="pencil" class="w-3 h-3"></i>
                    <span>Edit</span>
                  </button>
                  <button type="button" class="card-delete-btn py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition flex items-center justify-center gap-1" data-id="${safeId}">
                    <i data-lucide="trash-2" class="w-3 h-3"></i>
                    <span>Delete</span>
                  </button>
                </div>
              `
              : ''
          }
        </div>
      </div>
    </article>
  `;
}

export function renderListings() {
  const container = document.getElementById('listingsContainer');
  const titleEl = document.getElementById('mainViewTitle');
  const subEl = document.getElementById('mainViewSubtitle');
  const countEl = document.getElementById('resultsCountPill');
  const resetBtn = document.getElementById('resetFiltersBtn');
  if (!container) return;

  const items = getFilteredListings();

  if (countEl) {
    countEl.textContent = `${items.length} listing${items.length === 1 ? '' : 's'}`;
  }

  const hasActiveFilters =
    state.category !== 'All Gear' ||
    state.search.trim() !== '' ||
    state.condition !== 'all' ||
    state.maxPrice !== 'all' ||
    state.locationScope !== 'nearby' ||
    state.activeView !== 'browse';

  if (resetBtn) {
    resetBtn.classList.toggle('hidden', !hasActiveFilters);
  }

  if (titleEl && subEl) {
    if (state.activeView === 'saved') {
      titleEl.textContent = 'Your Saved DJ Gear';
      subEl.textContent = 'Items you bookmarked to compare or contact later.';
    } else if (state.activeView === 'myads') {
      titleEl.textContent = 'My Posted Ads';
      subEl.textContent = 'Edit or manage the speakers and sound systems you listed on SoundBazaar.';
    } else if (state.locationScope === 'city') {
      titleEl.textContent = `DJ Gear in ${state.buyerLocation.city}`;
      subEl.textContent = `Filtered to local sellers inside ${state.buyerLocation.city}, ${state.buyerLocation.state}.`;
    } else if (state.locationScope === 'state') {
      titleEl.textContent = `DJ Gear in ${state.buyerLocation.state}`;
      subEl.textContent = `Showing ${state.buyerLocation.city} sellers first, followed by other cities in ${state.buyerLocation.state}.`;
    } else if (state.locationScope === 'custom') {
      const locStr =
        state.customCity !== 'All Cities'
          ? `${state.customCity}, ${state.customState}`
          : state.customState === 'All States'
            ? 'All India'
            : state.customState;
      titleEl.textContent = `DJ Gear in ${locStr}`;
      subEl.textContent = 'Filtered by your selected Indian state and city.';
    } else {
      titleEl.textContent = `Local DJ Gear Near ${state.buyerLocation.city}, ${state.buyerLocation.state}`;
      subEl.textContent = state.lastSearchFuzzyUsed
        ? `Showing smart matches for "${state.search.trim()}"${
            state.lastSearchMatchedTerms ? ` (matched: ${state.lastSearchMatchedTerms})` : ''
          } • Nearest sellers shown first.`
        : `Default proximity order: ${state.buyerLocation.city} first → ${state.buyerLocation.state} → All India.`;
    }
  }

  if (items.length === 0) {
    const emptyHeading =
      state.activeView === 'myads'
        ? "You haven't posted any DJ gear yet"
        : state.activeView === 'saved'
          ? 'No saved gear yet'
          : 'No matching DJ gear found';
    const emptyDesc =
      state.activeView === 'myads'
        ? 'Click "Sell Gear" to list your old speakers, bass bins, or amplifiers for free.'
        : state.activeView === 'saved'
          ? 'Tap the heart icon on any listing to save it here for quick comparison.'
          : 'Try expanding your location filter to State or All India, or clearing your search filters.';

    container.innerHTML = `
      <div class="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-lg mx-auto shadow-sm">
        <div class="w-14 h-14 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-4 border border-orange-100">
          <i data-lucide="${state.activeView === 'saved' ? 'heart' : 'speaker'}" class="w-7 h-7"></i>
        </div>
        <h3 class="font-bold font-display text-slate-900 text-lg">${escapeHtml(emptyHeading)}</h3>
        <p class="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">${escapeHtml(emptyDesc)}</p>
        <div class="mt-5 flex items-center justify-center gap-2">
          ${
            state.activeView === 'myads'
              ? `<button id="emptySellBtn" type="button" class="px-5 py-2.5 rounded-xl bg-orange-600 text-white text-xs sm:text-sm font-semibold hover:bg-orange-700 shadow-sm transition inline-flex items-center gap-1.5">
                   <i data-lucide="plus" class="w-4 h-4"></i>
                   <span>Post Your First Ad</span>
                 </button>`
              : `<button id="emptyResetBtn" type="button" class="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 shadow-sm transition">Show All Nearby Gear</button>`
          }
        </div>
      </div>
    `;
    refreshIcons(container);
    return;
  }

  // Grouped proximity sections for browse + nearest sort + nearby/state scope
  if (
    state.activeView === 'browse' &&
    state.sortBy === 'nearest' &&
    (state.locationScope === 'nearby' || state.locationScope === 'state')
  ) {
    const cityItems = items.filter(i => getProximityTier(i, state.buyerLocation) === 0);
    const stateItems = items.filter(i => getProximityTier(i, state.buyerLocation) === 1);
    const otherItems = items.filter(i => getProximityTier(i, state.buyerLocation) === 2);

    const sections = [];
    if (cityItems.length) {
      sections.push({
        title: `In Your City — ${state.buyerLocation.city}`,
        badge: `${cityItems.length} local`,
        dotClass: 'bg-emerald-500 ring-4 ring-emerald-100',
        items: cityItems
      });
    }
    if (stateItems.length) {
      sections.push({
        title: `More in ${state.buyerLocation.state}`,
        badge: `${stateItems.length} in state`,
        dotClass: 'bg-sky-500 ring-4 ring-sky-100',
        items: stateItems
      });
    }
    if (otherItems.length && state.locationScope === 'nearby') {
      sections.push({
        title: 'Other Cities Across India',
        badge: `${otherItems.length} listing${otherItems.length === 1 ? '' : 's'}`,
        dotClass: 'bg-slate-400 ring-4 ring-slate-200',
        items: otherItems
      });
    }

    container.innerHTML = sections
      .map(
        sec => `
        <section class="space-y-3.5">
          <div class="flex items-center gap-2.5">
            <span class="w-2.5 h-2.5 rounded-full shrink-0 ${sec.dotClass}"></span>
            <h2 class="text-sm sm:text-base font-bold font-display text-slate-900">${escapeHtml(sec.title)}</h2>
            <span class="text-[11px] font-semibold text-slate-600 bg-slate-200/75 px-2.5 py-0.5 rounded-full">${escapeHtml(sec.badge)}</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            ${sec.items.map((item, idx) => createCardHTML(item, idx)).join('')}
          </div>
        </section>
      `
      )
      .join('');
  } else {
    container.innerHTML = `
      <div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
        ${items.map((item, idx) => createCardHTML(item, idx)).join('')}
      </div>
    `;
  }

  refreshIcons(container);
}

export function renderHeroStats() {
  const listingsStat = document.getElementById('heroStatListings');
  const statesStat = document.getElementById('heroStatStates');
  if (listingsStat) listingsStat.textContent = `${state.listings.length}+`;
  if (statesStat) statesStat.textContent = `${Object.keys(INDIA_LOCATIONS).length}`;
}

export function renderAll() {
  renderHeaderBadges();
  renderHeroStats();
  renderCategoryPills();
  renderLocationScopes();
  renderListings();
  refreshIcons();
}
