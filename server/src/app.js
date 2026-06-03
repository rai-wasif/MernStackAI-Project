const cors = require("cors");
const express = require("express");
const morgan = require("morgan");
const authRoutes = require("./routes/authRoutes");
const datasetRoutes = require("./routes/datasetRoutes");
const historyRoutes = require("./routes/historyRoutes");
const healthRoutes = require("./routes/healthRoutes");
const pinRoutes = require("./routes/pinRoutes");
const queryRoutes = require("./routes/queryRoutes");
const { errorHandler, notFound } = require("./middleware/errorHandler");
const { requireDatabase } = require("./middleware/requireDatabase");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.use("/api/health", healthRoutes);
app.use("/api/auth", requireDatabase, authRoutes);
app.use("/api/datasets", requireDatabase, datasetRoutes);
app.use("/api/history", requireDatabase, historyRoutes);
app.use("/api/pins", requireDatabase, pinRoutes);
app.use("/api/queries", requireDatabase, queryRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
