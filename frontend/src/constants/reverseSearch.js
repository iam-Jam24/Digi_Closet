// Reverse Fashion Search: every fixed value the feature uses.

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];
export const ACCEPT_ATTR = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';
export const MAX_FILE_MB = 10;
export const MIN_DIMENSION = 200;
export const FORMAT_LABEL = `JPG, PNG, WEBP (max ${MAX_FILE_MB}MB)`;

// Same cap the API enforces per product search.
export const MAX_SELECTED_ITEMS = 5;

// Pieces ticked by default after detection: the clothes, not the extras.
export const DEFAULT_SELECTED_GROUPS = ['Outerwear', 'Top', 'Bottom', 'Dress'];

export const RESULT_TABS = [{ id: 'matches', label: 'Matches' }];

export const MATCH_TYPES = [
  { id: 'closest', label: 'Closest Match', hint: 'The listings that share the most details with your image.' },
];

// Words for a match score, highest first (percent thresholds).
export const MATCH_LEVELS = [
  { min: 95, label: 'Almost identical' },
  { min: 85, label: 'Very similar' },
  { min: 65, label: 'Similar style' },
  { min: 30, label: 'Some similarities' },
  { min: 0, label: 'Low similarity' },
];

// A listing counts as a "good" match from here on (Budget Look, Smart Mix).
export const GOOD_MATCH = 0.5;

export const SORT_OPTIONS = [
  { value: 'best', label: 'Best Match' },
  { value: 'match', label: 'Highest Match' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
];

export const PRICE_RANGES = [
  { id: 'under-1000', label: 'Under ₹1,000', min: 0, max: 999 },
  { id: '1000-2500', label: '₹1,000 – ₹2,500', min: 1000, max: 2500 },
  { id: '2500-5000', label: '₹2,500 – ₹5,000', min: 2500, max: 5000 },
  { id: '5000-plus', label: '₹5,000 and above', min: 5000, max: Infinity },
];

// Filter bar, left to right. `key` is the product field each one reads.
export const FILTERS = [
  { id: 'category', label: 'Category', key: 'category' },
  { id: 'color', label: 'Color', key: 'colors' },
  { id: 'price', label: 'Price', key: 'price' },
  { id: 'brand', label: 'Brand', key: 'brand' },
  { id: 'style', label: 'Style', key: 'styles' },
  { id: 'availability', label: 'Availability', key: 'availability' },
];

export const EMPTY_FILTERS = { category: [], color: [], price: [], brand: [], style: [], availability: [] };

export const BUDGET = { min: 100, max: 100000, step: 100, initial: 15000 };
