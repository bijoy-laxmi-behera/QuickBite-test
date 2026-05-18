// models/Offer.js
const mongoose = require("mongoose");

const offerSchema = new mongoose.Schema({
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  discountPercent: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  validFrom: {
    type: Date,
    default: Date.now
  },
  validTo: {
    type: Date
  },
  offerType: {
    type: String,
    enum: ["general", "bogo", "happy_hour", "weekend", "new_user", "chef"],
    default: "general"
  },
  isActive: {
    type: Boolean,
    default: true
  },
  usageCount: {
    type: Number,
    default: 0
  },
  maxUses: {
    type: Number,
    default: 0 // 0 means unlimited
  }
}, { timestamps: true });

module.exports = mongoose.model("Offer", offerSchema);