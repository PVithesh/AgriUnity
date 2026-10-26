const router   = require("express").Router();
const jwt      = require("jsonwebtoken");
const User     = require("../models/User");
const requireAuth = require("../middleware/auth");

const JWT_SECRET  = process.env.JWT_SECRET || "agriunity_default_secret";
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || "7d";

function signToken(user) {
  return jwt.sign({ id: user._id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

const Crop     = require("../models/Crop");

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const {
      name, phone, location, password, confirmPassword, role,
      cropsGrown, harvestQuantity, quantityUnit,
      businessName, interestedCrops, desiredQuantity, buyerQuantityUnit
    } = req.body;

    if (!name || !phone || !location || !password) {
      return res.status(400).json({ error: "All fields are required (name, phone, location, password)." });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match." });
    }
    // Basic phone validation (10 digits)
    if (!/^\d{10}$/.test(phone.replace(/\s+/g, ""))) {
      return res.status(400).json({ error: "Phone number must be 10 digits." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    const existing = await User.findOne({ phone: phone.trim() });
    if (existing) return res.status(409).json({ error: "An account with this phone number already exists." });

    const assignedRole = (role === "buyer") ? "buyer" : "farmer";

    const userData = {
      name: name.trim(),
      phone: phone.trim(),
      location: location.trim(),
      passwordHash: password,
      role: assignedRole,
      isActive: true
    };

    if (assignedRole === "farmer") {
      userData.cropsGrown = (cropsGrown || "").trim();
      userData.harvestQuantity = parseFloat(harvestQuantity) || 0;
      userData.quantityUnit = (quantityUnit || "kg").trim();
    } else {
      userData.businessName = (businessName || "").trim();
      userData.interestedCrops = (interestedCrops || "").trim();
      userData.desiredQuantity = parseFloat(desiredQuantity) || 0;
      userData.buyerQuantityUnit = (buyerQuantityUnit || "kg").trim();
    }

    const user = new User(userData);
    await user.save();

    // If farmer provided harvest info, register it in Crop model
    if (assignedRole === "farmer" && userData.cropsGrown && userData.harvestQuantity > 0) {
      try {
        const primaryCrop = userData.cropsGrown.split(",")[0].trim().toLowerCase();
        let qtyKg = userData.harvestQuantity;
        const unit = userData.quantityUnit.toLowerCase();
        if (unit === "quintal") qtyKg *= 100;
        if (unit === "tonnes" || unit === "tons") qtyKg *= 1000;

        await Crop.create({
          user: user._id,
          farmerName: user.name,
          cropType: primaryCrop,
          market: user.location,
          state: user.location.includes(",") ? user.location.split(",").pop().trim().toLowerCase() : user.location.toLowerCase(),
          season: "kharif",
          quantityKg: Math.round(qtyKg),
          expectedPriceKg: 25,
          harvestMonth: new Date().getMonth() + 1,
          status: "available"
        });
      } catch (cropErr) {
        console.warn("[Register] Could not auto-seed crop for farmer:", cropErr.message);
      }
    }

    const token = signToken(user);
    res.status(201).json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) return res.status(400).json({ error: "Phone and password are required." });

    const user = await User.findOne({ phone: phone.trim() }).select("+passwordHash");
    if (!user) return res.status(401).json({ error: "No account found with that phone number." });
    if (user.isActive === false) return res.status(403).json({ error: "Account has been deactivated." });

    const ok = await user.comparePassword(password);
    if (!ok) return res.status(401).json({ error: "Incorrect password." });

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);
    res.json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/logout
router.post("/logout", (req, res) => {
  res.json({ success: true, message: "Logged out." });
});

// GET /api/auth/me
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
