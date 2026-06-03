const CHART_TYPES = new Set(["bar", "line", "pie", "table"]);

function buildChartResponse({ question, requestedChartType, rows }) {
  const chartType = normalizeChartType(question, requestedChartType, rows);
  const keys = Object.keys(rows[0] || {});

  if (!rows.length || !keys.length) {
    return {
      type: "table",
      xKey: null,
      yKey: null,
      title: "No results",
    };
  }

  const xKey = keys[0];
  const yKey = keys.find((key, index) => index > 0 && rows.some((row) => typeof row[key] === "number")) || null;

  return {
    type: yKey ? chartType : "table",
    xKey,
    yKey,
    title: buildTitle(question),
  };
}

function normalizeChartType(question, requestedChartType, rows) {
  const requested = String(requestedChartType || "").toLowerCase();

  if (CHART_TYPES.has(requested)) {
    return requested;
  }

  const lowerQuestion = question.toLowerCase();

  if (lowerQuestion.includes("pie")) {
    return "pie";
  }

  if (lowerQuestion.includes("line") || lowerQuestion.includes("trend") || lowerQuestion.includes("over time")) {
    return "line";
  }

  if (lowerQuestion.includes("table") || !rows.length) {
    return "table";
  }

  return "bar";
}

function buildTitle(question) {
  const trimmed = question.trim();

  if (!trimmed) {
    return "Query result";
  }

  return trimmed[0].toUpperCase() + trimmed.slice(1);
}

module.exports = { buildChartResponse };

