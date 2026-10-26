const router      = require("express").Router();
const requireAuth = require("../middleware/auth");
const Negotiation = require("../models/Negotiation");
const Crop        = require("../models/Crop");
const User        = require("../models/User");

// Simulated AI mediator logic
function aiMediatorResponse(negotiation, userMessage, senderRole) {
  const { askingPrice, buyerOffer, targetPrice, minimumPrice, messages } = negotiation;
  const roundCount = messages.filter(m => m.sender === "ai_mediator").length;

  // Calculate midpoint and gap
  const gap        = askingPrice - buyerOffer;
  const concession = gap * 0.12 * (roundCount + 1);
  let newOffer     = Math.round((buyerOffer + concession) * 100) / 100;
  newOffer = Math.max(newOffer, minimumPrice);

  let content = "";
  if (newOffer >= targetPrice) {
    content = `Excellent news! After analysing market data (current APMC mandi prices for ${negotiation.crop}), ₹${newOffer.toFixed(2)}/kg meets the target. I recommend accepting — this is above the seasonal average.`;
  } else if (newOffer >= minimumPrice && roundCount < 3) {
    content = `Based on recent ${negotiation.crop} price trends and volume (${negotiation.quantityKg} kg), the revised recommended offer stands at ₹${newOffer.toFixed(2)}/kg. Gap remaining: ₹${Math.abs(askingPrice - newOffer).toFixed(2)}/kg. Counter-offer recommended.`;
  } else if (newOffer < minimumPrice) {
    content = `The current offer (₹${newOffer.toFixed(2)}/kg) is below the minimum acceptable threshold (₹${minimumPrice}/kg). I advise rejecting this offer or re-negotiating volume and delivery terms.`;
    newOffer = null;
  } else {
    content = `After ${roundCount + 1} rounds of negotiation, the best negotiated rate is ₹${newOffer.toFixed(2)}/kg. This is ${newOffer >= minimumPrice ? "above" : "below"} the minimum reserve price.`;
  }

  return { content, offer: newOffer };
}

// POST /api/negotiations - start negotiation (Farmer or Buyer)
router.post("/", requireAuth, async (req, res) => {
  try {
    const { crop, quantityKg, askingPrice, buyerOffer, targetPrice, minimumPrice, farmerId, buyerId, cropId } = req.body;
    if (!crop || !quantityKg || !askingPrice || !buyerOffer || !targetPrice || !minimumPrice) {
      return res.status(400).json({ error: "All deal fields are required (crop, quantityKg, askingPrice, buyerOffer, targetPrice, minimumPrice)." });
    }
    if (parseFloat(minimumPrice) > parseFloat(askingPrice)) {
      return res.status(400).json({ error: "Minimum acceptable price cannot exceed asking price." });
    }
    if (parseFloat(buyerOffer) < 0) {
      return res.status(400).json({ error: "Buyer offer must be positive." });
    }

    const isBuyer = (req.user.role === "buyer");
    let resolvedFarmerId = farmerId;
    let resolvedFarmerName = "Farmer Producer";
    let resolvedBuyerId = isBuyer ? req.user._id : (buyerId || null);
    let resolvedBuyerName = isBuyer ? (req.user.businessName || req.user.name) : "Commercial Agro Buyer";

    if (cropId) {
      const linkedCrop = await Crop.findById(cropId);
      if (linkedCrop) {
        resolvedFarmerId = linkedCrop.user;
        resolvedFarmerName = linkedCrop.farmerName || "Farmer Producer";
      }
    }

    if (!resolvedFarmerId) {
      // Default to demo farmer (Ramesh Patel) if not specified
      resolvedFarmerId = isBuyer ? "660000000000000000000001" : req.user._id;
      resolvedFarmerName = isBuyer ? "Ramesh Patel" : req.user.name;
    } else if (!isBuyer) {
      resolvedFarmerId = req.user._id;
      resolvedFarmerName = req.user.name;
    }

    const openingMsg = {
      sender: "ai_mediator",
      content: isBuyer
        ? `[SIMULATED AI MEDIATOR] Deal initiated by buyer ${resolvedBuyerName}. Offering ₹${buyerOffer}/kg for ${quantityKg} kg of ${crop}. Farmer asking rate: ₹${askingPrice}/kg. Prototype simulation — mediator is balancing terms.`
        : `[SIMULATED AI MEDIATOR] Deal initiated by farmer ${resolvedFarmerName}. Asking ₹${askingPrice}/kg for ${quantityKg} kg of ${crop}. Buyer offer: ₹${buyerOffer}/kg. Prototype simulation — mediator is balancing terms.`,
      offer: parseFloat(buyerOffer),
      timestamp: new Date()
    };

    const negotiation = await Negotiation.create({
      farmer: resolvedFarmerId,
      farmerName: resolvedFarmerName,
      buyer: resolvedBuyerId,
      buyerName: resolvedBuyerName,
      initiatorRole: isBuyer ? "buyer" : "farmer",
      cropId: cropId || null,
      crop: String(crop).trim().toLowerCase(),
      quantityKg: parseFloat(quantityKg),
      askingPrice: parseFloat(askingPrice),
      buyerOffer: parseFloat(buyerOffer),
      targetPrice: parseFloat(targetPrice),
      minimumPrice: parseFloat(minimumPrice),
      status: "active",
      messages: [openingMsg]
    });

    res.status(201).json({ negotiation });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/negotiations/my - get user's negotiations
router.get("/my", requireAuth, async (req, res) => {
  try {
    let query;
    if (req.user.role === "buyer") {
      query = {
        $or: [
          { buyer: req.user._id },
          { initiatorRole: "buyer" }
        ]
      };
    } else {
      query = {
        $or: [
          { farmer: req.user._id },
          { initiatorRole: "farmer" }
        ]
      };
    }
    const negotiations = await Negotiation.find(query).sort({ createdAt: -1 });
    res.json({ negotiations });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/negotiations/:id
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const neg = await Negotiation.findById(req.params.id);
    if (!neg) return res.status(404).json({ error: "Negotiation not found." });

    // Ensure user is authorized to view this negotiation
    const isParty = String(neg.farmer) === String(req.user._id) || 
                    String(neg.buyer) === String(req.user._id) ||
                    (req.user.role === "buyer" && neg.initiatorRole === "buyer") ||
                    (req.user.role === "farmer" && neg.initiatorRole === "farmer");
    if (!isParty) {
      return res.status(403).json({ error: "Access denied. You are not a party to this negotiation." });
    }

    res.json({ negotiation: neg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/negotiations/:id/message - send message / counter offer
router.post("/:id/message", requireAuth, async (req, res) => {
  try {
    const neg = await Negotiation.findById(req.params.id);
    if (!neg) return res.status(404).json({ error: "Negotiation not found." });

    const isParty = String(neg.farmer) === String(req.user._id) || 
                    String(neg.buyer) === String(req.user._id) ||
                    (req.user.role === "buyer" && neg.initiatorRole === "buyer") ||
                    (req.user.role === "farmer" && neg.initiatorRole === "farmer");
    if (!isParty) {
      return res.status(403).json({ error: "Access denied. You are not a party to this negotiation." });
    }

    if (neg.status !== "active" && neg.status !== "countered") {
      return res.status(400).json({ error: "This negotiation is already closed." });
    }

    const { content, offerPrice } = req.body;
    if (!content) return res.status(400).json({ error: "Message content required." });

    const senderRole = req.user.role === "buyer" ? "buyer" : "farmer";

    // Add user message
    neg.messages.push({
      sender: senderRole,
      content,
      offer: offerPrice ? parseFloat(offerPrice) : null,
      timestamp: new Date()
    });

    if (offerPrice) {
      if (senderRole === "buyer") neg.buyerOffer = parseFloat(offerPrice);
      if (senderRole === "farmer") neg.askingPrice = parseFloat(offerPrice);
    }

    // Generate AI mediator response
    const aiResp = aiMediatorResponse(neg, content, senderRole);
    neg.messages.push({
      sender: "ai_mediator",
      content: aiResp.content,
      offer: aiResp.offer,
      timestamp: new Date()
    });

    if (aiResp.offer) neg.buyerOffer = aiResp.offer;
    neg.updatedAt = new Date();
    neg.status = "countered";

    await neg.save();
    res.json({ negotiation: neg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/negotiations/:id/accept
router.post("/:id/accept", requireAuth, async (req, res) => {
  try {
    const neg = await Negotiation.findById(req.params.id);
    if (!neg) return res.status(404).json({ error: "Negotiation not found." });

    const isParty = String(neg.farmer) === String(req.user._id) || 
                    String(neg.buyer) === String(req.user._id) ||
                    (req.user.role === "buyer" && neg.initiatorRole === "buyer") ||
                    (req.user.role === "farmer" && neg.initiatorRole === "farmer");
    if (!isParty) {
      return res.status(403).json({ error: "Access denied." });
    }

    if (neg.status !== "active" && neg.status !== "countered") {
      return res.status(400).json({ error: "Cannot accept a closed negotiation." });
    }

    if (neg.buyerOffer < neg.minimumPrice && req.user.role === "farmer") {
      return res.status(400).json({
        error: `Cannot accept: offer (₹${neg.buyerOffer}/kg) is below your minimum price (₹${neg.minimumPrice}/kg).`,
        offerBelowMinimum: true
      });
    }

    neg.status = "accepted";
    neg.finalPrice = neg.buyerOffer;
    neg.messages.push({
      sender: "ai_mediator",
      content: `🎉 Deal accepted by ${req.user.name} (${req.user.role})! Final agreed price: ₹${neg.finalPrice}/kg. Total deal value: ₹${(neg.finalPrice * neg.quantityKg).toLocaleString("en-IN")}. [PROTOTYPE: Demonstration only — no real financial transaction is recorded.]`,
      timestamp: new Date()
    });
    neg.updatedAt = new Date();
    await neg.save();

    res.json({ negotiation: neg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/negotiations/:id/reject
router.post("/:id/reject", requireAuth, async (req, res) => {
  try {
    const neg = await Negotiation.findById(req.params.id);
    if (!neg) return res.status(404).json({ error: "Negotiation not found." });

    const isParty = String(neg.farmer) === String(req.user._id) || 
                    String(neg.buyer) === String(req.user._id) ||
                    (req.user.role === "buyer" && neg.initiatorRole === "buyer") ||
                    (req.user.role === "farmer" && neg.initiatorRole === "farmer");
    if (!isParty) {
      return res.status(403).json({ error: "Access denied." });
    }

    neg.status = "rejected";
    neg.updatedAt = new Date();
    neg.messages.push({
      sender: "ai_mediator",
      content: `Offer rejected by ${req.user.name} (${req.user.role}). Negotiation closed. You can start a new negotiation with updated parameters.`,
      timestamp: new Date()
    });
    await neg.save();

    res.json({ negotiation: neg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/negotiations/:id - delete a single negotiation record
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const neg = await Negotiation.findById(req.params.id);
    if (!neg) {
      return res.status(404).json({ error: "Negotiation record not found or already deleted." });
    }

    // Ensure only the authentic owner can delete this negotiation
    const isOwner = (neg.farmer && String(neg.farmer) === String(req.user._id)) ||
                    (neg.buyer && String(neg.buyer) === String(req.user._id));

    if (!isOwner) {
      return res.status(403).json({ error: "Access denied. You are not authorized to delete another user's negotiation." });
    }

    if (neg.deleteOne) {
      await neg.deleteOne();
    } else {
      await Negotiation.findByIdAndDelete(req.params.id);
    }

    res.json({
      success: true,
      message: "Negotiation record deleted successfully.",
      deletedId: req.params.id
    });
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to delete negotiation record." });
  }
});

module.exports = router;
