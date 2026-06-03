const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const Dataset = require("../models/Dataset");
const PinnedChart = require("../models/PinnedChart");
const { authenticate } = require("../middleware/auth");
const { executeDatasetPipeline } = require("../services/queryRunner");

const router = express.Router();

const pinSchema = z.object({
  datasetId: z.string().min(1),
  title: z.string().trim().min(2).max(140),
  question: z.string().trim().min(4).max(500),
  explanation: z.string().optional().default(""),
  chart: z.object({
    type: z.string(),
    xKey: z.string().nullable().optional(),
    yKey: z.string().nullable().optional(),
    title: z.string().optional(),
  }),
  pipeline: z.array(z.record(z.string(), z.unknown())).min(1).max(8),
});

router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const pins = await PinnedChart.find({ owner: req.user._id })
      .sort({ createdAt: -1 })
      .populate("dataset", "name collectionName rowCount columns");
    const hydratedPins = [];

    for (const pin of pins) {
      if (!pin.dataset) {
        hydratedPins.push({
          pin: serializePin(pin),
          error: "Dataset no longer exists.",
          data: [],
        });
        continue;
      }

      try {
        const result = await executeDatasetPipeline({
          dataset: pin.dataset,
          question: pin.question,
          pipeline: pin.pipeline,
          requestedChartType: pin.chart.type,
          source: "pinned",
          explanation: pin.explanation,
        });

        hydratedPins.push({
          pin: serializePin(pin),
          chart: result.chart,
          data: result.data,
          warnings: result.warnings,
        });
      } catch (error) {
        hydratedPins.push({
          pin: serializePin(pin),
          error: error.message,
          data: [],
        });
      }
    }

    return res.json({ pins: hydratedPins });
  } catch (error) {
    return next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const input = pinSchema.parse(req.body);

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

    const result = await executeDatasetPipeline({
      dataset,
      question: input.question,
      pipeline: input.pipeline,
      requestedChartType: input.chart.type,
      source: "validation",
      explanation: input.explanation,
    });

    const pin = await PinnedChart.create({
      owner: req.user._id,
      dataset: dataset._id,
      title: input.title,
      question: input.question,
      explanation: input.explanation,
      chart: result.chart,
      pipeline: result.pipeline,
    });

    return res.status(201).json({ pin: serializePin(pin) });
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ message: "Pin data is incomplete." });
    }

    return next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid pin id." });
    }

    const pin = await PinnedChart.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!pin) {
      return res.status(404).json({ message: "Pinned chart not found." });
    }

    return res.json({ message: "Pinned chart removed." });
  } catch (error) {
    return next(error);
  }
});

function serializePin(pin) {
  const dataset = pin.dataset && typeof pin.dataset === "object" ? pin.dataset : null;

  return {
    id: pin._id.toString(),
    title: pin.title,
    question: pin.question,
    explanation: pin.explanation,
    chart: pin.chart,
    pipeline: pin.pipeline,
    dataset: dataset
      ? {
          id: dataset._id.toString(),
          name: dataset.name,
          rowCount: dataset.rowCount,
        }
      : null,
    createdAt: pin.createdAt,
  };
}

module.exports = router;
