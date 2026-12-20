// =========================================================================
// IN-BUILT CHAT & PRICE OFFER ENGINE
// =========================================================================

import { state, savePersisted } from './state.js';
import {
  buildWhatsAppUrl,
  escapeHtml,
  formatINR,
  refreshIcons,
  sanitizeImageSrc,
  showToast
} from './utils.js';
import { renderHeaderBadges } from './render.js';

function ensureThread(listingId) {
  if (!state.chats[listingId]) {
    const item = state.listings.find(l => l.id === listingId);
    state.chats[listingId] = [
      {
        sender: 'seller',
        text: `Namaste! Thanks for checking out my ${
          item ? item.title : 'DJ gear'
        }. You can ask about coil condition, wattage, or schedule a live sound test in ${
          item ? item.city : 'our shop'
        }.`,
        time: 'Just now'
      }
    ];
    savePersisted();
  }
}

export function openChatModal(listingId = null, onOpen) {
  if (listingId) {
    ensureThread(listingId);
    state.activeChatId = listingId;
  } else if (!state.activeChatId || !state.chats[state.activeChatId]) {
    const ids = Object.keys(state.chats).filter(id => state.listings.some(l => l.id === id));
    state.activeChatId = ids.length ? ids[0] : null;
  }

  if (typeof onOpen === 'function') onOpen('chatModal');
  renderChatUI();
}

export function renderChatUI() {
  const threadList = document.getElementById('chatThreadList');
  if (!threadList) return;

  // Clean up orphaned threads if a listing was deleted
  const ids = Object.keys(state.chats).filter(id => state.listings.some(l => l.id === id));

  if (ids.length === 0) {
    threadList.innerHTML = `<div class="p-6 text-center text-xs text-slate-500 leading-relaxed">No active chats yet.<br/>Click <strong>Chat</strong> on any DJ listing to message a seller directly.</div>`;
  } else {
    threadList.innerHTML = ids
      .map(id => {
        const item = state.listings.find(l => l.id === id);
        if (!item) return '';
        const msgs = state.chats[id] || [];
        const last = msgs[msgs.length - 1];
        const active = state.activeChatId === id;
        const safeId = escapeHtml(id);
        return `
          <div class="chat-thread-row flex items-center gap-1 pr-2 transition ${
            active ? 'bg-orange-50 border-l-4 border-l-orange-500' : 'hover:bg-slate-100 bg-white'
          }">
            <button type="button" class="chat-thread-item flex-1 min-w-0 text-left p-3 flex items-center gap-2.5" data-id="${safeId}">
              <img src="${sanitizeImageSrc(item.image)}" alt="" class="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0" />
              <div class="min-w-0 flex-1">
                <div class="font-bold text-xs text-slate-900 truncate">${escapeHtml(item.sellerName)}</div>
                <div class="text-[11px] font-medium text-orange-700 truncate">${escapeHtml(item.title)}</div>
                <div class="text-[11px] text-slate-500 truncate mt-0.5">${escapeHtml(last ? last.text : '')}</div>
              </div>
            </button>
            <button type="button" class="chat-delete-thread p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0" data-id="${safeId}" title="Delete conversation" aria-label="Delete conversation with ${escapeHtml(item.sellerName)}">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        `;
      })
      .join('');
  }

  const mainPane = document.getElementById('chatMainPane');
  const sidebar = document.getElementById('chatSidebar');
  const composer = document.getElementById('chatComposerWrap');
  const msgsArea = document.getElementById('chatMessagesArea');
  const waJump = document.getElementById('chatWhatsappJump');
  const thumb = document.getElementById('chatListingThumb');

  const activeItem = state.activeChatId
    ? state.listings.find(l => l.id === state.activeChatId)
    : null;

  if (activeItem) {
    if (window.innerWidth < 640) {
      sidebar.classList.add('hidden');
      mainPane.classList.remove('hidden');
      mainPane.classList.add('flex');
    } else {
      sidebar.classList.remove('hidden');
      mainPane.classList.remove('hidden');
      mainPane.classList.add('flex');
    }
    thumb.src = sanitizeImageSrc(activeItem.image);
    thumb.classList.remove('hidden');
    document.getElementById('chatSellerHeader').textContent = `${activeItem.sellerName} • ${activeItem.city}`;
    document.getElementById('chatListingSubheader').textContent = `${activeItem.title} (${formatINR(activeItem.price)})`;
    waJump.href = buildWhatsAppUrl(activeItem);
    waJump.classList.remove('hidden');
    waJump.classList.add('inline-flex');
    composer.classList.remove('hidden');

    const msgs = state.chats[state.activeChatId] || [];
    msgsArea.innerHTML = msgs
      .map(m => {
        const isBuyer = m.sender === 'buyer';
        return `
          <div class="flex ${isBuyer ? 'justify-end' : 'justify-start'}">
            <div class="max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${
              isBuyer
                ? 'bg-orange-600 text-white rounded-br-sm'
                : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
            }">
              ${
                m.offerAmount
                  ? `<div class="text-[11px] font-bold uppercase tracking-wider mb-0.5 ${
                      isBuyer ? 'text-orange-100' : 'text-emerald-700'
                    }">Price Offer: ${formatINR(m.offerAmount)}</div>`
                  : ''
              }
              <div class="leading-relaxed break-words">${escapeHtml(m.text)}</div>
              <div class="text-[10px] mt-1 ${
                isBuyer ? 'text-orange-100 text-right' : 'text-slate-400'
              }">${escapeHtml(m.time)}</div>
            </div>
          </div>
        `;
      })
      .join('');
    msgsArea.scrollTop = msgsArea.scrollHeight;
  } else {
    if (window.innerWidth < 640) {
      sidebar.classList.remove('hidden');
      mainPane.classList.add('hidden');
      mainPane.classList.remove('flex');
    }
    thumb.classList.add('hidden');
    waJump.classList.add('hidden');
    waJump.classList.remove('inline-flex');
    composer.classList.add('hidden');
    document.getElementById('chatSellerHeader').textContent = 'Select a conversation';
    document.getElementById('chatListingSubheader').textContent = 'Start chatting from any DJ listing';
    msgsArea.innerHTML = `<div class="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 gap-2 p-6">
      <i data-lucide="messages-square" class="w-8 h-8 text-slate-300"></i>
      <span>Select a seller thread to start chatting or making offers.</span>
    </div>`;
  }

  renderHeaderBadges();
  refreshIcons(document.getElementById('chatModal'));
}

export function deleteChatThread(listingId) {
  delete state.chats[listingId];
  if (state.activeChatId === listingId) {
    const remaining = Object.keys(state.chats).filter(id =>
      state.listings.some(l => l.id === id)
    );
    state.activeChatId = remaining.length ? remaining[0] : null;
  }
  savePersisted();
  renderChatUI();
  showToast('Conversation removed');
}

export function sendBuyerMessage(text, offerAmount = null) {
  if (!state.activeChatId || !text.trim()) return;
  const listingId = state.activeChatId;
  const item = state.listings.find(l => l.id === listingId);
  if (!item) return;

  const nowTime = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit'
  });

  state.chats[listingId].push({
    sender: 'buyer',
    text: text.trim(),
    offerAmount,
    time: nowTime
  });
  savePersisted();
  renderChatUI();

  // Contextual demo seller auto-reply
  setTimeout(() => {
    if (!state.chats[listingId]) return;
    let reply = `Yes, it's available in ${item.area}, ${item.city}. You can visit for a full sound check anytime between 11 AM and 7 PM.`;
    const lower = text.toLowerCase();
    if (offerAmount) {
      const minAcceptable = Math.round(item.price * 0.85);
      if (offerAmount >= item.price) {
        reply = `Deal! ${formatINR(offerAmount)} works for me. Shall we connect on WhatsApp or call to fix pickup time in ${item.city}?`;
      } else if (offerAmount >= minAcceptable && item.negotiable) {
        const counter = Math.round((offerAmount + item.price) / 2 / 500) * 500;
        reply = `Thanks for the offer! Since the drivers are in great shape, I can come down to ${formatINR(counter)} if you pick up locally in ${item.city}.`;
      } else {
        reply = `${formatINR(offerAmount)} is a bit too low for this ${item.brand} unit. Best I can do is ${formatINR(Math.round((item.price * 0.92) / 500) * 500)}.`;
      }
    } else if (lower.includes('test') || lower.includes('sound')) {
      reply = `Definitely! Bring your own pen drive or mixer if you want — we have an amp ready for live testing at ${item.area}, ${item.city}.`;
    } else if (lower.includes('price') || lower.includes('final')) {
      reply = item.negotiable
        ? `Listed at ${formatINR(item.price)}, slightly negotiable after you inspect and test the sound in person.`
        : `Price is fixed at ${formatINR(item.price)} as it is almost brand new.`;
    }

    state.chats[listingId].push({
      sender: 'seller',
      text: reply,
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    });
    savePersisted();

    const chatModal = document.getElementById('chatModal');
    if (chatModal && !chatModal.classList.contains('hidden')) {
      renderChatUI();
    } else {
      renderHeaderBadges();
      showToast(`New reply from ${item.sellerName}`, 'success');
    }
  }, 650);
}
