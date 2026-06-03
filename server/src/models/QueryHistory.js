const mongoose = require("mongoose");

const queryHistorySchema = new mongoose.Schema(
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
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    source: {
      type: String,
      required: true,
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
    rowCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("QueryHistory", queryHistorySchema);

