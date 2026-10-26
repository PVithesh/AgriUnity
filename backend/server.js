require("dotenv").config();
const app = require("./app");
const { connectDB } = require("./db");

const PORT  = process.env.PORT || 3001;
const HOST  = "0.0.0.0";
const MONGO = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/agriunity_antigravity";

async function start() {
  if (process.env.NODE_ENV === "production") {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET === "agriunity_default_secret" || process.env.JWT_SECRET.includes("change_in_production")) {
      console.error("[FATAL] Production mode requires a secure, custom JWT_SECRET environment variable.");
      process.exit(1);
    }
    if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes("127.0.0.1") || process.env.MONGODB_URI.includes("localhost")) {
      console.warn("[WARN] Production mode detected with local MONGODB_URI. Ensure a cloud database URI is set on Render.");
    }
  }

  await connectDB(MONGO);
  app.listen(PORT, HOST, () => {
    console.log(`[API] AgriUnity full-stack backend running on http://${HOST}:${PORT}`);
    console.log(`[API] Serving frontend from http://${HOST}:${PORT}/index.html`);
  });
}

start();
