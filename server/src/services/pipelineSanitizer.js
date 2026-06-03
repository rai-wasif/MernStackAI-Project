const BLOCKED_KEYS = new Set([
  "$accumulator",
  "$documents",
  "$function",
  "$geoNear",
  "$graphLookup",
  "$lookup",
  "$merge",
  "$out",
  "$unionWith",
  "$where",
]);

const ALLOWED_STAGES = new Set([
  "$addFields",
  "$count",
  "$group",
  "$limit",
  "$match",
  "$project",
  "$sort",
]);

function sanitizePipeline(pipeline) {
  if (!Array.isArray(pipeline)) {
    const error = new Error("Generated query must be a MongoDB aggregation pipeline array.");
    error.statusCode = 400;
    throw error;
  }

  if (pipeline.length === 0) {
    const error = new Error("Generated query cannot be empty.");
    error.statusCode = 400;
    throw error;
  }

  if (pipeline.length > 8) {
    const error = new Error("Generated query is too complex for the Week 2 sandbox.");
    error.statusCode = 400;
    throw error;
  }

  const warnings = [];
  const sanitized = pipeline.map((stage, index) => sanitizeStage(stage, index, warnings));

  if (!sanitized.some((stage) => "$limit" in stage)) {
    sanitized.push({ $limit: 50 });
    warnings.push("Added a 50-row limit to keep chart responses fast.");
  }

  return { pipeline: sanitized, warnings };
}

function sanitizeStage(stage, index, warnings) {
  if (!isPlainObject(stage)) {
    const error = new Error(`Aggregation stage ${index + 1} must be an object.`);
    error.statusCode = 400;
    throw error;
  }

  const keys = Object.keys(stage);

  if (keys.length !== 1) {
    const error = new Error(`Aggregation stage ${index + 1} must contain exactly one operator.`);
    error.statusCode = 400;
    throw error;
  }

  const operator = keys[0];

  if (!ALLOWED_STAGES.has(operator)) {
    const error = new Error(`Aggregation stage ${operator} is not allowed in Week 2.`);
    error.statusCode = 400;
    throw error;
  }

  assertNoBlockedKeys(stage, operator);

  if (operator === "$limit") {
    const limit = Number(stage.$limit);
    const cappedLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.trunc(limit), 1), 100) : 50;

    if (cappedLimit !== limit) {
      warnings.push("Adjusted the query limit to the allowed range of 1-100 rows.");
    }

    return { $limit: cappedLimit };
  }

  return stage;
}

function assertNoBlockedKeys(value, path) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoBlockedKeys(item, `${path}.${index}`));
    return;
  }

  if (!isPlainObject(value)) {
    return;
  }

  for (const [key, nestedValue] of Object.entries(value)) {
    if (BLOCKED_KEYS.has(key)) {
      const error = new Error(`Blocked unsafe MongoDB operator: ${key}`);
      error.statusCode = 400;
      throw error;
    }

    assertNoBlockedKeys(nestedValue, `${path}.${key}`);
  }
}

function isPlainObject(value) {
  return Object.prototype.toString.call(value) === "[object Object]";
}

module.exports = { sanitizePipeline };

