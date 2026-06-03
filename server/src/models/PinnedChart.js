const mongoose = require("mongoose");

const pinnedChartSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    dataset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Dataset",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    explanation: String,
    chart: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    pipeline: {
      type: [mongoose.Schema.Types.Mixed],
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PinnedChart", pinnedChartSchema);

