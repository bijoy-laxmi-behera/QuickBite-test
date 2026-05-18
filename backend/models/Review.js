// models/Review.js
const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Restaurant",
    default: null,
  },
  menuItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "MenuItem",
    default: null,
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order"  // Link review to specific order
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    required: true,
    trim: true,
  },
  reply: {
    type: String,
    default: null,
    trim: true
  },
  replyCreatedAt: {
    type: Date,
    default: null
  },
  isAnonymous: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

// Indexes for better query performance
reviewSchema.index({ user: 1, createdAt: -1 });
reviewSchema.index({ restaurant: 1, rating: -1 });
reviewSchema.index({ vendor: 1, createdAt: -1 });
reviewSchema.index({ vendor: 1, rating: -1 });

// Virtual for average rating calculation (static method)
reviewSchema.statics.getAverageRating = async function(vendorId) {
  const result = await this.aggregate([
    { $match: { vendor: vendorId } },
    { $group: { _id: null, avgRating: { $avg: "$rating" }, total: { $sum: 1 } } }
  ]);
  return {
    avgRating: result[0]?.avgRating || 0,
    totalReviews: result[0]?.total || 0
  };
};

// Method to add reply
reviewSchema.methods.addReply = async function(replyText) {
  this.reply = replyText;
  this.replyCreatedAt = new Date();
  await this.save();
  return this;
};

// Method to delete reply
reviewSchema.methods.deleteReply = async function() {
  this.reply = null;
  this.replyCreatedAt = null;
  await this.save();
  return this;
};

module.exports = mongoose.model("Review", reviewSchema);