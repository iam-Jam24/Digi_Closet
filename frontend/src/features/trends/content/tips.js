/**
 * Tips: evergreen, evidence-informed guidance. Each tip says why it helps,
 * who it may suit and its limits, and cites dermatology, public-health or
 * nutrition bodies. Nothing here diagnoses or treats a condition.
 *
 * `when` tags let the Tips page bring forward advice that fits the selected
 * place's live conditions: uv (UV index 6+), humid (70%+), dry (below 40%),
 * cold (10°C or less), hot (30°C or more).
 *
 * Reviewed: 2026-12-02.
 */

const S = {
  aadSunscreen: { title: 'Sunscreen FAQs', publisher: 'American Academy of Dermatology', url: 'https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/sunscreen-faqs' },
  nhsSun: { title: 'Sunscreen and sun safety', publisher: 'NHS', url: 'https://www.nhs.uk/live-well/seasonal-health/sunscreen-and-sun-safety/' },
  whoUv: { title: 'Radiation: the ultraviolet (UV) index', publisher: 'World Health Organization', url: 'https://www.who.int/news-room/questions-and-answers/item/radiation-the-ultraviolet-(uv)-index' },
  aadFace: { title: 'Face washing 101', publisher: 'American Academy of Dermatology', url: 'https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101' },
  aadAcne: { title: 'Acne', publisher: 'American Academy of Dermatology', url: 'https://www.aad.org/public/diseases/acne' },
  nhsAcne: { title: 'Acne', publisher: 'NHS', url: 'https://www.nhs.uk/conditions/acne/' },
  aadDry: { title: 'Dermatologists\' tips for relieving dry skin', publisher: 'American Academy of Dermatology', url: 'https://www.aad.org/public/everyday-care/skin-care-basics/dry/dermatologists-tips-relieve-dry-skin' },
  dermnetRetinoids: { title: 'Topical retinoids', publisher: 'DermNet', url: 'https://dermnetnz.org/topics/topical-retinoids' },
  aadHair: { title: 'Tips for healthy hair', publisher: 'American Academy of Dermatology', url: 'https://www.aad.org/public/everyday-care/hair-scalp-care/hair/healthy-hair-tips' },
  nhsDandruff: { title: 'Dandruff', publisher: 'NHS', url: 'https://www.nhs.uk/conditions/dandruff/' },
  cdcHands: { title: 'About handwashing', publisher: 'CDC', url: 'https://www.cdc.gov/clean-hands/about/index.html' },
  nhsFeet: { title: 'Athlete\'s foot', publisher: 'NHS', url: 'https://www.nhs.uk/conditions/athletes-foot/' },
  nhsSleep: { title: 'How to fall asleep faster and sleep better', publisher: 'NHS Every Mind Matters', url: 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/' },
  cdcSleep: { title: 'About sleep', publisher: 'CDC', url: 'https://www.cdc.gov/sleep/about/index.html' },
  nhsWater: { title: 'Water, drinks and your health', publisher: 'NHS', url: 'https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/water-drinks-nutrition/' },
  nhsStress: { title: 'Tips to reduce stress', publisher: 'NHS', url: 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/tips-to-reduce-stress/' },
  whoActivity: { title: 'Physical activity fact sheet', publisher: 'World Health Organization', url: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity' },
  whoDiet: { title: 'Healthy diet fact sheet', publisher: 'World Health Organization', url: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet' },
  nhsActivity: { title: 'Physical activity guidelines for adults', publisher: 'NHS', url: 'https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64/' },
  nhsStrength: { title: 'Strength exercises', publisher: 'NHS', url: 'https://www.nhs.uk/live-well/exercise/strength-exercises/' },
  nhsC25k: { title: 'Get running with Couch to 5K', publisher: 'NHS', url: 'https://www.nhs.uk/live-well/exercise/running-and-aerobic-exercises/get-running-with-couch-to-5k/' },
  nhsWalking: { title: 'Walking for health', publisher: 'NHS', url: 'https://www.nhs.uk/live-well/exercise/running-and-aerobic-exercises/walking-for-health/' },
  nccihYoga: { title: 'Yoga: effectiveness and safety', publisher: 'NCCIH (U.S. National Institutes of Health)', url: 'https://www.nccih.nih.gov/health/yoga-effectiveness-and-safety' },
  harvardPlate: { title: 'Healthy Eating Plate', publisher: 'Harvard T.H. Chan School of Public Health', url: 'https://nutritionsource.hsph.harvard.edu/healthy-eating-plate/' },
  harvardProtein: { title: 'Protein', publisher: 'Harvard T.H. Chan School of Public Health', url: 'https://nutritionsource.hsph.harvard.edu/what-should-you-eat/protein/' },
  nin: { title: 'ICMR–National Institute of Nutrition', publisher: 'ICMR-NIN, India', url: 'https://www.nin.res.in/' },
  myplate: { title: 'MyPlate', publisher: 'U.S. Department of Agriculture', url: 'https://www.myplate.gov/' },
  eatwell: { title: 'The Eatwell Guide', publisher: 'NHS', url: 'https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/' },
  maff: { title: 'Japanese Food Guide Spinning Top', publisher: 'Ministry of Agriculture, Forestry and Fisheries (Japan)', url: 'https://www.maff.go.jp/j/balance_guide/' },
  cns: { title: 'Dietary Guidelines for Chinese Residents', publisher: 'Chinese Nutrition Society', url: 'http://dg.cnsoc.org/' },
  dge: { title: 'Nutrition recommendations', publisher: 'German Nutrition Society (DGE)', url: 'https://www.dge.de/gesunde-ernaehrung/gut-essen-und-trinken/dge-empfehlungen/' },
  crea: { title: 'Linee guida per una sana alimentazione', publisher: 'CREA (Italy)', url: 'https://www.crea.gov.it/web/alimenti-e-nutrizione/-/linee-guida-per-una-sana-alimentazione-2018' },
  wikiKorean: { title: 'Korean cuisine', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Korean_cuisine' },
};

export const TIP_CATEGORIES = [
  { slug: 'makeup', label: 'Makeup', word: 'MAKEUP', image: '/images/trends/tips-lipsticks-gold.jpg', line: 'Technique over products.' },
  { slug: 'skin', label: 'Face & skincare', word: 'SKINCARE', image: '/images/trends/tips-serum.jpg', line: 'Simple, consistent, protected.' },
  { slug: 'body', label: 'Body care', word: 'BODY', image: '/images/trends/tips-body-cream.jpg', line: 'Care that reaches past the neck.' },
  { slug: 'hair', label: 'Hair care', word: 'HAIR', image: '/images/trends/tips-hair.jpg', line: 'Start at the scalp.' },
  { slug: 'health', label: 'Health', word: 'HEALTH', image: '/images/trends/tips-dusk.jpg', line: 'Sleep, water, calm.' },
  { slug: 'food', label: 'Food & nutrition', word: 'NOURISH', image: '/images/trends/tips-spices.jpg', line: 'Local food, balanced plates.' },
  { slug: 'fitness', label: 'Fitness', word: 'MOVE', image: '/images/trends/tips-laces.jpg', line: 'Movement you can keep doing.' },
];

export const TIPS = [
  // ---------------- Skin ----------------
  {
    id: 'skin-spf', category: 'skin', title: 'Sunscreen every morning, not only on sunny days', when: ['uv', 'hot'], routine: 'morning',
    how: 'Apply a broad-spectrum sunscreen of SPF 30 or higher as the last step of your morning routine. Use enough to cover face, ears and neck, and reapply about every two hours outdoors or after sweating.',
    why: 'UV exposure causes sunburn, pigmentation and skin ageing, and raises skin-cancer risk. UV reaches skin through cloud.',
    suits: 'Every skin tone and type. Gel or fluid textures suit oily or humid conditions; creams suit dry skin.',
    limits: 'Sunscreen reduces but does not block all UV. Shade, hats and clothing matter too, especially when the UV index is 3 or above.',
    sources: [S.aadSunscreen, S.whoUv, S.nhsSun],
  },
  {
    id: 'skin-cleanse', category: 'skin', title: 'Cleanse gently, twice a day at most', routine: 'night',
    how: 'Use lukewarm water and a mild, non-abrasive cleanser with your fingertips. Pat dry. At night, cleanse to remove sunscreen and makeup.',
    why: 'Harsh scrubbing and very hot water strip the skin barrier and can worsen dryness and irritation.',
    suits: 'All skin types; those with acne benefit from avoiding scrubbing.',
    limits: 'Washing more often does not clear acne faster.',
    sources: [S.aadFace],
  },
  {
    id: 'skin-moisturise', category: 'skin', title: 'Moisturise while skin is slightly damp', when: ['dry', 'cold'], routine: 'night',
    how: 'Apply moisturiser within a few minutes of washing. Look for ingredients like ceramides, glycerin or hyaluronic acid; richer creams in winter or air-conditioning.',
    why: 'It helps the skin hold water and supports the barrier, reducing tightness and flaking.',
    suits: 'Everyone, including oily skin (choose a lighter, non-comedogenic formula).',
    limits: 'Persistent rough, itchy or cracked skin may need a dermatologist.',
    sources: [S.aadDry],
  },
  {
    id: 'skin-acne', category: 'skin', title: 'For breakouts: patience and the right actives', when: ['humid', 'hot'],
    how: 'Over-the-counter options include benzoyl peroxide, salicylic acid and adapalene. Introduce one product at a time and give it 6–8 weeks. Don\'t pick or squeeze.',
    why: 'These ingredients target bacteria, clogged pores and inflammation; picking increases scarring risk.',
    suits: 'Mild acne. Pick oil-free, non-comedogenic products.',
    limits: 'Painful, deep or scarring acne needs a doctor or dermatologist. Actives can irritate and some increase sun sensitivity.',
    sources: [S.aadAcne, S.nhsAcne],
  },
  {
    id: 'skin-retinoid', category: 'skin', title: 'Start retinoids slowly', routine: 'night',
    how: 'Use a pea-sized amount at night two or three times a week, building up as tolerated. Always wear sunscreen in the day.',
    why: 'Retinoids are among the best-studied ingredients for acne and signs of sun damage.',
    suits: 'Adults with acne or photo-ageing concerns.',
    limits: 'Can cause dryness and irritation at first. Not recommended during pregnancy; ask a doctor.',
    sources: [S.dermnetRetinoids],
  },
  {
    id: 'skin-patch', category: 'skin', title: 'Patch-test anything new',
    how: 'Apply a little of the product to the inner arm or behind the ear twice a day for about a week. Stop if redness, itching or swelling appears.',
    why: 'It catches irritation or allergy before it affects your face.',
    suits: 'Everyone, especially sensitive or reactive skin.',
    limits: 'A negative test is reassuring, not a guarantee.',
    sources: [],
  },
  {
    id: 'skin-humid', category: 'skin', title: 'In humid heat, go lighter, not skip steps', when: ['humid', 'hot'],
    how: 'Swap heavy creams for gel moisturisers and fluid sunscreens. Blot rather than wash repeatedly during the day.',
    why: 'Humidity adds moisture to the air, so heavy layers can feel greasy, but skin still needs protection.',
    suits: 'Coastal and monsoon climates such as Mumbai, Seoul or Tokyo summers.',
    limits: 'Air-conditioned offices can still dry skin out.',
    sources: [S.aadFace, S.aadSunscreen],
  },

  // ---------------- Makeup ----------------
  {
    id: 'mk-prep', category: 'makeup', title: 'Makeup lasts longer on prepared skin', routine: 'morning',
    how: 'Moisturise, then sunscreen, then wait a few minutes before base. Use thin layers and build only where needed.',
    why: 'Base slides on dehydrated or wet skin; thin layers look more like skin and last longer.',
    suits: 'Everyday and occasion makeup.',
    limits: 'Foundation with SPF is rarely applied thickly enough to replace sunscreen.',
    sources: [S.aadSunscreen],
  },
  {
    id: 'mk-shade', category: 'makeup', title: 'Match base to your undertone in daylight',
    how: 'Swatch three shades along the jawline and check in natural light. The right one disappears into your neck. Undertone is warm (golden), cool (pink) or neutral.',
    why: 'Shop lighting distorts colour; the jaw joins face and neck.',
    suits: 'All skin tones; many brands now offer 40+ shades.',
    limits: 'Skin tone can change with seasons and sun.',
    sources: [],
  },
  {
    id: 'mk-hygiene', category: 'makeup', title: 'Keep eye makeup clean and never share it',
    how: 'Replace mascara around every three months, never add water or saliva, wash brushes regularly and remove eye makeup before sleep.',
    why: 'Eye products can grow bacteria and cause infections.',
    suits: 'Everyone who wears eye makeup.',
    limits: 'Stop using products if eyes become irritated and see a doctor if it persists.',
    sources: [],
  },
  {
    id: 'mk-humid', category: 'makeup', title: 'Humid-weather makeup: fewer, set layers', when: ['humid', 'hot'],
    how: 'Use a light or skin-tint base, powder only the T-zone, choose long-wear liner and cream blush set with powder.',
    why: 'Heavy layers break up in heat and sweat.',
    suits: 'Monsoon and summer in South and East Asia, and humid summers elsewhere.',
    limits: 'Waterproof products need a proper remover.',
    sources: [],
  },
  {
    id: 'mk-beginner', category: 'makeup', title: 'A beginner\'s five-minute face',
    how: 'Concealer only where needed, brow gel, one coat of mascara, cream blush tapped onto the cheeks and a tinted lip balm.',
    why: 'Focuses on features rather than full coverage; quick to learn.',
    suits: 'Beginners, daily wear, school and work.',
    limits: 'This is a starting point; adapt to what you like.',
    sources: [],
  },
  {
    id: 'mk-mistakes', category: 'makeup', title: 'Common mistakes to avoid',
    how: 'Skipping skin prep, foundation too light or too dark, sleeping in makeup, heavy powder under the eyes and using expired products.',
    why: 'Each makes makeup look heavier or irritates the skin.',
    suits: 'Everyone.',
    limits: '',
    sources: [],
  },

  // ---------------- Body ----------------
  {
    id: 'body-shower', category: 'body', title: 'Short, warm showers and a gentle wash', when: ['dry', 'cold'],
    how: 'Keep showers to around 5–10 minutes in warm (not hot) water and use a fragrance-free body wash. Moisturise straight after.',
    why: 'Long hot showers strip the skin\'s natural oils.',
    suits: 'Everyone, especially in winter or hard-water areas.',
    limits: '',
    sources: [S.aadDry],
  },
  {
    id: 'body-exfoliate', category: 'body', title: 'Exfoliate gently and not too often',
    how: 'Once or twice a week, use a mild chemical exfoliant (lactic or glycolic acid lotion) or a soft cloth. Avoid harsh scrubs on irritated skin.',
    why: 'Removes dead cells on rough areas like elbows, knees and heels.',
    suits: 'Normal or rough skin.',
    limits: 'Over-exfoliating causes redness and irritation; skip with sunburn or eczema flares.',
    sources: [S.aadDry],
  },
  {
    id: 'body-spf', category: 'body', title: 'Body sunscreen: the forgotten spots', when: ['uv', 'hot'],
    how: 'Cover ears, back of the neck, hands, feet and the parting in your hair. Reapply outdoors.',
    why: 'These areas burn easily and are often missed.',
    suits: 'Everyone outdoors.',
    limits: 'Cover up with clothing and shade in strong sun.',
    sources: [S.nhsSun],
  },
  {
    id: 'body-hands', category: 'body', title: 'Hands and feet need their own care',
    how: 'Wash hands for 20 seconds with soap; use hand cream afterwards. Dry well between toes and change socks daily.',
    why: 'Handwashing prevents infections; damp feet can lead to athlete\'s foot.',
    suits: 'Everyone; especially in hot, humid climates for feet.',
    limits: 'Persistent itching or cracked skin may need a pharmacist or doctor.',
    sources: [S.cdcHands, S.nhsFeet],
  },
  {
    id: 'body-fragrance', category: 'body', title: 'Fragrance on clothes or pulse points, not irritated skin',
    how: 'Apply perfume to pulse points or clothing rather than freshly shaved or sensitive skin. Patch-test new fragrances.',
    why: 'Fragrance is a common cause of skin allergy.',
    suits: 'Everyone who wears fragrance.',
    limits: 'Some fabrics stain; test on an inside seam.',
    sources: [],
  },

  // ---------------- Hair ----------------
  {
    id: 'hair-wash', category: 'hair', title: 'Wash as often as your scalp needs', when: ['humid', 'hot'],
    how: 'Oily scalps and hot, humid weather may need daily washing; dry, curly or coily hair may need it once a week or less. Shampoo the scalp; condition the lengths.',
    why: 'Shampoo is for the scalp; conditioner protects the ends.',
    suits: 'Adapt to hair type and climate.',
    limits: '',
    sources: [S.aadHair],
  },
  {
    id: 'hair-heat', category: 'hair', title: 'Turn the heat down',
    how: 'Air-dry when you can, use a heat protectant and the lowest effective temperature.',
    why: 'Heat styling damages hair, causing breakage and frizz.',
    suits: 'Everyone using heat tools.',
    limits: '',
    sources: [S.aadHair],
  },
  {
    id: 'hair-dandruff', category: 'hair', title: 'Flakes? Try a medicated shampoo', when: ['cold', 'dry'],
    how: 'Use an anti-dandruff shampoo with zinc pyrithione, ketoconazole, selenium sulfide or salicylic acid; leave it on for the time on the label.',
    why: 'Dandruff is common and these ingredients help control it.',
    suits: 'Adults with mild dandruff.',
    limits: 'See a doctor if the scalp is very red, sore or not improving after a month.',
    sources: [S.nhsDandruff],
  },
  {
    id: 'hair-humid', category: 'hair', title: 'Humidity and frizz',
    how: 'Use conditioner, a leave-in or anti-frizz product, and styles like braids or buns on very humid days.',
    why: 'Damaged or dry hair absorbs moisture from the air and swells, causing frizz.',
    suits: 'Wavy, curly or chemically treated hair in humid cities.',
    limits: '',
    when: ['humid'],
    sources: [S.aadHair],
  },
  {
    id: 'hair-tight', category: 'hair', title: 'Avoid tight styles every day',
    how: 'Alternate tight ponytails, braids and extensions with looser styles; use soft ties.',
    why: 'Constant pulling can cause traction hair loss.',
    suits: 'Anyone who wears protective or tight styles.',
    limits: 'Patchy loss or soreness needs a dermatologist.',
    sources: [S.aadHair],
  },
  {
    id: 'hair-food', category: 'hair', title: 'Hair health starts with a balanced diet',
    how: 'Get enough protein, iron and overall energy from varied meals.',
    why: 'Severe deficiencies and very restrictive diets can cause hair shedding.',
    suits: 'Everyone.',
    limits: 'Supplements only help if you are actually deficient; get blood tests via a doctor.',
    sources: [S.harvardProtein],
  },

  // ---------------- Health ----------------
  {
    id: 'h-sleep', category: 'health', title: 'Protect a regular sleep window', routine: 'night',
    how: 'Keep similar sleep and wake times, a cool dark room, and screens off for a while before bed. Most adults need at least 7 hours.',
    why: 'Regular sleep supports mood, concentration, immunity and skin.',
    suits: 'Adults; teenagers need more.',
    limits: 'Ongoing insomnia or snoring with daytime sleepiness is worth discussing with a doctor.',
    sources: [S.cdcSleep, S.nhsSleep],
  },
  {
    id: 'h-water', category: 'health', title: 'Drink regularly, more in heat', when: ['hot', 'humid'],
    how: 'Water, milk and unsweetened drinks all count. Drink more in hot weather or exercise; pale yellow urine is a simple guide.',
    why: 'Dehydration causes headaches, tiredness and poor concentration.',
    suits: 'Everyone; children and older people are more at risk.',
    limits: 'People with some heart or kidney conditions may need a different amount.',
    sources: [S.nhsWater],
  },
  {
    id: 'h-stress', category: 'health', title: 'Small, daily stress habits',
    how: 'Take short breaks, move, talk to someone, limit caffeine late in the day and try slow breathing.',
    why: 'Regular small habits help more than occasional big changes.',
    suits: 'Everyone.',
    limits: 'If stress or low mood affects daily life, speak to a professional.',
    sources: [S.nhsStress],
  },
  {
    id: 'h-move', category: 'health', title: 'Break up long sitting',
    how: 'Stand or walk for a few minutes every hour; take calls standing up.',
    why: 'Too much sitting is linked to poorer health, even for active people.',
    suits: 'Desk workers and students.',
    limits: '',
    sources: [S.whoActivity],
  },
  {
    id: 'h-prevent', category: 'health', title: 'Keep up preventive checks',
    how: 'Know your blood pressure, keep vaccinations up to date, and attend screenings your health service offers for your age.',
    why: 'Many conditions are easier to manage when found early.',
    suits: 'Adults of all ages.',
    limits: 'Screening schedules differ by country; follow local health guidance.',
    sources: [S.whoDiet],
  },
];

/** Fitness routines with level and setting filters. */
export const ROUTINES = [
  {
    id: 'walk', name: 'Brisk walking plan', level: 'beginner', setting: ['outdoors'], minutes: 30, image: '/images/trends/tips-laces.jpg',
    steps: ['Walk at a pace where you can talk but not sing', 'Start with 10 minutes, 5 days a week', 'Add 5 minutes each week until you reach 30'],
    note: 'Adults are advised to get at least 150 minutes of moderate activity a week.',
    sources: [S.nhsWalking, S.whoActivity],
  },
  {
    id: 'home-strength', name: 'Home strength circuit', level: 'beginner', setting: ['home'], minutes: 20, image: '/images/trends/tips-weights.jpg',
    steps: ['Sit-to-stand from a chair × 10', 'Wall or knee press-ups × 8', 'Glute bridges × 12', 'Bird-dogs × 8 each side', 'Repeat 2–3 rounds, twice a week'],
    note: 'Muscle-strengthening activity on two or more days a week is recommended for adults.',
    sources: [S.nhsStrength, S.nhsActivity],
  },
  {
    id: 'c25k', name: 'Couch to 5K running', level: 'beginner', setting: ['outdoors'], minutes: 30, image: '/images/trends/tips-run.jpg',
    steps: ['Three runs a week with rest days between', 'Alternate short running and walking intervals', 'Increase running time gradually over nine weeks'],
    note: 'Run early or late in hot cities and choose shaded routes.',
    sources: [S.nhsC25k],
  },
  {
    id: 'yoga', name: 'Gentle yoga and mobility', level: 'beginner', setting: ['home', 'studio'], minutes: 20, image: '/images/trends/tips-yoga.jpg',
    steps: ['Cat-cow × 8', 'Child\'s pose 30 seconds', 'Low lunge 30 seconds each side', 'Supine twist 30 seconds each side', 'Slow breathing for 2 minutes'],
    note: 'Yoga may help with flexibility, balance and stress. Avoid poses that cause pain.',
    sources: [S.nccihYoga],
  },
  {
    id: 'gym', name: 'Full-body gym session', level: 'intermediate', setting: ['gym'], minutes: 45, image: '/images/trends/tips-weights.jpg',
    steps: ['Squat or leg press 3 × 8–10', 'Row 3 × 10', 'Dumbbell bench press 3 × 8–10', 'Romanian deadlift 3 × 10', 'Plank 3 × 30 seconds'],
    note: 'Learn technique with light weights first; increase load gradually.',
    sources: [S.nhsStrength, S.whoActivity],
  },
  {
    id: 'pilates', name: 'Mat Pilates core basics', level: 'beginner', setting: ['home', 'studio'], minutes: 25, image: '/images/trends/tips-yoga.jpg',
    steps: ['Pelvic tilts × 10', 'Dead bug × 8 each side', 'Side-lying leg lifts × 10', 'Swimming × 20 seconds', 'Roll down to stretch'],
    note: 'A popular trend; benefits are similar to other strength and mobility work. It is not a weight-loss shortcut.',
    sources: [S.whoActivity],
  },
];

/**
 * Meal ideas by country. Suggestions, not prescriptions: they follow each
 * country's own dietary guidance and common local foods, and do not assume
 * everyone in a country eats the same way. Tags: veg, vegan, nonveg,
 * protein, budget, everyday, restaurant, regional.
 */
export const MEALS = {
  india: {
    guide: S.nin,
    intro: 'Indian dietary guidance emphasises varied whole grains and millets, pulses, vegetables, dairy or alternatives, and limiting fried and sugary foods. Food differs hugely between regions.',
    items: [
      { name: 'Dal, brown rice or roti, sabzi and curd', tags: ['veg', 'protein', 'budget', 'everyday'], note: 'A classic balanced plate: pulses and dairy add protein, vegetables add fibre.', image: '/images/trends/tips-thali.jpg', credit: 'Vyacheslav Argenberg, CC BY 4.0' },
      { name: 'Rajma or chole with jeera rice and salad', tags: ['vegan', 'veg', 'protein', 'budget', 'regional'], note: 'Kidney beans and chickpeas are affordable protein sources.' },
      { name: 'Paneer bhurji with multigrain roti', tags: ['veg', 'protein', 'everyday'], note: 'Paneer adds protein; add vegetables like peppers and peas.' },
      { name: 'Moong dal chilla with mint chutney', tags: ['veg', 'vegan', 'protein', 'budget', 'everyday'], note: 'A high-protein breakfast made from lentil batter.' },
      { name: 'Ragi or millet dosa with sambar', tags: ['vegan', 'veg', 'regional', 'budget'], note: 'Millets are encouraged in Indian guidance; sambar adds lentils and vegetables.', image: '/images/trends/tips-south-thali.jpg', credit: 'Siva301in, CC BY-SA 4.0' },
      { name: 'Egg bhurji or boiled eggs with poha', tags: ['nonveg', 'protein', 'budget', 'everyday'], note: 'Eggs are an affordable protein; add peanuts and vegetables to poha.' },
      { name: 'Fish curry with rice (coastal style)', tags: ['nonveg', 'protein', 'regional'], note: 'Common in coastal regions like Kerala, Goa and Bengal.' },
      { name: 'Restaurant: tandoori chicken or paneer tikka with dal and roti', tags: ['restaurant', 'protein', 'nonveg', 'veg'], note: 'Grilled dishes over creamy or deep-fried ones; ask for less oil.' },
      { name: 'Soy chunks pulao with raita', tags: ['veg', 'protein', 'budget'], note: 'Soy chunks are a cheap, high-protein option.' },
    ],
  },
  'south-korea': {
    guide: S.wikiKorean,
    intro: 'A traditional Korean meal (bapsang) is rice, soup and several vegetable side dishes (banchan), with fermented foods like kimchi.',
    items: [
      { name: 'Bibimbap with egg or tofu', tags: ['veg', 'protein', 'everyday', 'restaurant'], note: 'Rice with a mix of vegetables; egg or tofu adds protein. Go easy on gochujang for less salt.', image: '/images/trends/tips-bibimbap.jpg', credit: 'abex, CC BY-SA 2.0' },
      { name: 'Sundubu-jjigae (soft tofu stew) with rice', tags: ['protein', 'everyday', 'restaurant'], note: 'Tofu-rich stew; versions with seafood or vegetables.' },
      { name: 'Grilled mackerel set (godeungeo-gui)', tags: ['nonveg', 'protein', 'restaurant'], note: 'Oily fish with rice and banchan.' },
      { name: 'Doenjang-jjigae with vegetables', tags: ['veg', 'vegan', 'budget', 'everyday'], note: 'Fermented soybean stew; check if the broth uses anchovy.' },
      { name: 'Kimbap with egg and vegetables', tags: ['budget', 'everyday', 'veg'], note: 'Convenient, portable lunch.' },
      { name: 'Convenience store: boiled eggs, tofu bar, banana', tags: ['budget', 'protein'], note: 'Quick protein when busy.' },
    ],
  },
  japan: {
    guide: S.maff,
    intro: 'Japan\'s food guide (the "spinning top") balances grains, vegetables, fish, meat, eggs and soy, dairy and fruit. Ichiju-sansai — one soup, three dishes — is a traditional pattern.',
    items: [
      { name: 'Grilled fish, rice, miso soup and pickles', tags: ['nonveg', 'protein', 'everyday', 'regional'], note: 'A traditional teishoku set.' },
      { name: 'Natto, rice, egg and miso soup breakfast', tags: ['veg', 'protein', 'budget', 'everyday'], note: 'Natto (fermented soy) is a cheap protein.' },
      { name: 'Tofu and vegetable nabe (hotpot)', tags: ['veg', 'vegan', 'protein'], note: 'Warming in winter; use kombu dashi for vegan.' },
      { name: 'Onigiri and edamame', tags: ['vegan', 'veg', 'budget', 'everyday'], note: 'Simple lunch from convenience stores.' },
      { name: 'Restaurant: soba with tempura on the side', tags: ['restaurant'], note: 'Buckwheat noodles; order tempura as a side to keep it lighter.' },
      { name: 'Chicken and vegetable yakitori with salad', tags: ['nonveg', 'protein', 'restaurant'], note: 'Choose shio (salt) or tare; add vegetable skewers.' },
    ],
  },
  china: {
    guide: S.cns,
    intro: 'Chinese dietary guidelines encourage varied grains, plenty of vegetables and fruit, soy, fish and lean meat, and less salt and oil. Regional cuisines differ greatly.',
    items: [
      { name: 'Steamed fish with ginger, greens and rice', tags: ['nonveg', 'protein', 'regional', 'everyday'], note: 'Cantonese-style steaming uses little oil.' },
      { name: 'Mapo tofu with stir-fried greens', tags: ['protein', 'regional'], note: 'Sichuan dish; versions without minced meat exist.' },
      { name: 'Tomato and egg stir-fry with rice', tags: ['veg', 'protein', 'budget', 'everyday'], note: 'A cheap home classic.' },
      { name: 'Congee with egg and vegetables', tags: ['veg', 'budget', 'everyday'], note: 'Gentle breakfast; add egg or tofu for protein.' },
      { name: 'Restaurant: steamed dishes over deep-fried', tags: ['restaurant'], note: 'Choose steamed or stir-fried dishes and share plates.' },
      { name: 'Soy milk with whole-grain baozi', tags: ['veg', 'vegan', 'budget'], note: 'Common breakfast; pick vegetable fillings.' },
    ],
  },
  'united-states': {
    guide: S.myplate,
    intro: 'MyPlate suggests half a plate of fruit and vegetables, with grains (half whole) and protein, plus dairy or fortified alternatives.',
    items: [
      { name: 'Black bean and vegetable burrito bowl', tags: ['vegan', 'veg', 'protein', 'budget', 'restaurant'], note: 'Beans, rice and salsa; easy on cheese and sour cream.' },
      { name: 'Greek yogurt with oats and berries', tags: ['veg', 'protein', 'everyday', 'budget'], note: 'High-protein breakfast.' },
      { name: 'Rotisserie chicken, salad and whole-grain bread', tags: ['nonveg', 'protein', 'budget', 'everyday'], note: 'Supermarket shortcut for a balanced dinner.' },
      { name: 'Canned tuna or chickpea salad sandwich', tags: ['protein', 'budget'], note: 'Cheap pantry protein.' },
      { name: 'Restaurant: grilled options and veg sides', tags: ['restaurant'], note: 'Swap fries for vegetables or salad; check portion sizes.' },
    ],
  },
  'united-kingdom': {
    guide: S.eatwell,
    intro: 'The Eatwell Guide recommends basing meals on starchy carbohydrates (wholegrain where possible), plenty of fruit and vegetables, some protein and dairy.',
    items: [
      { name: 'Beans on wholemeal toast', tags: ['vegan', 'veg', 'budget', 'everyday', 'protein'], note: 'Cheap protein and fibre; choose reduced-sugar beans.' },
      { name: 'Porridge with fruit and milk', tags: ['veg', 'budget', 'everyday'], note: 'Oats are filling and cheap.' },
      { name: 'Baked salmon, potatoes and greens', tags: ['nonveg', 'protein'], note: 'Oily fish is recommended once a week.' },
      { name: 'Lentil and vegetable soup', tags: ['vegan', 'veg', 'budget'], note: 'Batch-cook for the week.' },
      { name: 'Restaurant: jacket potato with beans or tuna', tags: ['restaurant', 'budget'], note: 'A filling, simple option at cafés.' },
    ],
  },
  germany: {
    guide: S.dge,
    intro: 'The German Nutrition Society recommends mainly plant-based eating with whole grains, pulses, vegetables and fruit, and moderate amounts of dairy, fish and meat.',
    items: [
      { name: 'Wholegrain bread with quark and vegetables', tags: ['veg', 'protein', 'budget', 'everyday'], note: 'Quark is a high-protein dairy staple.' },
      { name: 'Lentil stew (Linseneintopf)', tags: ['vegan', 'veg', 'budget', 'regional'], note: 'Traditional and cheap.' },
      { name: 'Muesli with yoghurt and fruit', tags: ['veg', 'everyday'], note: 'Choose unsweetened.' },
      { name: 'Fish with potatoes and salad', tags: ['nonveg', 'protein'], note: 'Herring and salmon are common.' },
      { name: 'Restaurant: Turkish lentil soup or grilled dishes', tags: ['restaurant', 'budget'], note: 'Widely available and filling.' },
    ],
  },
  italy: {
    guide: S.crea,
    intro: 'Italian guidelines follow the Mediterranean pattern: vegetables, legumes, whole grains, fruit, olive oil, fish and moderate amounts of meat and cheese.',
    items: [
      { name: 'Pasta e fagioli (pasta and beans)', tags: ['veg', 'vegan', 'budget', 'regional', 'protein'], note: 'Classic legume-and-grain dish.' },
      { name: 'Minestrone with wholegrain bread', tags: ['vegan', 'veg', 'budget', 'everyday'], note: 'Lots of vegetables.' },
      { name: 'Grilled fish with vegetables and olive oil', tags: ['nonveg', 'protein'], note: 'Mediterranean staple.' },
      { name: 'Ricotta, tomato and egg frittata', tags: ['veg', 'protein'], note: 'Simple protein-rich dish.' },
      { name: 'Restaurant: legume-based primo and a vegetable contorno', tags: ['restaurant'], note: 'Balance pasta with a vegetable side.' },
    ],
  },
  france: {
    guide: S.whoDiet,
    intro: 'Balanced French meals often include vegetables, bread, a protein dish and dairy, with fruit to finish.',
    items: [
      { name: 'Lentil salad (salade de lentilles) with vegetables', tags: ['vegan', 'veg', 'budget', 'protein'], note: 'Puy lentils are a French staple.' },
      { name: 'Omelette with salad', tags: ['veg', 'protein', 'budget'], note: 'Quick café option.' },
      { name: 'Fish, vegetables and potatoes', tags: ['nonveg', 'protein'], note: 'Simple balanced plate.' },
    ],
  },
};

export const MEAL_FILTERS = [
  { value: 'veg', label: 'Vegetarian' }, { value: 'vegan', label: 'Vegan' }, { value: 'nonveg', label: 'Non-vegetarian' },
  { value: 'protein', label: 'High-protein' }, { value: 'budget', label: 'Budget-friendly' }, { value: 'everyday', label: 'Everyday' },
  { value: 'restaurant', label: 'Restaurant' }, { value: 'regional', label: 'Regional' },
];

export const TIP_SOURCES = S;
