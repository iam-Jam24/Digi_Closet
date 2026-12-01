import { SLOT_BY_CATEGORY } from '../constants/wardrobe.js';

const NEUTRAL_COLOURS = /\b(white|black|grey|gray|beige|cream|navy|ivory|charcoal|tan|camel|ecru)\b/;
const DARK_COLOURS = /\b(black|navy|indigo|charcoal|dark (blue|grey|gray|denim|wash))\b/;
const BUTTON_SHIRTS = /\b(button ?(down|up|front)|oxford|dress shirt|formal shirt)\b/;
const CASUAL_TROUSERS = /\b(cargos?|track|joggers?|sweatpants?|leggings?|lounge)\b/;
const EVERYDAY_SHOES = /\b(sneakers?|trainers?|flats?|loafers?|sandals?|walking shoes?|slip ons?|ankle boots?)\b/;
const DRESSIER_SHOES = /\b(loafers?|derby|derbies|oxfords?|brogues?|pumps?|heels?|dress shoes?|formal shoes?|dress flats?)\b/;
const BELTS = /\bbelts?\b(?!\s+bags?\b)/;
const BAGS = /\b(bags?|handbags?|totes?|back ?packs?|cross ?body|satchels?|purses?)\b/;
const FINISHING_ACCESSORIES = /\b(watch(?:es)?|wristwatch(?:es)?|jewel(?:ry|lery)|necklaces?|pendants?|chains?|bracelets?|bangles?|earrings?|rings?)\b/;
const FORMAL_CLOTHING = /\b(blazers?|suit jackets?|tuxedos?|dress shirts?|formal dresses?)\b/;
const WARM_LAYERS = /\b(sweaters?|jumpers?|cardigans?|hoodies?|sweatshirts?|pullovers?|fleeces?|puffers?|coats?|thermal)\b/;

const normalise = (text) => (text ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const itemLabel = (item) => normalise([item.type, item.name].filter(Boolean).join(' '));
const isTop = (item) => SLOT_BY_CATEGORY[item.category] === 'top';
const hasMainColour = (item, pattern) => pattern.test(normalise(item.colors?.[0]) || itemLabel(item));

const CLOTHING = [
  {
    name: 'A neutral everyday top',
    suggestion: 'A plain neutral tee',
    reason: 'An easy base for jeans, skirts or layering.',
    query: 'plain neutral cotton t-shirt',
    test: (item) => isTop(item) && hasMainColour(item, NEUTRAL_COLOURS),
  },
  {
    name: 'A button-down shirt',
    suggestion: 'An Oxford or linen button-up',
    reason: 'Wear it open as a layer or buttoned for a smarter look.',
    query: 'classic oxford button-down shirt',
    test: (item) => isTop(item) && BUTTON_SHIRTS.test(itemLabel(item)),
  },
  {
    name: 'Dark jeans or tailored trousers',
    suggestion: 'Dark straight-leg jeans or tailored trousers',
    reason: 'Pairs with a tee for everyday wear or a shirt for a neater look.',
    query: 'dark indigo straight-fit jeans or tailored trousers',
    test: (item) => (item.category === 'Jeans' && hasMainColour(item, DARK_COLOURS))
      || (item.category === 'Trousers' && !CASUAL_TROUSERS.test(itemLabel(item))),
  },
  {
    name: 'An outer layer',
    suggestion: 'A lightweight neutral jacket',
    reason: 'Adds a layer on breezy days and works with several outfits.',
    query: 'lightweight neutral jacket',
    test: (item) => item.category === 'Outerwear',
  },
  {
    name: 'Something for formal occasions',
    suggestion: 'A simple blazer or a dressy outfit',
    reason: 'Gives you an option for a ceremony or professional event.',
    query: 'classic neutral blazer or formal dress',
    test: (item) => ['Shirts', 'Trousers', 'Skirts', 'Dresses', 'Outerwear'].includes(item.category)
      && (FORMAL_CLOTHING.test(itemLabel(item)) || normalise(item.style) === 'formal'
        || item.occasions?.some((occasion) => ['office', 'wedding'].includes(normalise(occasion)))),
  },
  {
    name: 'A warm layer for cold days',
    suggestion: 'A sweater or cardigan',
    reason: 'Useful if you dress for colder days or travel somewhere cool.',
    query: 'neutral sweater or cardigan',
    test: (item) => ((isTop(item) || item.category === 'Outerwear') && WARM_LAYERS.test(itemLabel(item)))
      || (item.category === 'Outerwear' && item.season?.includes('Winter')),
  },
];

const FOOTWEAR = [
  {
    name: 'Everyday shoes',
    suggestion: 'Neutral sneakers or everyday flats',
    reason: 'A comfortable pair for the outfits you wear most.',
    query: 'neutral everyday sneakers or casual flats',
    test: (item) => item.category === 'Footwear'
      && (EVERYDAY_SHOES.test(itemLabel(item)) || normalise(item.style) === 'casual'),
  },
  {
    name: 'Dressier shoes',
    suggestion: 'Loafers or simple dress shoes',
    reason: 'Works with smarter trousers, skirts or dresses.',
    query: 'neutral loafers or dress shoes',
    test: (item) => item.category === 'Footwear'
      && (DRESSIER_SHOES.test(itemLabel(item)) || normalise(item.style) === 'formal'),
  },
];

const ACCESSORIES = [
  {
    name: 'An everyday bag',
    suggestion: 'A simple tote, crossbody or backpack',
    reason: 'Pick a shape that fits what you carry most days.',
    query: 'neutral everyday tote crossbody or backpack',
    test: (item) => item.category === 'Accessories' && BAGS.test(itemLabel(item)),
  },
  {
    name: 'A versatile belt',
    suggestion: 'A plain belt in black or brown',
    reason: 'An option for trousers with belt loops or a belted layer.',
    query: 'plain black or brown belt',
    test: (item) => item.category === 'Accessories' && BELTS.test(itemLabel(item)),
  },
  {
    name: 'A finishing accessory',
    suggestion: 'A simple watch or everyday jewellery',
    reason: 'An easy detail to repeat across different looks.',
    query: 'simple everyday watch or minimal jewellery',
    test: (item) => {
      const label = itemLabel(item);
      return item.category === 'Accessories' && FINISHING_ACCESSORIES.test(label) && !BAGS.test(label);
    },
  },
];

const GROUPS = [
  { name: 'Clothing', essentials: CLOTHING },
  { name: 'Footwear', essentials: FOOTWEAR },
  { name: 'Accessories', essentials: ACCESSORIES },
];

export function getWardrobeEssentials(items) {
  const groups = GROUPS.map(({ name, essentials }) => ({
    name,
    entries: essentials.map(({ test, ...essential }) => {
      const ownedItem = items.find(test);
      return { ...essential, owned: Boolean(ownedItem), ownedItem: ownedItem?.name };
    }),
  }));
  const entries = groups.flatMap((group) => group.entries);
  const missingCount = entries.filter((entry) => !entry.owned).length;
  return { groups, total: entries.length, missingCount };
}
