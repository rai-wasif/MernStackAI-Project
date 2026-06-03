const express = require("express");
const mongoose = require("mongoose");
const QueryHistory = require("../models/QueryHistory");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const filter = { owner: req.user._id };

    if (req.query.datasetId && mongoose.Types.ObjectId.isValid(req.query.datasetId)) {
      filter.dataset = req.query.datasetId;
    }

    const history = await QueryHistory.find(filter)
      .sort({ createdAt: -1 })
      .limit(30)
      .populate("dataset", "name")
      .select("dataset question source explanation chart rowCount createdAt");

    return res.json({ history });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

