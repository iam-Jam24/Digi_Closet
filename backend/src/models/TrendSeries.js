const mongoose = require('mongoose');

// Monthly Wikipedia pageviews for one trend in one language edition.
// Past months never change, so a series is stored once and extended with
// each newly completed month.
const trendSeriesSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true }, // `${edition}:${slug}`
    slug: { type: String, required: true, index: true },
    edition: { type: String, required: true },
    articles: { type: [String], default: [] },
    points: { type: [{ _id: false, month: String, views: Number }], default: [] },
    through: { type: String, required: true }, // last complete month covered, YYYY-MM
    missing: { type: Boolean, default: false }, // no article exists in this edition
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

module.exports = mongoose.model('TrendSeries', trendSeriesSchema);
