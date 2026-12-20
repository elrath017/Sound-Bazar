// =========================================================================
// DATA: India States & Cities Directory, Categories, Images & Seed Listings
// =========================================================================

export const STORAGE_KEY = 'soundbazaar_india_v1';

export const INDIA_LOCATIONS = {
  Jharkhand: ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Hazaribagh', 'Deoghar'],
  Bihar: ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Darbhanga'],
  'West Bengal': ['Kolkata', 'Siliguri', 'Asansol', 'Durgapur', 'Howrah'],
  Delhi: ['New Delhi', 'South Delhi', 'North Delhi', 'Dwarka'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'],
  'Uttar Pradesh': ['Lucknow', 'Noida', 'Varanasi', 'Kanpur', 'Prayagraj', 'Agra'],
  Rajasthan: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Salem'],
  Telangana: ['Hyderabad', 'Warangal', 'Nizamabad'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior'],
  Odisha: ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Puri'],
  Punjab: ['Ludhiana', 'Chandigarh', 'Amritsar', 'Jalandhar']
};

export const QUICK_CITIES = [
  { city: 'Ranchi', state: 'Jharkhand' },
  { city: 'Jamshedpur', state: 'Jharkhand' },
  { city: 'Patna', state: 'Bihar' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'New Delhi', state: 'Delhi' },
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Bengaluru', state: 'Karnataka' }
];

export const CATEGORY_IMAGES = {
  'Top Speakers': 'assets/images/top-speakers.jpg',
  'Bass / Subwoofers': 'assets/images/bass-subwoofers.jpg',
  Amplifiers: 'assets/images/amplifiers.jpg',
  'Mixers & Controllers': 'assets/images/mixers-controllers.jpg',
  'Full DJ Setup': 'assets/images/full-dj-setup.jpg',
  'Lighting & Truss': 'assets/images/lighting-truss.jpg'
};

export const CATEGORY_ICONS = {
  'All Gear': 'layout-grid',
  'Top Speakers': 'speaker',
  'Bass / Subwoofers': 'disc-3',
  Amplifiers: 'zap',
  'Mixers & Controllers': 'sliders',
  'Full DJ Setup': 'audio-lines',
  'Lighting & Truss': 'sparkles'
};

export const CATEGORIES = [
  'All Gear',
  'Top Speakers',
  'Bass / Subwoofers',
  'Amplifiers',
  'Mixers & Controllers',
  'Full DJ Setup',
  'Lighting & Truss'
];

const HOUR_MS = 1000 * 60 * 60;
const NOW = Date.now();

export const SEED_LISTINGS = [
  {
    id: 'dj-101',
    title: 'JBL SRX725 Dual 15" DJ Top Speakers (Pair)',
    category: 'Top Speakers',
    brand: 'JBL',
    power: '2400W Peak',
    condition: 'Good',
    price: 42000,
    negotiable: true,
    city: 'Ranchi',
    state: 'Jharkhand',
    area: 'Lalpur Chowk',
    sellerName: 'Raju Sound & Lights',
    phone: '9835142810',
    postedAt: NOW - HOUR_MS * 3,
    description:
      'Original cabinets with heavy-duty P-Audio 15-inch drivers and 450W HF horn. Used for 2 wedding seasons in Ranchi. Zero coil rub, punchy vocal throw. Live sound test available at our Lalpur godown.',
    image: CATEGORY_IMAGES['Top Speakers'],
    isUserAd: false
  },
  {
    id: 'dj-102',
    title: 'Ahuja SWX-2100 Dual 18" Bass Subwoofer Bin',
    category: 'Bass / Subwoofers',
    brand: 'Ahuja',
    power: '2000W RMS',
    condition: 'Good',
    price: 28500,
    negotiable: true,
    city: 'Ranchi',
    state: 'Jharkhand',
    area: 'Harmu Road',
    sellerName: 'Vikash DJ Ranchi',
    phone: '9431188290',
    postedAt: NOW - HOUR_MS * 9,
    description:
      'Heavy birch-ply dual 18-inch bass cabinet loaded with genuine Ahuja 1000W x 2 subwoofers. Deep outdoor vibration for baraat and stage shows. Selling because upgrading to 4-box line array.',
    image: CATEGORY_IMAGES['Bass / Subwoofers'],
    isUserAd: false
  },
  {
    id: 'dj-103',
    title: 'Studiomaster DJA 5000 Dual Channel Power Amp',
    category: 'Amplifiers',
    brand: 'Studiomaster',
    power: '5000W Stereo',
    condition: 'Like New',
    price: 24000,
    negotiable: false,
    city: 'Ranchi',
    state: 'Jharkhand',
    area: 'Bariatu Road',
    sellerName: 'Sandeep Audio Works',
    phone: '9934177021',
    postedAt: NOW - HOUR_MS * 18,
    description:
      '10 months old, sparingly used for indoor receptions. Easily drives 2 dual-18 bass bins or 4 dual-15 tops. Original box and GST bill available. Never repaired or opened.',
    image: CATEGORY_IMAGES.Amplifiers,
    isUserAd: false
  },
  {
    id: 'dj-104',
    title: 'Pioneer DDJ-FLX6 4-Channel DJ Controller',
    category: 'Mixers & Controllers',
    brand: 'Pioneer DJ',
    power: '4-Ch USB / Rekordbox',
    condition: 'Like New',
    price: 38000,
    negotiable: true,
    city: 'Ranchi',
    state: 'Jharkhand',
    area: 'Kanke Road',
    sellerName: 'DJ Rohan Beats',
    phone: '8709255411',
    postedAt: NOW - HOUR_MS * 30,
    description:
      'Full-size jog wheels, Merge FX, works seamlessly with Rekordbox and Serato DJ Pro. Comes with padded flight case and USB cable. All faders and cue pads 100% responsive.',
    image: CATEGORY_IMAGES['Mixers & Controllers'],
    isUserAd: false
  },
  {
    id: 'dj-105',
    title: 'Complete Wedding DJ Rig: 4 Tops + 4 Bass + Amp Rack',
    category: 'Full DJ Setup',
    brand: 'JBL / Ahuja',
    power: '18,000W Full Rig',
    condition: 'Good',
    price: 245000,
    negotiable: true,
    city: 'Jamshedpur',
    state: 'Jharkhand',
    area: 'Sakchi Market',
    sellerName: 'Maa Tara DJ & Tent',
    phone: '9431366712',
    postedAt: NOW - HOUR_MS * 14,
    description:
      'Ready-to-earn full outdoor wedding DJ setup: 4 dual-15 tops, 4 dual-18 bass bins, 3 heavy amplifiers in wheeled flight rack, crossover, stabilizer, and Speakon cables. Full demo before deal.',
    image: CATEGORY_IMAGES['Full DJ Setup'],
    isUserAd: false
  },
  {
    id: 'dj-106',
    title: 'Ahuja LXA-6000 6000W Heavy Bass Amplifier',
    category: 'Amplifiers',
    brand: 'Ahuja',
    power: '6000W RMS',
    condition: 'Good',
    price: 34000,
    negotiable: true,
    city: 'Dhanbad',
    state: 'Jharkhand',
    area: 'Bank More',
    sellerName: 'Amit Pro Audio',
    phone: '9835519044',
    postedAt: NOW - HOUR_MS * 40,
    description:
      'Workhorse bass amplifier in solid working condition. Cooling fans recently serviced. Handles voltage fluctuations well with generator power.',
    image: CATEGORY_IMAGES.Amplifiers,
    isUserAd: false
  },
  {
    id: 'dj-107',
    title: '20ft Aluminium Truss + 6 Sharpy & 10 LED Par Lights',
    category: 'Lighting & Truss',
    brand: 'StagePro',
    power: 'DMX 512 Complete',
    condition: 'Like New',
    price: 68000,
    negotiable: true,
    city: 'Bokaro',
    state: 'Jharkhand',
    area: 'Sector 4',
    sellerName: 'Bokaro Stage Craft',
    phone: '9122448831',
    postedAt: NOW - HOUR_MS * 52,
    description:
      'Complete stage lighting combo with heavy-duty 20ft aluminium truss goal-post, 6x 7R Sharpy beam moving heads, 10x RGBW LED par cans, DMX 512 controller, and clamps.',
    image: CATEGORY_IMAGES['Lighting & Truss'],
    isUserAd: false
  },
  {
    id: 'dj-108',
    title: 'JBL JRX225 Dual 15" PA Speakers (Pair)',
    category: 'Top Speakers',
    brand: 'JBL',
    power: '2000W Peak',
    condition: 'Fair',
    price: 36500,
    negotiable: true,
    city: 'Kolkata',
    state: 'West Bengal',
    area: 'Chandni Chowk',
    sellerName: 'Bengal Sound Hub',
    phone: '9830129481',
    postedAt: NOW - HOUR_MS * 24,
    description:
      'Carpet finish shows normal transport wear, but all four 15-inch drivers and tweeters are original and loud. Ideal for mid-size events and DJ roadshows. Transport to Jharkhand available.',
    image: CATEGORY_IMAGES['Top Speakers'],
    isUserAd: false
  },
  {
    id: 'dj-109',
    title: 'Studiomaster Fire 18 Dual Bass Cabinet (Pair)',
    category: 'Bass / Subwoofers',
    brand: 'Studiomaster',
    power: '3200W RMS',
    condition: 'Good',
    price: 54000,
    negotiable: true,
    city: 'Patna',
    state: 'Bihar',
    area: 'Boring Road',
    sellerName: 'Patna Bass King',
    phone: '9334189022',
    postedAt: NOW - HOUR_MS * 60,
    description:
      'Pair of rugged weather-coated dual 18-inch subwoofers with cast-frame woofers. Super tight bass punch for DJ nights and live orchestra.',
    image: CATEGORY_IMAGES['Bass / Subwoofers'],
    isUserAd: false
  },
  {
    id: 'dj-110',
    title: 'Pioneer DDJ-SX3 + Flight Case Bundle',
    category: 'Mixers & Controllers',
    brand: 'Pioneer DJ',
    power: '4-Ch Serato Pro',
    condition: 'Like New',
    price: 62000,
    negotiable: false,
    city: 'New Delhi',
    state: 'Delhi',
    area: 'Lajpat Nagar',
    sellerName: 'Delhi Pro DJ Gear',
    phone: '9811245670',
    postedAt: NOW - HOUR_MS * 72,
    description:
      'Club-grade 4-channel controller with dual USB ports for seamless DJ changeovers and 3 mic inputs. Includes custom aluminium flight case.',
    image: CATEGORY_IMAGES['Mixers & Controllers'],
    isUserAd: false
  },
  {
    id: 'dj-111',
    title: 'QSC RMX 4050a Touring Power Amplifier',
    category: 'Amplifiers',
    brand: 'QSC',
    power: '4000W Bridged',
    condition: 'Good',
    price: 48000,
    negotiable: true,
    city: 'Mumbai',
    state: 'Maharashtra',
    area: 'Andheri West',
    sellerName: 'Mumbai Audio Rentals',
    phone: '9820451123',
    postedAt: NOW - HOUR_MS * 80,
    description:
      'High-current Class H touring amplifier from QSC. Clean, distortion-free headroom for dual 18 subs. Maintained in rack case since day one.',
    image: CATEGORY_IMAGES.Amplifiers,
    isUserAd: false
  },
  {
    id: 'dj-112',
    title: 'Full Line Array + 4 Dual Subs + Lighting Rig',
    category: 'Full DJ Setup',
    brand: 'RCF / Custom',
    power: '24,000W Pro Rig',
    condition: 'Like New',
    price: 380000,
    negotiable: true,
    city: 'Bengaluru',
    state: 'Karnataka',
    area: 'Koramangala',
    sellerName: 'SouthWave Events',
    phone: '9845123098',
    postedAt: NOW - HOUR_MS * 96,
    description:
      'Complete corporate & wedding concert sound system with 6 line array tops, 4 dual-18 subwoofers, DSP processor, amp rack, and truss lighting.',
    image: CATEGORY_IMAGES['Full DJ Setup'],
    isUserAd: false
  }
];
