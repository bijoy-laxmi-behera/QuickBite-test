// models/SubscriptionPlan.js
const mongoose = require('mongoose');

const subscriptionPlanSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    enum: ['Basic', 'Premium', 'Enterprise']
  },
  
  businessType: {
    type: String,
    enum: ['cloud_kitchen', 'both'],
    required: true,
    default: 'cloud_kitchen'
  },
  
  price: {
    monthly: { type: Number, required: true },
    yearly: { type: Number, required: true }
  },
  
  features: {
    maxOrdersPerDay: { type: Number, required: true },
    maxMenuItems: { type: Number, required: true },
    analyticsAccess: { type: Boolean, default: false },
    bulkOperations: { type: Boolean, default: false },
    advancedReports: { type: Boolean, default: false },
    apiAccess: { type: Boolean, default: false },
    prioritySupport: { type: Boolean, default: false },
    multipleBranches: { type: Number, default: 1 },
    customBranding: { type: Boolean, default: false },
    dedicatedAccountManager: { type: Boolean, default: false }
  },
  
  commissionRate: {
    type: Number,
    min: 0,
    max: 30,
    required: true
  },
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  description: String,
  
  // For cloud kitchen specific
  isCloudKitchenOnly: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);