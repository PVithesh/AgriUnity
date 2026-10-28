const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");
const db       = require("../db");

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  phone:    { type: String, required: true, trim: true },
  email:    { type: String, trim: true, lowercase: true, default: null },
  location: { type: String, required: true, trim: true }, // district/area
  passwordHash: { type: String, required: true, select: false },
  role:         { type: String, enum: ["farmer", "buyer"], default: "farmer" },
  termsAccepted:{ type: Boolean, default: true },
  // Optional Farmer-specific fields
  state:           { type: String, trim: true, default: "" },
  district:        { type: String, trim: true, default: "" },
  village:         { type: String, trim: true, default: "" },
  pincode:         { type: String, trim: true, default: "" },
  farmSize:        { type: Number, default: 0 },
  primaryCrop:     { type: String, trim: true, default: "" },
  soilType:        { type: String, trim: true, default: "" },
  // Legacy farmer fields
  cropsGrown:      { type: String, default: "" },
  harvestQuantity: { type: Number, default: 0 },
  quantityUnit:    { type: String, default: "kg" },
  // Buyer-specific fields
  businessName:    { type: String, default: "" },
  interestedCrops: { type: String, default: "" },
  desiredQuantity: { type: Number, default: 0 },
  buyerQuantityUnit: { type: String, default: "kg" },
  isActive:     { type: Boolean, default: true },
  createdAt:    { type: Date, default: Date.now },
  lastLoginAt:  { type: Date, default: null }
}, { versionKey: false });

userSchema.index({ phone: 1 }, { unique: true });
userSchema.index({ email: 1 }, { unique: true, sparse: true });

// Hash password before save
userSchema.pre("save", async function(next) {
  if (!this.isModified("passwordHash")) return next();
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  next();
});

userSchema.methods.comparePassword = async function(plaintext) {
  return bcrypt.compare(plaintext, this.passwordHash);
};

// Never expose passwordHash in JSON responses
userSchema.set("toJSON", {
  transform: (doc, ret) => { delete ret.passwordHash; return ret; }
});

const MongooseUser = mongoose.model("User", userSchema);
module.exports = db.bindModel("User", MongooseUser);
