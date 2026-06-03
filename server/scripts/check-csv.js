const fs = require("fs");
const path = require("path");
const { parseCsvBuffer } = require("../src/services/csvService");

const csvPath = path.resolve(__dirname, "..", "..", "sales_data.csv");
const parsed = parseCsvBuffer(fs.readFileSync(csvPath));

console.log(JSON.stringify(
  {
    rowCount: parsed.rows.length,
    columns: parsed.columns,
    firstRow: parsed.rows[0],
  },
  null,
  2
));

