const mongoose = require("mongoose");
const db       = require("../db");

const messageSchema = new mongoose.Schema({
  sender:  { type: String, enum: ["farmer", "ai_mediator", "buyer"], required: true },
  content: { type: String, required: true },
  offer:   { type: Number, default: null },
  timestamp: { type: Date, default: Date.now }
});

const negotiationSchema = new mongoose.Schema({
  farmer:        { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  farmerName:    { type: String, default: "Farmer" },
  buyer:         { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  buyerName:     { type: String, default: "Commercial Buyer" },
  initiatorRole: { type: String, enum: ["farmer", "buyer"], default: "farmer" },
  cropId:        { type: mongoose.Schema.Types.ObjectId, ref: "Crop", default: null },
  crop:          { type: String, required: true },
  quantityKg:    { type: Number, required: true },
  askingPrice:   { type: Number, required: true }, // Rs per kg
  buyerOffer:    { type: Number, required: true },
  targetPrice:   { type: Number, required: true },
  minimumPrice:  { type: Number, required: true },
  status:        { type: String, enum: ["active", "accepted", "rejected", "countered"], default: "active" },
  finalPrice:    { type: Number, default: null },
  messages:      [messageSchema],
  createdAt:     { type: Date, default: Date.now },
  updatedAt:     { type: Date, default: Date.now }
}, { versionKey: false });

const MongooseNegotiation = mongoose.model("Negotiation", negotiationSchema);
module.exports = db.bindModel("Negotiation", MongooseNegotiation);
