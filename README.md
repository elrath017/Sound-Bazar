# SoundBazaar India

**SoundBazaar India** is a local, zero-commission marketplace web app for buying and selling pre-owned DJ sound equipment across India — including top speakers, dual 18" bass bins, amplifiers, mixers/controllers, lighting & truss rigs, and complete wedding DJ setups.

It is built as a fast, responsive, zero-build web app using semantic HTML5, Tailwind CSS, CSS custom properties, and modular ES Modules.

---

## Features

### Location-First Discovery
- Automatically prioritizes listings in **your city first → your state → across India**.
- Switch your location anytime from the header location pill or quick-switch city buttons (supports 14 Indian states and major DJ hubs).
- Choose between **Nearby First**, **My City Only**, **My State Only**, or **Pick State/City** filters.

### Smart Fuzzy Search
Handles real-world typos and DJ slang using weighted keyboard edit distance, phonetic matching, consonant skeletons, synonyms, and cached token indexes:
- **Spelling mistakes & phonetics:** `ahujaa`, `spekar`, `amplifire`, `pioner`
- **Short forms & missing vowels:** `spkr`, `amp`, `sub`, `cntrlr`
- **Common DJ terms:** `box`, `base`, `rig`, `wedding`
- **Missing spaces:** `jblspeaker`, `ahujabass`, `pioneermixer`

### Filters & Sorting
- Filter by category (**Top Speakers**, **Bass / Subwoofers**, **Amplifiers**, **Mixers & Controllers**, **Full DJ Setup**, **Lighting & Truss**).
- Filter by equipment condition (**Like New**, **Good**, **Fair**, **Needs Repair**) and max budget (under ₹25,000 to ₹3,00,000).
- Sort by **Nearest First**, **Price: Low to High**, **Price: High to Low**, or **Newest Listed**.
- On mobile, all filters and sort options live inside a clean bottom sheet with an active filter count badge.

### Listing Details & Direct Seller Contact
- Full photo preview, brand, condition badge, wattage/spec, seller description, location, and live relative timestamps (`Just now`, `3 hours ago`, `Yesterday`).
- **One-tap WhatsApp** button that pre-fills a message with the item title, price, and city.
- **Direct Phone Reveal** with click-to-call (`tel:`) and one-click copy.
- **Shareable Listing Links** (`?listing=<id>`) that open directly to the listing when visited.

### In-App Chat & Price Negotiation
- **Real-time cross-device chats** (marked **Live**) for user-posted listings via Cloud Firestore.
- Starter showcase listings support instant contextual demo auto-replies (accept, counter-offer, or decline).
- One-tap quick message chips (**₹ Make Offer**, *Is this available?*, *Can I test sound?*, *Best final price?*).
- Jump straight to WhatsApp from any thread or delete conversations you no longer need.

### Post, Edit & Delete Ads (Sell Gear)
- Post used DJ equipment with title, category, brand, price, negotiable toggle, condition, wattage/spec, state/city/area, seller name, phone number, and description.
- **Client-side photo optimization:** Uploaded images are automatically resized (max 800px) and JPEG-compressed so every photo fits safely inside Cloud Firestore on the free Spark tier.
- **Edit or Delete** your posted ads directly from the listing card or **My Ads** view, protected by an in-app delete confirmation dialog.

### Saved Gear & Accounts
- Bookmark listings to your **Saved** watchlist with live badge counts (synced to your account when signed in, or saved locally for guests).
- Sign in with **Google** or **Email/Password** via Firebase Authentication, save your 10-digit WhatsApp number in **My Account**, and track counts for your ads, saved items, and active chats.

### Performance, Security & Accessibility
- **XSS-safe rendering:** All dynamic text is HTML-escaped and image URLs are validated before rendering.
- **Keyboard & screen-reader friendly:** ARIA modal roles, `<label>` associations, `Enter`/`Space` card activation, `Escape` to close modals, body scroll lock, focus restoration, and `prefers-reduced-motion` support.
- **Lightweight assets:** Extracted, lazy-loaded JPEG images cached separately from the HTML shell.

---

## How to Use

### For Buyers
1. **Set your location:** Click the city pill in the top header (default: *Ranchi, Jharkhand*) and pick your state/city or tap a quick-switch city.
2. **Find gear:** Use the search bar (typos and slang work), tap a category pill, or narrow results by location scope, condition, budget, and sort order.
3. **Inspect & compare:** Click any listing card to view full specs, seller description, and location. Tap the **heart icon** to save favorites to **Saved**, or tap the **share icon** to copy a direct link.
4. **Contact & negotiate:**
   - Tap **Chat** to message the seller in-app, ask to test sound, or send a price offer via **₹ Make Offer**.
   - Tap **WhatsApp** to start a pre-filled WhatsApp chat.
   - Inside the listing modal, click **Show Number** to reveal, call, or copy the seller's phone number.

### For Sellers
1. **Sign in:** Click **Login** and sign in with **Google** or **Email/Password**.
2. **Post an ad:** Click **Sell Gear** (header/hero) or the centered **+** button on mobile.
3. **Add details:** Fill in the title, category, brand, price, condition, location, contact number, and description. Optionally upload a product photo (auto-compressed for Firestore; a category photo is used if left blank).
4. **Publish:** Click **Post Listing Free** — your ad publishes live to Firestore for all buyers with a **Your Ad** badge.
5. **Manage listings & replies:** Open **My Ads** to click **Edit**, **Delete** (with confirmation), or **Inbox** to read buyer chats on your listing.

### Demo & Live Cloud Persistence
SoundBazaar India is connected to **Firebase** (`soundbazaar-in-2026`, `asia-south1` Mumbai):
- **Accounts:** Real Email/Password & Google Sign-In via **Firebase Authentication**.
- **Listings & Photos:** User-posted ads (with auto-compressed JPEG photos) are stored in **Cloud Firestore** (`listings` collection) and sync live across all devices. The 12 starter showcase items remain seeded in `js/data.js`.
- **Saved Watchlist & Profile:** Synced to `users/{uid}` in Firestore when signed in (with `localStorage` fallback for signed-out guests).
- **In-App Chats:** Buyer–seller conversations on user-posted listings sync in real time via Firestore (`chats/{chatId}/messages`). Starter showcase listings keep instant contextual demo auto-replies.

> **Local Firebase config:** Copy `js/firebase-env.example.js` to `js/firebase-env.js` and fill in your Firebase Web App values. `js/firebase-env.js` is gitignored so API keys are never committed to Git. On Firebase Hosting, config loads automatically from `/__/firebase/init.json`.
>
> **When deploying to a live URL** (Netlify, Vercel, or GitHub Pages): add your hosted domain (for example `your-site.netlify.app` or `yourusername.github.io`, without `https://`) under **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works there.

---

## Project Structure

```text
Sound bazar/
├── index.html          # Semantic, accessible HTML5 shell with SEO & OG metadata
├── css/
│   └── styles.css      # Design tokens, hero styling, animations & accessibility
├── js/
│   ├── app.js          # App bootstrap, event delegation & shareable URL links
│   ├── data.js         # Indian locations, categories & seed listings
│   ├── state.js        # Centralized state (merged Firestore + local guest fallback)
│   ├── utils.js        # Escaping, INR/time formatting, photo compression & helpers
│   ├── search.js       # Cached fuzzy search engine
│   ├── render.js       # Safe DOM rendering for cards, badges & proximity groups
│   ├── chat.js         # Hybrid chat engine (live Firestore + demo seed replies)
│   ├── firebase-config.js  # Key-free Firebase Web SDK v11 loader
│   ├── firebase-env.example.js # Template for local gitignored js/firebase-env.js
│   ├── firebase-service.js # Auth, Firestore CRUD, watchlist & real-time chat listeners
│   └── modals.js       # Accessible modal lifecycle manager
├── assets/
│   ├── favicon.svg     # Vector brand icon
│   └── images/         # Category JPEG product photos
├── firebase.json       # Firebase Firestore & Auth config
├── firestore.rules     # Hardened Cloud Firestore security rules
├── firestore.indexes.json # Composite index for buyer-seller chat queries
├── .firebaserc         # Default Firebase project alias
├── netlify.toml        # Netlify headers, caching & SPA fallback
├── vercel.json         # Vercel headers, caching & SPA rewrites
└── .gitignore          # Repo-specific ignores
```

---

## Run Locally

Because the app uses native ES modules (`<script type="module">`), open it through a local HTTP server instead of double-clicking `index.html`:

**Node.js**
```bash
npx serve -s . -l 3000
```
Open: http://localhost:3000

**Python**
```bash
python -m http.server 8000
```
Open: http://localhost:8000

---

## Host for Free

- **Netlify Drop:** Drag the project folder onto https://app.netlify.com/drop for an instant HTTPS URL (`netlify.toml` is preconfigured).
- **Vercel:** Run `npx vercel --prod` or import the GitHub repo at https://vercel.com/new (`vercel.json` is preconfigured).
- **GitHub Pages:** Push to GitHub, then open **Settings → Pages → Deploy from a branch** → select `main` and `/ (root)`.
