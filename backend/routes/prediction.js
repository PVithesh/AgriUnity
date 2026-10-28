const router      = require("express").Router();
const requireAuth = require("../middleware/auth");
const Crop        = require("../models/Crop");

const ML_URL = (process.env.ML_SERVICE_URL || "http://127.0.0.1:5001").replace("localhost", "127.0.0.1");

// Helper: call Python ML service
async function callML(body) {
  const { default: fetch } = await import("node-fetch");
  const resp = await fetch(`${ML_URL}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000)
  });
  return resp.json();
}

// POST /api/prediction  (protected)
router.post("/", requireAuth, async (req, res) => {
  try {
    const { cropType, state, market, season, quantityKg, harvestMonth } = req.body;
    if (!cropType || !state || !season || !quantityKg) {
      return res.status(400).json({ error: "cropType, state, season, and quantityKg are required." });
    }

    const month = harvestMonth || new Date().getMonth() + 1;
    const mlResult = await callML({ crop: cropType, state, season, month, quantity_kg: parseFloat(quantityKg) });

    if (mlResult.error) return res.status(502).json({ error: mlResult.error });

    // Save crop record
    const crop = await Crop.create({ user: req.user._id, cropType, market: market || state, state, season, quantityKg: parseFloat(quantityKg), harvestMonth: month });
    res.json({ ...mlResult, cropId: crop._id });
  } catch (err) {
    if (err.cause?.code === "ECONNREFUSED" || err.name === "FetchError" || err.name === "TimeoutError") {
      return res.status(503).json({
        error: "ML prediction service is not running. Start it with: cd ml_backend && python app.py",
        mlServiceDown: true
      });
    }
    res.status(500).json({ error: err.message });
  }
});

// POST /api/prediction/estimate  (public demo estimation)
router.post("/estimate", async (req, res) => {
  try {
    const { cropType, crop, state, season, quantityKg, quantity_kg, harvestMonth, month } = req.body;
    const resolvedCrop = cropType || crop;
    const resolvedQty = parseFloat(quantityKg || quantity_kg || 100);
    const resolvedMonth = parseInt(harvestMonth || month || new Date().getMonth() + 1);
    if (!resolvedCrop || !state || !season) {
      return res.status(400).json({ error: "cropType, state, and season are required." });
    }

    const mlResult = await callML({ crop: resolvedCrop, state, season, month: resolvedMonth, quantity_kg: resolvedQty });
    if (mlResult.error) return res.status(502).json({ error: mlResult.error });
    res.json(mlResult);
  } catch (err) {
    if (err.cause?.code === "ECONNREFUSED" || err.name === "FetchError" || err.name === "TimeoutError") {
      return res.status(503).json({
        error: "ML prediction service is not running. Start it with: cd ml_backend && python app.py",
        mlServiceDown: true
      });
    }
    res.status(500).json({ error: err.message });
  }
});

// GET /api/prediction/metrics  (public)
router.get("/metrics", async (req, res) => {
  try {
    const { default: fetch } = await import("node-fetch");
    const resp = await fetch(`${ML_URL}/metrics`, { signal: AbortSignal.timeout(5000) });
    const data = await resp.json();
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: "ML service unavailable." });
  }
});

// GET /api/prediction/known-values  (public)
router.get("/known-values", async (req, res) => {
  try {
    const { default: fetch } = await import("node-fetch");
    const resp = await fetch(`${ML_URL}/known-values`, { signal: AbortSignal.timeout(5000) });
    const data = await resp.json();
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: "ML service unavailable." });
  }
});

module.exports = router;
