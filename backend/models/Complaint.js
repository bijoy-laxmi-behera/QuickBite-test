const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
    required: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  issue: {
    type: String,
    required: true,
    enum: ["food_quality", "missing_items", "wrong_items", "delayed", "rude_delivery", "other"]
  },
  description: {
    type: String,
    required: true,
    maxlength: 500
  },
  photos: [String],
  status: {
    type: String,
    enum: ["pending", "in_review", "resolved", "closed", "escalated"],
    default: "pending"
  },
  resolution: {
    type: {
      type: String,
      enum: ["discount", "refund", "replacement", "none"]
    },
    discountCode: String,
    discountAmount: Number,
    refundAmount: Number,
    message: String,
    offeredAt: Date,
    acceptedAt: Date,
    rejectedAt: Date
  },
  messages: [
    {
      sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
      },
      senderRole: {
        type: String,
        enum: ["customer", "vendor", "admin"],
        required: true
      },
      message: {
        type: String,
        required: true
      },
      isOffer: {
        type: Boolean,
        default: false
      },
      offerDetails: {
        type: mongoose.Schema.Types.Mixed
      },
      read: {
        type: Boolean,
        default: false
      },
      createdAt: {
        type: Date,
        default: Date.now
      }
    }
  ],
  escalatedToAdmin: {
    type: Boolean,
    default: false
  },
  resolvedAt: Date,
  customerFeedback: String,
  customerRating: {
    type: Number,
    min: 1,
    max: 5
  }
}, { timestamps: true });

// Indexes
complaintSchema.index({ order: 1 });
complaintSchema.index({ customer: 1, status: 1 });
complaintSchema.index({ vendor: 1, status: 1 });
complaintSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Complaint", complaintSchema);