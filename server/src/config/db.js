const mongoose = require("mongoose");

mongoose.set("bufferCommands", false);

async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn("MONGODB_URI is not set. API health works, but data routes return 503.");
    return;
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}

module.exports = { connectDatabase };

