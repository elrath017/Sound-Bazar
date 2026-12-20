// =========================================================================
// ADVANCED FUZZY SEARCH ENGINE (Cached Index, Keyboard, Phonetic, Skeleton)
// =========================================================================

import { state } from './state.js?v=4';
import { getProximityTier } from './utils.js?v=4';

const DJ_SYNONYMS = {
  spkr: ['speaker', 'speakers', 'top'],
  spekr: ['speaker', 'speakers', 'top'],
  speker: ['speaker', 'speakers', 'top'],
  spekar: ['speaker', 'speakers', 'top'],
  spiker: ['speaker', 'speakers', 'top'],
  box: ['speaker', 'cabinet', 'bass'],
  boxes: ['speakers', 'cabinet', 'bass'],
  top: ['top', 'speaker', 'speakers'],
  tops: ['top', 'speakers'],
  amp: ['amplifier', 'amplifiers', 'amp'],
  amps: ['amplifier', 'amplifiers', 'amp'],
  ampli: ['amplifier', 'amplifiers'],
  amplifire: ['amplifier', 'amplifiers'],
  amplifer: ['amplifier', 'amplifiers'],
  amplfr: ['amplifier', 'amplifiers'],
  mashin: ['amplifier'],
  machine: ['amplifier'],
  sub: ['subwoofer', 'subwoofers', 'bass'],
  subs: ['subwoofer', 'subwoofers', 'bass'],
  wofer: ['subwoofer', 'woofer', 'bass'],
  woofer: ['subwoofer', 'bass'],
  subwofer: ['subwoofer', 'bass'],
  sbwfr: ['subwoofer', 'bass'],
  buss: ['bass', 'subwoofer'],
  base: ['bass', 'subwoofer'],
  bin: ['bass', 'subwoofer', 'cabinet'],
  mikser: ['mixer', 'mixers', 'controller'],
  mixr: ['mixer', 'mixers', 'controller'],
  mixer: ['mixer', 'mixers', 'controller'],
  deck: ['controller', 'mixer'],
  console: ['controller', 'mixer'],
  controler: ['controller', 'controllers', 'mixer'],
  cntrlr: ['controller', 'controllers', 'mixer'],
  lite: ['lighting', 'lights', 'par', 'sharpy'],
  liting: ['lighting', 'lights'],
  light: ['lighting', 'lights', 'par', 'sharpy'],
  lights: ['lighting', 'lights', 'par', 'sharpy'],
  trus: ['truss', 'lighting'],
  sharpi: ['sharpy', 'lighting'],
  rig: ['setup', 'full', 'rig'],
  set: ['setup', 'full', 'rig'],
  system: ['setup', 'full', 'rig'],
  wedding: ['wedding', 'full', 'setup'],
  weding: ['wedding', 'full', 'setup'],
  ahujaa: ['ahuja'],
  ahujha: ['ahuja'],
  ahja: ['ahuja'],
  pioner: ['pioneer'],
  pioneir: ['pioneer'],
  pnr: ['pioneer'],
  stagemaster: ['studiomaster'],
  studiomastr: ['studiomaster'],
  stdmstr: ['studiomaster']
};

const QWERTY_NEIGHBORS = {
  q: 'wa', w: 'qase', e: 'wsdr', r: 'edft', t: 'rfgy', y: 'tghu', u: 'yhji', i: 'ujko', o: 'iklp', p: 'ol',
  a: 'qwsz', s: 'awedxz', d: 'serfcx', f: 'drtgvc', g: 'ftyhbv', h: 'gyujnb', j: 'huikmn', k: 'jiolm', l: 'kop',
  z: 'asx', x: 'zsdc', c: 'xdfv', v: 'cfgb', b: 'vghn', n: 'bhjm', m: 'njk'
};

// WeakMap cache prevents rebuilding token indexes on every keystroke
const indexCache = new WeakMap();

function isKeyboardAdjacent(a, b) {
  return Boolean(QWERTY_NEIGHBORS[a] && QWERTY_NEIGHBORS[a].includes(b));
}

function collapseRepeats(str) {
  return str.replace(/(.)\1+/g, '$1');
}

function phoneticNormalize(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/[cq]/g, 'k')
    .replace(/z/g, 's')
    .replace(/w/g, 'v')
    .replace(/x/g, 'ks')
    .replace(/ee|ea|ie|y/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/ae|ai|ay/g, 'e')
    .replace(/(.)\1+/g, '$1');
}

function consonantSkeleton(str) {
  const clean = str.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean.length <= 2) return clean;
  return clean[0] + clean.slice(1).replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
}

function weightedEditDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      let subCost = 1;
      if (a[i - 1] === b[j - 1]) {
        subCost = 0;
      } else if (isKeyboardAdjacent(a[i - 1], b[j - 1])) {
        subCost = 0.55;
      }
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + subCost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 0.65);
      }
    }
  }
  return d[m][n];
}

function bigramDice(a, b) {
  if (a.length < 2 || b.length < 2) return 0;
  const bgA = new Map();
  for (let i = 0; i < a.length - 1; i++) {
    const g = a.slice(i, i + 2);
    bgA.set(g, (bgA.get(g) || 0) + 1);
  }
  let inter = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const g = b.slice(i, i + 2);
    const c = bgA.get(g) || 0;
    if (c > 0) {
      inter++;
      bgA.set(g, c - 1);
    }
  }
  return (2 * inter) / (a.length - 1 + (b.length - 1));
}

function getListingIndex(item) {
  const cached = indexCache.get(item);
  if (cached) return cached;

  const fields = [
    { text: item.title, weight: 1.0 },
    { text: item.brand, weight: 0.98 },
    { text: item.category, weight: 0.92 },
    { text: item.city, weight: 0.92 },
    { text: item.power, weight: 0.88 },
    { text: item.state, weight: 0.86 },
    { text: item.area, weight: 0.82 },
    { text: item.sellerName, weight: 0.78 },
    { text: item.description, weight: 0.6 }
  ];

  const entries = [];
  for (const f of fields) {
    const rawWords = String(f.text || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    for (let i = 0; i < rawWords.length; i++) {
      const w = rawWords[i];
      entries.push({
        word: w,
        collapsed: collapseRepeats(w),
        phon: phoneticNormalize(w),
        skel: consonantSkeleton(w),
        weight: f.weight
      });
      if (i + 1 < rawWords.length) {
        const comp = w + rawWords[i + 1];
        entries.push({
          word: comp,
          collapsed: collapseRepeats(comp),
          phon: phoneticNormalize(comp),
          skel: consonantSkeleton(comp),
          weight: f.weight * 0.94
        });
      }
    }
  }

  indexCache.set(item, entries);
  return entries;
}

export function invalidateListingIndex(item) {
  if (item && typeof item === 'object') {
    indexCache.delete(item);
  }
}

function matchSingleToken(token, entries) {
  const tokClean = token.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!tokClean) return { score: 1, matchedWord: '', isExact: true };
  const tokCollapsed = collapseRepeats(tokClean);
  const candidates = Array.from(
    new Set([
      tokClean,
      tokCollapsed,
      ...(DJ_SYNONYMS[tokClean] || []),
      ...(DJ_SYNONYMS[tokCollapsed] || [])
    ])
  );

  let bestScore = 0;
  let bestWord = '';
  let isExact = false;

  for (const cand of candidates) {
    const isSyn = cand !== tokClean && cand !== tokCollapsed;
    const synFactor = isSyn ? 0.93 : 1.0;
    const candPhon = phoneticNormalize(cand);
    const candSkel = consonantSkeleton(cand);
    const maxDist =
      cand.length <= 2
        ? 0
        : cand.length === 3
          ? 0.7
          : cand.length <= 5
            ? 1.6
            : cand.length <= 8
              ? 2.4
              : 3.2;

    for (const e of entries) {
      let rawSim = 0;
      let exactHere = false;

      if (e.word === cand || e.collapsed === cand) {
        rawSim = 1.0;
        exactHere = !isSyn;
      } else if (cand.length >= 2 && (e.word.startsWith(cand) || e.collapsed.startsWith(cand))) {
        rawSim = 0.94;
        exactHere = !isSyn;
      } else if (cand.length >= 3 && e.word.includes(cand)) {
        rawSim = 0.88;
        exactHere = !isSyn;
      } else {
        if (maxDist > 0 && Math.abs(e.word.length - cand.length) <= Math.ceil(maxDist) + 1) {
          const dist = Math.min(
            weightedEditDistance(cand, e.word),
            weightedEditDistance(cand, e.collapsed)
          );
          if (dist <= maxDist) {
            const maxLen = Math.max(cand.length, e.word.length);
            rawSim = Math.max(rawSim, (1 - dist / maxLen) * 0.92);
          }
        }
        if (candPhon.length >= 3 && e.phon.length >= 3) {
          if (e.phon === candPhon) {
            rawSim = Math.max(rawSim, 0.89);
          } else if (e.phon.startsWith(candPhon) && candPhon.length >= 4) {
            rawSim = Math.max(rawSim, 0.84);
          } else if (Math.abs(e.phon.length - candPhon.length) <= 2) {
            const pDist = weightedEditDistance(candPhon, e.phon);
            const pMax = candPhon.length <= 4 ? 1.0 : 1.7;
            if (pDist <= pMax) {
              rawSim = Math.max(
                rawSim,
                (1 - pDist / Math.max(candPhon.length, e.phon.length)) * 0.85
              );
            }
          }
        }
        if (candSkel.length >= 3 && e.skel.length >= 3) {
          if (e.skel === candSkel) {
            rawSim = Math.max(rawSim, 0.86);
          } else if (e.skel.startsWith(candSkel) && candSkel.length >= 4) {
            rawSim = Math.max(rawSim, 0.8);
          }
        }
        if (cand.length >= 5 && e.word.length >= 5) {
          const dice = bigramDice(cand, e.word);
          if (dice >= 0.62) {
            rawSim = Math.max(rawSim, dice * 0.86);
          }
        }
      }

      if (rawSim > 0) {
        const weighted = rawSim * synFactor * e.weight;
        if (weighted > bestScore) {
          bestScore = weighted;
          bestWord = e.word;
          isExact = exactHere;
        }
      }
    }
  }

  return { score: bestScore, matchedWord: bestWord, isExact };
}

export function scoreListingFuzzy(item, rawQuery) {
  const qNorm = rawQuery.trim().toLowerCase();
  if (!qNorm) return { matched: true, score: 1.0, fuzzyOnly: false, corrections: [] };

  const entries = getListingIndex(item);
  const tokens = qNorm.split(/[^a-z0-9]+/).filter(Boolean);
  if (tokens.length === 0) return { matched: true, score: 1.0, fuzzyOnly: false, corrections: [] };

  const evalTokens = tokList => {
    let total = 0;
    let exactCount = 0;
    const corrections = [];
    for (const tok of tokList) {
      const minThreshold = tok.length <= 3 ? 0.56 : 0.48;
      const res = matchSingleToken(tok, entries);
      if (res.score < minThreshold) return null;
      total += res.score;
      if (res.isExact) exactCount++;
      corrections.push(res.matchedWord || tok);
    }
    return {
      matched: true,
      score: total / tokList.length,
      fuzzyOnly: exactCount < tokList.length,
      corrections
    };
  };

  const direct = evalTokens(tokens);
  if (direct) return direct;

  if (tokens.length === 1 && tokens[0].length >= 6) {
    const w = tokens[0];
    let bestSplit = null;
    for (let i = 2; i <= w.length - 3; i++) {
      const splitRes = evalTokens([w.slice(0, i), w.slice(i)]);
      if (splitRes && (!bestSplit || splitRes.score > bestSplit.score)) {
        bestSplit = splitRes;
      }
    }
    if (bestSplit) {
      bestSplit.fuzzyOnly = true;
      return bestSplit;
    }
  }

  return { matched: false, score: 0, fuzzyOnly: false, corrections: [] };
}

export function getFilteredListings() {
  let list = [...state.listings];

  if (state.activeView === 'saved') {
    list = list.filter(l => state.savedIds.has(l.id));
  } else if (state.activeView === 'myads') {
    list = list.filter(l => l.isUserAd);
  }

  if (state.category !== 'All Gear') {
    list = list.filter(l => l.category === state.category);
  }

  state.lastSearchFuzzyUsed = false;
  state.lastSearchMatchedTerms = '';
  const scoreMap = new Map();

  if (state.search.trim()) {
    const rawQ = state.search.trim().toLowerCase();
    const scored = [];
    for (const item of list) {
      const res = scoreListingFuzzy(item, rawQ);
      if (res.matched) {
        scored.push({
          item,
          score: res.score,
          fuzzyOnly: res.fuzzyOnly,
          corrections: res.corrections
        });
        scoreMap.set(item.id, res.score);
      }
    }

    if (scored.length > 0) {
      const topScore = Math.max(...scored.map(s => s.score));
      const cutoff = topScore >= 0.85 ? Math.max(0.55, topScore - 0.3) : 0.48;
      const pruned = scored.filter(s => s.score >= cutoff).sort((a, b) => b.score - a.score);

      if (pruned.every(s => s.fuzzyOnly)) {
        state.lastSearchFuzzyUsed = true;
        state.lastSearchMatchedTerms = pruned[0].corrections.join(' ');
      }
      list = pruned.map(s => s.item);
    } else {
      list = [];
    }
  }

  if (state.condition !== 'all') {
    list = list.filter(l => l.condition === state.condition);
  }

  if (state.maxPrice !== 'all') {
    const cap = Number(state.maxPrice);
    list = list.filter(l => l.price <= cap);
  }

  if (state.activeView === 'browse') {
    if (state.locationScope === 'city') {
      list = list.filter(l => getProximityTier(l, state.buyerLocation) === 0);
    } else if (state.locationScope === 'state') {
      list = list.filter(l => getProximityTier(l, state.buyerLocation) <= 1);
    } else if (state.locationScope === 'custom') {
      if (state.customState !== 'All States') {
        list = list.filter(l => l.state === state.customState);
      }
      if (state.customCity !== 'All Cities') {
        list = list.filter(l => l.city === state.customCity);
      }
    }
  }

  list.sort((a, b) => {
    if (scoreMap.size > 0 && state.sortBy === 'nearest') {
      const sa = scoreMap.get(a.id) || 0;
      const sb = scoreMap.get(b.id) || 0;
      if (Math.abs(sb - sa) >= 0.14) return sb - sa;
    }
    if (state.sortBy === 'nearest') {
      const diff =
        getProximityTier(a, state.buyerLocation) - getProximityTier(b, state.buyerLocation);
      if (diff !== 0) return diff;
      return (scoreMap.get(b.id) || 0) - (scoreMap.get(a.id) || 0) || b.postedAt - a.postedAt;
    }
    if (state.sortBy === 'price_asc') return a.price - b.price;
    if (state.sortBy === 'price_desc') return b.price - a.price;
    return b.postedAt - a.postedAt;
  });

  return list;
}
