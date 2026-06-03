const mongoose = require("mongoose");

const columnSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    originalName: { type: String, required: true },
    type: {
      type: String,
      enum: ["string", "number", "date", "boolean"],
      required: true,
    },
    nonEmptyCount: { type: Number, default: 0 },
    examples: [{ type: mongoose.Schema.Types.Mixed }],
  },
  { _id: false }
);

const datasetSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    originalFilename: {
      type: String,
      required: true,
    },
    collectionName: {
      type: String,
      required: true,
      unique: true,
    },
    rowCount: {
      type: Number,
      required: true,
      min: 1,
    },
    columns: [columnSchema],
    sampleRows: [{ type: mongoose.Schema.Types.Mixed }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Dataset", datasetSchema);

