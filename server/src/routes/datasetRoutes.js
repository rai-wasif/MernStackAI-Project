const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const Dataset = require("../models/Dataset");
const PinnedChart = require("../models/PinnedChart");
const QueryCache = require("../models/QueryCache");
const QueryHistory = require("../models/QueryHistory");
const { authenticate } = require("../middleware/auth");
const { parseCsvBuffer } = require("../services/csvService");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();

    if (ext !== ".csv") {
      return callback(new Error("Only CSV uploads are supported in Week 1."));
    }

    return callback(null, true);
  },
});

router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const datasets = await Dataset.find({ owner: req.user._id })
      .sort({ createdAt: -1 })
      .select("name originalFilename rowCount columns createdAt updatedAt");

    res.json({ datasets });
  } catch (error) {
    next(error);
  }
});

router.post("/", handleCsvUpload, async (req, res, next) => {
  let dataset;

  try {
    if (!req.file) {
      return res.status(400).json({ message: "CSV file is required." });
    }

    const parsed = parseCsvBuffer(req.file.buffer);
    dataset = new Dataset({
      owner: req.user._id,
      name: cleanDatasetName(req.body.name || req.file.originalname),
      originalFilename: req.file.originalname,
      collectionName: "pending",
      rowCount: parsed.rows.length,
      columns: parsed.columns,
      sampleRows: parsed.sampleRows,
    });
    dataset.collectionName = buildCollectionName(req.user._id, dataset._id);

    const collection = mongoose.connection.collection(dataset.collectionName);
    const now = new Date();
    const documents = parsed.rows.map((row) => ({
      ...row,
      _datasetId: dataset._id,
      _ownerId: req.user._id,
      _createdAt: now,
    }));

    await collection.insertMany(documents, { ordered: false });
    await dataset.save();

    return res.status(201).json({ dataset });
  } catch (error) {
    if (dataset?.collectionName && dataset.collectionName !== "pending") {
      await mongoose.connection.collection(dataset.collectionName).drop().catch(() => {});
    }

    if (error.message?.includes("Only CSV")) {
      error.statusCode = 400;
    }

    return next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const dataset = await findOwnedDataset(req.params.id, req.user._id);

    if (!dataset) {
      return res.status(404).json({ message: "Dataset not found." });
    }

    const rows = await mongoose.connection
      .collection(dataset.collectionName)
      .find({ _datasetId: dataset._id })
      .project({ _id: 0, _datasetId: 0, _ownerId: 0, _createdAt: 0 })
      .limit(25)
      .toArray();

    return res.json({ dataset, rows });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const dataset = await findOwnedDataset(req.params.id, req.user._id);

    if (!dataset) {
      return res.status(404).json({ message: "Dataset not found." });
    }

    await mongoose.connection.collection(dataset.collectionName).drop().catch(() => {});
    await PinnedChart.deleteMany({ dataset: dataset._id, owner: req.user._id });
    await QueryCache.deleteMany({ dataset: dataset._id, owner: req.user._id });
    await QueryHistory.deleteMany({ dataset: dataset._id, owner: req.user._id });
    await dataset.deleteOne();

    return res.json({ message: "Dataset deleted." });
  } catch (error) {
    return next(error);
  }
});

function cleanDatasetName(name) {
  return path.basename(String(name)).replace(/\.csv$/i, "").trim() || "Untitled dataset";
}

function buildCollectionName(userId, datasetId) {
  return `data_${userId.toString()}_${datasetId.toString()}`;
}

function findOwnedDataset(id, owner) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return null;
  }

  return Dataset.findOne({ _id: id, owner });
}

function handleCsvUpload(req, res, next) {
  upload.single("file")(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "CSV file must be 10MB or smaller." });
    }

    return res.status(400).json({ message: error.message || "Upload failed." });
  });
}

module.exports = router;
