const mongoose = require("mongoose");
const db       = require("../db");

const groupSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  crop:        { type: String, required: true },
  location:    { type: String, required: true },
  description: { type: String, default: "" },
  members: [{
    user:     { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name:     String,
    location: String,
    quantityKg: Number,
    joinedAt: { type: Date, default: Date.now }
  }],
  totalQuantityKg: { type: Number, default: 0 },
  status:    { type: String, enum: ["open", "full", "closed"], default: "open" },
  maxMembers:{ type: Number, default: 20 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now },
  isSample:  { type: Boolean, default: false }
}, { versionKey: false });

const MongooseGroup = mongoose.model("Group", groupSchema);
module.exports = db.bindModel("Group", MongooseGroup);
