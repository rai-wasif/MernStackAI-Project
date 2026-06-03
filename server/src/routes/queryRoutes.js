const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const Dataset = require("../models/Dataset");
const { authenticate } = require("../middleware/auth");
const { runDatasetQuestion } = require("../services/queryRunner");

const router = express.Router();

const querySchema = z.object({
  datasetId: z.string().min(1),
  question: z.string().trim().min(4).max(500),
});

router.use(authenticate);

router.post("/", async (req, res, next) => {
  try {
    const input = querySchema.parse(req.body);

    if (!mongoose.Types.ObjectId.isValid(input.datasetId)) {
      return res.status(400).json({ message: "Invalid dataset id." });
    }

    const dataset = await Dataset.findOne({
      _id: input.datasetId,
      owner: req.user._id,
    });

    if (!dataset) {
      return res.status(404).json({ message: "Dataset not found." });
    }

    const result = await runDatasetQuestion({
      owner: req.user._id,
      dataset,
      question: input.question,
    });

    return res.json(result);
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ message: "Choose a dataset and write a clear question." });
    }

    return next(error);
  }
});

module.exports = router;
