const crypto = require("crypto");
const mongoose = require("mongoose");
const QueryCache = require("../models/QueryCache");
const QueryHistory = require("../models/QueryHistory");
const { buildChartResponse } = require("./chartService");
const { sanitizePipeline } = require("./pipelineSanitizer");
const { createQueryPlan } = require("./queryPlanner");

async function runDatasetQuestion({ owner, dataset, question, saveHistory = true }) {
  const questionKey = createQuestionKey(question);
  const cached = await QueryCache.findOne({
    owner,
    dataset: dataset._id,
    questionKey,
  });
  const plan = cached
    ? {
        ...cached.plan,
        source: "cache",
        note: "Used cached query plan.",
      }
    : await createQueryPlan({ dataset, question });

  const result = await executeDatasetPipeline({
    dataset,
    question,
    pipeline: plan.pipeline,
    requestedChartType: plan.chartType,
    source: plan.source,
    note: plan.note,
    explanation: plan.explanation,
  });

  if (!cached) {
    await QueryCache.findOneAndUpdate(
      { owner, dataset: dataset._id, questionKey },
      {
        owner,
        dataset: dataset._id,
        questionKey,
        question,
        plan: {
          pipeline: result.pipeline,
          chartType: result.chart.type,
          explanation: result.explanation,
          source: plan.source,
          note: plan.note,
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
  }

  if (saveHistory) {
    await QueryHistory.create({
      owner,
      dataset: dataset._id,
      question,
      source: result.source,
      explanation: result.explanation,
      chart: result.chart,
      pipeline: result.pipeline,
      rowCount: result.data.length,
    });
  }

  return result;
}

async function executeDatasetPipeline({
  dataset,
  question,
  pipeline,
  requestedChartType,
  source = "saved",
  note,
  explanation,
}) {
  const sanitized = sanitizePipeline(pipeline);
  const rows = await mongoose.connection
    .collection(dataset.collectionName)
    .aggregate([{ $match: { _datasetId: dataset._id } }, ...sanitized.pipeline], { maxTimeMS: 10000 })
    .toArray();
  const chart = buildChartResponse({
    question,
    requestedChartType,
    rows,
  });

  return {
    question,
    source,
    note,
    explanation,
    pipeline: sanitized.pipeline,
    warnings: sanitized.warnings,
    chart,
    data: rows,
  };
}

function createQuestionKey(question) {
  return crypto.createHash("sha256").update(question.trim().toLowerCase()).digest("hex");
}

module.exports = { executeDatasetPipeline, runDatasetQuestion };
