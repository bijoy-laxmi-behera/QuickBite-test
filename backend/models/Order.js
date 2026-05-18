// models/Order.js
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant" },
  
  items: [{
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem" },
    name: { type: String },
    quantity: { type: Number, required: true, default: 1 },
    price: { type: Number, required: true },
    customization: { type: Object, default: {} }
  }],
  
  address: {
    fullName: { type: String },
    phone: { type: String },
    street: { type: String },
    city: { type: String },
    state: { type: String },
    pincode: { type: String },
    country: { type: String, default: "India" }
  },
  
  pricing: {
    itemsTotal: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true }
  },
  
  paymentMethod: { type: String, enum: ["cod", "upi", "card", "wallet"], default: "cod" },
  
  status: { 
    type: String, 
    enum: ["pending", "confirmed", "preparing", "ready", "on-the-way", "out_for_delivery", "delivered", "cancelled"], 
    default: "pending" 
  },
  
  // ✅ FIXED: Add 'accepted' to deliveryStatus enum
  deliveryStatus: { 
    type: String, 
    enum: ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'accepted', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled'],
    default: "pending" 
  },
  
  orderId: { type: String, unique: true },
  
  customerLocation: {
    lat: Number,
    lng: Number
  },
  
  deliveryPartner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  deliveryLocation: {
    lat: Number,
    lng: Number
  },
  
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  
  otp: {
    type: String,
    default: function() {
      return Math.floor(100000 + Math.random() * 900000).toString();
    }
  },
  
  distanceToCustomer: Number,
  estimatedArrival: String,
  acceptedAt: Date,
  pickedAt: Date,
  deliveredAt: Date,
  prepTime: { type: Number, default: 30 },
  
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Order", orderSchema);