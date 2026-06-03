const { parse } = require("csv-parse/sync");

function parseCsvBuffer(buffer) {
  const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
  const rawRows = parse(text, {
    bom: true,
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  if (!rawRows.length) {
    const error = new Error("CSV file has no data rows.");
    error.statusCode = 400;
    throw error;
  }

  const originalHeaders = Object.keys(rawRows[0] || {}).filter(Boolean);

  if (!originalHeaders.length) {
    const error = new Error("CSV file has no readable headers.");
    error.statusCode = 400;
    throw error;
  }

  const headers = normalizeHeaders(originalHeaders);
  const columns = inferColumns(rawRows, headers);
  const rows = rawRows.map((rawRow) => cleanRow(rawRow, columns));

  return {
    columns,
    rows,
    sampleRows: rows.slice(0, 10),
  };
}

function normalizeHeaders(headers) {
  const seen = new Map();

  return headers.map((originalName, index) => {
    const fallback = `field_${index + 1}`;
    const baseKey = toFieldKey(originalName) || fallback;
    const safeBaseKey = /^\d/.test(baseKey) ? `field_${baseKey}` : baseKey;
    const count = seen.get(safeBaseKey) || 0;
    seen.set(safeBaseKey, count + 1);

    return {
      originalName,
      key: count ? `${safeBaseKey}_${count + 1}` : safeBaseKey,
    };
  });
}

function toFieldKey(header) {
  return String(header)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function inferColumns(rows, headers) {
  const sampleRows = rows.slice(0, 50);

  return headers.map((header) => {
    const values = sampleRows
      .map((row) => normalizeEmpty(row[header.originalName]))
      .filter((value) => value !== null);

    const scores = values.reduce(
      (acc, value) => {
        acc[detectType(value)] += 1;
        return acc;
      },
      { string: 0, number: 0, date: 0, boolean: 0 }
    );

    const type = chooseType(scores, values.length);
    const examples = [];

    for (const value of values) {
      if (!examples.includes(value)) {
        examples.push(value);
      }

      if (examples.length === 3) {
        break;
      }
    }

    return {
      ...header,
      type,
      nonEmptyCount: values.length,
      examples,
    };
  });
}

function chooseType(scores, nonEmptyCount) {
  if (!nonEmptyCount) {
    return "string";
  }

  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [type, count] = ranked[0];

  return count / nonEmptyCount >= 0.7 ? type : "string";
}

function cleanRow(rawRow, columns) {
  return columns.reduce((row, column) => {
    row[column.key] = castValue(rawRow[column.originalName], column.type);
    return row;
  }, {});
}

function castValue(rawValue, type) {
  const value = normalizeEmpty(rawValue);

  if (value === null) {
    return null;
  }

  if (type === "number") {
    return parseNumber(value);
  }

  if (type === "date") {
    return parseDate(value);
  }

  if (type === "boolean") {
    return parseBoolean(value);
  }

  return String(value).trim();
}

function detectType(value) {
  if (parseBoolean(value) !== null) {
    return "boolean";
  }

  if (parseNumber(value) !== null) {
    return "number";
  }

  if (parseDate(value) !== null) {
    return "date";
  }

  return "string";
}

function normalizeEmpty(value) {
  if (value === undefined || value === null) {
    return null;
  }

  const normalized = String(value).trim();
  return normalized === "" ? null : normalized;
}

function parseBoolean(value) {
  const normalized = String(value).trim().toLowerCase();

  if (["true", "yes", "y", "1"].includes(normalized)) {
    return true;
  }

  if (["false", "no", "n", "0"].includes(normalized)) {
    return false;
  }

  return null;
}

function parseNumber(value) {
  const normalized = String(value)
    .trim()
    .replace(/^rs\.?\s*/i, "")
    .replace(/^pkr\s*/i, "")
    .replace(/[,$]/g, "");

  if (!/^-?\d+(\.\d+)?%?$/.test(normalized)) {
    return null;
  }

  return Number(normalized.replace("%", ""));
}

function parseDate(value) {
  const normalized = String(value).trim();

  if (!/[/-]/.test(normalized)) {
    return null;
  }

  const timestamp = Date.parse(normalized);

  if (Number.isNaN(timestamp)) {
    return null;
  }

  const date = new Date(timestamp);
  const year = date.getUTCFullYear();

  if (year < 1900 || year > 2100) {
    return null;
  }

  return date;
}

module.exports = { parseCsvBuffer };
