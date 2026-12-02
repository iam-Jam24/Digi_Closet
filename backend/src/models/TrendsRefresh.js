const mongoose = require('mongoose');

// One record per refresh run of a Trends & Tips job, so pages can show
// when data was last updated and the scheduler knows when to run again.
const trendsRefreshSchema = new mongoose.Schema(
  {
    job: { type: String, required: true, index: true },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date },
    ok: { type: Boolean, default: false },
    stats: { type: mongoose.Schema.Types.Mixed, default: {} },
    error: { type: String, default: null },
  },
  { timestamps: false }
);

trendsRefreshSchema.index({ job: 1, startedAt: -1 });

module.exports = mongoose.model('TrendsRefresh', trendsRefreshSchema);
