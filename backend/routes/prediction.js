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
  const data = await resp.json().catch(() => ({}));
  return { status: resp.status, ok: resp.ok, data };
}

function deriveSeason(m) {
  const month = parseInt(m, 10);
  if (month >= 6 && month <= 10) return "kharif";
  if (month === 4 || month === 5) return "zaid";
  return "rabi";
}

// POST /api/prediction  (protected - saves crop if quantity provided)
router.post("/", requireAuth, async (req, res) => {
  try {
    const { cropType, state, market, season, quantityKg, harvestMonth } = req.body;
    if (!cropType || !state) {
      return res.status(400).json({ error: "Crop Type and State are required." });
    }

    const month = parseInt(harvestMonth || (new Date().getMonth() + 1), 10);
    const resolvedSeason = season || deriveSeason(month);
    const rawQty = (quantityKg !== undefined && quantityKg !== null && quantityKg !== "") ? parseFloat(quantityKg) : null;
    const hasVolume = rawQty !== null && !isNaN(rawQty) && rawQty > 0;
    const calcQty = hasVolume ? rawQty : 100; // default 1 quintal for unit rate calculation

    const mlResponse = await callML({ crop: cropType, state, season: resolvedSeason, month, quantity_kg: calcQty, market: market || null });
    if (!mlResponse.ok) {
      return res.status(mlResponse.status || 502).json(mlResponse.data);
    }
    const mlResult = mlResponse.data;

    let cropId = null;
    // Save crop record if valid harvest quantity was supplied
    if (hasVolume) {
      try {
        const crop = await Crop.create({
          user: req.user._id,
          cropType,
          market: market || state,
          state,
          season: resolvedSeason,
          quantityKg: rawQty,
          expectedPriceKg: mlResult.predicted_price_per_kg || 0,
          harvestMonth: month
        });
        cropId = crop._id;
      } catch (saveErr) {
        console.warn("Could not save crop record:", saveErr.message);
      }
    }

    res.json({
      ...mlResult,
      cropId,
      hasVolume,
      userVolumeKg: hasVolume ? rawQty : null,
      market: market || null
    });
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
    const { cropType, crop, state, season, quantityKg, quantity_kg, harvestMonth, month, market } = req.body;
    const resolvedCrop = cropType || crop;
    if (!resolvedCrop || !state) {
      return res.status(400).json({ error: "Crop Type and State are required." });
    }

    const resolvedMonth = parseInt(harvestMonth || month || (new Date().getMonth() + 1), 10);
    const resolvedSeason = season || deriveSeason(resolvedMonth);
    const rawQty = (quantityKg !== undefined && quantityKg !== null && quantityKg !== "") 
      ? parseFloat(quantityKg) 
      : ((quantity_kg !== undefined && quantity_kg !== null && quantity_kg !== "") ? parseFloat(quantity_kg) : null);
    const hasVolume = rawQty !== null && !isNaN(rawQty) && rawQty > 0;
    const calcQty = hasVolume ? rawQty : 100; // default 1 quintal (100 kg) for inference

    const mlResponse = await callML({ crop: resolvedCrop, state, season: resolvedSeason, month: resolvedMonth, quantity_kg: calcQty, market: market || null });
    if (!mlResponse.ok) {
      return res.status(mlResponse.status || 502).json(mlResponse.data);
    }
    const mlResult = mlResponse.data;

    res.json({
      ...mlResult,
      hasVolume,
      userVolumeKg: hasVolume ? rawQty : null,
      market: market || null
    });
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

// GET /api/prediction/history  (public)
router.get("/history", async (req, res) => {
  try {
    const { crop, cropType, state, market, limit } = req.query;
    const resolvedCrop = crop || cropType;
    if (!resolvedCrop || !state) {
      return res.status(400).json({ error: "Crop and State are required query parameters." });
    }
    const { default: fetch } = await import("node-fetch");
    const query = new URLSearchParams({
      crop: resolvedCrop,
      state,
      ...(market ? { market } : {}),
      ...(limit ? { limit } : {})
    });
    const resp = await fetch(`${ML_URL}/history?${query.toString()}`, { signal: AbortSignal.timeout(5000) });
    const data = await resp.json();
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: "ML history service unavailable." });
  }
});

module.exports = router;
