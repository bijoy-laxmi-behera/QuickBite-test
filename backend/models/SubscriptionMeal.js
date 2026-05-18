const mongoose = require('mongoose');

const subscriptionMealSchema = new mongoose.Schema({
  subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  mealType: { type: String, enum: ['veg', 'non-veg'], required: true },
  status: { type: String, enum: ['pending', 'preparing', 'out_for_delivery', 'delivered', 'skipped', 'cancelled'], default: 'pending' },
  menuItems: [{
    name: String,
    description: String,
    price: Number,
    image: String
  }],
  deliveredAt: Date,
  skippedAt: Date,
  skipReason: String,
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' }
}, { timestamps: true });

subscriptionMealSchema.index({ subscription: 1, date: 1 });
subscriptionMealSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model('SubscriptionMeal', subscriptionMealSchema);