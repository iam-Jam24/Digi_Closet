// Fashion categories for Location Finds. Ids match the backend classifier
// (backend/src/services/locationFinds/storeClassifier.js); the API also sends
// the full labels. `short` is the filter-chip label, `color` the map marker,
// `art` the 2D illustration
// (components/LocationFindsArt.jsx) used on chips, pins and cards.
export const STORE_CATEGORIES = [
  { id: 'ethnic', short: 'Ethnic Wear', color: '#8C7340', art: 'kurta' },
  { id: 'festive', short: 'Festive Wear', color: '#8A5A6E', art: 'diya' },
  { id: 'formal', short: 'Formal Wear', color: '#1C1B18', art: 'shirt' },
  { id: 'casual', short: 'Casual Wear', color: '#5E6B4E', art: 'tee' },
  { id: 'streetwear', short: 'Streetwear', color: '#55606B', art: 'cap' },
  { id: 'womens', short: "Women's Fashion", color: '#A0705E', art: 'dress' },
  { id: 'mens', short: "Men's Fashion", color: '#4A5868', art: 'blazer' },
  { id: 'bridal', short: 'Bridal Wear', color: '#8E4A3D', art: 'ring' },
  { id: 'accessories', short: 'Accessories & Footwear', color: '#7B6A8C', art: 'watch' },
  { id: 'all-fashion', short: 'All-Fashion', color: '#6D6855', art: 'bag' },
];

export const CATEGORY_BY_ID = Object.fromEntries(STORE_CATEGORIES.map((c) => [c.id, c]));

export const SEARCH_RADIUS_KM = 5;

// "Fashion streets & markets": places to browse many shops at once. Streets
// and clusters are worked out from the stores themselves (backend
// services/locationFinds/index.js); markets and malls are listed on the map.
export const SPOT_TYPES = {
  street: { label: 'Fashion street', art: 'street', color: '#A0705E' },
  cluster: { label: 'Shopping cluster', art: 'street', color: '#8C7340' },
  market: { label: 'Market', art: 'stall', color: '#8E4A3D' },
  mall: { label: 'Mall', art: 'mall', color: '#4A5868' },
};

export const CATEGORY_BASIS_NOTE = {
  listing: "Category from the store's map listing.",
  name: "Category inferred from the store's name.",
  general: "This store's speciality isn't listed, so it's shown as an all-fashion store.",
};

// "What's the occasion?" picks on the intro. Each one pre-selects a filter
// once results arrive (only if such stores exist nearby).
export const OCCASIONS = [
  { id: 'wedding', category: 'bridal', title: 'A wedding', hint: 'Bridal & festive', filter: 'bridal', fallback: 'festive' },
  { id: 'traditional', category: 'ethnic', title: 'Something traditional', hint: 'Sarees, lehengas, kurtas', filter: 'ethnic' },
  { id: 'office', category: 'formal', title: 'Forgot my formals', hint: 'Shirts, suits, blazers', filter: 'formal' },
  { id: 'street', category: 'streetwear', title: 'Streetwear hunt', hint: 'Hoodies, cargos, tees', filter: 'streetwear' },
  { id: 'browse', category: 'all-fashion', title: 'Just browsing', hint: 'Show me everything', filter: 'all' },
];

export const LOCATING_MESSAGES = [
  'Asking your browser nicely…',
  'Finding the little blue dot…',
  'Almost there…',
];

export const SEARCHING_MESSAGES = [
  'Peeking around the block…',
  'Counting hangers nearby…',
  'Checking boutiques and bazaars…',
  'Sorting sarees from sneakers…',
  'Nearly ready…',
];

// Average walking pace, used for the straight-line "as the crow flies" hint.
export const WALK_KMH = 4.8;

// The Location Finds wallpaper: a night city map with a glowing gold route. The
// pin and route are fractions of the picture's width and height from its top
// left; LocationWallpaper stands a 3D pin at `pin` and runs a light along
// `route`, from the arrow to the pin.
export const HERO_MAP = {
  src: '/images/location-finds/map.jpg',
  pin: [0.8042, 0.3257],
  route: [
    [0.1579, 0.8744],
    [0.1637, 0.8745],
    [0.1686, 0.8765],
    [0.1735, 0.8769],
    [0.1840, 0.8721],
    [0.2114, 0.8704],
    [0.2191, 0.8684],
    [0.2387, 0.8606],
    [0.3223, 0.8194],
    [0.3328, 0.8153],
    [0.3420, 0.8151],
    [0.3466, 0.8177],
    [0.3555, 0.8271],
    [0.3600, 0.8289],
    [0.3659, 0.8282],
    [0.3933, 0.8174],
    [0.4078, 0.8155],
    [0.4593, 0.8011],
    [0.4777, 0.7984],
    [0.5015, 0.7916],
    [0.5390, 0.7842],
    [0.5497, 0.7802],
    [0.5524, 0.7739],
    [0.5528, 0.7698],
    [0.5450, 0.7259],
    [0.5455, 0.7156],
    [0.5475, 0.7105],
    [0.5518, 0.7063],
    [0.5563, 0.7041],
    [0.5813, 0.6976],
    [0.5964, 0.6922],
    [0.6234, 0.6867],
    [0.6364, 0.6805],
    [0.6403, 0.6762],
    [0.6405, 0.6714],
    [0.6380, 0.6662],
    [0.6271, 0.6535],
    [0.6259, 0.6493],
    [0.6269, 0.6447],
    [0.6329, 0.6398],
    [0.6762, 0.6197],
    [0.6779, 0.6175],
    [0.6782, 0.6151],
    [0.6651, 0.5969],
    [0.6330, 0.5635],
    [0.5817, 0.5063],
    [0.5814, 0.5029],
    [0.5823, 0.5006],
    [0.5887, 0.4947],
    [0.6161, 0.4837],
    [0.6171, 0.4818],
    [0.6167, 0.4797],
    [0.6105, 0.4721],
    [0.5750, 0.4382],
    [0.5438, 0.4051],
    [0.5284, 0.3869],
    [0.5265, 0.3819],
    [0.5274, 0.3776],
    [0.5301, 0.3746],
    [0.5356, 0.3717],
    [0.5815, 0.3512],
    [0.5892, 0.3492],
    [0.5982, 0.3499],
    [0.6087, 0.3541],
    [0.6232, 0.3627],
    [0.6328, 0.3707],
    [0.6536, 0.3917],
    [0.6609, 0.3961],
    [0.6657, 0.3965],
    [0.6706, 0.3953],
    [0.7061, 0.3800],
    [0.7117, 0.3787],
    [0.7151, 0.3793],
    [0.7192, 0.3836],
    [0.7274, 0.4005],
    [0.7385, 0.4197],
    [0.7426, 0.4237],
    [0.7492, 0.4248],
    [0.8008, 0.4091],
    [0.8102, 0.4058],
    [0.8133, 0.4032],
    [0.8142, 0.4001],
    [0.8136, 0.3956],
    [0.8055, 0.3680],
    [0.8026, 0.3533],
    [0.8023, 0.3399],
    [0.8042, 0.3252],
  ],
};
