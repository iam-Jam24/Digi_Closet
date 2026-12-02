const mongoose = require('mongoose');

// An article from a publisher feed, kept as an archive for Trends & Tips.
// Only what the feed itself publishes is stored (title, summary, image URL,
// link); the full article stays on the publisher's site.
const trendArticleSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    summary: { type: String, default: '' },
    imageUrl: { type: String, default: null },
    sourceId: { type: String, required: true, index: true },
    sourceName: { type: String, required: true },
    language: { type: String, default: '' },
    publishedAt: { type: Date, index: true },
    firstSeenAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },
    trends: { type: [String], index: true },
    places: { type: [String], index: true },
    topics: { type: [String], index: true },
  },
  { timestamps: true }
);

trendArticleSchema.index({ publishedAt: -1 });

module.exports = mongoose.model('TrendArticle', trendArticleSchema);
