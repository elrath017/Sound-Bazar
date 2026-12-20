# SoundBazaar India — Local DJ Sound System Marketplace

A modern, zero-build, responsive marketplace web app for buying and selling used DJ sound gear across India — speakers, dual 18" bass bins, amplifiers, mixers/controllers, lighting truss rigs, and full wedding setups.

## Project Structure

```text
Sound bazar/
├── index.html          # Semantic, accessible HTML5 shell with SEO & OG metadata
├── css/
│   └── styles.css      # Custom design tokens, hero textures, animations & accessibility styles
├── js/
│   ├── app.js          # Application bootstrap, event delegation & URL sharing
│   ├── data.js         # Indian cities/states directory, categories & seed listings
│   ├── state.js        # Centralized state & safe localStorage persistence
│   ├── utils.js        # HTML escaping, INR formatting, photo compression & helpers
│   ├── search.js       # Cached fuzzy search engine (typos, phonetics, synonyms, merged words)
│   ├── render.js       # Safe DOM rendering for cards, proximity groups & badges
│   ├── chat.js         # In-built buyer–seller chat & price negotiation drawer
│   └── modals.js       # Accessible modal stack (Escape, scroll lock, focus restore)
├── assets/
│   ├── favicon.svg     # Vector brand icon
│   └── images/         # Extracted, cacheable JPEG product photos
├── netlify.toml        # Netlify headers, caching & SPA fallback
├── vercel.json         # Vercel headers, caching & SPA rewrites
└── .gitignore          # Ignore OS, editor, log, and CLI cache files
```

## Key Features

- **Location-first discovery:** Prioritizes sellers in your city → your state → across India, with quick city switching and custom state/city filters.
- **Smart fuzzy search:** Handles typos, missing vowels, phonetic spellings (`spekar`, `amplifire`, `ahujaa`), DJ slang (`box`, `base`, `rig`), and merged words (`jblspeaker`).
- **In-app chat & offers:** Built-in thread drawer with quick chips, price negotiation offers, contextual auto-replies, and thread deletion.
- **Post, edit & delete ads:** Full listing CRUD with client-side photo resizing/compression (prevents `localStorage` overflow) and an in-app delete confirmation dialog.
- **Shareable listing links:** Copy a direct `?listing=<id>` URL that opens the item automatically on load.
- **Hardened & accessible:** All dynamic templates escape user input (XSS protection), valid Tailwind v3 classes, ARIA modal semantics, keyboard `Escape`/Enter support, and reduced-motion styles.

## 1. Run Locally

> **Note:** Because the app uses native ES modules (`<script type="module">`), open it through a local HTTP server rather than double-clicking `index.html`.

### Option A: Node.js
```bash
npx serve -s . -l 3000
```
Open: http://localhost:3000

### Option B: Python
```bash
python3 -m http.server 8000
# Windows: python -m http.server 8000
```
Open: http://localhost:8000

## 2. Host for Free

### Option A: Netlify Drop (Fastest — no Git required)
1. Go to https://app.netlify.com/drop
2. Drag and drop this folder onto the page.
3. Get an instant live HTTPS URL.

### Option B: Vercel CLI
```bash
npx vercel --prod
```

### Option C: GitHub Pages
```bash
git init
git add .
git commit -m "Upgrade SoundBazaar India to modular v2"
git branch -M main
git remote add origin https://github.com/<your-username>/soundbazaar-india.git
git push -u origin main
```
Then open Repository → Settings → Pages → Deploy from `main` branch (`/root`).
