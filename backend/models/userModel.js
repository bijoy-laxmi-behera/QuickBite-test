const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      match: [/^[A-Za-z\s]+$/, "Name should contain only letters"],
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },

    phone: String,

    password: {
      type: String,
      required: true,
    },

    avatar: {
      type: String,
      default: "",
    },

    role: {
      type: String,
      enum: ["customer", "vendor", "delivery", "admin"],
      default: "customer",
    },

    resetOTP: { type: String },
    otpExpire: { type: Date },

    // ================= VENDOR APPROVAL FIELDS =================
    isApproved: {
      type: Boolean,
      default: false,  // Vendors need admin approval
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    rejectionReason: {
      type: String,
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },

    // ================= BUSINESS TYPE FIELDS =================
    businessType: {
      type: String,
      enum: ['restaurant', 'cloud_kitchen', 'both'],
      default: 'restaurant',
    },
    type: {
      type: String,
      enum: ['Restaurant', 'Cloud Kitchen'],
      default: 'Restaurant',
    },

    // ================= SUBSCRIPTION FIELDS (for cloud kitchen) =================
    subscriptionTier: {
      type: String,
      enum: ['free', 'basic', 'premium', 'enterprise'],
      default: 'free',
    },
    subscriptionStatus: {
      type: String,
      enum: ['active', 'expired', 'cancelled', 'trial'],
      default: 'trial',
    },
    subscriptionStartDate: Date,
    subscriptionEndDate: Date,
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubscriptionPlan',
    },
    maxConcurrentOrders: {
      type: Number,
      default: 10,
    },
    commissionRate: {
      type: Number,
      default: 10,
    },
    features: {
      analytics: { type: Boolean, default: false },
      bulkOperations: { type: Boolean, default: false },
      advancedReports: { type: Boolean, default: false },
      apiAccess: { type: Boolean, default: false },
      prioritySupport: { type: Boolean, default: false },
      multipleBranches: { type: Boolean, default: false },
    },

    // Vendor fields
    restaurantName: String,
    cuisine: String,
    address: String,
    logo: String,

    isOpen: {
      type: Boolean,
      default: true,
    },

    deliverySettings: {
      radius: Number,
      minOrder: Number,
      avgPrepTime: Number,
    },

    bankDetails: {
      accountNumber: String,
      ifsc: String,
      bankName: String,
      accountHolderName: String,
    },

    operatingHours: {
      monday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
      tuesday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
      wednesday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
      thursday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
      friday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
      saturday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
      sunday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    },

    // Multiple addresses
    addresses: [
      {
        fullName: String,
        phone: String,
        street: String,
        city: String,
        state: String,
        pincode: String,
        country: String,
        isDefault: { type: Boolean, default: false },
      },
    ],

    // Cart
    cart: {
      items: [
        {
          menuItem: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MenuItem",
          },
          quantity: {
            type: Number,
            required: true,
            min: 1,
            default: 1,
          },
          customization: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
          }
        },
      ],
      totalAmount: {
        type: Number,
        default: 0,
      },
      coupon: String,
    },

    paymentMethods: [
      {
        type: { type: String },
        provider: String,
        accountNumber: String,
        isDefault: { type: Boolean, default: false },
      },
    ],

    notificationPreferences: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },

    favourites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Restaurant",
      },
    ],

    isBlocked: {
      type: Boolean,
      default: false,
    },

    refreshToken: String,

    // Delivery partner fields
    documents: {
      license: String,
      rc: String,
      idProof: String,
    },

    vehicle: {
      type: String,
      number: String,
      model: String,
    },

    bank: {
      accountNumber: String,
      ifsc: String,
      accountHolderName: String,
    },

    isOnline: {
      type: Boolean,
      default: false,
    },

    // Location (GeoJSON)
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
    },

    fcmToken: String,

    notificationSettings: {
      orderUpdates: { type: Boolean, default: true },
      earnings: { type: Boolean, default: true },
      promotions: { type: Boolean, default: true },
    },
    
    price: {
      type: Number
    },
    
    walletBalance: {
      type: Number,
      default: 0,
    },
    
    manualOverride: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Index for geo queries
userSchema.index({ location: "2dsphere" });
userSchema.index({ role: 1, isApproved: 1 });
userSchema.index({ businessType: 1 });

module.exports = mongoose.model("User", userSchema);