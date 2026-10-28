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

// Helper to validate email format
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Helper to normalize phone numbers (extract 10 digits)
function normalizePhone(phone) {
  if (!phone) return "";
  return phone.replace(/[\s\-\(\)\+]/g, "").slice(-10);
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const {
      name, phone, email, location, password, confirmPassword, role, termsAccepted,
      state, district, village, pincode, farmSize, primaryCrop, soilType,
      cropsGrown, harvestQuantity, quantityUnit,
      businessName, interestedCrops, desiredQuantity, buyerQuantityUnit
    } = req.body;

    // Validate common required fields
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Full name is required." });
    }

    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || !/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({ error: "Mobile number must be a valid 10-digit number." });
    }

    const normalizedEmail = (email || "").trim().toLowerCase();
    if (!normalizedEmail) {
      return res.status(400).json({ error: "Email address is required." });
    }
    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    if (!password) {
      return res.status(400).json({ error: "Password is required." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match." });
    }

    // Check for duplicate phone
    const existingPhone = await User.findOne({ phone: cleanPhone });
    if (existingPhone) {
      return res.status(409).json({ error: "An account with this mobile number already exists." });
    }

    // Check for duplicate email
    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({ error: "An account with this email address already exists." });
    }

    const assignedRole = (role === "buyer") ? "buyer" : "farmer";

    // Determine default location string if not explicitly given
    let derivedLocation = (location || "").trim();
    if (!derivedLocation) {
      if (district && district.trim()) {
        derivedLocation = village && village.trim()
          ? `${village.trim()}, ${district.trim()}`
          : district.trim();
        if (state && state.trim()) derivedLocation += `, ${state.trim()}`;
      } else {
        derivedLocation = "Telangana";
      }
    }

    const userData = {
      name: name.trim(),
      phone: cleanPhone,
      email: normalizedEmail,
      location: derivedLocation,
      passwordHash: password,
      role: assignedRole,
      termsAccepted: termsAccepted !== false,
      isActive: true
    };

    if (assignedRole === "farmer") {
      // Farmer-specific optional fields
      userData.state = (state || "").trim();
      userData.district = (district || "").trim();
      userData.village = (village || "").trim();
      userData.pincode = (pincode || "").trim();
      userData.farmSize = parseFloat(farmSize) || 0;
      userData.primaryCrop = (primaryCrop || "").trim();
      userData.soilType = (soilType || "").trim();

      // Legacy harvest fields (if supplied)
      userData.cropsGrown = (cropsGrown || primaryCrop || "").trim();
      userData.harvestQuantity = parseFloat(harvestQuantity) || 0;
      userData.quantityUnit = (quantityUnit || "kg").trim();
    } else {
      // Buyer fields only - ensure agricultural farm details are not stored on buyers
      userData.businessName = (businessName || "").trim();
      userData.interestedCrops = (interestedCrops || "").trim();
      userData.desiredQuantity = parseFloat(desiredQuantity) || 0;
      userData.buyerQuantityUnit = (buyerQuantityUnit || "kg").trim();
    }

    const user = new User(userData);
    await user.save();

    // Auto-seed crop listing if farmer provided both harvest and quantity
    if (assignedRole === "farmer" && userData.cropsGrown && userData.harvestQuantity > 0) {
      try {
        const primary = userData.cropsGrown.split(",")[0].trim().toLowerCase();
        let qtyKg = userData.harvestQuantity;
        const unit = userData.quantityUnit.toLowerCase();
        if (unit === "quintal") qtyKg *= 100;
        if (unit === "tonnes" || unit === "tons") qtyKg *= 1000;

        await Crop.create({
          user: user._id,
          farmerName: user.name,
          cropType: primary,
          market: user.location,
          state: user.state || (user.location.includes(",") ? user.location.split(",").pop().trim().toLowerCase() : user.location.toLowerCase()),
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
    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        location: user.location,
        state: user.state,
        district: user.district,
        village: user.village,
        pincode: user.pincode,
        farmSize: user.farmSize,
        primaryCrop: user.primaryCrop,
        soilType: user.soilType,
        businessName: user.businessName
      }
    });
  } catch (err) {
    // Handle concurrent duplicate key errors from MongoDB index
    if (err.code === 11000) {
      if (err.keyPattern && err.keyPattern.email) {
        return res.status(409).json({ error: "An account with this email address already exists." });
      }
      if (err.keyPattern && err.keyPattern.phone) {
        return res.status(409).json({ error: "An account with this mobile number already exists." });
      }
      return res.status(409).json({ error: "An account with those contact details already exists." });
    }
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login (accepts mobile number OR email address as identifier)
router.post("/login", async (req, res) => {
  try {
    const rawIdentifier = (req.body.identifier || req.body.phone || req.body.email || "").trim();
    const password = req.body.password;

    if (!rawIdentifier || !password) {
      return res.status(400).json({ error: "Mobile number or email, and password are required." });
    }

    let user = null;
    if (rawIdentifier.includes("@")) {
      // Identifier is an email address
      const normalizedEmail = rawIdentifier.toLowerCase();
      user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    } else {
      // Identifier is a mobile number
      const cleanPhone = normalizePhone(rawIdentifier);
      user = await User.findOne({ phone: cleanPhone }).select("+passwordHash");
    }

    // Fallback $or lookup if direct type match didn't find a record
    if (!user) {
      user = await User.findOne({
        $or: [
          { phone: rawIdentifier },
          { email: rawIdentifier.toLowerCase() }
        ]
      }).select("+passwordHash");
    }

    if (!user) {
      return res.status(401).json({ error: "No account found with that mobile number or email." });
    }
    if (user.isActive === false) {
      return res.status(403).json({ error: "Account has been deactivated." });
    }

    const ok = await user.comparePassword(password);
    if (!ok) {
      return res.status(401).json({ error: "Incorrect password. Please verify and try again." });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);
    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        location: user.location,
        state: user.state,
        district: user.district,
        village: user.village,
        pincode: user.pincode,
        farmSize: user.farmSize,
        primaryCrop: user.primaryCrop,
        soilType: user.soilType,
        businessName: user.businessName
      }
    });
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

// PUT /api/auth/me (Update profile and farm details)
router.put("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: "User not found." });

    const allowedFields = [
      "name", "location", "state", "district", "village", "pincode",
      "farmSize", "primaryCrop", "soilType", "cropsGrown", "harvestQuantity",
      "quantityUnit", "businessName", "interestedCrops", "desiredQuantity", "buyerQuantityUnit"
    ];

    // If updating email, check for duplicate
    if (req.body.email && req.body.email.toLowerCase().trim() !== user.email) {
      const normEmail = req.body.email.toLowerCase().trim();
      if (!isValidEmail(normEmail)) {
        return res.status(400).json({ error: "Invalid email format." });
      }
      const emailTaken = await User.findOne({ email: normEmail, _id: { $ne: user._id } });
      if (emailTaken) {
        return res.status(409).json({ error: "An account with this email address already exists." });
      }
      user.email = normEmail;
    }

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        user[key] = typeof req.body[key] === "string" ? req.body[key].trim() : req.body[key];
      }
    }

    await user.save();
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
