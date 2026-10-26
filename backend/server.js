require("dotenv").config();
const app = require("./app");
const { connectDB } = require("./db");

const PORT  = process.env.PORT || 3001;
const MONGO = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/agriunity_antigravity";

async function start() {
  await connectDB(MONGO);
  app.listen(PORT, () => {
    console.log(`[API] AgriUnity full-stack backend running on http://localhost:${PORT}`);
    console.log(`[API] Serving frontend from http://localhost:${PORT}/index.html`);
  });
}

start();
