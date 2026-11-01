const express   = require("express");
const cors      = require("cors");
const morgan    = require("morgan");
const rateLimit = require("express-rate-limit");
const path      = require("path");
const fs        = require("fs");

const authRoutes        = require("./routes/auth");
const predictionRoutes  = require("./routes/prediction");
const groupRoutes       = require("./routes/groups");
const negotiationRoutes = require("./routes/negotiations");
const cropRoutes        = require("./routes/crops");

const app = express();

// Trust first proxy hop (Render edge reverse proxy / load balancer)
app.set("trust proxy", 1);

// Middleware
app.use(cors({ origin: "*", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

// Rate limit: 200 req / 15 min
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
app.use("/api", limiter);

// Resolve frontend directory (works from repo root or backend root)
const frontendDir = fs.existsSync(path.join(__dirname, "..", "frontend"))
  ? path.join(__dirname, "..", "frontend")
  : path.join(__dirname, "frontend");
app.use(express.static(frontendDir));

// API Routes
app.use("/api/auth",         authRoutes);
app.use("/api/crops",        cropRoutes);
app.use("/api/prediction",   predictionRoutes);
app.use("/api/groups",       groupRoutes);
app.use("/api/negotiations", negotiationRoutes);

// Health check probe endpoints (for Render / cloud probes)
app.get(["/healthz", "/api/healthz", "/api/health"], (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "AgriUnity-Antigravity",
    timestamp: new Date().toISOString()
  });
});

// Serve index.html for all non-API routes (SPA fallback)
app.get("*", (req, res) => {
  if (!req.path.startsWith("/api")) {
    res.sendFile(path.join(frontendDir, "index.html"));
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
