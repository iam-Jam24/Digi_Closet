const mongoose = require('mongoose');

// Small key/value cache for Trends & Tips lookups (e.g. the day's fallback
// images for a trend). Entries expire automatically via the TTL index.
const trendsCacheSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed },
  expiresAt: { type: Date, required: true },
});

trendsCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('TrendsCache', trendsCacheSchema);
