const express   = require("express");
const cors      = require("cors");
const morgan    = require("morgan");
const rateLimit = require("express-rate-limit");
const path      = require("path");

const authRoutes        = require("./routes/auth");
const predictionRoutes  = require("./routes/prediction");
const groupRoutes       = require("./routes/groups");
const negotiationRoutes = require("./routes/negotiations");
const cropRoutes        = require("./routes/crops");

const app = express();

// Middleware
app.use(cors({ origin: "*", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

// Rate limit: 200 req / 15 min
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
app.use("/api", limiter);

// Serve frontend static files from ../frontend
app.use(express.static(path.join(__dirname, "..", "frontend")));

// API Routes
app.use("/api/auth",         authRoutes);
app.use("/api/crops",        cropRoutes);
app.use("/api/prediction",   predictionRoutes);
app.use("/api/groups",       groupRoutes);
app.use("/api/negotiations", negotiationRoutes);

// Health check
app.get("/api/health", (req, res) => res.json({ status: "ok", service: "AgriUnity-Antigravity" }));

// Serve index.html for all non-API routes (SPA fallback)
app.get("*", (req, res) => {
  if (!req.path.startsWith("/api")) {
    res.sendFile(path.join(__dirname, "..", "frontend", "index.html"));
  } else {
    res.status(404).json({ error: "Not found" });
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("[ERROR]", err.message);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

module.exports = app;
