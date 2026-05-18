const mongoose = require('mongoose');

const withdrawalSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  role: {
    type: String,
    enum: ['vendor', 'delivery'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 100
  },
  paymentMethod: {
    type: String,
    enum: ['bank_transfer', 'upi', 'razorpay'],
    default: 'bank_transfer'
  },
  accountDetails: {
    accountName: String,
    accountNumber: String,
    ifscCode: String,
    upiId: String,
    bankName: String
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'rejected'],
    default: 'pending'
  },
  rejectionReason: String,
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  processedAt: Date,
  transactionId: String,
  notes: String
}, {
  timestamps: true
});

module.exports = mongoose.model('Withdrawal', withdrawalSchema);