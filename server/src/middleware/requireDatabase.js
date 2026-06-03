const mongoose = require("mongoose");

function requireDatabase(req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message: "MongoDB is not connected. Add MONGODB_URI to server/.env and restart the API.",
    });
  }

  return next();
}

module.exports = { requireDatabase };

