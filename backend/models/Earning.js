const mongoose = require('mongoose');

const earningSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  role: {
    type: String,
    enum: ['customer', 'vendor', 'delivery', 'admin'],
    required: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  transactionId: {
    type: String,
    unique: true,
    sparse: true
  },
  amount: {
    type: Number,
    required: true
  },
  type: {
    type: String,
    enum: ['credit', 'debit', 'refund', 'commission', 'delivery_fee', 'cashback'],
    required: true
  },
  description: String,
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled'],
    default: 'completed'
  },
  withdrawalRequested: {
    type: Boolean,
    default: false
  },
  withdrawalDate: Date,
  commissionPercentage: Number,
  cashbackPercentage: Number,
  creditedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for better query performance
earningSchema.index({ userId: 1, createdAt: -1 });
earningSchema.index({ role: 1, status: 1 });
earningSchema.index({ orderId: 1 });
earningSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Earning', earningSchema);