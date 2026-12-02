/**
 * Publisher RSS/Atom feeds read by Trends & Tips. Each feed is the
 * publisher's own syndication feed; articles are stored as title, summary,
 * image and link, and always link back to the publisher.
 *
 * `market` tags every article from a regional edition with that place.
 * `beauty` marks beauty-only feeds. Add a source by adding a line.
 */
module.exports = [
  { id: 'vogue', name: 'Vogue', url: 'https://www.vogue.com/feed/rss', market: null },
  { id: 'vogue-fashion', name: 'Vogue', url: 'https://www.vogue.com/feed/fashion/rss', market: null },
  { id: 'vogue-beauty', name: 'Vogue', url: 'https://www.vogue.com/feed/beauty/rss', market: null, beauty: true },
  { id: 'british-vogue', name: 'British Vogue', url: 'https://www.vogue.co.uk/feed/rss', market: 'united-kingdom' },
  { id: 'vogue-india', name: 'Vogue India', url: 'https://www.vogue.in/feed/rss', market: 'india' },
  { id: 'vogue-japan', name: 'Vogue Japan', url: 'https://www.vogue.co.jp/feed/rss', market: 'japan' },
  { id: 'vogue-italia', name: 'Vogue Italia', url: 'https://www.vogue.it/feed/rss', market: 'italy' },
  { id: 'vogue-germany', name: 'Vogue Germany', url: 'https://www.vogue.de/feed/rss', market: 'germany' },
  { id: 'vogue-france', name: 'Vogue France', url: 'https://www.vogue.fr/feed/rss', market: 'france' },
  { id: 'wwd', name: 'WWD', url: 'https://wwd.com/feed/', market: null },
  { id: 'wwd-japan', name: 'WWD Japan', url: 'https://www.wwdjapan.com/feed', market: 'japan' },
  { id: 'guardian-fashion', name: 'The Guardian', url: 'https://www.theguardian.com/fashion/rss', market: null },
  { id: 'bazaar', name: 'Harper\'s Bazaar', url: 'https://www.harpersbazaar.com/rss/all.xml/', market: null },
  { id: 'elle', name: 'Elle', url: 'https://www.elle.com/rss/all.xml/', market: null },
  { id: 'fashionista', name: 'Fashionista', url: 'https://fashionista.com/.rss/full/', market: null },
  { id: 'hypebeast', name: 'Hypebeast', url: 'https://hypebeast.com/feed', market: null },
  { id: 'highsnobiety', name: 'Highsnobiety', url: 'https://www.highsnobiety.com/feed/', market: null },
  { id: 'dazed', name: 'Dazed', url: 'https://www.dazeddigital.com/rss', market: null },
  { id: 'allure', name: 'Allure', url: 'https://www.allure.com/feed/rss', market: null, beauty: true },
  { id: 'whowhatwear', name: 'Who What Wear', url: 'https://www.whowhatwear.com/rss', market: null },
  { id: 'refinery29', name: 'Refinery29', url: 'https://www.refinery29.com/en-us/fashion/rss.xml', market: null },
  { id: 'gq', name: 'GQ', url: 'https://www.gq.com/feed/rss', market: null },
  { id: 'british-gq', name: 'British GQ', url: 'https://www.gq-magazine.co.uk/feed/rss', market: 'united-kingdom' },
  { id: 'ht-fashion', name: 'Hindustan Times', url: 'https://www.hindustantimes.com/feeds/rss/lifestyle/fashion/rssfeed.xml', market: 'india' },
  { id: 'ie-fashion', name: 'The Indian Express', url: 'https://indianexpress.com/section/lifestyle/fashion/feed/', market: 'india' },
  { id: 'hindu-fashion', name: 'The Hindu', url: 'https://www.thehindu.com/life-and-style/fashion/feeder/default.rss', market: 'india' },
  { id: 'scmp-style', name: 'South China Morning Post', url: 'https://www.scmp.com/rss/322296/feed', market: null },
];
