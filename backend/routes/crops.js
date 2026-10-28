const router      = require("express").Router();
const requireAuth = require("../middleware/auth");
const { requireRole } = requireAuth;
const Crop        = require("../models/Crop");
const User        = require("../models/User");

// GET /api/crops - Browse available produce (Public or Authenticated Buyers/Farmers)
router.get("/", async (req, res) => {
  try {
    const { crop, location, state, minQty, maxPrice } = req.query;
    const filter = { status: "available" };

    if (crop) {
      filter.cropType = { $regex: crop, $options: "i" };
    }
    if (location) {
      filter.market = { $regex: location, $options: "i" };
    }
    if (state) {
      filter.state = { $regex: state, $options: "i" };
    }

    let crops = await Crop.find(filter).sort({ createdAt: -1 });

    if (minQty) {
      const q = parseFloat(minQty);
      if (!isNaN(q)) crops = crops.filter(c => (c.quantityKg || 0) >= q);
    }
    if (maxPrice) {
      const p = parseFloat(maxPrice);
      if (!isNaN(p)) crops = crops.filter(c => (c.expectedPriceKg || 0) <= p);
    }

    const enriched = await Promise.all(crops.map(async (doc) => {
      const c = doc.toObject ? doc.toObject() : { ...doc };
      let farmerName = c.farmerName;
      if (!farmerName && c.user) {
        try {
          const u = await User.findById(c.user);
          if (u) farmerName = u.name;
        } catch {}
      }
      return {
        ...c,
        crop: c.cropType,
        expectedPricePerKg: c.expectedPriceKg || null,
        location: [c.market, c.state].filter(Boolean).join(", ") || c.market || c.state || null,
        farmerName: farmerName || null
      };
    }));

    res.json({ crops: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/crops/my - Farmer's own harvest listings (Farmer only)
router.get("/my", requireAuth, requireRole("farmer"), async (req, res) => {
  try {
    const crops = await Crop.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ crops });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/crops - Add new crop harvest listing (Farmer only)
router.post("/", requireAuth, requireRole("farmer"), async (req, res) => {
  try {
    const { cropType, market, state, season, quantityKg, expectedPriceKg, harvestMonth } = req.body;
    if (!cropType || !quantityKg) {
      return res.status(400).json({ error: "Crop type and quantity are required." });
    }

    const month = parseInt(harvestMonth, 10) || (new Date().getMonth() + 1);
    const crop = await Crop.create({
      user: req.user._id,
      farmerName: req.user.name,
      cropType: String(cropType).trim().toLowerCase(),
      market: market ? String(market).trim() : req.user.location,
      state: state ? String(state).trim() : (req.user.location.includes(",") ? req.user.location.split(",").pop().trim() : req.user.location),
      season: season ? String(season).trim() : "kharif",
      quantityKg: parseFloat(quantityKg),
      expectedPriceKg: parseFloat(expectedPriceKg) || 0,
      harvestMonth: month,
      status: "available"
    });

    res.status(201).json({ success: true, crop });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/crops/:id - Remove crop harvest (Farmer only)
router.delete("/:id", requireAuth, requireRole("farmer"), async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) return res.status(404).json({ error: "Crop listing not found." });
    if (String(crop.user) !== String(req.user._id)) {
      return res.status(403).json({ error: "Unauthorized. You can only remove your own crops." });
    }
    
    // Mark as inactive or delete
    crop.status = "sold";
    await crop.save();
    res.json({ success: true, message: "Crop listing removed/marked as sold.", cropId: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
