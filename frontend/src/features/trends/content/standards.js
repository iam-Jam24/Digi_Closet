/**
 * Fashion Standard Analytics: editorial profiles of fashion and beauty
 * culture by place. Written to describe cultural and media influences, not
 * to rank appearances: no body type, skin tone or feature is presented as
 * better than another, and every profile separates media ideals from the
 * diversity of real people. Countries are described through their cities,
 * generations and subcultures rather than as one look.
 *
 * `compare` holds one short line per comparison dimension (COMPARE_DIMENSIONS)
 * so any two places can be set side by side.
 *
 * Reviewed: 2026-12-02. Add a place by adding a profile with the same shape.
 */

const wiki = (title, label) => ({
  title: label || title.replace(/_/g, ' '),
  url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
  publisher: 'Wikipedia',
});

export const SECTIONS = [
  { key: 'culture', label: 'Fashion culture' },
  { key: 'beauty', label: 'Beauty aesthetics' },
  { key: 'body', label: 'Body & styling standards' },
  { key: 'industry', label: 'Industry & influences' },
  { key: 'changes', label: 'Current changes' },
];

export const COMPARE_DIMENSIONS = [
  { key: 'everyday', label: 'Everyday fashion' },
  { key: 'silhouettes', label: 'Popular silhouettes' },
  { key: 'colours', label: 'Colour preferences' },
  { key: 'makeup', label: 'Makeup aesthetics' },
  { key: 'hair', label: 'Hair' },
  { key: 'influences', label: 'Fashion influences' },
  { key: 'climate', label: 'Climate & dressing' },
  { key: 'tradition', label: 'Traditional and modern' },
  { key: 'current', label: 'What is changing' },
];

export const STANDARDS = [
  // ======================= INDIA =======================
  {
    slug: 'india',
    kicker: 'South Asia',
    image: '/images/editorial/studio-cream-set-coral.jpg',
    headline: 'Many Indias, one wardrobe of contrasts.',
    intro: 'India has no single national look. Regional textiles, climate, religion, work and city life shape what people wear, and the same person may move between a kurta, jeans and a silk saree in one week.',
    sections: {
      culture: [
        { h: 'Everyday dressing', p: 'Kurtas and kurta sets, salwar kameez, sarees, jeans and T-shirts sit side by side. Cotton and linen dominate for much of the year because of the heat.' },
        { h: 'Traditional influence', p: 'Handloom and regional crafts such as Banarasi silk, Kanjeevaram, Chikankari, Bandhani and Ikat stay central, especially for festivals and weddings, which drive a large share of fashion spending.' },
        { h: 'Cities and youth', p: 'Mumbai, Delhi and Bengaluru have distinct scenes: Mumbai leans on film and nightlife, Delhi on couture and occasion wear, Bengaluru on relaxed tech-campus casual and streetwear. Young people mix sneakers and oversized fits with kurtas.' },
        { h: 'Formal and work', p: 'Office dress ranges from Western business wear to "Indo-Western" kurtas with trousers; the Nehru jacket and bandhgala remain formal options for men.' },
      ],
      beauty: [
        { h: 'Makeup', p: 'Kohl-lined eyes have deep traditional roots. Everyday makeup is often light, while wedding and festive makeup is elaborate. Brands now offer far wider foundation ranges for Indian skin tones.' },
        { h: 'Hair and grooming', p: 'Hair oiling is a widespread family habit; long hair is traditionally valued, but short cuts are common in cities. Henna (mehndi) is part of celebrations.' },
        { h: 'Skincare', p: 'Ayurveda-influenced and ingredient-led skincare (sunscreen, niacinamide, vitamin C) have both grown, led by direct-to-consumer brands and social media.' },
        { h: 'Colourism and its critics', p: 'Skin-lightening advertising has a long, criticised history. After public campaigns, the brand Fair & Lovely was renamed Glow & Lovely in 2020; "Dark is Beautiful" and similar movements challenge colour bias.' },
      ],
      body: [
        { h: 'Media ideals', p: 'Bollywood and advertising have promoted narrow ideals of fair skin and slimness, which shifted over time towards toned, gym-fit bodies.' },
        { h: 'Representation', p: 'Size-inclusive Indian labels, darker-skinned models and creators are more visible than a decade ago, though mainstream advertising still lags.' },
        { h: 'Real diversity', p: 'Across India\'s regions there is enormous variation in skin tone, hair texture and body shape; no single look represents the country.' },
      ],
      industry: [
        { h: 'Designers', p: 'Sabyasachi Mukherjee, Manish Malhotra, Anita Dongre, Rahul Mishra (who shows in Paris) and Gaurav Gupta are among the best-known names; bridal and couture are major businesses.' },
        { h: 'Fashion weeks', p: 'Lakmé Fashion Week (Mumbai) and India Couture Week (Delhi) are the main showcases.' },
        { h: 'Influences', p: 'Film stars, cricketers and Instagram creators drive trends; wedding season sets the calendar for occasion wear.' },
      ],
      changes: [
        { h: 'Handloom pride', p: 'Younger shoppers are rediscovering regional textiles and craft-led labels, partly as a sustainability choice.' },
        { h: 'Streetwear and sneakers', p: 'Homegrown streetwear and sneaker culture grew fast in the 2020s, especially in Mumbai, Delhi and Bengaluru.' },
        { h: 'Online-first shopping', p: 'Marketplaces and social commerce have brought fast trends to smaller cities.' },
      ],
    },
    compare: {
      everyday: 'Kurtas, salwar kameez and sarees alongside jeans and tees; cotton for heat.',
      silhouettes: 'Flowing, layered and draped shapes for traditional wear; relaxed and oversized for youth casual.',
      colours: 'Rich and saturated colours are common, especially for occasions; white and pastels in summer.',
      makeup: 'Kohl-lined eyes; light everyday looks, elaborate festive and bridal makeup.',
      hair: 'Hair oiling routines; long hair traditionally valued, short cuts common in cities.',
      influences: 'Bollywood, cricketers, wedding season and Instagram creators.',
      climate: 'Mostly hot, with humid coasts and monsoon rain; north India has cool winters.',
      tradition: 'Traditional dress is everyday wear for many, not only ceremonial.',
      current: 'Handloom revival, homegrown streetwear and online-first shopping in smaller cities.',
    },
    evolution: [
      { era: '1950s–70s', text: 'Sarees and salwar kameez dominate; Hindi cinema starts to set trends, from 1960s tight kurtas to 1970s bell-bottoms.' },
      { era: '1980s–90s', text: 'Economic liberalisation (1991) brings international brands and satellite TV; Indian designers and fashion weeks emerge.' },
      { era: '2000s', text: 'Indo-Western fusion goes mainstream; malls and denim spread beyond big cities.' },
      { era: '2010s', text: 'E-commerce and Instagram speed up trends; designer bridal wear becomes a national obsession.' },
      { era: '2020s', text: 'Handloom and craft revival, sneaker culture, and inclusive beauty campaigns challenge colourism.' },
    ],
    sources: [
      wiki('Clothing in India'), wiki('Sari'), wiki('Lakmé Fashion Week'), wiki('Glow & Lovely'), wiki('Khadi'),
      { title: 'Lakmé Fashion Week', url: 'https://www.lakmefashionweek.co.in/', publisher: 'FDCI × Lakmé' },
      { title: 'Fashion Design Council of India', url: 'https://www.fdci.org/', publisher: 'FDCI' },
    ],
  },

  // ======================= SOUTH KOREA =======================
  {
    slug: 'south-korea',
    kicker: 'East Asia',
    image: '/images/editorial/studio-grey-blazer-woman.jpg',
    headline: 'Polished, fast and exported to the world.',
    intro: 'South Korea\'s fashion and beauty move quickly, amplified by K-pop, K-dramas and an advanced beauty industry. Seoul neighbourhoods each have their own character, and minimal everyday style sits beside bold idol fashion.',
    sections: {
      culture: [
        { h: 'Everyday dressing', p: 'Clean, coordinated outfits are common: wide trousers, long coats, knits and neat trainers, with careful attention to fit and layering.' },
        { h: 'Seoul\'s neighbourhoods', p: 'Seongsu-dong is known for concept stores and pop-ups, Hongdae for youthful street style, Gangnam and Cheongdam-dong for luxury, and Dongdaemun for its huge wholesale fashion markets.' },
        { h: 'Traditional influence', p: 'Hanbok is worn for holidays like Seollal and Chuseok, and "modern hanbok" brands bring its lines into daily clothing.' },
        { h: 'Seasons', p: 'Four strong seasons, with hot, humid summers and cold winters, make layering and long padded coats essential.' },
      ],
      beauty: [
        { h: 'Skin first', p: 'Korean beauty (K-beauty) is built around multi-step skincare, hydration and sun protection. Ideas like "glass skin" describe a dewy, even finish.' },
        { h: 'Makeup', p: 'Everyday makeup is often natural-looking: gradient lips, straight brows and soft, luminous base.' },
        { h: 'Men\'s grooming', p: 'Skincare and light makeup for men are more normalised than in many Western markets.' },
        { h: 'Hair', p: 'Salons are trend-led: soft perms, see-through bangs and layered cuts such as the hush and wolf cuts.' },
      ],
      body: [
        { h: 'Media ideals', p: 'Entertainment and advertising have promoted very slim figures and specific facial features, and South Korea has one of the highest rates of cosmetic procedures in the world.' },
        { h: 'Pushback', p: 'The "escape the corset" (탈코르셋) movement from 2018 saw some women reject makeup and beauty pressure publicly.' },
        { h: 'Real diversity', p: 'Ideals shown on screen are narrower than the range of Korean people; plus-size and body-positive creators are slowly gaining visibility.' },
      ],
      industry: [
        { h: 'Fashion week', p: 'Seoul Fashion Week, organised by the Seoul city government, runs twice a year.' },
        { h: 'Brands and designers', p: 'Labels such as Wooyoungmi, Juun.J, Ader Error, Andersson Bell and Gentle Monster are known internationally; Musinsa is a major fashion platform.' },
        { h: 'Influences', p: 'K-pop idols are ambassadors for global luxury houses, and K-drama costumes sell out quickly.' },
      ],
      changes: [
        { h: 'Global reach', p: 'K-beauty products and Korean labels are now sold worldwide, and Seoul is a stop for international pop-ups.' },
        { h: 'Gender-neutral style', p: 'Unisex fits and shared beauty routines are increasingly common among young people.' },
        { h: 'Heritage revival', p: 'Modern hanbok and traditional craft are gaining a younger audience.' },
      ],
    },
    compare: {
      everyday: 'Neat, coordinated outfits; wide trousers, long coats, knits and clean trainers.',
      silhouettes: 'Relaxed, oversized or long silhouettes, carefully layered.',
      colours: 'Neutrals and soft tones for daily wear; bright and playful in youth and idol fashion.',
      makeup: 'Natural, luminous base, gradient lips and straight brows.',
      hair: 'Soft perms, see-through bangs and layered cuts; salon culture is trend-led.',
      influences: 'K-pop idols, K-dramas, Seoul concept stores and fashion platforms.',
      climate: 'Four distinct seasons: hot, humid summers and cold winters.',
      tradition: 'Hanbok for holidays; modern hanbok brands bring it into daily wear.',
      current: 'Global expansion of K-beauty and Korean labels; more gender-neutral style.',
    },
    evolution: [
      { era: '1950s–70s', text: 'Post-war Western clothing spreads; hanbok shifts from daily wear to ceremonial wear.' },
      { era: '1980s–90s', text: 'Seoul Olympics (1988) and economic growth; first K-pop generation shapes youth style.' },
      { era: '2000s', text: 'The Korean Wave (Hallyu) spreads dramas and music across Asia; skincare brands expand.' },
      { era: '2010s', text: 'K-beauty goes global; idols become luxury ambassadors; Seoul Fashion Week grows.' },
      { era: '2020s', text: 'Seongsu pop-up culture, modern hanbok, and debate about beauty pressure.' },
    ],
    sources: [
      wiki('Korean Wave'), wiki('Hanbok'), wiki('South Korean beauty standards'), wiki('Seoul Fashion Week'), wiki('Cosmetic surgery in South Korea'),
      { title: 'Seoul Fashion Week', url: 'https://www.seoulfashionweek.org/', publisher: 'Seoul Metropolitan Government' },
    ],
  },

  // ======================= JAPAN =======================
  {
    slug: 'japan',
    kicker: 'East Asia',
    image: '/images/editorial/studio-suit-mono.jpg',
    headline: 'Craft, subculture and quiet precision.',
    intro: 'Japan combines some of the world\'s most experimental fashion with a strong culture of quality, craft and modest everyday dressing. Tokyo and Osaka, and Japan\'s many subcultures, each tell a different story.',
    sections: {
      culture: [
        { h: 'Everyday dressing', p: 'Layered, modest and practical outfits are common: long skirts, wide trousers, cardigans and comfortable shoes, chosen for walking and public transport.' },
        { h: 'Tokyo and Osaka', p: 'Tokyo\'s Harajuku, Shibuya and Shimokitazawa are known for street and vintage style; Osaka is often described as bolder and more playful, with its Amerikamura district a youth hub.' },
        { h: 'Subcultures', p: 'Lolita, gyaru, visual kei, kawaii and Ura-Harajuku streetwear have long histories and global followings.' },
        { h: 'Traditional dress', p: 'Kimono and yukata are worn for festivals, ceremonies and summer events; Coming of Age Day shows formal furisode.' },
      ],
      beauty: [
        { h: 'Skincare', p: 'J-beauty favours gentle cleansing, hydration and sun protection, with long-established brands and pharmacy (drugstore) cosmetics.' },
        { h: 'Makeup', p: 'Soft, natural makeup is common for work; blush placed high on the cheeks and gentle eye looks are characteristic.' },
        { h: 'Hair', p: 'Precise salon culture; bobs, layered cuts and soft colours, with stricter rules in some schools and workplaces.' },
      ],
      body: [
        { h: 'Media ideals', p: 'Media have promoted slimness, and the term "kawaii" also carries expectations of youthfulness.' },
        { h: 'Representation', p: 'Biracial models and celebrities have become more visible, raising debate about who represents Japan.' },
        { h: 'Real diversity', p: 'Everyday Japanese style is far more varied than either media ideals or Western stereotypes of "Japanese minimalism".' },
      ],
      industry: [
        { h: 'Designers', p: 'Rei Kawakubo (Comme des Garçons), Yohji Yamamoto and Issey Miyake changed global fashion from the 1980s; Sacai and Undercover continue that line.' },
        { h: 'Fashion week', p: 'Rakuten Fashion Week Tokyo runs twice a year.' },
        { h: 'Retail and denim', p: 'Uniqlo made Japanese basics global; Okayama is famous for selvedge denim.' },
      ],
      changes: [
        { h: 'Second-hand and vintage', p: 'Resale and vintage shopping are strong and growing.' },
        { h: 'Gender norms', p: 'Genderless (jendāresu) fashion and men\'s makeup are more visible among young people.' },
        { h: 'Craft revival', p: 'Interest in kimono reuse and traditional textiles is growing.' },
      ],
    },
    compare: {
      everyday: 'Layered, modest and practical; long skirts, wide trousers, cardigans.',
      silhouettes: 'Loose and layered, with oversized and asymmetric avant-garde influences.',
      colours: 'Muted neutrals, navy and black, with subcultures using pastels and bold colour.',
      makeup: 'Soft, natural makeup; high-placed blush; gentle eyes.',
      hair: 'Precise salon cuts, bobs and soft colours.',
      influences: 'Avant-garde designers, street subcultures, Uniqlo basics and magazines.',
      climate: 'Humid summers and cold winters; rainy season in early summer.',
      tradition: 'Kimono and yukata for ceremonies and summer festivals.',
      current: 'Vintage and resale, genderless style and craft revival.',
    },
    evolution: [
      { era: '1950s–70s', text: 'Western clothing becomes everyday; kimono becomes formal wear.' },
      { era: '1980s', text: 'Kawakubo and Yamamoto shock Paris with black, deconstructed clothing.' },
      { era: '1990s–2000s', text: 'Harajuku street style, gyaru and Ura-Harajuku streetwear; FRUiTS magazine documents it.' },
      { era: '2010s', text: 'Uniqlo goes global; FRUiTS stops monthly print in 2017.' },
      { era: '2020s', text: 'Resale, genderless style and a renewed interest in craft.' },
    ],
    sources: [
      wiki('Japanese street fashion'), wiki('Kimono'), wiki('Rei Kawakubo'), wiki('Kawaii'), wiki('Lolita fashion'),
      { title: 'Rakuten Fashion Week Tokyo', url: 'https://rakutenfashionweektokyo.com/', publisher: 'Japan Fashion Week Organization' },
    ],
  },

  // ======================= CHINA =======================
  {
    slug: 'china',
    kicker: 'East Asia',
    image: '/images/editorial/studio-cream-puffer.jpg',
    headline: 'Guochao, heritage and the speed of social commerce.',
    intro: 'China is the world\'s largest market for many fashion and beauty categories, and its trends move through domestic platforms such as Douyin, Xiaohongshu (RED) and Tmall. Shanghai and Beijing differ, and regional and generational differences are large.',
    sections: {
      culture: [
        { h: 'Everyday dressing', p: 'Practical casual wear and sportswear are widespread, while big cities follow fast-changing online trends.' },
        { h: 'Shanghai and Beijing', p: 'Shanghai is the commercial fashion capital, home to Shanghai Fashion Week and many independent designers; Beijing has a strong art and design scene and a more understated style.' },
        { h: 'Guochao', p: '"Guochao" (national trend) describes pride in Chinese brands and Chinese cultural motifs, from sportswear such as Li-Ning to heritage-inspired streetwear.' },
        { h: 'Heritage dress', p: 'The Hanfu movement revives Han Chinese traditional dress, and the qipao (cheongsam) remains a symbol of 20th-century Shanghai style.' },
      ],
      beauty: [
        { h: 'Makeup', p: 'C-beauty brands such as Florasis, known for ornate packaging inspired by Chinese art, grew quickly; trends spread through livestream shopping.' },
        { h: 'Skincare', p: 'Sun protection is highly valued; sun-protective clothing, hats and face coverings are common in summer.' },
        { h: 'Hair', p: 'Long hair remains popular, with layered cuts and soft colour trends following social media.' },
      ],
      body: [
        { h: 'Media ideals', p: 'Social media trends have promoted very slim ideals, such as viral challenges comparing waists to sheets of paper, which drew wide criticism.' },
        { h: 'Representation', p: 'Plus-size and more diverse models remain rare in mainstream media but are growing among independent brands.' },
        { h: 'Real diversity', p: 'China\'s population spans dozens of ethnic groups and very different regional climates and lifestyles.' },
      ],
      industry: [
        { h: 'Fashion week', p: 'Shanghai Fashion Week and China Fashion Week (Beijing) run twice a year.' },
        { h: 'Designers', p: 'Guo Pei (couture), Uma Wang, Masha Ma, Shushu/Tong and Angel Chen are among names known internationally.' },
        { h: 'Platforms', p: 'Douyin, Xiaohongshu and Tmall shape what sells; livestream hosts can move huge volumes.' },
      ],
      changes: [
        { h: 'Domestic brands', p: 'Chinese brands have gained share from international labels, especially among young shoppers.' },
        { h: 'Outdoor and sport', p: 'Outdoor gear and gorpcore-style dressing grew strongly from 2023.' },
        { h: 'Heritage', p: 'Hanfu and heritage-inspired design keep attracting Gen Z.' },
      ],
    },
    compare: {
      everyday: 'Practical casual and sportswear, with fast online-led trends in big cities.',
      silhouettes: 'Mixed: relaxed sporty shapes, tailored city wear and heritage-inspired cuts.',
      colours: 'Neutrals for daily wear; red and gold for celebrations and New Year.',
      makeup: 'Polished base and ornate C-beauty packaging; trends spread via livestreams.',
      hair: 'Long hair popular; layered cuts and soft colours.',
      influences: 'Douyin, Xiaohongshu, livestream hosts, guochao brands and celebrities.',
      climate: 'Huge range: humid subtropical south, dry cold north.',
      tradition: 'Hanfu movement and qipao as heritage statements.',
      current: 'Domestic brands rising, outdoor gear boom and heritage revival.',
    },
    evolution: [
      { era: '1950s–70s', text: 'The Mao suit and plain, uniform clothing dominate.' },
      { era: '1980s–90s', text: 'Reform and opening up brings Western clothing, colour and the first fashion magazines.' },
      { era: '2000s', text: 'International luxury enters; Shanghai becomes a fashion centre.' },
      { era: '2010s', text: 'E-commerce and social platforms transform shopping; guochao begins.' },
      { era: '2020s', text: 'Domestic brands, Hanfu and C-beauty rise; livestream shopping peaks.' },
    ],
    sources: [
      wiki('Guochao'), wiki('Hanfu Movement'), wiki('Qipao'), wiki('Shanghai Fashion Week'), wiki('RedNote', 'Xiaohongshu (RedNote)'),
    ],
  },

  // ======================= UNITED STATES =======================
  {
    slug: 'united-states',
    kicker: 'North America',
    image: '/images/editorial/editorial-duo-sunglasses.jpg',
    headline: 'Casual by default, diverse by design.',
    intro: 'American fashion is defined by casualwear and sportswear, from denim and sneakers to athleisure. Huge regional, cultural and climate differences mean New York, Los Angeles and Chicago dress very differently.',
    sections: {
      culture: [
        { h: 'Everyday dressing', p: 'Jeans, T-shirts, hoodies, sneakers and athleisure are the American default, and workplace dress became markedly more casual after 2020.' },
        { h: 'Regional styles', p: 'New York leans tailored and black; Los Angeles relaxed and sun-ready; Chicago practical for harsh winters. The South and West have their own traditions, from preppy to Western wear.' },
        { h: 'Subcultures', p: 'Hip-hop, skate, surf, workwear and preppy style all began or grew in the US and shape global fashion.' },
      ],
      beauty: [
        { h: 'Makeup', p: 'Both full-coverage, contoured looks and "no-makeup" makeup are popular; celebrity-founded brands are a big force.' },
        { h: 'Inclusive ranges', p: 'Wider foundation ranges became an industry expectation after Fenty Beauty launched with 40 shades in 2017.' },
        { h: 'Hair', p: 'Natural-hair movements among Black Americans, supported by the CROWN Act laws against hair discrimination in many states, reshaped hair norms.' },
      ],
      body: [
        { h: 'Media ideals', p: 'Ideals have shifted from 1990s thinness to the curvier 2010s and back towards slimness, a change linked in public debate to GLP-1 weight-loss drugs.' },
        { h: 'Body positivity', p: 'Body positivity and body neutrality movements pushed brands to extend sizes and use more diverse models.' },
        { h: 'Real diversity', p: 'The US is highly diverse in ethnicity, body size and style; media ideals have never reflected the whole population.' },
      ],
      industry: [
        { h: 'Designers and brands', p: 'Ralph Lauren, Calvin Klein, Marc Jacobs, Tom Ford, The Row, Telfar and Pyer Moss span heritage to new voices; Nike and Levi\'s are global staples.' },
        { h: 'Institutions', p: 'The CFDA organises New York Fashion Week; the Met Gala supports the Costume Institute.' },
        { h: 'Influencers', p: 'Celebrities, athletes and creators have huge influence on what sells.' },
      ],
      changes: [
        { h: 'Resale', p: 'Second-hand platforms are mainstream, especially among Gen Z.' },
        { h: 'Workwear and Western', p: 'Heritage workwear and Western-style pieces have returned.' },
        { h: 'Slimness debate', p: 'The spread of weight-loss drugs has renewed debate about thinness ideals.' },
      ],
    },
    compare: {
      everyday: 'Jeans, sneakers, hoodies and athleisure as the default.',
      silhouettes: 'Relaxed and casual; sportswear-led.',
      colours: 'Wide range; denim blue, black and neutrals as staples.',
      makeup: 'From full-glam contouring to natural "no-makeup" makeup.',
      hair: 'Wide diversity; natural-hair movement and protective styles.',
      influences: 'Celebrities, athletes, hip-hop, Hollywood and creators.',
      climate: 'Extremely varied: cold north-east and Midwest, warm south and west coast.',
      tradition: 'Heritage is denim, workwear, Western and Native American design.',
      current: 'Resale, workwear revival and debate about thinness ideals.',
    },
    evolution: [
      { era: '1950s–70s', text: 'Denim and casual sportswear spread; hippie and disco eras.' },
      { era: '1980s–90s', text: 'Power dressing, hip-hop style and 1990s minimalism.' },
      { era: '2000s', text: 'Celebrity culture, low-rise jeans and fast fashion.' },
      { era: '2010s', text: 'Athleisure, streetwear and body-positivity campaigns.' },
      { era: '2020s', text: 'Casual workwear, resale and renewed thinness debates.' },
    ],
    sources: [
      wiki('Fashion in the United States'), wiki('Fenty Beauty'), wiki('CROWN Act of 2022', 'CROWN Act'), wiki('Body positivity'), wiki('Council of Fashion Designers of America'),
      { title: 'CFDA', url: 'https://cfda.com/', publisher: 'Council of Fashion Designers of America' },
    ],
  },

  // ======================= NEW YORK =======================
  {
    slug: 'new-york',
    parent: 'united-states',
    kicker: 'United States · City',
    image: '/images/editorial/studio-camel-coat.jpg',
    headline: 'Black coats, fast walking, endless mixing.',
    intro: 'New York dresses for walking, subways and sudden weather. It is a fashion capital where designers, publishers and street style meet, and its neighbourhoods dress differently.',
    sections: {
      culture: [
        { h: 'Everyday dressing', p: 'Practical layers in black and neutral colours, long coats in winter and sneakers or boots for walking.' },
        { h: 'Neighbourhoods', p: 'SoHo and the Lower East Side lean experimental and downtown; Midtown professional; Brooklyn neighbourhoods have their own creative styles.' },
        { h: 'Culture', p: 'Hip-hop was born in the Bronx and its style remains central to the city.' },
      ],
      beauty: [
        { h: 'Makeup and hair', p: 'Polished but quick routines; salons and barbershops reflect the city\'s many communities.' },
        { h: 'Skincare', p: 'Dermatologist-led brands and wellness culture are strong.' },
      ],
      body: [
        { h: 'Media and reality', p: 'Home of major fashion magazines that shaped narrow ideals, and also of diverse street style that challenges them.' },
      ],
      industry: [
        { h: 'Fashion week', p: 'New York Fashion Week runs every February and September.' },
        { h: 'Institutions', p: 'The Met\'s Costume Institute, the Fashion Institute of Technology (FIT) and Parsons train and celebrate designers.' },
        { h: 'Media', p: 'Major fashion magazines such as Vogue and Harper\'s Bazaar are based here.' },
      ],
      changes: [
        { h: 'Downtown revival', p: 'A new generation of downtown designers and vintage shops is shaping trends.' },
        { h: 'Casual offices', p: 'Hybrid work has softened business dress.' },
      ],
    },
    compare: {
      everyday: 'Practical black and neutral layers for walking and the subway.',
      silhouettes: 'Long coats, straight trousers, sharp tailoring mixed with streetwear.',
      colours: 'Black first, then neutrals.',
      makeup: 'Polished but fast routines.',
      hair: 'Hugely varied, reflecting many communities.',
      influences: 'Fashion magazines, hip-hop, downtown designers and street style.',
      climate: 'Cold winters and hot, humid summers.',
      tradition: 'Immigrant communities keep many traditions alive.',
      current: 'Downtown designer revival and vintage.',
    },
    evolution: [
      { era: '1940s–60s', text: 'Seventh Avenue becomes the centre of American ready-to-wear.' },
      { era: '1970s–80s', text: 'Hip-hop in the Bronx; designer jeans and power dressing.' },
      { era: '1990s–2000s', text: 'Minimalism, Sex and the City, and the rise of street-style photography.' },
      { era: '2010s–20s', text: 'Streetwear stores like Supreme set global hype; downtown labels return.' },
    ],
    sources: [
      wiki('New York Fashion Week'), wiki('Garment District, Manhattan'), wiki('Hip-hop fashion'),
      { title: 'New York Fashion Week (CFDA)', url: 'https://nyfw.com/', publisher: 'CFDA' },
    ],
  },

  // ======================= UNITED KINGDOM =======================
  {
    slug: 'united-kingdom',
    kicker: 'Europe',
    image: '/images/editorial/grey-blazer-portrait.jpg',
    headline: 'Tailoring, rebellion and the rain.',
    intro: 'British fashion pairs Savile Row tailoring and heritage brands with subcultures that changed world fashion, from mods to punk to grime. The weather shapes everything.',
    sections: {
      culture: [
        { h: 'Everyday dressing', p: 'Layers, waterproof coats, knitwear and boots for changeable weather; jeans and trainers are standard.' },
        { h: 'Subcultures', p: 'Mods, punks, skinheads, ravers, Britpop fans and grime artists all created distinctive British looks.' },
        { h: 'Heritage', p: 'Tailoring on Savile Row, the trench coat, the Barbour jacket and Fair Isle knitwear are long-standing British classics.' },
      ],
      beauty: [
        { h: 'Makeup', p: 'Ranges from natural looks to bold, music-led styles; London is a centre for editorial makeup artists.' },
        { h: 'Hair', p: 'Experimental cuts and colour, from punk to the modern mullet.' },
      ],
      body: [
        { h: 'Media ideals', p: 'British fashion media helped popularise 1990s "heroin chic", later widely criticised.' },
        { h: 'Regulation', p: 'The UK Advertising Standards Authority restricts some ads that promote unhealthy body images or are heavily retouched.' },
        { h: 'Real diversity', p: 'Multicultural Britain, especially London, has diverse styles and beauty norms.' },
      ],
      industry: [
        { h: 'Designers', p: 'Vivienne Westwood, Alexander McQueen, Stella McCartney, Grace Wales Bonner, Simone Rocha and JW Anderson.' },
        { h: 'Institutions', p: 'The British Fashion Council runs London Fashion Week; Central Saint Martins is a famous fashion school.' },
        { h: 'High street', p: 'British high-street retailers and online fast-fashion companies are influential.' },
      ],
      changes: [
        { h: 'Second-hand', p: 'Charity shops and resale are mainstream.' },
        { h: 'Terrace style', p: 'Football shirts and "blokecore" became fashion.' },
      ],
    },
    compare: {
      everyday: 'Layers, waterproofs, knitwear and boots for changeable weather.',
      silhouettes: 'Sharp tailoring mixed with relaxed streetwear.',
      colours: 'Neutrals, navy and heritage checks; bold subculture colour.',
      makeup: 'Natural to bold editorial and music-led looks.',
      hair: 'Experimental cuts and colours.',
      influences: 'Subcultures, music, art schools and football culture.',
      climate: 'Mild, wet and changeable all year.',
      tradition: 'Tailoring, tweed, tartan and heritage outerwear.',
      current: 'Second-hand fashion and football-shirt style.',
    },
    evolution: [
      { era: '1960s', text: 'Swinging London: Mary Quant\'s mini skirt and mod style.' },
      { era: '1970s–80s', text: 'Punk with Vivienne Westwood; New Romantics.' },
      { era: '1990s', text: 'Britpop, Cool Britannia and Alexander McQueen.' },
      { era: '2000s–10s', text: 'Indie style, high-street fast fashion and grime.' },
      { era: '2020s', text: 'Resale, terrace style and a new generation of designers.' },
    ],
    sources: [
      wiki('British fashion'), wiki('Savile Row'), wiki('Punk fashion'), wiki('Heroin chic'),
      { title: 'British Fashion Council', url: 'https://www.britishfashioncouncil.co.uk/', publisher: 'British Fashion Council' },
      { title: 'Advertising Standards Authority', url: 'https://www.asa.org.uk/', publisher: 'ASA' },
    ],
  },

  // ======================= LONDON =======================
  {
    slug: 'london',
    parent: 'united-kingdom',
    kicker: 'United Kingdom · City',
    image: '/images/editorial/studio-street-black.jpg',
    headline: 'Where students and subcultures set the pace.',
    intro: 'London is known for creative risk: art-school graduates, club culture and multicultural neighbourhoods mix to make it one of the most experimental fashion cities.',
    sections: {
      culture: [
        { h: 'Neighbourhoods', p: 'Shoreditch and Dalston for experimental street style; Peckham and Brixton for creative communities; Mayfair and Savile Row for luxury and tailoring.' },
        { h: 'Club culture', p: 'London nightlife has repeatedly created new looks, from New Romantics to rave.' },
      ],
      beauty: [
        { h: 'Experiment', p: 'Bold makeup and hair are part of the city\'s creative scene; editorial makeup artists are based here.' },
      ],
      body: [
        { h: 'Media and reality', p: 'London\'s diversity means street style shows far more variety than traditional fashion media.' },
      ],
      industry: [
        { h: 'Fashion week', p: 'London Fashion Week (February and September) is known for young designers.' },
        { h: 'Schools', p: 'Central Saint Martins and the London College of Fashion produce many famous designers.' },
      ],
      changes: [
        { h: 'Young designers', p: 'Support programmes help emerging designers; resale and vintage are strong.' },
      ],
    },
    compare: {
      everyday: 'Layered, experimental and weather-ready.',
      silhouettes: 'Mixed: tailoring, oversized streetwear and avant-garde.',
      colours: 'Black and neutrals with bold accents.',
      makeup: 'Experimental and editorial.',
      hair: 'Creative cuts and colours.',
      influences: 'Art schools, club culture and multicultural communities.',
      climate: 'Mild and wet; rarely very hot or very cold.',
      tradition: 'Savile Row tailoring and heritage brands.',
      current: 'Young designers, vintage and resale.',
    },
    evolution: [
      { era: '1960s', text: 'Carnaby Street and the King\'s Road set world trends.' },
      { era: '1970s–80s', text: 'Punk boutiques and club culture.' },
      { era: '1990s–2000s', text: 'Saint Martins graduates like McQueen and Galliano.' },
      { era: '2010s–20s', text: 'Emerging-designer programmes and East London street style.' },
    ],
    sources: [
      wiki('London Fashion Week'), wiki('Central Saint Martins'), wiki('Carnaby Street'),
      { title: 'London Fashion Week', url: 'https://londonfashionweek.co.uk/', publisher: 'British Fashion Council' },
    ],
  },

  // ======================= GERMANY =======================
  {
    slug: 'germany',
    kicker: 'Europe',
    image: '/images/editorial/dark-jacket-watch.jpg',
    headline: 'Function first, with a creative edge.',
    intro: 'German fashion is often described as practical and understated, with strong outdoor and sportswear brands. Berlin\'s club and art scene adds a very different, experimental side.',
    sections: {
      culture: [
        { h: 'Everyday dressing', p: 'Practical, quality-focused clothing: outdoor jackets, good shoes, layered knitwear and muted colours.' },
        { h: 'Berlin and Munich', p: 'Berlin\'s style is linked to techno clubs: black clothing, utilitarian pieces and individuality. Munich is more polished and traditional.' },
        { h: 'Tradition', p: 'Dirndl and Lederhosen (Tracht) are worn in Bavaria for festivals like Oktoberfest and local events.' },
      ],
      beauty: [
        { h: 'Natural beauty', p: 'Natural cosmetics and drugstore brands are very popular; makeup is often minimal.' },
        { h: 'Hair', p: 'Practical cuts; Berlin has a strong alternative hair scene.' },
      ],
      body: [
        { h: 'Media ideals', p: 'Model-casting TV formats were criticised for promoting narrow ideals.' },
        { h: 'Representation', p: 'Brands increasingly use diverse models, and fitness culture is strong.' },
      ],
      industry: [
        { h: 'Brands', p: 'Adidas and Puma (both from Herzogenaurach), Hugo Boss, Jil Sander and Birkenstock are German brands.' },
        { h: 'Designers', p: 'Karl Lagerfeld (born in Hamburg) is the most famous German designer.' },
        { h: 'Fashion week', p: 'Berlin Fashion Week is known for sustainable and emerging designers.' },
      ],
      changes: [
        { h: 'Sustainability', p: 'German shoppers are among the most interested in sustainable fashion.' },
        { h: 'Sportswear', p: 'Retro Adidas and Puma models are globally popular.' },
      ],
    },
    compare: {
      everyday: 'Practical and quality-focused; outdoor jackets and good shoes.',
      silhouettes: 'Clean, functional and relaxed; utilitarian in Berlin.',
      colours: 'Muted tones, black (especially in Berlin), navy and grey.',
      makeup: 'Minimal and natural.',
      hair: 'Practical; alternative styles in Berlin.',
      influences: 'Club culture, sportswear heritage and sustainability.',
      climate: 'Cold winters and mild summers; frequent rain.',
      tradition: 'Tracht (dirndl and Lederhosen) for Bavarian festivals.',
      current: 'Sustainable fashion and retro sportswear.',
    },
    evolution: [
      { era: '1950s–60s', text: 'Post-war rebuilding; practical, modest dressing.' },
      { era: '1970s–80s', text: 'Jil Sander\'s minimalism; Berlin punk and new wave.' },
      { era: '1990s', text: 'Techno and club culture after reunification.' },
      { era: '2000s–10s', text: 'Berlin becomes a creative capital; sportswear grows.' },
      { era: '2020s', text: 'Sustainability and retro sportswear trends.' },
    ],
    sources: [
      wiki('Tracht'), wiki('Adidas'), wiki('Jil Sander'), wiki('Berlin Fashion Week'),
      { title: 'Fashion Council Germany', url: 'https://www.fashion-council-germany.org/', publisher: 'Fashion Council Germany' },
    ],
  },

  // ======================= ITALY =======================
  {
    slug: 'italy',
    kicker: 'Europe',
    image: '/images/editorial/studio-beige-suit.jpg',
    headline: 'Craft, family houses and la bella figura.',
    intro: 'Italy is a home of luxury manufacturing and family fashion houses. The idea of "bella figura", making a good impression, shapes how many people dress, though cities and generations differ.',
    sections: {
      culture: [
        { h: 'Everyday dressing', p: 'Well-fitted, good-quality clothes and attention to shoes and accessories; dressing well for everyday life is valued.' },
        { h: 'Milan and the regions', p: 'Milan is the business and fashion capital; Florence has Pitti Uomo menswear fairs; Naples is famous for soft tailoring.' },
        { h: 'Made in Italy', p: 'Leather goods, knitwear, textiles and tailoring are produced in regional clusters, many family-run.' },
      ],
      beauty: [
        { h: 'Makeup', p: 'Often natural with emphasis on healthy skin; Italian cosmetics manufacturers make products for many global brands.' },
        { h: 'Hair', p: 'Natural, healthy-looking hair is valued.' },
      ],
      body: [
        { h: 'Media ideals', p: 'Italy, like Spain, has rules on model health at fashion events after debates about very thin models in the 2000s.' },
        { h: 'Representation', p: 'Brands increasingly cast diverse models, but change is slow.' },
      ],
      industry: [
        { h: 'Houses', p: 'Gucci, Prada, Armani, Versace, Dolce & Gabbana, Fendi, Valentino, Bottega Veneta and Zegna.' },
        { h: 'Events', p: 'Milan Fashion Week (by Camera Nazionale della Moda Italiana) and Pitti Uomo in Florence.' },
      ],
      changes: [
        { h: 'New designers', p: 'Young designers and creative directors are reshaping the big houses.' },
        { h: 'Craft', p: 'Interest in artisan production and transparency is growing.' },
      ],
    },
    compare: {
      everyday: 'Well-fitted, quality clothes with care for shoes and accessories.',
      silhouettes: 'Tailored and refined; soft Neapolitan tailoring.',
      colours: 'Warm neutrals, navy, camel and earthy tones.',
      makeup: 'Natural, healthy skin focus.',
      hair: 'Natural and healthy-looking.',
      influences: 'Family fashion houses, craft and the idea of bella figura.',
      climate: 'Mediterranean south; colder winters in the north.',
      tradition: 'Craft heritage in leather, textiles and tailoring.',
      current: 'New creative directors and artisan transparency.',
    },
    evolution: [
      { era: '1950s', text: 'Florence shows put Italian fashion on the world map.' },
      { era: '1970s–80s', text: 'Milan rises with Armani, Versace and ready-to-wear.' },
      { era: '1990s', text: 'Prada\'s minimalism and Gucci\'s Tom Ford era.' },
      { era: '2000s–10s', text: 'Global luxury groups buy Italian houses.' },
      { era: '2020s', text: 'New creative directors and artisan focus.' },
    ],
    sources: [
      wiki('Italian fashion'), wiki('Milan Fashion Week'), wiki('Pitti Immagine'),
      { title: 'Camera Nazionale della Moda Italiana', url: 'https://www.cameramoda.it/en/', publisher: 'CNMI' },
    ],
  },

  // ======================= REGIONAL OVERVIEWS =======================
  {
    slug: 'asia',
    region: true,
    kicker: 'Regional overview',
    image: '/images/editorial/studio-knit-trousers-chair.jpg',
    headline: 'Asian fashion: not one style.',
    intro: 'A broad view across the four Asian markets covered here. "Asian fashion" contains very different cultures; use the country pages for detail.',
    sections: {},
    compare: {
      everyday: 'Varies widely: kurtas in India, coordinated neutrals in Seoul, layered modest looks in Tokyo, sporty casual in China.',
      silhouettes: 'Often relaxed, layered or draped rather than body-con.',
      colours: 'Neutrals for daily wear, with strong colour traditions for celebrations.',
      makeup: 'Skin-first beauty cultures are strong in Korea and Japan; elaborate festive makeup in India.',
      hair: 'Long hair valued in many places; salon-led trends in Seoul and Tokyo.',
      influences: 'Pop culture exports (K-pop, anime, Bollywood) and domestic platforms.',
      climate: 'From tropical India to cold northern China.',
      tradition: 'Living traditions: saree, hanbok, kimono, hanfu.',
      current: 'Pride in local brands and heritage; global reach of Asian beauty.',
    },
    evolution: [],
    sources: [wiki('Korean Wave'), wiki('Japanese street fashion'), wiki('Guochao'), wiki('Clothing in India')],
  },
  {
    slug: 'west',
    region: true,
    kicker: 'Regional overview',
    image: '/images/editorial/studio-blazers-duo.jpg',
    headline: 'Western fashion: casual roots, many capitals.',
    intro: 'A broad view across the Western markets covered here. The US, UK, Germany and Italy differ as much from each other as from Asia; use the country pages for detail.',
    sections: {},
    compare: {
      everyday: 'Denim, trainers and casualwear are the shared base, with more tailoring in Italy.',
      silhouettes: 'From fitted tailoring to oversized streetwear.',
      colours: 'Neutrals, black and denim blue as staples.',
      makeup: 'From natural to full glam; inclusive shade ranges now expected.',
      hair: 'Very diverse; natural-hair movements in the US and UK.',
      influences: 'Celebrities, subcultures, fashion weeks and heritage houses.',
      climate: 'Mostly temperate with cold winters; Mediterranean south.',
      tradition: 'Tailoring, denim, workwear and regional dress such as Tracht.',
      current: 'Resale, quiet luxury and debate about body ideals.',
    },
    evolution: [],
    sources: [wiki('Fashion in the United States'), wiki('British fashion'), wiki('Italian fashion')],
  },
];

export const standardBySlug = (slug) => STANDARDS.find((s) => s.slug === slug) || null;
