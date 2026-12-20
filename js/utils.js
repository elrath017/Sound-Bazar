// =========================================================================
// HELPERS & SECURITY UTILITIES
// =========================================================================

import { INDIA_LOCATIONS } from './data.js?v=4';

const inrFormatter = new Intl.NumberFormat('en-IN');

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

/**
 * Safely escape user-controlled strings before inserting into HTML templates.
 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => HTML_ESCAPE_MAP[ch]);
}

/**
 * Allow only safe image URLs (relative asset paths, http(s), or data:image).
 */
export function sanitizeImageSrc(src, fallback = 'assets/images/top-speakers.jpg') {
  const value = String(src || '').trim();
  if (!value) return fallback;
  if (/^(assets\/|https?:\/\/|data:image\/(jpeg|jpg|png|webp|gif);base64,)/i.test(value)) {
    return value;
  }
  return fallback;
}

export function formatINR(amount) {
  return '₹' + inrFormatter.format(Number(amount) || 0);
}

export function formatRelativeTime(timestamp, fallbackLabel = 'Recently') {
  const ts = Number(timestamp);
  if (!ts || Number.isNaN(ts)) return fallbackLabel;
  const diffMs = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} week${weeks === 1 ? '' : 's'} ago`;
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function getConditionBadgeClasses(condition) {
  switch (condition) {
    case 'Like New':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
    case 'Good':
      return 'bg-sky-50 text-sky-700 border-sky-200/80';
    case 'Fair':
      return 'bg-amber-50 text-amber-800 border-amber-200/80';
    case 'Needs Repair':
      return 'bg-rose-50 text-rose-700 border-rose-200/80';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function getProximityTier(listing, buyerLocation) {
  const bCity = buyerLocation.city.trim().toLowerCase();
  const bState = buyerLocation.state.trim().toLowerCase();
  if (
    listing.city.trim().toLowerCase() === bCity &&
    listing.state.trim().toLowerCase() === bState
  ) {
    return 0; // Same City
  }
  if (listing.state.trim().toLowerCase() === bState) {
    return 1; // Same State
  }
  return 2; // Other State
}

export function getProximityBadgeMeta(listing, buyerLocation) {
  const tier = getProximityTier(listing, buyerLocation);
  if (tier === 0) {
    return {
      tier: 0,
      label: `In Your City • ${listing.city}`,
      classes: 'bg-emerald-600/95 text-white border border-emerald-500/40'
    };
  }
  if (tier === 1) {
    return {
      tier: 1,
      label: `In ${listing.state} • ${listing.city}`,
      classes: 'bg-slate-900/80 text-white border border-white/15'
    };
  }
  return {
    tier: 2,
    label: `${listing.city}, ${listing.state}`,
    classes: 'bg-white/95 text-slate-700 border border-slate-200/80'
  };
}

export function formatPhoneDisplay(phone) {
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return digits ? `+91 ${digits}` : 'Unavailable';
}

export function buildWhatsAppUrl(listing) {
  const cleanPhone = String(listing.phone || '').replace(/\D/g, '').slice(-10);
  const msg = `Hi ${listing.sellerName}, I saw your "${listing.title}" listed for ${formatINR(listing.price)} on SoundBazaar (${listing.city}). Is it still available?`;
  return `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`;
}

export function getInitials(name) {
  const initials = String(name || 'DJ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0] || '')
    .join('')
    .toUpperCase();
  return initials || 'DJ';
}

let toastTimer = null;
export function showToast(msg, variant = 'default') {
  const el = document.getElementById('toast');
  const txt = document.getElementById('toastText');
  const icon = document.getElementById('toastIcon');
  if (!el || !txt) return;

  txt.textContent = msg;
  el.classList.remove('hidden', 'bg-slate-900', 'bg-emerald-700', 'bg-rose-700');
  if (variant === 'success') {
    el.classList.add('bg-emerald-700');
    if (icon) icon.setAttribute('data-lucide', 'check-circle-2');
  } else if (variant === 'error') {
    el.classList.add('bg-rose-700');
    if (icon) icon.setAttribute('data-lucide', 'alert-circle');
  } else {
    el.classList.add('bg-slate-900');
    if (icon) icon.setAttribute('data-lucide', 'info');
  }

  if (window.lucide) window.lucide.createIcons({ nodes: [el] });

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('hidden');
  }, 2900);
}

export function copyText(text, successMsg = 'Copied to clipboard!') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => showToast(successMsg, 'success'))
      .catch(() => fallbackCopy(text, successMsg));
  } else {
    fallbackCopy(text, successMsg);
  }
}

function fallbackCopy(text, successMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(successMsg, 'success');
  } catch {
    showToast(`Copy: ${text}`);
  }
  document.body.removeChild(ta);
}

export function debounce(fn, delay = 120) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function populateStateSelect(selectEl, selectedState, includeAll = false) {
  if (!selectEl) return;
  selectEl.innerHTML = '';
  if (includeAll) {
    const opt = document.createElement('option');
    opt.value = 'All States';
    opt.textContent = 'All India';
    selectEl.appendChild(opt);
  }
  Object.keys(INDIA_LOCATIONS)
    .sort()
    .forEach(st => {
      const opt = document.createElement('option');
      opt.value = st;
      opt.textContent = st;
      if (st === selectedState) opt.selected = true;
      selectEl.appendChild(opt);
    });
}

export function populateCitySelect(selectEl, stateName, selectedCity, includeAll = false) {
  if (!selectEl) return;
  selectEl.innerHTML = '';
  if (includeAll) {
    const opt = document.createElement('option');
    opt.value = 'All Cities';
    opt.textContent = stateName === 'All States' ? 'All Cities' : `All in ${stateName}`;
    selectEl.appendChild(opt);
  }
  const cities = INDIA_LOCATIONS[stateName] || [];
  cities.forEach(ct => {
    const opt = document.createElement('option');
    opt.value = ct;
    opt.textContent = ct;
    if (ct === selectedCity) opt.selected = true;
    selectEl.appendChild(opt);
  });
}

/**
 * Resize and compress an uploaded image file to JPEG data URL so it fits safely in Firestore (~<380 KB).
 */
export function compressImageFile(file, maxDimension = 800, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Image is too large. Please choose a photo under 10 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not process the selected image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 350000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.52);
        }
        if (dataUrl.length > 420000) {
          reject(new Error('Compressed photo is still too large. Please pick a simpler/smaller photo.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function refreshIcons(scope = document) {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons(scope === document ? undefined : { nodes: [scope] });
  }
}
