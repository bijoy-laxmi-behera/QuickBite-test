// models/Category.js
const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    image: {
      type: String,
      default: "",
    },
    slug: {
      type: String,
      lowercase: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    // IMPORTANT: vendor field - if not present, it's an admin category
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,  // null means admin-created (global)
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      default: null,
    },
    itemCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Index for better query performance
categorySchema.index({ vendor: 1, isActive: 1 });
categorySchema.index({ name: 1 });

module.exports = mongoose.model("Category", categorySchema);