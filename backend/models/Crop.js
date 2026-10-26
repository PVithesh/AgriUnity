const mongoose = require("mongoose");
const db       = require("../db");

const cropSchema = new mongoose.Schema({
  user:          { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  cropType:      { type: String, required: true },
  market:        { type: String, required: true },
  state:         { type: String, required: true },
  season:        { type: String, required: true },
  quantityKg:    { type: Number, required: true, min: 1 },
  expectedPriceKg: { type: Number, default: 0 },
  harvestMonth:  { type: Number, min: 1, max: 12 },
  farmerName:    { type: String, default: "" },
  status:        { type: String, enum: ["available", "in_negotiation", "sold"], default: "available" },
  createdAt:     { type: Date, default: Date.now }
}, { versionKey: false });

const MongooseCrop = mongoose.model("Crop", cropSchema);
module.exports = db.bindModel("Crop", MongooseCrop);
