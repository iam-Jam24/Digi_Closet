const NEUTRALS = ['white', 'black', 'grey', 'gray', 'beige', 'cream', 'navy', 'ivory', 'off-white', 'charcoal', 'tan', 'camel'];
const isNeutral = (item) => item.colors?.some((c) => NEUTRALS.some((n) => c.toLowerCase().includes(n)));
const isTop = (item) => ['Tops', 'Shirts', 'T-Shirts'].includes(item.category);

// A versatile capsule: each check looks at what the wardrobe actually holds,
// and `query` is what to search for in Clothes Finder when it's missing.
const ESSENTIALS = [
  { name: 'A neutral everyday top', test: (i) => isTop(i) && isNeutral(i), query: 'plain white cotton t-shirt' },
  { name: 'A button-down shirt', test: (i) => i.category === 'Shirts', query: 'classic oxford button-down shirt' },
  { name: 'Dark jeans or tailored trousers', test: (i) => ['Jeans', 'Trousers'].includes(i.category), query: 'dark indigo straight-fit jeans' },
  { name: 'An outer layer', test: (i) => i.category === 'Outerwear', query: 'lightweight neutral jacket' },
  { name: 'Everyday shoes', test: (i) => i.category === 'Footwear', query: 'white leather sneakers' },
  { name: 'Something for formal occasions', test: (i) => i.style === 'Formal' || i.occasions?.some((o) => ['Office', 'Wedding'].includes(o)), query: 'formal blazer' },
  { name: 'A warm layer for cold days', test: (i) => i.season?.includes('Winter'), query: 'merino wool sweater' },
  { name: 'Accessories to finish a look', test: (i) => i.category === 'Accessories', query: 'brown leather belt' },
];

export function getWardrobeEssentials(items) {
  return ESSENTIALS.map(({ test, ...essential }) => ({
    ...essential,
    owned: items.some(test),
  }));
}
