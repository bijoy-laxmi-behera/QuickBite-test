// models/Subscription.js
const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  kitchen: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' },  // ✅ Use this
  // OR
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' }, // ✅ Or this
  planType: { type: String, enum: ['weekly', 'monthly'], required: true },
  price: { type: Number, required: true },
  mealType: { type: String, enum: ['veg', 'non-veg'], default: 'veg' },
  lunchSlot: { type: String },
  dinnerSlot: { type: String },
  address: { type: String },
  city: { type: String },
  pincode: { type: String },
  status: { type: String, enum: ['active', 'paused', 'cancelled'], default: 'active' },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date },
  couponCode: { type: String },
  discount: { type: Number, default: 0 },
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  razorpaySignature: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);