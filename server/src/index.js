require("dotenv").config();
const app = require("./app");
const { connectDatabase } = require("./config/db");

const port = process.env.PORT || 5000;

async function start() {
  try {
    await connectDatabase();
    app.listen(port, () => {
      console.log(`DataCanvas API running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Failed to start API");
    console.error(error);
    process.exit(1);
  }
}

start();

