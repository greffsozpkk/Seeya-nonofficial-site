'use strict';

// Keep the archive review pool intact. Limit only the public list, after deduplication.
module.exports = function latestNews(items) {
  const seen = new Set();
  return [...items]
    .sort((a,b) => (Date.parse(b.pubDate) || 0) - (Date.parse(a.pubDate) || 0))
    .filter(item => {
      const key = item.link || item.title;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0,7);
};
