// controllers/customerController.js
const User = require("../models/userModel");
const MenuItem = require("../models/menuItem");
const Restaurant = require("../models/Restaurant");
const Category = require("../models/Category");
const Order = require("../models/Order");
const Transaction = require("../models/Transaction");
const Review = require("../models/Review");
const Notification = require("../models/Notification");
const Complaint=require("../models/Complaint");
const Coupon=require("../models/Coupon");
const cloudinary = require("cloudinary").v2;
const sendEmail=require("../utils/sendEmail");
const Subscription = require("../models/Subscription");
const SubscriptionMeal = require("../models/SubscriptionMeal");

// ============ HELPER FUNCTIONS ============
function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function deg2rad(deg) {
  return deg * (Math.PI/180);
}

// ============ RESTAURANT CONTROLLERS ============
const getRestaurants = async (req, res) => {
  try {
    const { cuisine, limit = 20, page = 1, diet } = req.query;
    let filter = {};
    if (cuisine) filter.cuisine = cuisine;
    
    let restaurants = await Restaurant.find(filter)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .sort({ createdAt: -1 });
    
    // If diet filter is applied, filter restaurants that have menu items matching the diet
    if (diet && diet !== 'all') {
      const restaurantsWithDiet = [];
      for (const restaurant of restaurants) {
        const menuItems = await MenuItem.find({ 
          restaurant: restaurant._id,
          isAvailable: true 
        }).limit(1);
        
        if (menuItems.length > 0) {
          const hasVeg = menuItems.some(item => item.isVeg === true);
          const hasNonVeg = menuItems.some(item => item.isVeg === false);
          
          if (diet === 'veg' && hasVeg) {
            restaurantsWithDiet.push(restaurant);
          } else if (diet === 'non-veg' && hasNonVeg) {
            restaurantsWithDiet.push(restaurant);
          } else if (diet === 'all') {
            restaurantsWithDiet.push(restaurant);
          }
        } else {
          restaurantsWithDiet.push(restaurant);
        }
      }
      restaurants = restaurantsWithDiet;
    }
    
    const total = restaurants.length;
    
    res.json({
      success: true,
      data: restaurants,
      pagination: { total, page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (error) {
    console.error("Error in getRestaurants:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const searchRestaurants = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.json({ success: true, data: [] });
    }
    
    const data = await Restaurant.find({
      $or: [
        { name: { $regex: q, $options: "i" } },
        { cuisine: { $regex: q, $options: "i" } },
        { "address.city": { $regex: q, $options: "i" } }
      ],
    }).limit(20);
    
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getNearbyRestaurants = async (req, res) => {
  try {
    let { lat, lng, radius = 5000, limit = 20 } = req.query;
    lat = parseFloat(lat);
    lng = parseFloat(lng);
    
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ success: false, message: "Invalid coordinates" });
    }
    
    const restaurants = await Restaurant.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lng, lat],
          },
          $maxDistance: parseInt(radius),
        },
      },
    }).limit(parseInt(limit));
    
    // Calculate distance for each restaurant
    const restaurantsWithDistance = restaurants.map(rest => {
      if (rest.location && rest.location.coordinates) {
        const distance = getDistanceFromLatLonInKm(
          lat, lng,
          rest.location.coordinates[1], rest.location.coordinates[0]
        );
        return { ...rest.toObject(), distance };
      }
      return { ...rest.toObject(), distance: null };
    });
    
    res.json({ success: true, data: restaurantsWithDistance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getRestaurantById = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ success: false, message: "Restaurant not found" });
    res.json({ success: true, data: restaurant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
const getMenu = async (req, res) => {
  try {
    const restaurantId = req.params.id;
    
    // First check if restaurant exists
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }
    
    // Fetch menu items - remove populate if category is not a reference
    const items = await MenuItem.find({ restaurant: restaurantId }).lean();
    
    // Group by category
    const grouped = {};
    items.forEach(item => {
      // Handle category safely (could be string or object)
      let categoryName = "Other";
      if (item.category) {
        if (typeof item.category === 'string') {
          categoryName = item.category;
        } else if (item.category.name) {
          categoryName = item.category.name;
        }
      }
      
      if (!grouped[categoryName]) grouped[categoryName] = [];
      grouped[categoryName].push(item);
    });
    
    res.json({ success: true, data: grouped });
  } catch (error) {
    console.error("Error in getMenu:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const getReviews = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const reviews = await Review.find({
      restaurant: req.params.id,
    })
      .populate("user", "name avatar")
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));
    
    const total = await Review.countDocuments({ restaurant: req.params.id });
    
    res.json({
      success: true,
      data: reviews,
      pagination: { total, page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const searchMenu = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.json({ success: true, data: [] });
    }
    
    const items = await MenuItem.find({
      name: { $regex: q, $options: "i" },
    })
      .populate("restaurant", "name logo address")
      .populate("category", "name")
      .limit(20);
    
    res.json({ success: true, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMenuItem = async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.itemId)
      .populate("restaurant", "name logo address phone")
      .populate("category", "name");
    
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// controllers/customerController.js
const getCategories = async (req, res) => {
  try {
    // Get all active categories (isActive = true)
    const categories = await Category.find({ 
      isActive: true 
    }).sort({ order: 1, createdAt: -1 });
    
    res.json({
      success: true,
      data: categories,
      count: categories.length
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const getTrendingItems = async (req, res) => {
  try {
    console.log("Fetching trending items..."); // ADD THIS
    
    // Get popular items based on order history or marked as popular
    const trending = await MenuItem.find({ isPopular: true })
      .populate("restaurant", "name logo")
      .limit(10)
      .sort({ createdAt: -1 });
    
    console.log("Trending items found:", trending.length); // ADD THIS
    
    // If no popular items, get any available items
    let items = trending;
    if (items.length === 0) {
      console.log("No popular items, fetching regular items..."); // ADD THIS
      items = await MenuItem.find({ isAvailable: true })
        .populate("restaurant", "name logo")
        .limit(8);
      console.log("Regular items found:", items.length); // ADD THIS
    }
    
    res.json({ success: true, data: items });
  } catch (error) {
    console.error("Error fetching trending items:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// ============ PROFILE CONTROLLERS ============
const getProfile = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: "Unauthorized" });
    const user = await User.findById(req.user._id).select("-password");
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    
    user.name = name || user.name;
    user.email = email || user.email;
    user.phone = phone || user.phone;
    const updatedUser = await user.save();
    
    res.status(200).json({ success: true, data: updatedUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteProfile = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.user._id);
    res.status(200).json({ success: true, message: "Account deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "Please upload an image" });
    
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    
    const result = await cloudinary.uploader.upload(req.file.path, { folder: "avatars" });
    user.avatar = result.secure_url;
    await user.save();
    
    res.status(200).json({ success: true, data: { avatar: user.avatar } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============ ADDRESS CONTROLLERS ============
const addAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const newAddress = {
      ...req.body,
      isDefault: user.addresses.length === 0 ? true : req.body.isDefault || false
    };
    
    user.addresses.push(newAddress);
    await user.save();
    
    res.status(201).json({ success: true, data: user.addresses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAddresses = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ success: true, data: user.addresses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.addresses = user.addresses.filter(addr => addr._id.toString() !== req.params.id);
    await user.save();
    res.json({ success: true, message: "Address removed", data: user.addresses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const address = user.addresses.id(req.params.id);
    if (!address) return res.status(404).json({ success: false, message: "Address not found" });
    
    Object.assign(address, req.body);
    await user.save();
    
    res.json({ success: true, message: "Address updated", data: address });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const setDefaultAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.addresses.forEach(addr => addr.isDefault = false);
    const address = user.addresses.id(req.params.id);
    if (!address) return res.status(404).json({ success: false, message: "Address not found" });
    
    address.isDefault = true;
    await user.save();
    
    res.json({ success: true, message: "Default address set", data: address });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// ============ CART CONTROLLERS ============

const addToCart = async (req, res) => {
  try {
    let { menuItem, quantity = 1, customization = {} } = req.body;
    
    console.log("Add to cart request:", { menuItem, quantity, customization });
    
    // Validate required fields
    if (!menuItem) {
      return res.status(400).json({ 
        success: false, 
        message: "Menu item ID is required" 
      });
    }
    
    // Find user
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }
    
    // Initialize cart if it doesn't exist
    if (!user.cart) {
      user.cart = { items: [], totalAmount: 0, coupon: null };
    }
    
    if (!user.cart.items) {
      user.cart.items = [];
    }
    
    // Convert menuItem to ObjectId if it's a string or number
    let menuItemId;
    if (typeof menuItem === 'string' || typeof menuItem === 'number') {
      menuItemId = menuItem.toString();
    } else {
      menuItemId = menuItem;
    }
    
    // Verify menu item exists in database
    const menuItemExists = await MenuItem.findById(menuItemId);
    if (!menuItemExists) {
      return res.status(404).json({ 
        success: false, 
        message: "Menu item not found" 
      });
    }
    
    // Find if item already exists in cart
    const existingItemIndex = user.cart.items.findIndex(
      item => item.menuItem && item.menuItem.toString() === menuItemId.toString()
    );
    
    if (existingItemIndex !== -1) {
      // Update existing item quantity
      user.cart.items[existingItemIndex].quantity += quantity;
    } else {
      // Add new item
      user.cart.items.push({
        menuItem: menuItemId,
        quantity: quantity,
        customization: customization
      });
    }
    
    // Calculate total amount
    let totalAmount = 0;
    for (const item of user.cart.items) {
      const menuItemData = await MenuItem.findById(item.menuItem);
      if (menuItemData && menuItemData.price) {
        totalAmount += menuItemData.price * item.quantity;
      }
    }
    user.cart.totalAmount = totalAmount;
    
    // Save user
    await user.save();
    
    // Return updated cart with populated menu items
    const updatedUser = await User.findById(req.user.id)
      .populate("cart.items.menuItem");
    
    res.json({ 
      success: true, 
      data: {
        items: updatedUser.cart.items,
        totalAmount: updatedUser.cart.totalAmount,
        coupon: updatedUser.cart.coupon
      }
    });
    
  } catch (error) {
    console.error("Add to cart error:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined
    });
  }
};

const getCart = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("cart.items.menuItem");
    
    // Initialize cart if it doesn't exist
    if (!user.cart) {
      user.cart = { items: [], totalAmount: 0, coupon: null };
      await user.save();
    }
    
    res.json({ 
      success: true, 
      data: {
        items: user.cart.items || [],
        totalAmount: user.cart.totalAmount || 0,
        coupon: user.cart.coupon || null
      }
    });
  } catch (error) {
    console.error("Get cart error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateCartItem = async (req, res) => {
  try {
    const { quantity } = req.body;
    const itemId = req.params.id;
    
    const user = await User.findById(req.user.id);
    
    if (!user.cart || !user.cart.items) {
      return res.status(404).json({ success: false, message: "Cart not found" });
    }
    
    const item = user.cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: "Item not found" });
    }
    
    item.quantity = quantity;
    
    // Recalculate total amount
    let totalAmount = 0;
    for (const cartItem of user.cart.items) {
      const menuItemData = await MenuItem.findById(cartItem.menuItem);
      if (menuItemData && menuItemData.price) {
        totalAmount += menuItemData.price * cartItem.quantity;
      }
    }
    user.cart.totalAmount = totalAmount;
    
    await user.save();
    
    const updatedUser = await User.findById(req.user.id).populate("cart.items.menuItem");
    
    res.json({ 
      success: true, 
      data: {
        items: updatedUser.cart.items,
        totalAmount: updatedUser.cart.totalAmount,
        coupon: updatedUser.cart.coupon
      }
    });
  } catch (error) {
    console.error("Update cart error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const removeCartItem = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user.cart || !user.cart.items) {
      return res.status(404).json({ success: false, message: "Cart not found" });
    }
    
    user.cart.items = user.cart.items.filter(
      item => item._id.toString() !== req.params.id
    );
    
    // Recalculate total amount
    let totalAmount = 0;
    for (const cartItem of user.cart.items) {
      const menuItemData = await MenuItem.findById(cartItem.menuItem);
      if (menuItemData && menuItemData.price) {
        totalAmount += menuItemData.price * cartItem.quantity;
      }
    }
    user.cart.totalAmount = totalAmount;
    
    await user.save();
    
    const updatedUser = await User.findById(req.user.id).populate("cart.items.menuItem");
    
    res.json({ 
      success: true, 
      data: {
        items: updatedUser.cart.items,
        totalAmount: updatedUser.cart.totalAmount,
        coupon: updatedUser.cart.coupon
      }
    });
  } catch (error) {
    console.error("Remove cart error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const clearCart = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    user.cart = { items: [], totalAmount: 0, coupon: null };
    await user.save();
    
    res.json({ success: true, message: "Cart cleared" });
  } catch (error) {
    console.error("Clear cart error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const applyCoupon = async (req, res) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user.id).populate("cart.items.menuItem");
    
    let total = user.cart.totalAmount || 0;
    
    // Define available coupons
    const coupons = {
      "SAVE10": { discount: 0.1, minOrder: 199, maxDiscount: 100 },
      "WELCOME20": { discount: 0.2, minOrder: 299, maxDiscount: 150 },
      "FLAT50": { discount: 50, type: "flat", minOrder: 399 }
    };
    
    const coupon = coupons[code.toUpperCase()];
    let discountAmount = 0;
    let isValid = false;
    
    if (coupon) {
      isValid = true;
      if (coupon.type === "flat") {
        discountAmount = coupon.discount;
      } else {
        discountAmount = Math.min(total * coupon.discount, coupon.maxDiscount || Infinity);
      }
      
      if (total < (coupon.minOrder || 0)) {
        isValid = false;
        return res.status(400).json({ 
          success: false, 
          message: `Minimum order of ₹${coupon.minOrder} required for this coupon` 
        });
      }
    }
    
    if (!isValid) {
      return res.status(400).json({ success: false, message: "Invalid coupon code" });
    }
    
    user.cart.coupon = code.toUpperCase();
    await user.save();
    
    res.json({ success: true, data: { discount: discountAmount, coupon: code.toUpperCase() } });
  } catch (error) {
    console.error("Apply coupon error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const placeOrder = async (req, res) => {
  try {
    console.log("=== PLACE ORDER DEBUG ===");
    const { addressId, paymentMethod = "cod", customerLocation, couponCode, addressText, city, pincode, landmark } = req.body;
    const user = await User.findById(req.user.id).populate("cart.items.menuItem");
    
    if (!user.cart.items.length) {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }
    
    // Find the selected address
    let deliveryAddress;
    if (addressId) {
      deliveryAddress = user.addresses.id(addressId);
    } else {
      deliveryAddress = user.addresses.find(addr => addr.isDefault);
    }
    
    // If no saved address, create one from the provided address
    if (!deliveryAddress && (addressText || req.body.address)) {
      deliveryAddress = {
        fullName: user.name || "Customer",
        phone: user.phone || "",
        street: addressText || req.body.address,
        city: city || "Unknown",
        pincode: pincode || "000000",
        landmark: landmark || "",
        state: "Unknown"
      };
    }
    
    if (!deliveryAddress) {
      return res.status(400).json({ success: false, message: "Please add a delivery address" });
    }
    
    // Calculate totals
    let subtotal = 0;
    user.cart.items.forEach(item => {
      if (item.menuItem && item.menuItem.price) {
        subtotal += item.menuItem.price * item.quantity;
      }
    });
    
    const deliveryFee = subtotal > 300 ? 0 : 40;
    const platformFee = 10;
    const tax = Math.round(subtotal * 0.05);
    const totalAmount = subtotal + deliveryFee + platformFee + tax;
    
    // ✅ FIXED: Get vendorId and restaurantId from the first menu item
    const firstMenuItem = user.cart.items[0]?.menuItem;
    
    if (!firstMenuItem) {
      console.error("❌ No menu items found in cart");
      return res.status(400).json({ success: false, message: "No items in cart" });
    }
    
    // Get restaurant ID from menu item
    const restaurantId = firstMenuItem.restaurant;
    
    // Get vendor ID - try multiple possible field names
    let vendorId = null;
    
    // Option 1: From restaurant's owner (if restaurant is populated)
    if (firstMenuItem.restaurant && typeof firstMenuItem.restaurant === 'object') {
      vendorId = firstMenuItem.restaurant.owner;
    }
    
    // Option 2: From menu item's vendor field
    if (!vendorId && firstMenuItem.vendor) {
      vendorId = firstMenuItem.vendor;
    }
    
    // Option 3: Fetch restaurant to get owner
    if (!vendorId && restaurantId) {
      const restaurant = await Restaurant.findById(restaurantId).select('owner');
      if (restaurant) {
        vendorId = restaurant.owner;
      }
    }
    
    console.log("Menu item:", firstMenuItem);
    console.log("Restaurant ID:", restaurantId);
    console.log("Vendor ID:", vendorId);
    
    if (!vendorId) {
      console.error("❌ No vendor found for order");
      return res.status(400).json({ success: false, message: "Unable to determine vendor for this order" });
    }
    
    if (!restaurantId) {
      console.error("❌ No restaurant found for order");
      return res.status(400).json({ success: false, message: "Unable to determine restaurant for this order" });
    }
    
    // Generate OTP (6 digits)
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    console.log(`📱 Generated OTP for order: ${otp}`);
    
    // Prepare items array with names
    const items = user.cart.items.map(item => ({
      menuItem: item.menuItem._id,
      name: item.menuItem.name,
      quantity: item.quantity,
      customization: item.customization || {},
      price: item.menuItem.price
    }));
    
    // Create order
    const order = await Order.create({
      user: user._id,
      vendor: vendorId,
      vendorId: vendorId,
      restaurant: restaurantId,
      items: items,
      address: {
        fullName: deliveryAddress.fullName || user.name || "Customer",
        phone: deliveryAddress.phone || user.phone || "Not provided",
        street: deliveryAddress.street || deliveryAddress.address || deliveryAddress.fullAddress || addressText,
        city: deliveryAddress.city || city || "Unknown",
        pincode: deliveryAddress.pincode || pincode || "000000",
        landmark: deliveryAddress.landmark || landmark || "",
        state: deliveryAddress.state || "Unknown"
      },
      pricing: {
        itemsTotal: subtotal,
        deliveryFee: deliveryFee,
        platformFee: platformFee,
        tax: tax,
        discount: 0,
        totalAmount: totalAmount
      },
      paymentMethod: paymentMethod,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending',
      status: "pending",
      deliveryStatus: "pending",
      orderId: `ORD${Date.now()}${Math.floor(Math.random() * 1000)}`,
      customerLocation: customerLocation || null,
      otp: otp
    });
    
    console.log(`✅ Order created: ${order.orderId}`);
    console.log(`Order ID: ${order._id}`);
    
    // Clear cart
    user.cart.items = [];
    user.cart.coupon = null;
    await user.save();
    
    // Send order confirmation email with OTP
    try {
      const customer = await User.findById(req.user.id);
      console.log(`📧 Sending order confirmation email to: ${customer.email}`);
      
      // Format items for email
      const itemsHtml = items.map(item => `
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${item.name} × ${item.quantity}</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">₹${item.price * item.quantity}</td>
        </tr>
      `).join('');
      
      const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Order Confirmation - QuickBite</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
            * { margin: 0; padding: 0; box-sizing: border-box; }
          </style>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: 'Poppins', Arial, sans-serif;">
          <div style="max-width: 550px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.1);">
            
            <!-- Header with gradient -->
            <div style="background: linear-gradient(135deg, #ff512f 0%, #f09819 100%); padding: 30px 20px; text-align: center;">
              <div style="font-size: 48px; margin-bottom: 10px;">🍕</div>
              <h1 style="color: #ffffff; font-size: 28px; margin: 0; font-weight: 700; letter-spacing: -0.5px;">QuickBite</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0; font-size: 14px;">Fast & Fresh Delivery</p>
            </div>
            
            <!-- Content -->
            <div style="padding: 30px 25px;">
              <!-- Success Badge -->
              <div style="text-align: center; margin-bottom: 25px;">
                <div style="display: inline-block; background-color: #4caf50; color: white; padding: 8px 20px; border-radius: 50px; font-size: 14px; font-weight: 600;">
                  ✅ Order Confirmed!
                </div>
              </div>
              
              <!-- Greeting -->
              <h2 style="color: #333; font-size: 22px; margin-bottom: 8px; font-weight: 600;">Hey ${customer.name || 'Foodie'}! 👋</h2>
              <p style="color: #666; margin-bottom: 25px; line-height: 1.6;">Great news! Your order has been confirmed and is being prepared with love. Get ready for a delicious experience!</p>
              
              <!-- Order Details Card -->
              <div style="background: linear-gradient(135deg, #fff8f0 0%, #fff5eb 100%); border-radius: 16px; padding: 20px; margin-bottom: 20px; border: 1px solid #ffe0b5;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; padding-bottom: 10px; border-bottom: 2px dashed #ffd9a5;">
                  <span style="font-size: 16px; font-weight: 600; color: #ff512f;">📋 ORDER DETAILS</span>
                  <span style="font-size: 12px; color: #888;">#${order.orderId}</span>
                </div>
                
                <table style="width: 100%; margin-bottom: 15px;">
                  <tbody>
                    ${itemsHtml}
                  </tbody>
                </table>
                
                <div style="border-top: 2px dashed #ffd9a5; margin-top: 10px; padding-top: 15px;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <span style="color: #666;">Subtotal</span>
                    <span style="color: #333;">₹${subtotal}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <span style="color: #666;">Delivery Fee</span>
                    <span style="color: #333; ${deliveryFee === 0 ? 'color: #4caf50; font-weight: 600;' : ''}">${deliveryFee === 0 ? 'FREE' : '₹' + deliveryFee}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <span style="color: #666;">Platform Fee</span>
                    <span style="color: #333;">₹${platformFee}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                    <span style="color: #666;">Tax (5%)</span>
                    <span style="color: #333;">₹${tax}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; padding-top: 12px; border-top: 2px solid #ffd9a5;">
                    <span style="font-size: 18px; font-weight: 700; color: #ff512f;">Total</span>
                    <span style="font-size: 22px; font-weight: 700; color: #ff512f;">₹${totalAmount}</span>
                  </div>
                </div>
              </div>
              
              <!-- OTP Card - Highlighted -->
              <div style="background: linear-gradient(135deg, #fff9e6 0%, #fff3d6 100%); border-radius: 16px; padding: 20px; margin-bottom: 20px; text-align: center; border: 2px solid #ff9800;">
                <div style="font-size: 40px; margin-bottom: 5px;">🔐</div>
                <p style="color: #e65100; font-size: 14px; font-weight: 600; margin-bottom: 12px; letter-spacing: 1px;">DELIVERY VERIFICATION OTP</p>
                <div style="font-size: 44px; font-weight: 800; color: #ff512f; letter-spacing: 8px; background: white; padding: 15px 20px; border-radius: 12px; display: inline-block; margin-bottom: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.05);">
                  ${otp}
                </div>
                <p style="color: #e65100; font-size: 13px; margin-top: 12px;">
                  ⚠️ Please share this OTP with the delivery partner when your order arrives
                </p>
                <p style="color: #999; font-size: 11px; margin-top: 10px;">
                  For security reasons, do not share this OTP with anyone else
                </p>
              </div>
              
              <!-- Delivery Address Card -->
              <div style="background: #f8f9fa; border-radius: 16px; padding: 18px; margin-bottom: 20px;">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                  <span style="font-size: 20px;">📍</span>
                  <span style="font-weight: 600; color: #333;">Delivery Address</span>
                </div>
                <p style="color: #555; line-height: 1.5; margin-left: 30px;">
                  ${order.address.fullName}<br>
                  ${order.address.street}<br>
                  ${order.address.landmark ? order.address.landmark + '<br>' : ''}
                  ${order.address.city}, ${order.address.state} - ${order.address.pincode}<br>
                  📞 ${order.address.phone}
                </p>
              </div>
              
              <!-- Payment Info -->
              <div style="background: #f0f7ff; border-radius: 16px; padding: 15px; margin-bottom: 20px; text-align: center;">
                <p style="color: #0066cc; margin: 0;">
                  💳 Payment: <strong>${paymentMethod === 'cod' ? 'Cash on Delivery' : paymentMethod.toUpperCase()}</strong>
                </p>
              </div>
              
              <!-- Track Order Button -->
              <a href="${process.env.FRONTEND_URL || 'https://food-delivery-tawny-zeta.vercel.app'}/customer/order-tracking/${order._id}" 
                 style="display: block; background: linear-gradient(135deg, #ff512f 0%, #f09819 100%); color: white; text-align: center; padding: 16px; border-radius: 50px; text-decoration: none; font-weight: 600; font-size: 16px; margin-bottom: 20px;">
                🚚 Track Your Order
              </a>
              
              <!-- Delivery Timeline -->
              <div style="text-align: center; margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; max-width: 300px; margin: 0 auto;">
                  <div style="text-align: center;">
                    <div style="width: 40px; height: 40px; background: #4caf50; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 5px;">
                      <span style="color: white; font-size: 18px;">✓</span>
                    </div>
                    <span style="font-size: 10px; color: #666;">Confirmed</span>
                  </div>
                  <div style="flex: 1; height: 2px; background: #ddd; margin: 0 10px;"></div>
                  <div style="text-align: center;">
                    <div style="width: 40px; height: 40px; background: #ff9800; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 5px;">
                      <span style="color: white; font-size: 18px;">🍳</span>
                    </div>
                    <span style="font-size: 10px; color: #666;">Preparing</span>
                  </div>
                  <div style="flex: 1; height: 2px; background: #ddd; margin: 0 10px;"></div>
                  <div style="text-align: center;">
                    <div style="width: 40px; height: 40px; background: #ddd; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 5px;">
                      <span style="color: white; font-size: 18px;">🚚</span>
                    </div>
                    <span style="font-size: 10px; color: #666;">Delivered</span>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- Footer -->
            <div style="background: #f5f5f5; padding: 20px; text-align: center; border-top: 1px solid #eee;">
              <p style="color: #888; font-size: 12px; margin-bottom: 8px;">
                Need help? Contact our support team
              </p>
              <a href="mailto:support@quickbite.com" style="color: #ff512f; text-decoration: none; font-size: 13px; font-weight: 500;">
                support@quickbite.com
              </a>
              <p style="color: #aaa; font-size: 11px; margin-top: 15px;">
                © 2026 QuickBite | Fast & Fresh Delivery
              </p>
            </div>
          </div>
        </body>
        </html>
      `;
      
      const sendEmail = require('../utils/sendEmail');
      await sendEmail(
        customer.email,
        `🎉 Order Confirmed! #${order.orderId} - QuickBite`,
        emailHtml
      );
      
      console.log(`✅ Order confirmation email sent to ${customer.email}`);
      
    } catch (emailError) {
      console.error("❌ Failed to send order email:", emailError.message);
      // Don't fail the order if email fails
    }
    
    // ✅ Return the response in the format frontend expects
    return res.status(201).json({ 
      success: true, 
      message: "Order placed successfully. Check your email for confirmation!",
      data: {
        _id: order._id,
        orderId: order.orderId,
        totalAmount: totalAmount,
        status: order.status
      }
    });
    
  } catch (error) {
    console.error("PLACE ORDER ERROR:", error);
    return res.status(500).json({ 
      success: false, 
      message: error.message || "Failed to place order"
    });
  }
};
const getOrders = async (req, res) => {
  try {
    console.log("=== GET ORDERS ===");
    console.log("User ID:", req.user.id);
    
    const orders = await Order.find({ user: req.user.id })
      .populate("items.menuItem", "name price image")
      .populate("vendor", "name logo address")
      .sort({ createdAt: -1 });
    
    console.log(`Found ${orders.length} orders for user`);
    
    // ✅ Return in the format your frontend expects
    res.json({ 
      success: true, 
      data: orders  // Frontend expects response.data.data to be the orders array
    });
  } catch (error) {
    console.error("Error in getOrders:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("items.menuItem", "name price image isveg")
      .populate("user", "name email phone")
      .populate("vendor", "name logo address phone cuisine");
      // REMOVE THIS LINE: .populate("delivery", "name phone avatar");
    
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    
    // Check if user owns this order
    if (order.user._id.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    res.json({ success: true, data: order });
  } catch (error) {
    console.error("Error in getOrderById:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// ============ ORDER TRACKING CONTROLLER ============
const trackOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      // REMOVE THIS LINE: .populate("delivery", "name phone avatar")
      .populate("vendor", "name address phone");
    
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    
    // Check if user owns this order
    if (order.user.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    // Calculate estimated arrival based on status
    let estimatedArrival = order.estimatedArrival;
    if (!estimatedArrival) {
      if (order.deliveryStatus === "confirmed") estimatedArrival = "30-40 minutes";
      else if (order.deliveryStatus === "preparing") estimatedArrival = "25-35 minutes";
      else if (order.deliveryStatus === "on-the-way") estimatedArrival = "15-25 minutes";
      else if (order.deliveryStatus === "out_for_delivery") estimatedArrival = "5-15 minutes";
      else if (order.deliveryStatus === "delivered") estimatedArrival = "Delivered";
      else estimatedArrival = "45-60 minutes";
    }
    
    res.json({
      success: true,
      data: {
        status: order.status,
        deliveryStatus: order.deliveryStatus,
        estimatedArrival: estimatedArrival,
        deliveryPartner: order.deliveryPartner, // Use deliveryPartner instead of delivery
        deliveryLocation: order.deliveryLocation,
        customerLocation: order.customerLocation,
        distanceToCustomer: order.distanceToCustomer,
        orderId: order.orderId,
        vendor: order.vendor,
        items: order.items,
        totalAmount: order.pricing?.totalAmount || order.totalAmount
      }
    });
  } catch (error) {
    console.error("Track order error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    
    if (order.status !== "pending" && order.status !== "confirmed") {
      return res.status(400).json({ success: false, message: "Cannot cancel this order at this stage" });
    }
    
    order.status = "cancelled";
    order.deliveryStatus = "cancelled";
    await order.save();
    
    await Notification.create({
      user: order.user,
      title: "Order Cancelled",
      message: `Your order #${order.orderId} has been cancelled.`,
      type: "order",
      isRead: false
    });
    
    res.json({ success: true, message: "Order cancelled successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const reorder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("items.menuItem");
    const user = await User.findById(req.user.id);
    
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    
    // Clear existing cart
    user.cart.items = [];
    
    // Add items from previous order
    order.items.forEach(item => {
      user.cart.items.push({
        menuItem: item.menuItem._id,
        quantity: item.quantity,
        customization: item.customization || {}
      });
    });
    
    await user.save();
    
    res.json({ success: true, message: "Items added to cart" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// Get available payment methods
const getPaymentMethods = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    // Return as array instead of object
    const paymentMethods = [];
    
    // Add UPI method
    paymentMethods.push({
      id: "upi",
      type: "upi",
      name: "UPI",
      icon: "📱",
      description: "Pay using PhonePe, Google Pay, Paytm",
      enabled: true,
      upiId: null,
      isDefault: false
    });
    
    // Add Card method
    paymentMethods.push({
      id: "card",
      type: "card",
      name: "Credit/Debit Card",
      icon: "💳",
      description: "Visa, Mastercard, RuPay",
      enabled: true,
      cardNumber: null,
      last4: null,
      cardholderName: null,
      expiry: null,
      brand: null,
      isDefault: false
    });
    
    // Add Netbanking method
    paymentMethods.push({
      id: "netbanking",
      type: "netbanking",
      name: "Net Banking",
      icon: "🏦",
      description: "All major banks",
      enabled: true,
      isDefault: false
    });
    
    // Add Wallet method
    paymentMethods.push({
      id: "wallet",
      type: "wallet",
      name: "QuickBite Wallet",
      icon: "👛",
      description: `Balance: ₹${user.walletBalance || 0}`,
      enabled: true,
      balance: user.walletBalance || 0,
      isDefault: false
    });
    
    // Add COD method
    paymentMethods.push({
      id: "cod",
      type: "cod",
      name: "Cash on Delivery",
      icon: "💵",
      description: "Pay when you receive your order",
      enabled: true,
      isDefault: false
    });
    
    // If user has saved cards, add them
    if (user.savedCards && user.savedCards.length > 0) {
      user.savedCards.forEach(card => {
        paymentMethods.push({
          id: card._id,
          type: "card",
          name: "Saved Card",
          icon: "💳",
          description: `Card ending in ${card.last4}`,
          enabled: true,
          cardNumber: card.cardNumber,
          last4: card.last4,
          cardholderName: card.cardholderName,
          expiry: card.expiry,
          brand: card.brand,
          isDefault: card.isDefault || false
        });
      });
    }
    
    // If user has saved UPI IDs, add them
    if (user.savedUpiIds && user.savedUpiIds.length > 0) {
      user.savedUpiIds.forEach(upi => {
        paymentMethods.push({
          id: upi._id,
          type: "upi",
          name: "Saved UPI",
          icon: "📱",
          description: upi.upiId,
          enabled: true,
          upiId: upi.upiId,
          isDefault: upi.isDefault || false
        });
      });
    }
    
    res.json({ success: true, data: paymentMethods });
  } catch (error) {
    console.error("Error fetching payment methods:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// Helper functions
const getCardType = (cardNumber) => {
  if (!cardNumber) return "Unknown";
  const firstDigit = cardNumber[0];
  if (firstDigit === '4') return "Visa";
  if (firstDigit === '5') return "Mastercard";
  if (firstDigit === '3') return "Amex";
  if (firstDigit === '6') return "RuPay";
  return "Other";
};

const createRazorpayOrder = async (amount, orderId, purpose = "order") => {
  // This would integrate with Razorpay API
  // For now, return a mock order ID
  return `order_${Date.now()}`;
};
const addPaymentMethod = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user.paymentMethods) user.paymentMethods = [];
    
    const newMethod = {
      ...req.body,
      isDefault: user.paymentMethods.length === 0 ? true : req.body.isDefault || false
    };
    
    if (newMethod.isDefault) {
      user.paymentMethods.forEach(m => m.isDefault = false);
    }
    
    user.paymentMethods.push(newMethod);
    await user.save();
    
    res.status(201).json({ success: true, data: user.paymentMethods });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const removePaymentMethod = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.paymentMethods = user.paymentMethods.filter(m => m._id.toString() !== req.params.id);
    await user.save();
    res.json({ success: true, data: user.paymentMethods });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const setDefaultPayment = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.paymentMethods.forEach(m => m.isDefault = false);
    const method = user.paymentMethods.id(req.params.id);
    if (!method) return res.status(404).json({ success: false, message: "Not found" });
    
    method.isDefault = true;
    await user.save();
    
    res.json({ success: true, message: "Default payment set", data: method });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user.id })
      .populate("order")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: transactions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// ============ REVIEW CONTROLLERS ============
const getMyReviews = async (req, res) => {
  try {
    console.log("Fetching reviews for user:", req.user.id);
    
    // Simple query without any population
    const reviews = await Review.find({ user: req.user.id })
      .sort({ createdAt: -1 });
    
    console.log(`Found ${reviews.length} reviews`);
    
    return res.status(200).json({ 
      success: true, 
      data: reviews 
    });
    
  } catch (error) {
    console.error("Error in getMyReviews:", error);
    // Always return success with empty array
    return res.status(200).json({ 
      success: true, 
      data: [],
      message: "No reviews available"
    });
  }
};
// Add review for an order
const addOrderReview = async (req, res) => {
  try {
    const { rating, comment, isAnonymous } = req.body;
    const orderId = req.params.id;
    
    console.log("=== ADD ORDER REVIEW ===");
    console.log("Order ID:", orderId);
    console.log("User ID:", req.user.id);
    
    // Validate
    if (!rating || !comment) {
      return res.status(400).json({
        success: false,
        message: "Rating and comment are required"
      });
    }
    
    // Find the order
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }
    
    // Check if user owns this order
    if (order.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You can only review your own orders"
      });
    }
    
    // Check if order is delivered
    if (order.deliveryStatus !== "delivered") {
      return res.status(400).json({
        success: false,
        message: "You can only review delivered orders"
      });
    }
    
    // Check for existing review
    const existingReview = await Review.findOne({
      user: req.user.id,
      order: orderId
    });
    
    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: "You have already reviewed this order"
      });
    }
    
    // Create review
    const review = await Review.create({
      user: req.user.id,
      order: orderId,
      restaurant: order.vendor,
      rating: parseInt(rating),
      comment: comment.trim(),
      isAnonymous: isAnonymous || false
    });
    
    console.log("Review created:", review._id);
    
    return res.status(201).json({
      success: true,
      message: "Review added successfully",
      data: review
    });
    
  } catch (error) {
    console.error("Error in addOrderReview:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to add review"
    });
  }
};
// Add general review (for restaurants or menu items)
const addReview = async (req, res) => {
  try {
    const { rating, comment, restaurantId, menuItemId, isAnonymous } = req.body;
    
    // Validate required fields
    if (!rating || !comment) {
      return res.status(400).json({ 
        success: false, 
        message: "Rating and comment are required" 
      });
    }
    
    if (!restaurantId && !menuItemId) {
      return res.status(400).json({ 
        success: false, 
        message: "Restaurant or menu item ID is required" 
      });
    }
    
    // Check if already reviewed this restaurant
    if (restaurantId) {
      const existingReview = await Review.findOne({ 
        user: req.user.id, 
        restaurant: restaurantId 
      });
      if (existingReview) {
        return res.status(400).json({ 
          success: false, 
          message: "You have already reviewed this restaurant" 
        });
      }
    }
    
    // Check if already reviewed this menu item
    if (menuItemId) {
      const existingReview = await Review.findOne({ 
        user: req.user.id, 
        menuItem: menuItemId 
      });
      if (existingReview) {
        return res.status(400).json({ 
          success: false, 
          message: "You have already reviewed this item" 
        });
      }
    }
    
    // Create review
    const review = await Review.create({
      user: req.user.id,
      restaurant: restaurantId || null,
      menuItem: menuItemId || null,
      rating,
      comment,
      isAnonymous: isAnonymous || false
    });
    
    // Populate references
    const populatedReview = await Review.findById(review._id)
      .populate("menuItem", "name image price")
      .populate("restaurant", "name logo");
    
    res.status(201).json({ 
      success: true, 
      message: "Review added successfully",
      data: populatedReview 
    });
    
  } catch (error) {
    console.error("Error adding review:", error);
    
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false, 
        message: "You have already submitted a review for this item" 
      });
    }
    
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update review
const updateReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const reviewId = req.params.id;
    
    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ 
        success: false, 
        message: "Review not found" 
      });
    }
    
    // Check if user owns this review
    if (review.user.toString() !== req.user.id) {
      return res.status(403).json({ 
        success: false, 
        message: "Unauthorized to edit this review" 
      });
    }
    
    review.rating = rating || review.rating;
    review.comment = comment || review.comment;
    await review.save();
    
    res.json({ 
      success: true, 
      message: "Review updated successfully",
      data: review 
    });
    
  } catch (error) {
    console.error("Error updating review:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete review
const deleteReview = async (req, res) => {
  try {
    const reviewId = req.params.id;
    
    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ 
        success: false, 
        message: "Review not found" 
      });
    }
    
    // Check if user owns this review
    if (review.user.toString() !== req.user.id) {
      return res.status(403).json({ 
        success: false, 
        message: "Unauthorized to delete this review" 
      });
    }
    
    await review.deleteOne();
    
    res.json({ 
      success: true, 
      message: "Review deleted successfully" 
    });
    
  } catch (error) {
    console.error("Error deleting review:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// ============ NOTIFICATION CONTROLLERS ============
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: notifications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) return res.status(404).json({ success: false, message: "Not found" });
    notification.isRead = true;
    await notification.save();
    res.json({ success: true, message: "Marked as read" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user.id }, { isRead: true });
    res.json({ success: true, message: "All notifications marked as read" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateNotificationPreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.notificationPreferences = { ...user.notificationPreferences, ...req.body };
    await user.save();
    res.json({ success: true, data: user.notificationPreferences });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============ FAVOURITES CONTROLLERS ============
const getFavourites = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("favourites");
    res.json({ success: true, data: user.favourites || [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const addFavourite = async (req, res) => {
  try {
    const { itemId, itemType, restaurantId } = req.body;
    const user = await User.findById(req.user.id);
    
    if (!user.favourites) user.favourites = [];
    
    if (user.favourites.some(fav => fav.toString() === itemId)) {
      return res.status(400).json({ success: false, message: "Already in favourites" });
    }
    
    user.favourites.push(itemId);
    await user.save();
    
    res.json({ success: true, message: "Added to favourites", data: user.favourites });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const removeFavourite = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: "Unauthorized" });
    const user = await User.findById(req.user.id);
    if (!user.favourites) user.favourites = [];
    
    user.favourites = user.favourites.filter(item => item.toString() !== req.params.id);
    await user.save();
    
    res.json({ success: true, message: "Removed from favourites", data: user.favourites });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const saveLocation = async (req, res) => {
  try {
    const { lat, lng, area, city, state, pincode, fullAddress } = req.body;
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    user.lastLocation = { 
      lat, 
      lng, 
      area, 
      city, 
      state, 
      pincode, 
      fullAddress,
      updatedAt: new Date()
    };
    await user.save();
    
    res.json({ success: true, message: 'Location saved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
const createComplaint = async (req, res) => {
  try {
    console.log("=== CREATE COMPLAINT DEBUG ===");
    console.log("Request body:", req.body);
    console.log("User ID:", req.user.id);
    
    const { orderId, issue, description, photos } = req.body;
    
    // Validate required fields
    if (!orderId) {
      return res.status(400).json({ 
        success: false, 
        message: "Order ID is required" 
      });
    }
    
    if (!issue) {
      return res.status(400).json({ 
        success: false, 
        message: "Issue type is required" 
      });
    }
    
    if (!description || description.trim() === "") {
      return res.status(400).json({ 
        success: false, 
        message: "Description is required" 
      });
    }
    
    // Find the order
    const order = await Order.findById(orderId);
    
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Order not found" 
      });
    }
    
    // Check if order belongs to this customer
    if (order.user.toString() !== req.user.id) {
      return res.status(403).json({ 
        success: false, 
        message: "You can only complain about your own orders" 
      });
    }
    
    // Check if order is delivered
    if (order.status !== "delivered" && order.deliveryStatus !== "delivered") {
      return res.status(400).json({ 
        success: false, 
        message: "Can only complain about delivered orders. Your order status is: " + order.status 
      });
    }
    
    // Check if complaint already exists
    const existingComplaint = await Complaint.findOne({ order: orderId });
    
    if (existingComplaint) {
      return res.status(400).json({ 
        success: false, 
        message: "You have already submitted a complaint for this order" 
      });
    }
    
    // Get vendor ID from order
    const vendorId = order.vendor || order.vendorId || order.restaurant?.owner;
    
    if (!vendorId) {
      return res.status(400).json({ 
        success: false, 
        message: "Vendor not found for this order" 
      });
    }
    
    // ✅ Process photos - store base64 images directly or upload to cloud
    let processedPhotos = [];
    
    if (photos && photos.length > 0) {
      // For base64 images, you can either:
      // Option 1: Store base64 directly (for small images, but can make DB large)
      // Option 2: Upload to Cloudinary (recommended)
      
      for (const photo of photos) {
        if (photo.startsWith('data:image')) {
          // This is a base64 image - you can upload to Cloudinary here
          // Example Cloudinary upload (if configured):
          try {
            const cloudinary = require('cloudinary').v2;
            const uploadResult = await cloudinary.uploader.upload(photo, {
              folder: "complaints",
              transformation: [{ width: 800, height: 600, crop: "limit" }]
            });
            processedPhotos.push(uploadResult.secure_url);
          } catch (uploadError) {
            console.error("Cloudinary upload error:", uploadError);
            // Fallback: store base64 (not recommended for large images)
            processedPhotos.push(photo);
          }
        } else {
          processedPhotos.push(photo);
        }
      }
    }
    
    // Create complaint
    const complaint = await Complaint.create({
      order: orderId,
      customer: req.user.id,
      vendor: vendorId,
      issue: issue,
      description: description.trim(),
      photos: processedPhotos,  // ✅ Store processed photo URLs
      status: "pending",
      messages: [{
        sender: req.user.id,
        senderRole: "customer",
        message: description.trim(),
        isOffer: false,
        read: false
      }]
    });
    
    console.log("✅ Complaint created successfully:", complaint._id);
    console.log(`📸 Photos attached: ${processedPhotos.length}`);
    
    // Send notification to vendor
    try {
      await Notification.create({
        user: vendorId,
        title: "New Complaint Received",
        message: `Customer has raised a complaint for order #${order.orderId}${processedPhotos.length > 0 ? ` with ${processedPhotos.length} photo(s)` : ''}`,
        type: "system",
        isRead: false,
        metadata: { complaintId: complaint._id }
      });
    } catch (notifError) {
      console.error("Notification error (non-critical):", notifError.message);
    }
    
    res.status(201).json({ 
      success: true, 
      message: "Complaint submitted successfully", 
      data: complaint 
    });
    
  } catch (error) {
    console.error("Error in createComplaint:", error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        success: false, 
        message: errors.join(', ') 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: error.message || "Failed to create complaint" 
    });
  }
};
// Get customer's complaints
const getMyComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ customer: req.user.id })
      .populate("order", "orderId totalAmount")
      .populate("vendor", "name logo")
      .sort({ createdAt: -1 });
    
    res.json({ success: true, data: complaints });
  } catch (error) {
    console.error("Error fetching complaints:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single complaint with messages
const getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate("customer", "name email avatar")
      .populate("vendor", "name logo")
      .populate("order", "orderId totalAmount items");
    
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }
    
    // Check authorization
    if (complaint.customer._id.toString() !== req.user.id && 
        complaint.vendor._id.toString() !== req.user.id && 
        req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    res.json({ success: true, data: complaint });
  } catch (error) {
    console.error("Error fetching complaint:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Send message in complaint (Vendor or Customer)
const sendComplaintMessage = async (req, res) => {
  try {
    const { message, offer } = req.body;
    const complaintId = req.params.id;
    
    const complaint = await Complaint.findById(complaintId);
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }
    
    // Determine sender role
    let senderRole;
    if (complaint.customer.toString() === req.user.id) {
      senderRole = "customer";
    } else if (complaint.vendor.toString() === req.user.id) {
      senderRole = "vendor";
    } else if (req.user.role === "admin") {
      senderRole = "admin";
    } else {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    // Add message
    const messageObj = {
      sender: req.user.id,
      senderRole,
      message,
      isOffer: !!offer
    };
    
    if (offer) {
      messageObj.offerDetails = offer;
    }
    
    complaint.messages.push(messageObj);
    
    // If vendor sends an offer, update resolution
    if (senderRole === "vendor" && offer) {
      complaint.resolution = {
        type: offer.type,
        discountCode: offer.discountCode,
        discountAmount: offer.discountAmount,
        refundAmount: offer.refundAmount,
        message: offer.message,
        offeredAt: new Date()
      };
      complaint.status = "in_review";
    }
    
    await complaint.save();
    
    // Send notification to the other party
    const recipientId = senderRole === "customer" ? complaint.vendor : complaint.customer;
    await Notification.create({
      user: recipientId,
      title: "New Message in Complaint",
      message: `New message regarding order #${complaint.orderId}`,
      type: "complaint",
      isRead: false,
      metadata: { complaintId: complaint._id }
    });
    
    // Emit socket event for real-time chat
    const io = req.app.get('io');
    if (io) {
      io.to(`complaint_${complaintId}`).emit('newMessage', {
        complaintId,
        message: messageObj,
        senderRole
      });
    }
    
    res.json({ success: true, data: complaint });
    
  } catch (error) {
    console.error("Error sending message:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Customer accepts or rejects resolution offer
const respondToOffer = async (req, res) => {
  try {
    const { action } = req.body; // 'accept' or 'reject'
    const complaintId = req.params.id;
    
    const complaint = await Complaint.findById(complaintId);
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }
    
    if (complaint.customer.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    if (action === 'accept') {
      complaint.resolution.acceptedAt = new Date();
      complaint.status = "resolved";
      complaint.resolvedAt = new Date();
      
      // Create coupon if discount was offered
      if (complaint.resolution.type === 'discount' && complaint.resolution.discountCode) {
        // Coupon already created when offer was made
      }
      
      // Process refund if offered
      if (complaint.resolution.type === 'refund' && complaint.resolution.refundAmount) {
        await Transaction.create({
          user: complaint.customer,
          amount: complaint.resolution.refundAmount,
          type: "refund",
          status: "success",
          description: `Refund for complaint #${complaint._id}`,
          reference: complaint._id
        });
      }
      
    } else if (action === 'reject') {
      complaint.resolution.rejectedAt = new Date();
      complaint.status = "escalated";
      complaint.escalatedToAdmin = true;
    }
    
    await complaint.save();
    
    // Notify vendor
    await Notification.create({
      user: complaint.vendor,
      title: action === 'accept' ? "Offer Accepted" : "Offer Rejected",
      message: `Customer has ${action}ed the resolution offer for order`,
      type: "complaint",
      isRead: false
    });
    
    res.json({ success: true, data: complaint });
    
  } catch (error) {
    console.error("Error responding to offer:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// In customerController.js - Complete pauseSubscription function
const pauseSubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const { pauseDays = 1 } = req.body || {};
    
    console.log(`📦 Pausing subscription for user: ${userId}, days: ${pauseDays}`);
    
    // Find active subscription
    const subscription = await Subscription.findOne({
      user: userId,
      status: "active",
      endDate: { $gt: new Date() }
    });
    
    if (!subscription) {
      return res.status(404).json({ 
        success: false, 
        message: "No active subscription found" 
      });
    }
    
    // Check if already paused
    if (subscription.status === "paused") {
      return res.status(400).json({ 
        success: false, 
        message: "Subscription is already paused" 
      });
    }
    
    // Store original end date for calculation
    const originalEndDate = new Date(subscription.endDate);
    
    // Update subscription status
    subscription.status = "paused";
    subscription.pausedAt = new Date();
    
    // Calculate new end date (extend by pause days)
    const newEndDate = new Date(originalEndDate);
    newEndDate.setDate(newEndDate.getDate() + parseInt(pauseDays));
    subscription.endDate = newEndDate;
    
    await subscription.save();
    
    console.log(`✅ Subscription paused. New end date: ${newEndDate}`);
    
    // Pause upcoming meals if SubscriptionMeal model exists
    try {
      const SubscriptionMeal = require("../models/SubscriptionMeal");
      const pauseUntil = new Date();
      pauseUntil.setDate(pauseUntil.getDate() + parseInt(pauseDays));
      
      await SubscriptionMeal.updateMany(
        { 
          subscription: subscription._id, 
          date: { $lt: pauseUntil, $gt: new Date() },
          status: "pending"
        },
        { status: "skipped", skipReason: "User paused subscription" }
      );
      console.log(`📅 Updated upcoming meals`);
    } catch (mealError) {
      // SubscriptionMeal model might not exist, log but don't fail
      console.log("SubscriptionMeal model not found, skipping meal updates");
    }
    
    // Send notification to user
    try {
      await Notification.create({
        user: userId,
        title: "Subscription Paused ⏸️",
        message: `Your subscription has been paused for ${pauseDays} days. Your plan will resume on ${newEndDate.toLocaleDateString()}.`,
        type: "subscription",
        isRead: false,
      });
    } catch (notifError) {
      console.error("Failed to send notification:", notifError.message);
    }
    
    res.json({ 
      success: true, 
      message: `Subscription paused for ${pauseDays} days`,
      data: { 
        resumeDate: newEndDate,
        pausedDays: pauseDays,
        status: subscription.status
      }
    });
    
  } catch (error) {
    console.error("Error pausing subscription:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message || "Failed to pause subscription" 
    });
  }
};
// ============ PAYMENT CONTROLLERS ============

// Get wallet balance
const getWalletBalance = async (req, res) => {
  try {
    const userId = req.user.id;
    const balance = await Transaction.getWalletBalance(userId);
    
    res.json({ 
      success: true, 
      data: { balance }
    });
  } catch (error) {
    console.error("Error fetching wallet balance:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Initialize payment
const initializePayment = async (req, res) => {
  try {
    const { amount, orderId, paymentMethod, paymentDetails } = req.body;
    const userId = req.user.id;
    
    // Generate unique payment ID
    const paymentId = `PAY${Date.now()}${Math.floor(Math.random() * 1000)}`;
    
    let paymentData = {
      success: true,
      paymentId,
      orderId,
      amount,
      paymentMethod,
      status: "pending"
    };
    
    // Determine transaction type based on payment method
    let transactionType = "order_payment";
    let transactionStatus = "pending";
    
    // For COD, mark as success immediately (payment collected on delivery)
    if (paymentMethod === "cod") {
      transactionStatus = "success";
      paymentData.status = "pending_cod";
    }
    
    // Create transaction record using your schema
    const transaction = new Transaction({
      user: userId,
      order: orderId,
      amount,
      currency: "INR",
      type: "order_payment",
      status: transactionStatus,
      paymentMethod: paymentMethod,
      description: `Payment for order ${orderId || "pending"}`,
      reference: paymentId,
      metadata: { paymentDetails, orderId }
    });
    
    await transaction.save();
    
    switch (paymentMethod) {
      case "upi":
        paymentData = {
          ...paymentData,
          vpa: paymentDetails?.vpa || "quickbite@oksbi",
          merchantName: "QuickBite",
          transactionId: transaction._id
        };
        break;
        
      case "card":
        paymentData = {
          ...paymentData,
          razorpayOrderId: `order_${Date.now()}`,
          transactionId: transaction._id
        };
        break;
        
      case "netbanking":
        paymentData = {
          ...paymentData,
          razorpayOrderId: `order_${Date.now()}`,
          transactionId: transaction._id
        };
        break;
        
      case "wallet":
        // Check and deduct from wallet
        const walletBalance = await Transaction.getWalletBalance(userId);
        if (walletBalance < amount) {
          await Transaction.findByIdAndDelete(transaction._id);
          return res.status(400).json({ 
            success: false, 
            message: `Insufficient wallet balance. Available: ₹${walletBalance}` 
          });
        }
        
        // Create debit transaction
        const debitTransaction = new Transaction({
          user: userId,
          order: orderId,
          amount: amount,
          currency: "INR",
          type: "debit",
          status: "success",
          paymentMethod: "wallet",
          description: `Wallet payment for order ${orderId || "pending"}`,
          reference: paymentId,
          metadata: { orderId, paymentId }
        });
        await debitTransaction.save();
        
        // Update original transaction to success
        transaction.status = "success";
        await transaction.save();
        
        paymentData.status = "completed";
        paymentData.walletDeduction = amount;
        break;
        
      case "cod":
        paymentData.status = "pending_cod";
        break;
    }
    
    // For testing: Auto-complete small UPI test payments (amount < ₹10)
    if (paymentMethod === "upi" && amount < 10) {
      transaction.status = "success";
      await transaction.save();
      paymentData.status = "completed";
    }
    
    res.json({ success: true, data: paymentData });
    
  } catch (error) {
    console.error("Payment initialization error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Verify payment (for Razorpay/card/netbanking)
const verifyPayment = async (req, res) => {
  try {
    const { paymentId, razorpayPaymentId, razorpaySignature, orderId } = req.body;
    
    // Find the transaction
    const transaction = await Transaction.findOne({ reference: paymentId });
    
    if (!transaction) {
      return res.status(404).json({ 
        success: false, 
        message: "Transaction not found" 
      });
    }
    
    // Update transaction with Razorpay details
    transaction.status = "success";
    transaction.razorpay_payment_id = razorpayPaymentId;
    transaction.razorpay_signature = razorpaySignature;
    transaction.metadata = {
      ...transaction.metadata,
      verifiedAt: new Date(),
      razorpayPaymentId
    };
    await transaction.save();
    
    // Update order status if this is for an order
    if (transaction.order || orderId) {
      const orderToUpdate = transaction.order || orderId;
      if (orderToUpdate) {
        await Order.findByIdAndUpdate(orderToUpdate, {
          paymentStatus: "paid",
          status: "confirmed"
        });
      }
    }
    
    res.json({ 
      success: true, 
      message: "Payment verified successfully",
      data: { transactionId: transaction._id }
    });
    
  } catch (error) {
    console.error("Payment verification error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Check payment status
const getPaymentStatus = async (req, res) => {
  try {
    const { paymentId } = req.params;
    
    // Find transaction by reference (paymentId)
    const transaction = await Transaction.findOne({ reference: paymentId });
    
    if (!transaction) {
      // Check if there's an order with this payment reference
      const order = await Order.findOne({ paymentReference: paymentId });
      
      if (order) {
        return res.json({ 
          success: true, 
          data: { 
            status: order.paymentStatus === "paid" ? "success" : "pending",
            paymentId,
            amount: order.totalAmount,
            orderStatus: order.status
          } 
        });
      }
      
      return res.json({ 
        success: true, 
        data: { 
          status: "pending",
          paymentId,
          message: "Payment is being processed"
        } 
      });
    }
    
    res.json({ 
      success: true, 
      data: { 
        status: transaction.status,
        paymentId: transaction.reference,
        amount: transaction.amount,
        type: transaction.type,
        createdAt: transaction.createdAt
      } 
    });
    
  } catch (error) {
    console.error("Error checking payment status:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Manual payment verification (for UPI where user confirms payment)
const manualPaymentVerification = async (req, res) => {
  try {
    const { paymentId, transactionId, orderId } = req.body;
    
    // Find the transaction
    let transaction = await Transaction.findOne({ reference: paymentId });
    
    if (!transaction) {
      return res.status(404).json({ 
        success: false, 
        message: "Transaction not found" 
      });
    }
    
    // Update transaction status
    transaction.status = "success";
    transaction.metadata = {
      ...transaction.metadata,
      manuallyVerifiedAt: new Date(),
      userProvidedTransactionId: transactionId,
      verifiedBy: "user"
    };
    await transaction.save();
    
    // If this is for an order, update order status
    const orderIdToUpdate = transaction.order || orderId;
    if (orderIdToUpdate) {
      await Order.findByIdAndUpdate(orderIdToUpdate, {
        paymentStatus: "paid",
        status: "confirmed"
      });
    }
    
    res.json({ 
      success: true, 
      message: "Payment verified successfully",
      data: { transactionId: transaction._id }
    });
    
  } catch (error) {
    console.error("Manual payment verification error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// Add money to wallet
const addToWallet = async (req, res) => {
  try {
    const { amount, paymentMethod, razorpayPaymentId } = req.body;
    const userId = req.user.id;
    
    if (!amount || amount < 10) {
      return res.status(400).json({ 
        success: false, 
        message: "Minimum amount is ₹10" 
      });
    }
    
    // Generate unique payment ID
    const paymentId = `WALLET${Date.now()}${Math.floor(Math.random() * 1000)}`;
    
    // Create transaction record for wallet recharge
    const transaction = new Transaction({
      user: userId,
      amount,
      currency: "INR",
      type: "wallet_recharge", // Changed from "credit" to "wallet_recharge"
      status: "pending",
      paymentMethod: paymentMethod || "online", // "online" is now valid
      description: `Wallet recharge of ₹${amount}`,
      reference: paymentId,
      metadata: { 
        purpose: "wallet_recharge",
        razorpayPaymentId
      }
    });
    
    await transaction.save();
    
    // For demo without payment gateway, auto-complete for small amounts
    if (amount < 100 || (razorpayPaymentId && razorpayPaymentId !== "mock")) {
      transaction.status = "success";
      await transaction.save();
      
      // Update user's wallet balance (you need to add walletBalance to User model)
      const user = await User.findById(userId);
      user.walletBalance = (user.walletBalance || 0) + amount;
      await user.save();
      
      return res.json({ 
        success: true, 
        data: { 
          paymentId,
          amount,
          status: "success",
          transactionId: transaction._id,
          newBalance: user.walletBalance
        },
        message: "Amount added to wallet successfully!"
      });
    }
    
    res.json({ 
      success: true, 
      data: {
        paymentId,
        amount,
        razorpayOrderId: `order_${Date.now()}`,
        transactionId: transaction._id
      },
      message: "Complete payment to add money to wallet"
    });
    
  } catch (error) {
    console.error("Wallet recharge error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// Process wallet payment for order
const processWalletPayment = async (req, res) => {
  try {
    const { amount, orderId } = req.body;
    const userId = req.user.id;
    
    // Check wallet balance
    const walletBalance = await Transaction.getWalletBalance(userId);
    
    if (walletBalance < amount) {
      return res.status(400).json({ 
        success: false, 
        message: `Insufficient wallet balance. Available: ₹${walletBalance}` 
      });
    }
    
    // Create debit transaction
    const paymentId = `WALLETPAY${Date.now()}${Math.floor(Math.random() * 1000)}`;
    
    const transaction = new Transaction({
      user: userId,
      order: orderId,
      amount: amount,
      currency: "INR",
      type: "debit",
      status: "success",
      paymentMethod: "wallet",
      description: `Payment for order ${orderId} using wallet`,
      reference: paymentId
    });
    
    await transaction.save();
    
    // Update order status
    if (orderId) {
      await Order.findByIdAndUpdate(orderId, {
        paymentStatus: "paid",
        status: "confirmed"
      });
    }
    
    res.json({ 
      success: true, 
      message: "Payment successful using wallet",
      data: {
        transactionId: transaction._id,
        amount,
        newBalance: await Transaction.getWalletBalance(userId)
      }
    });
    
  } catch (error) {
    console.error("Wallet payment error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get wallet transactions history
const getWalletTransactions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 20, page = 1 } = req.query;
    
    const transactions = await Transaction.find({ 
      user: userId,
      type: { $in: ["credit", "debit"] }
    })
    .sort({ createdAt: -1 })
    .skip((parseInt(page) - 1) * parseInt(limit))
    .limit(parseInt(limit));
    
    const total = await Transaction.countDocuments({ 
      user: userId,
      type: { $in: ["credit", "debit"] }
    });
    
    res.json({ 
      success: true, 
      data: transactions,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
    
  } catch (error) {
    console.error("Error fetching wallet transactions:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const checkOrders = async (req, res) => {
  try {
    const vendorId = req.user._id;
    console.log("Checking orders for vendor:", vendorId);
    
    // Get all orders (no filter)
    const allOrders = await Order.find({}).limit(10);
    console.log("All orders in DB:", allOrders.length);
    
    // Get orders with vendor field
    const ordersWithVendor = await Order.find({ vendor: vendorId });
    console.log("Orders with vendor field:", ordersWithVendor.length);
    
    // Get orders with vendorId field
    const ordersWithVendorId = await Order.find({ vendorId: vendorId });
    console.log("Orders with vendorId field:", ordersWithVendorId.length);
    
    // Log sample order structure
    if (allOrders.length > 0) {
      console.log("Sample order structure:", Object.keys(allOrders[0]._doc));
      console.log("Sample order vendor:", allOrders[0].vendor);
    }
    
    res.json({
      success: true,
      data: {
        totalOrders: allOrders.length,
        ordersWithCorrectVendor: ordersWithVendor.length,
        ordersWithVendorId: ordersWithVendorId.length,
        sampleOrders: allOrders.map(o => ({
          id: o._id,
          vendor: o.vendor,
          vendorId: o.vendorId,
          status: o.status
        }))
      }
    });
  } catch (error) {
    console.error("Check orders error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// Resend OTP to customer
const resendOtp = async (req, res) => {
  try {
    const orderId = req.params.id;
    const order = await Order.findById(orderId);
    
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    
    // Check if user owns this order
    if (order.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    // Generate new OTP
    const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
    order.otp = newOtp;
    await order.save();
    
    console.log(`🔄 OTP resent for order ${order.orderId}: ${newOtp}`);
    
    // Send email with new OTP
    const customer = await User.findById(req.user.id);
    const otpEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #ff512f, #f09819); padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">QuickBite 🍕</h1>
        </div>
        <div style="background: #fff; padding: 20px; border: 1px solid #ddd;">
          <h2>Your New Delivery OTP</h2>
          <p>Your new OTP for order #${order.orderId} is:</p>
          <div style="background: #f0f0f0; padding: 15px; text-align: center; font-size: 32px; letter-spacing: 5px; font-weight: bold;">
            ${newOtp}
          </div>
          <p style="margin-top: 20px; color: #666;">Please share this OTP with the delivery partner.</p>
        </div>
      </div>
    `;
    
    await sendEmail(customer.email, `Your New OTP for Order #${order.orderId}`, otpEmailHtml);
    
    res.json({ success: true, message: "OTP resent successfully" });
    
  } catch (error) {
    console.error("Error resending OTP:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const getSubscriptionStatus = async (req, res) => {
  try {
    const sub = await Subscription.findOne({
      user: req.user.id,
      status: "active",
      endDate: { $gt: new Date() },
    })
      .populate("kitchen", "name image logo cuisine rating deliveryTime description phone address location") // ✅ Changed from kitchenId to kitchen
      .sort({ createdAt: -1 });

    if (!sub) {
      return res.json({ 
        success: true, 
        data: { 
          active: false,
          hasActiveSubscription: false 
        } 
      });
    }

    // Get kitchen data safely
    const kitchenData = sub.kitchen || null;

    res.json({
      success: true,
      data: {
        active: true,
        hasActiveSubscription: true,
        _id: sub._id,
        planType: sub.planType,
        price: sub.price,
        mealType: sub.mealType,
        lunchSlot: sub.lunchSlot,
        dinnerSlot: sub.dinnerSlot,
        address: sub.address,
        city: sub.city,
        pincode: sub.pincode,
        kitchenId: kitchenData,  // Keep for backward compatibility
        kitchen: kitchenData,     // New field
        status: sub.status,
        startDate: sub.startDate,
        endDate: sub.endDate,
      },
    });
  } catch (error) {
    console.error("getSubscriptionStatus error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const createSubscription = async (req, res) => {
  try {
    const {
      planType, duration, mealType,
      lunchSlot, dinnerSlot,
      kitchenId, address, city, pincode,  // kitchenId from frontend
      couponCode,
      razorpayOrderId, razorpayPaymentId, razorpaySignature,
    } = req.body;
    console.log("kitchenId received:", kitchenId);

    if (!planType || !duration) {
      return res.status(400).json({ success: false, message: "planType and duration are required" });
    }

    const prices = { weekly: 699, monthly: 2499 };
    const basePrice = prices[planType];
    if (!basePrice) {
      return res.status(400).json({ success: false, message: "Invalid plan type" });
    }

    // Apply coupon discount
    let discount = 0;
    if (couponCode) {
      const coupons = { "SAVE10": 10, "WELCOME20": 20, "FLAT50": 7 };
      discount = coupons[couponCode.toUpperCase()] || 0;
    }
    const finalPrice = Math.round(basePrice - (basePrice * discount / 100));

    // Cancel any existing active subscription
    await Subscription.updateMany(
      { user: req.user.id, status: "active" },
      { status: "cancelled" }
    );

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + parseInt(duration));

    // ✅ Use 'kitchen' field instead of 'kitchenId'
    const sub = await Subscription.create({
      user: req.user.id,
      planType,
      price: finalPrice,
      mealType: mealType || "veg",
      lunchSlot: lunchSlot || "",
      dinnerSlot: dinnerSlot || "",
      address: address || "",
      city: city || "",
      pincode: pincode || "",
      kitchen: kitchenId,  // ✅ Changed from kitchenId to kitchen
      status: "active",
      startDate,
      endDate,
      razorpayOrderId: razorpayOrderId || "",
      razorpayPaymentId: razorpayPaymentId || "",
      razorpaySignature: razorpaySignature || "",
      couponCode: couponCode || "",
      discount,
    });

    // Record transaction
    await Transaction.create({
      user: req.user.id,
      amount: finalPrice,
      type: "order_payment",
      status: "success",
      description: `${planType.charAt(0).toUpperCase() + planType.slice(1)} Meal Plan subscription`,
      reference: sub._id.toString(),
      paymentMethod: "card",
      razorpay_order_id: razorpayOrderId || "",
      razorpay_payment_id: razorpayPaymentId || "",
      razorpay_signature: razorpaySignature || "",
    });

    // Send notification
    try {
      await Notification.create({
        user: req.user.id,
        title: "Subscription Activated 🎉",
        message: `Your ${planType} meal plan is now active until ${endDate.toLocaleDateString("en-IN")}.`,
        type: "payment",
        isRead: false,
      });
    } catch (err) {
      console.error("Notification error:", err);
    }

    res.json({
      success: true,
      message: "Subscription created successfully",
      data: {
        subscriptionId: sub._id,
        planType: sub.planType,
        price: sub.price,
        startDate: sub.startDate,
        endDate: sub.endDate,
        status: sub.status,
        mealType: sub.mealType,
        lunchSlot: sub.lunchSlot,
        dinnerSlot: sub.dinnerSlot,
      },
    });
  } catch (error) {
    console.error("createSubscription error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const cancelSubscription = async (req, res) => {
  try {
    const sub = await Subscription.findOne({ user: req.user.id, status: "active" });
    if (!sub) {
      return res.status(404).json({ success: false, message: "No active subscription found" });
    }
    sub.status = "cancelled";
    await sub.save();

    // Clear localStorage flag on frontend (will be handled by event)
    
    try {
      await Notification.create({
        user: req.user.id,
        title: "Subscription Cancelled",
        message: "Your meal plan subscription has been cancelled.",
        type: "general",
        isRead: false,
      });
    } catch (err) {
      console.error("Notification error:", err);
    }

    res.json({ success: true, message: "Subscription cancelled successfully" });
  } catch (error) {
    console.error("cancelSubscription error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const applySubscriptionCoupon = async (req, res) => {
  try {
    const { code, planType } = req.body;
    
    const coupons = {
      "SAVE10": { discount: 10, type: "percentage", minAmount: 500 },
      "WELCOME20": { discount: 20, type: "percentage", minAmount: 1000 },
      "FLAT50": { discount: 50, type: "flat", minAmount: 699 }
    };
    
    const coupon = coupons[code?.toUpperCase()];
    
    if (!coupon) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon code"
      });
    }
    
    const prices = { weekly: 699, monthly: 2499 };
    const originalPrice = prices[planType] || 699;
    
    let discountAmount = 0;
    if (coupon.type === "percentage") {
      discountAmount = (originalPrice * coupon.discount) / 100;
    } else {
      discountAmount = Math.min(coupon.discount, originalPrice);
    }
    
    res.json({
      success: true,
      data: {
        discount: coupon.discount,
        discountAmount,
        finalPrice: originalPrice - discountAmount,
        couponCode: code.toUpperCase()
      }
    });
    
  } catch (error) {
    console.error("Error applying coupon:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// Add this function to your customerController.js

const resumeSubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    
    console.log(`▶️ Resuming subscription for user: ${userId}`);
    
    // Find paused subscription
    const subscription = await Subscription.findOne({
      user: userId,
      status: "paused"
    });
    
    if (!subscription) {
      return res.status(404).json({ 
        success: false, 
        message: "No paused subscription found" 
      });
    }
    
    // Check if subscription is still valid (end date not passed)
    if (subscription.endDate < new Date()) {
      subscription.status = "expired";
      await subscription.save();
      return res.status(400).json({ 
        success: false, 
        message: "Subscription has expired. Please create a new subscription." 
      });
    }
    
    // Update subscription status
    subscription.status = "active";
    subscription.resumedAt = new Date();
    await subscription.save();
    
    console.log(`✅ Subscription resumed. End date: ${subscription.endDate}`);
    
    // Resume upcoming meals if SubscriptionMeal model exists
    try {
      const SubscriptionMeal = require("../models/SubscriptionMeal");
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const result = await SubscriptionMeal.updateMany(
        { 
          subscription: subscription._id, 
          date: { $gte: today },
          status: "skipped",
          skipReason: "User paused subscription"
        },
        { status: "pending", skipReason: null }
      );
      console.log(`📅 Updated ${result.modifiedCount} upcoming meals`);
    } catch (mealError) {
      // SubscriptionMeal model might not exist, log but don't fail
      console.log("SubscriptionMeal model not found, skipping meal updates");
    }
    
    // Send notification to user
    try {
      await Notification.create({
        user: userId,
        title: "Subscription Resumed ▶️",
        message: `Your subscription has been resumed. Your meals will be delivered as per your schedule.`,
        type: "subscription",
        isRead: false,
      });
    } catch (notifError) {
      console.error("Failed to send notification:", notifError.message);
    }
    
    // Also send email notification (optional)
    try {
      const user = await User.findById(userId);
      if (user && user.email) {
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #22c55e, #16a34a); padding: 20px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0;">QuickBite 🍕</h1>
            </div>
            <div style="background: #fff; padding: 20px; border: 1px solid #ddd; border-radius: 0 0 10px 10px;">
              <h2 style="color: #22c55e;">Subscription Resumed!</h2>
              <p>Hello ${user.name || "Customer"},</p>
              <p>Your subscription has been successfully resumed. Your meals will now be delivered as per your schedule.</p>
              <div style="background: #f0fdf4; padding: 15px; border-radius: 10px; margin: 20px 0;">
                <p style="margin: 0;"><strong>Plan:</strong> ${subscription.planType === "weekly" ? "Weekly" : "Monthly"}</p>
                <p style="margin: 10px 0 0;"><strong>Valid Until:</strong> ${new Date(subscription.endDate).toLocaleDateString()}</p>
              </div>
              <a href="http://localhost:5173/customer/subscription-dashboard" style="display: inline-block; background: #22c55e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; margin-top: 10px;">
                View Dashboard
              </a>
            </div>
          </div>
        `;
        
        const sendEmail = require("../utils/sendEmail");
        await sendEmail(user.email, "Your Subscription Has Been Resumed", emailHtml);
        console.log(`📧 Resume email sent to ${user.email}`);
      }
    } catch (emailError) {
      console.error("Failed to send email:", emailError.message);
    }
    
    res.json({ 
      success: true, 
      message: "Subscription resumed successfully",
      data: { 
        status: subscription.status,
        endDate: subscription.endDate,
        planType: subscription.planType,
        mealType: subscription.mealType
      }
    });
    
  } catch (error) {
    console.error("Error resuming subscription:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message || "Failed to resume subscription" 
    });
  }
};
// Add this function to your customerController.js file

const getSubscriptionPlans = async (req, res) => {
  try {
    // Define subscription plans
    const plans = {
      weekly: {
        id: "weekly",
        name: "Weekly Plan",
        label: "Weekly",
        price: 699,
        originalPrice: 899,
        discount: "22% OFF",
        duration: 7,
        durationLabel: "week",
        features: [
          "7 fresh meals delivered daily",
          "Free delivery every day",
          "Choose veg or non-veg",
          "Cancel anytime",
          "Pause anytime"
        ],
        popular: false,
        savings: "Save ₹200",
        color: "from-blue-500 to-cyan-400",
        icon: "🌿"
      },
      monthly: {
        id: "monthly",
        name: "Monthly Plan",
        label: "Monthly",
        price: 2499,
        originalPrice: 3596,
        discount: "30% OFF",
        duration: 30,
        durationLabel: "month",
        features: [
          "30 fresh meals delivered daily",
          "Free delivery every day",
          "Choose veg or non-veg",
          "Priority support 24/7",
          "Pause or cancel anytime",
          "Exclusive member discounts",
          "Refer & earn ₹100"
        ],
        popular: true,
        savings: "Save ₹1097",
        color: "from-orange-500 to-amber-400",
        icon: "👑"
      },
      quarterly: {
        id: "quarterly",
        name: "Quarterly Plan",
        label: "Quarterly",
        price: 6999,
        originalPrice: 10788,
        discount: "35% OFF",
        duration: 90,
        durationLabel: "quarter",
        features: [
          "90 fresh meals delivered daily",
          "Free delivery every day",
          "Choose veg or non-veg",
          "Priority support 24/7",
          "Pause or cancel anytime",
          "Exclusive member discounts",
          "Refer & earn ₹200",
          "Free welcome gift"
        ],
        popular: false,
        savings: "Save ₹3789",
        color: "from-purple-500 to-pink-400",
        icon: "⭐"
      }
    };
    
    // You can also fetch plans from database if stored there
    // const dbPlans = await SubscriptionPlan.find({ isActive: true });
    
    res.status(200).json({
      success: true,
      data: plans,
      message: "Subscription plans fetched successfully"
    });
    
  } catch (error) {
    console.error("Error in getSubscriptionPlans:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch subscription plans"
    });
  }
};
module.exports = {
  // Restaurant
  getRestaurants, searchRestaurants, getNearbyRestaurants, getRestaurantById,
  getMenu, getReviews, searchMenu, getMenuItem, getCategories, getTrendingItems,
  // Profile
  getProfile, updateProfile, deleteProfile, updateAvatar,
  // Address
  addAddress, getAddresses, updateAddress, setDefaultAddress, deleteAddress,
  // Cart
  getCart, addToCart, updateCartItem, removeCartItem, clearCart, applyCoupon,
  // Order
  placeOrder, getOrders, getOrderById, trackOrder, cancelOrder, reorder,
  // Payment
  getPaymentMethods, addPaymentMethod, removePaymentMethod, setDefaultPayment, getTransactions,
  // Review
  addReview, getMyReviews, updateReview, deleteReview,
  // Notification
  getNotifications, markAsRead, markAllAsRead, updateNotificationPreferences,
  // Favourites
  getFavourites, addFavourite, removeFavourite,
  saveLocation,
  getSubscriptionPlans,
  getSubscriptionStatus,
  createSubscription,
  cancelSubscription,
  applySubscriptionCoupon,
  addOrderReview,
  createComplaint,
  getMyComplaints,
  getComplaintById,
  sendComplaintMessage,
  respondToOffer,
  initializePayment,
  verifyPayment,
  addToWallet,
  getWalletBalance,
  getCardType,
  getPaymentStatus,
  manualPaymentVerification,
  getWalletTransactions,
  processWalletPayment,
  checkOrders,
  resendOtp,
  pauseSubscription,
  resumeSubscription,
};