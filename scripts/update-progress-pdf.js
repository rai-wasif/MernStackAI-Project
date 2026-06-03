const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

const rootDir = path.resolve(__dirname, "..");
const sourcePath = path.join(rootDir, "docs", "week1-progress.json");
const finalFileName = "Final Project PDF.pdf";
const outputPath = path.join(rootDir, "docs", finalFileName);
const rootCopyPath = path.join(rootDir, finalFileName);
const oldPdfPaths = [
  path.join(rootDir, "docs", "DataCanvas-Week1-Progress.pdf"),
  path.join(rootDir, "DataCanvas-Week1-Progress.pdf"),
];
const report = JSON.parse(fs.readFileSync(sourcePath, "utf8"));

const doc = new PDFDocument({ margin: 48, size: "A4" });
const stream = fs.createWriteStream(outputPath);
doc.pipe(stream);

doc
  .font("Helvetica-Bold")
  .fontSize(22)
  .fillColor("#111827")
  .text(report.title);

doc
  .moveDown(0.25)
  .font("Helvetica")
  .fontSize(11)
  .fillColor("#4b5563")
  .text(report.subtitle)
  .text(`Status: ${report.status}`)
  .text(`Generated: ${new Date().toLocaleString()}`);

doc.moveDown(1.25);

for (const entry of report.entries) {
  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .fillColor("#0f766e")
    .text(entry.step);

  doc.moveDown(0.25);

  for (const item of entry.mainThings) {
    doc
      .font("Helvetica")
      .fontSize(10.5)
      .fillColor("#111827")
      .text(`- ${item}`, { indent: 12 });
  }

  doc.moveDown(0.85);
}

doc
  .moveDown(0.5)
  .font("Helvetica-Oblique")
  .fontSize(9.5)
  .fillColor("#6b7280")
  .text(`This PDF is regenerated from docs/week1-progress.json using npm run docs:pdf as ${finalFileName}.`);

doc.end();

stream.on("finish", () => {
  fs.copyFileSync(outputPath, rootCopyPath);
  for (const oldPdfPath of oldPdfPaths) {
    if (fs.existsSync(oldPdfPath)) {
      fs.rmSync(oldPdfPath);
    }
  }

  console.log(`PDF written to ${outputPath}`);
  console.log(`PDF copied to ${rootCopyPath}`);
  console.log("Old Week 1 PDF filenames removed.");
});
