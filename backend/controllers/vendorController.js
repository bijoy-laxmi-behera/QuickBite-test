const mongoose = require("mongoose");
const Order = require("../models/Order");
const Review = require("../models/Review");
const MenuItem = require("../models/menuItem");
const Category = require("../models/Category");
const Inventory = require("../models/Inventory");
const Payout = require("../models/payoutModel");
const User = require("../models/userModel");
const Restaurant = require("../models/Restaurant");
const Notification = require("../models/Notification");
const cloudinary = require("../config/cloudinary");
const Complaint = require("../models/Complaint");
const SubscriptionPlan = require('../models/SubscriptionPlan');
const Subscription = require('../models/Subscription');
const Offer = require("../models/Offer");
const MenuPlan = require("../models/MenuPlan");
const Coupon = require("../models/Coupon");
const SupportTicket = require('../models/SupportTicket');
const Razorpay = require('razorpay');

// ==================== DASHBOARD ====================
const getOverview = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);
    const todayEnd   = new Date(); todayEnd.setHours(23,59,59,999);

    const allOrders   = await Order.find({ vendor: vendorId });
    const todayOrders = await Order.find({ vendor: vendorId, createdAt: { $gte: todayStart, $lte: todayEnd } });

    const totalOrdersCount = allOrders.length;
    const todayOrderCount  = todayOrders.length;
    const todayRevenue = todayOrders.reduce((sum, o) => {
      const amt = o.pricing?.totalAmount || o.totalAmount || 0;
      return o.status === "delivered" ? sum + amt : sum;
    }, 0);
    const avgPrepTime = allOrders.reduce((sum, o) => sum + (o.prepTime || 30), 0) / (allOrders.length || 1);

    const rating = await Review.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId) } },
      { $group: { _id: null, avgRating: { $avg: "$rating" } } }
    ]);

    const yesterdayStart = new Date(); yesterdayStart.setDate(yesterdayStart.getDate()-1); yesterdayStart.setHours(0,0,0,0);
    const yesterdayEnd   = new Date(); yesterdayEnd.setDate(yesterdayEnd.getDate()-1);     yesterdayEnd.setHours(23,59,59,999);

    const yesterdayOrders = await Order.find({ vendor: vendorId, status: "delivered", createdAt: { $gte: yesterdayStart, $lte: yesterdayEnd } });
    const yesterdayRevenue = yesterdayOrders.reduce((sum, o) => sum + (o.pricing?.totalAmount || o.totalAmount || 0), 0);

    const revenueTrend = yesterdayRevenue > 0
      ? Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100)
      : todayRevenue > 0 ? 100 : 0;

    const yesterdayAllOrders = await Order.countDocuments({ vendor: vendorId, createdAt: { $gte: yesterdayStart, $lte: yesterdayEnd } });
    const orderTrend = yesterdayAllOrders > 0
      ? Math.round(((todayOrderCount - yesterdayAllOrders) / yesterdayAllOrders) * 100)
      : todayOrderCount > 0 ? 100 : 0;

    const uniqueCustomers = new Set(todayOrders.map(o => o.user?.toString())).size;

    let activeSubscribers = 0;
    const vendor = await User.findById(vendorId);
    if (vendor.businessType === 'cloud_kitchen') {
      activeSubscribers = await Subscription.countDocuments({
        kitchen: vendor.restaurantId, status: 'active', endDate: { $gt: new Date() }
      });
    }

    res.json({ success: true, data: {
      totalOrders: totalOrdersCount, todayRevenue, revenueTrend, orderTrend,
      avgRating: rating[0]?.avgRating || 0, customersToday: uniqueCustomers,
      activeSubscribers, avgPrepTime: Math.round(avgPrepTime)
    }});
  } catch(error) {
    console.error("Error in getOverview:", error);
    res.status(500).json({ success: false, message: error.message, data: { totalOrders:0,todayRevenue:0,revenueTrend:0,orderTrend:0,avgRating:0,customersToday:0,activeSubscribers:0,avgPrepTime:0 }});
  }
};

const getLiveOrders = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const orders = await Order.find({
      vendor: vendorId,
      status: { $in: ["pending","confirmed","preparing","ready","on-the-way","out_for_delivery"] }
    }).populate("user","name phone").sort({ createdAt: -1 });

    const transformedOrders = orders.map(order => ({
      _id: order._id,
      orderId: order.orderId || order._id.toString().slice(-6),
      status: order.status, items: order.items || [],
      totalAmount: order.pricing?.totalAmount || order.totalAmount || 0,
      createdAt: order.createdAt, customer: order.user,
      pricing: order.pricing || { totalAmount: order.totalAmount || 0 }
    }));

    res.json({ success: true, count: transformedOrders.length, orders: transformedOrders, data: transformedOrders });
  } catch (error) {
    console.error("Error in getLiveOrders:", error);
    res.status(500).json({ success: false, message: error.message, orders: [], data: [] });
  }
};

const getTopItems = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const weekStart = new Date(); weekStart.setDate(weekStart.getDate()-7);

    const topItems = await Order.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId), createdAt: { $gte: weekStart } } },
      { $unwind: "$items" },
      { $group: { _id: "$items.menuItem", name: { $first: "$items.name" }, totalSold: { $sum: "$items.quantity" }, price: { $first: "$items.price" } } },
      { $sort: { totalSold: -1 } }, { $limit: 5 }
    ]);

    const formattedItems = topItems.map(item => ({ _id: item._id, name: item.name || "Unknown Item", quantity: item.totalSold, price: item.price || 0, orderCount: item.totalSold }));
    res.json({ success: true, items: formattedItems, data: formattedItems });
  } catch(error) {
    console.error("Error in getTopItems:", error);
    res.status(500).json({ success: false, message: error.message, items: [], data: [] });
  }
};

const getOrderStats = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);
    const stats = await Order.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId), createdAt: { $gte: todayStart } } },
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);
    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getWeeklyRevenue = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const weekStart = new Date(); weekStart.setDate(weekStart.getDate()-7);

    const revenue = await Order.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId), status: "delivered", createdAt: { $gte: weekStart } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, totalRevenue: { $sum: "$totalAmount" } } },
      { $sort: { _id: 1 } }
    ]);

    const days = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
    const revenueMap = new Map();
    revenue.forEach(r => {
      const date = new Date(r._id);
      const dayName = days[date.getDay() === 0 ? 6 : date.getDay()-1];
      revenueMap.set(dayName, r.totalRevenue);
    });

    const formattedRevenue = days.map(day => ({ day, revenue: revenueMap.get(day) || 0 }));
    res.json({ success: true, revenue: formattedRevenue, data: formattedRevenue });
  } catch(error) {
    console.error("Error in getWeeklyRevenue:", error);
    res.status(500).json({ success: false, message: error.message, revenue: [], data: [] });
  }
};

// ==================== ORDER MANAGEMENT ====================
const getVendorOrders = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { status, date, page = 1, limit = 20 } = req.query;
    let query = { vendor: new mongoose.Types.ObjectId(vendorId) };
    if (status) query.status = status;
    if (date) {
      const start = new Date(date); start.setHours(0,0,0,0);
      const end   = new Date(date); end.setHours(23,59,59,999);
      query.createdAt = { $gte: start, $lte: end };
    }
    const skip = (parseInt(page)-1) * parseInt(limit);
    const [orders, total] = await Promise.all([
      Order.find(query).populate("user","name phone").sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Order.countDocuments(query)
    ]);
    res.json({ success: true, count: orders.length, total, page: parseInt(page), pages: Math.ceil(total/parseInt(limit)), orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrderDetail = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("user","name phone email").populate("items.menuItem","name price image");
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const acceptOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    order.status = "confirmed"; order.deliveryStatus = "confirmed"; order.acceptedAt = new Date();
    await order.save();
    await createNotification({ userId: order.user, title: "Order Accepted", message: `Your order #${order.orderId} has been accepted.`, type: "order" });
    res.json({ success: true, message: "Order accepted successfully", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const rejectOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    order.status = "cancelled"; order.rejectReason = reason;
    await order.save();
    await createNotification({ userId: order.user, title: "Order Rejected", message: `Your order #${order.orderId} has been rejected. Reason: ${reason}`, type: "order" });
    res.json({ success: true, message: "Order rejected", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const startPreparing = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    order.status = "preparing"; order.deliveryStatus = "preparing";
    await order.save();
    await createNotification({ userId: order.user, title: "Order Being Prepared", message: `Your order #${order.orderId} is now being prepared.`, type: "order" });
    res.json({ success: true, message: "Order preparation started", data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const markOrderReady = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    order.status = "ready"; order.deliveryStatus = "ready_for_pickup";
    await order.save();
    await createNotification({ userId: order.user, title: "Order Ready", message: `Your order #${order.orderId} is ready.`, type: "order" });
    res.json({ success: true, message: "Order is ready for pickup", data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updatePrepTime = async (req, res) => {
  try {
    const { prepTime } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    order.prepTime = prepTime;
    await order.save();
    res.json({ success: true, message: "Preparation time updated", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrderHistory = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page)-1) * parseInt(limit);
    const [orders, total] = await Promise.all([
      Order.find({ vendor: new mongoose.Types.ObjectId(vendorId), status: { $in: ["delivered","cancelled"] } })
        .populate("user","name").sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Order.countDocuments({ vendor: new mongoose.Types.ObjectId(vendorId), status: { $in: ["delivered","cancelled"] } })
    ]);
    res.json({ success: true, count: orders.length, total, page: parseInt(page), pages: Math.ceil(total/parseInt(limit)), orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const notifyDeliveryForPickup = async (req, res) => {
  try {
    const { id } = req.params;
    const vendorId = req.user._id;
    const order = await Order.findOne({ _id: id, $or: [{ vendor: vendorId },{ vendorId }] });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    order.status = "on-the-way"; order.deliveryStatus = "ready_for_pickup";
    await order.save();
    const io = req.app.get('io');
    if (io) io.to(order.user.toString()).emit('orderStatusUpdate', { orderId: order._id, status: "on-the-way", message: "Your order is on the way!" });
    res.json({ success: true, message: "Delivery partner notified successfully", data: { _id: order._id, status: order.status, deliveryStatus: order.deliveryStatus } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getDeliveryStatus = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, $or: [{ vendor: req.user.id },{ vendorId: req.user.id }] });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.status(200).json({ success: true, data: { status: order.deliveryStatus || order.status, orderStatus: order.status, deliveryPartner: order.deliveryPartner || null, deliveryAddress: order.address, estimatedArrival: order.estimatedArrival || null } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const reportDeliveryIssue = async (req, res) => {
  try {
    const { issueType, description } = req.body;
    const validIssues = ['late_pickup','wrong_driver','driver_unresponsive','other'];
    if (!validIssues.includes(issueType)) return res.status(400).json({ success: false, message: 'Invalid issue type' });
    const order = await Order.findOne({ _id: req.params.id, vendorId: req.user.id });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    await SupportTicket.create({ user: req.user.id, orderId: req.params.id, subject: `Delivery Issue - ${issueType}`, message: description, category: "delivery", priority: "high" });
    res.status(200).json({ success: true, message: 'Delivery issue reported successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getDeliveryTrackingLink = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, vendorId: req.user.id });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.status(200).json({ success: true, data: { trackingLink: `${process.env.FRONTEND_URL}/track-order/${req.params.id}` } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const cancelDeliveryAssignment = async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ success: false, message: 'Cancel reason is required' });
    const order = await Order.findOne({ _id: req.params.id, vendorId: req.user.id });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    order.deliveryStatus = 'cancelled'; order.status = 'ready_for_pickup';
    await order.save();
    res.status(200).json({ success: true, message: 'Delivery assignment cancelled successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ==================== MENU MANAGEMENT ====================
const getMenu = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found", items: [] });

    const restaurantId = vendor.restaurantId || vendor.restaurant;
    let items = [];

    try {
      if (restaurantId) {
        items = await MenuItem.find({ restaurant: restaurantId, vendor: vendorId }).populate('category','name').sort({ createdAt: -1 });
      } else {
        items = await MenuItem.find({ vendor: vendorId }).populate('category','name').sort({ createdAt: -1 });
      }
    } catch (queryError) {
      console.error("MenuItem query error:", queryError.message);
      items = await MenuItem.find({ vendor: vendorId }).populate('category','name').sort({ createdAt: -1 });
    }

    const transformedItems = items.map(item => ({
      _id: item._id, name: item.name, description: item.description, price: item.price,
      category: item.category ? (item.category.name || item.category) : 'Uncategorized',
      categoryId: item.category?._id || null, isveg: item.isveg, isAvailable: item.isAvailable,
      preparationTime: item.preparationTime, image: item.image, vendor: item.vendor,
      restaurant: item.restaurant, mealSlot: item.mealSlot || null, dayOfWeek: item.dayOfWeek || null
    }));

    res.json({ success: true, count: transformedItems.length, items: transformedItems });
  } catch (error) {
    console.error("Error in getMenu:", error);
    res.status(500).json({ success: false, message: error.message, items: [] });
  }
};

const getMenuItem = async (req, res) => {
  try {
    const item = await MenuItem.findOne({ _id: req.params.id, vendor: req.user._id }).populate('category','name');
    if (!item) return res.status(404).json({ message: "Menu item not found" });
    res.json({ success: true, item });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ FIXED: Cloud kitchen validation — price and category are optional
const createMenuItem = async (req, res) => {
  try {
    console.log("=== CREATE MENU ITEM ===");
    const { name, description, price, category, isveg, preparationTime, isAvailable, mealSlot, dayOfWeek } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: "Menu item name is required" });
    }

    // ✅ FIXED: Get vendor FIRST, then validate based on business type
    const vendor = await User.findById(req.user._id);

    if (vendor.businessType !== 'cloud_kitchen') {
      // Restaurant: price AND category are required
      if (!price || Number(price) <= 0) {
        return res.status(400).json({ success: false, message: "Valid price is required" });
      }
      if (!category) {
        return res.status(400).json({ success: false, message: "Category is required for restaurant items" });
      }
    }
    // ✅ Cloud Kitchen: price=0 allowed, category=optional

    // Validate category if provided
    if (category) {
      if (!mongoose.Types.ObjectId.isValid(category)) {
        return res.status(400).json({ success: false, message: "Invalid category ID format" });
      }
      const categoryExists = await Category.findOne({
        _id: category,
        $or: [{ vendor: { $exists: false } }, { vendor: null }, { vendor: req.user._id }]
      });
      if (!categoryExists) {
        const availableCategories = await Category.find({ vendor: { $exists: false } }).select('_id name');
        return res.status(400).json({
          success: false, message: "Invalid category selected. Please select a valid category from the list.",
          availableCategories: availableCategories.map(c => ({ id: c._id, name: c.name }))
        });
      }
    }

    // Get or create restaurant
    let restaurantId = vendor.restaurantId || vendor.restaurant;
    if (!restaurantId) {
      const restaurant = await Restaurant.create({
        name: vendor.restaurantName || `${vendor.name}'s Restaurant`,
        owner: vendor._id, cuisine: vendor.cuisine || "Multi-Cuisine",
        address: vendor.address || "Address not set", city: vendor.city || "Unknown",
        pincode: vendor.pincode || "000000", phone: vendor.phone || "",
        email: vendor.email, isActive: true, isOpen: true,
        // ✅ Set type for cloud kitchen
        type: vendor.businessType === 'cloud_kitchen' ? 'Cloud Kitchen' : 'Restaurant',
        businessType: vendor.businessType || 'restaurant'
      });
      restaurantId = restaurant._id;
      vendor.restaurantId = restaurantId;
      vendor.restaurant = restaurantId;
      await vendor.save();
    }

    const menuData = {
      name: name.trim(),
      description: description || '',
      price: Number(price) || 0,   // ✅ FIXED: default to 0 for cloud kitchens
      vendor: req.user._id,
      restaurant: restaurantId,
      isAvailable: isAvailable === 'true' || isAvailable === true,
      isveg: isveg === 'true' || isveg === true,
      preparationTime: preparationTime ? Number(preparationTime) : 30,
      stock: -1
    };

    if (category && mongoose.Types.ObjectId.isValid(category)) menuData.category = category;
    if (mealSlot) menuData.mealSlot = mealSlot;
    if (dayOfWeek) menuData.dayOfWeek = dayOfWeek;

    if (req.file) {
      if (process.env.VERCEL === '1' && req.file.buffer) {
        const uploadResult = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream({ folder: "menu-items" }, (error, result) => {
            if (error) reject(error); else resolve(result);
          });
          stream.end(req.file.buffer);
        });
        menuData.image = uploadResult.secure_url;
      } else if (req.file.path) {
        menuData.image = req.file.path;
      }
    }

    const menuItem = await MenuItem.create(menuData);

    if (category && mongoose.Types.ObjectId.isValid(category)) {
      await Category.findByIdAndUpdate(category, { $inc: { itemCount: 1 } });
    }

    res.status(201).json({ success: true, data: menuItem, message: "Menu item created successfully" });
  } catch (error) {
    console.error("Error in createMenuItem:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to create menu item" });
  }
};

const updateMenuItem = async (req, res) => {
  try {
    const { name, description, price, category, isveg, preparationTime, isAvailable } = req.body;
    const menuItem = await MenuItem.findById(req.params.id);
    if (!menuItem) return res.status(404).json({ success: false, message: "Menu item not found" });
    if (menuItem.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: "Not authorized" });

    if (category && menuItem.category && category !== menuItem.category.toString()) {
      await Category.findByIdAndUpdate(menuItem.category, { $inc: { itemCount: -1 } });
      await Category.findByIdAndUpdate(category, { $inc: { itemCount: 1 } });
      menuItem.category = category;
    }

    if (name) menuItem.name = name.trim();
    if (description !== undefined) menuItem.description = description;
    if (price !== undefined) menuItem.price = Number(price) || 0;
    if (isveg !== undefined) menuItem.isveg = isveg === 'true' || isveg === true;
    if (preparationTime) menuItem.preparationTime = Number(preparationTime);
    if (isAvailable !== undefined) menuItem.isAvailable = isAvailable === 'true' || isAvailable === true;
    if (req.file) menuItem.image = req.file.path || req.fileUrl;

    await menuItem.save();
    res.status(200).json({ success: true, data: menuItem, message: "Menu item updated successfully" });
  } catch (error) {
    console.error("Error in updateMenuItem:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteMenuItem = async (req, res) => {
  try {
    const menu = await MenuItem.findById(req.params.id);
    if (!menu) return res.status(404).json({ message: "Menu item not found" });
    if (menu.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });
    if (menu.image && menu.image.includes('cloudinary')) {
      const publicId = menu.image.split("/").pop().split(".")[0];
      await cloudinary.uploader.destroy(`uploads/${publicId}`);
    }
    await menu.deleteOne();
    res.status(200).json({ success: true, message: "Menu item deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const toggleAvailability = async (req, res) => {
  try {
    const menu = await MenuItem.findById(req.params.id);
    if (!menu) return res.status(404).json({ message: "Menu item not found" });
    if (menu.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });
    menu.isAvailable = !menu.isAvailable;
    await menu.save();
    res.status(200).json({ success: true, message: "Menu availability updated", data: menu });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateMenuPrice = async (req, res) => {
  try {
    const menu = await MenuItem.findById(req.params.id);
    if (!menu) return res.status(404).json({ message: "Menu item not found" });
    if (menu.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });
    if (!req.body.price) return res.status(400).json({ message: "Price is required" });
    menu.price = req.body.price;
    await menu.save();
    res.status(200).json({ success: true, message: "Menu price updated", data: menu });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const bulkMenuAvailability = async (req, res) => {
  try {
    const { menuIds, isAvailable } = req.body;
    if (!menuIds || menuIds.length === 0) return res.status(400).json({ message: "Menu IDs are required" });
    await MenuItem.updateMany({ _id: { $in: menuIds }, vendor: req.user._id }, { $set: { isAvailable } });
    res.status(200).json({ success: true, message: "Menu availability updated successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== CATEGORY MANAGEMENT ====================
const createCategory = async (req, res) => {
  try {
    const { name, description, image, isActive } = req.body;
    const existingCategory = await Category.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') }, vendor: { $exists: false } });
    if (existingCategory) return res.status(400).json({ success: false, message: "Category already exists" });
    const category = await Category.create({ name, description, image, isActive: isActive !== undefined ? isActive : true });
    res.status(201).json({ success: true, message: "Category created successfully", data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find({ vendor: { $exists: false } }).sort({ order: 1, createdAt: -1 });
    const categoriesWithCount = await Promise.all(categories.map(async (category) => {
      const itemCount = await MenuItem.countDocuments({ category: category._id, isAvailable: true });
      return { ...category.toObject(), itemCount };
    }));
    res.json({ success: true, data: categoriesWithCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getCategories = async (req, res) => {
  try {
    if (!req.user || !req.user._id) return res.status(401).json({ success: false, message: "Unauthorized", count: 0, data: [] });
    const vendor = await User.findById(req.user._id).select('businessType');
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found", count: 0, data: [] });

    if (vendor.businessType === 'cloud_kitchen') {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }

    let categories = await Category.find({ vendor: { $exists: false } }).sort({ order: 1, name: 1 });
    const activeCategories = categories.filter(cat => cat.isActive !== false);
    const finalCategories = activeCategories.length > 0 ? activeCategories : categories;
    res.status(200).json({ success: true, count: finalCategories.length, data: finalCategories });
  } catch (error) {
    console.error("Error in getCategories:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to fetch categories", count: 0, data: [] });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { name, description, isActive, order } = req.body;
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });
    if (category.vendor && category.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: "Not authorized" });
    if (name) { category.name = name.trim(); category.slug = name.toLowerCase().replace(/[^a-z0-9]+/g,'-'); }
    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;
    if (order !== undefined) category.order = order;
    await category.save();
    res.status(200).json({ success: true, data: category, message: "Category updated successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });
    const menuExists = await MenuItem.findOne({ category: req.params.id, vendor: req.user._id });
    if (menuExists) return res.status(400).json({ success: false, message: "Cannot delete category with menu items." });
    await Category.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: `Category "${category.name}" deleted successfully` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const toggleCategoryVisibility = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });
    category.isActive = !category.isActive;
    await category.save();
    res.status(200).json({ success: true, message: `Category ${category.isActive ? 'shown' : 'hidden'} successfully`, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const reorderCategories = async (req, res) => {
  try {
    const { categories } = req.body;
    if (!categories || !Array.isArray(categories)) return res.status(400).json({ success: false, message: "Categories array is required" });
    for (let i = 0; i < categories.length; i++) {
      await Category.findOneAndUpdate({ _id: categories[i].id || categories[i], vendor: req.user._id }, { order: i });
    }
    res.status(200).json({ success: true, message: "Categories reordered successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== INVENTORY MANAGEMENT ====================
const addIngredient = async (req, res) => {
  try {
    const { name, quantity, unit, threshold } = req.body;
    if (!name) return res.status(400).json({ message: "Ingredient name is required" });
    const existing = await Inventory.findOne({ name: { $regex: `^${name}$`, $options: "i" }, vendor: req.user._id });
    if (existing) return res.status(400).json({ message: "Ingredient already exists" });
    const ingredient = await Inventory.create({ name, quantity, unit, threshold, vendor: req.user._id });
    res.status(201).json({ success: true, data: ingredient });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getIngredients = async (req, res) => {
  try {
    const ingredients = await Inventory.find({ vendor: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: ingredients.length, data: ingredients });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateIngredient = async (req, res) => {
  try {
    const { name, quantity, unit, threshold } = req.body;
    const ingredient = await Inventory.findById(req.params.id);
    if (!ingredient) return res.status(404).json({ message: "Ingredient not found" });
    if (ingredient.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });
    if (name) ingredient.name = name;
    if (quantity !== undefined) ingredient.quantity = quantity;
    if (unit) ingredient.unit = unit;
    if (threshold !== undefined) ingredient.threshold = threshold;
    await ingredient.save();
    res.status(200).json({ success: true, data: ingredient });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteIngredient = async (req, res) => {
  try {
    const ingredient = await Inventory.findById(req.params.id);
    if (!ingredient) return res.status(404).json({ message: "Ingredient not found" });
    if (ingredient.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });
    await ingredient.deleteOne();
    res.status(200).json({ success: true, message: "Ingredient deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getLowStockIngredients = async (req, res) => {
  try {
    const ingredients = await Inventory.find({ vendor: req.user._id, $expr: { $lte: ["$quantity","$threshold"] } }).sort({ quantity: 1 });
    res.status(200).json({ success: true, count: ingredients.length, data: ingredients });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const restockIngredient = async (req, res) => {
  try {
    const { quantity } = req.body;
    if (!quantity || quantity <= 0) return res.status(400).json({ message: "Valid quantity is required" });
    const ingredient = await Inventory.findById(req.params.id);
    if (!ingredient) return res.status(404).json({ message: "Ingredient not found" });
    if (ingredient.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });
    ingredient.quantity += quantity;
    await ingredient.save();
    res.status(200).json({ success: true, message: "Ingredient restocked successfully", data: ingredient });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== ANALYTICS & EARNINGS ====================
const getEarningsSummary = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const deliveredOrders = await Order.find({ vendor: vendorId, status: "delivered" });
    const totalEarnings = deliveredOrders.reduce((sum, o) => sum + (o.pricing?.totalAmount || o.totalAmount || 0), 0);
    const today = new Date(); today.setHours(0,0,0,0);
    const weekStart = new Date(); weekStart.setDate(weekStart.getDate()-weekStart.getDay()); weekStart.setHours(0,0,0,0);
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0,0,0,0);

    const todayEarnings = deliveredOrders.filter(o => new Date(o.createdAt) >= today).reduce((sum,o) => sum+(o.pricing?.totalAmount||o.totalAmount||0),0);
    const weekEarnings  = deliveredOrders.filter(o => new Date(o.createdAt) >= weekStart).reduce((sum,o) => sum+(o.pricing?.totalAmount||o.totalAmount||0),0);
    const monthEarnings = deliveredOrders.filter(o => new Date(o.createdAt) >= monthStart).reduce((sum,o) => sum+(o.pricing?.totalAmount||o.totalAmount||0),0);

    const payouts = await Payout.find({ vendor: vendorId });
    const pendingPayout   = payouts.filter(p => p.status==="pending").reduce((sum,p) => sum+p.amount, 0);
    const completedPayout = payouts.filter(p => p.status==="paid").reduce((sum,p) => sum+p.amount, 0);

    res.json({ success: true, data: { todayEarnings, weekEarnings, monthEarnings, totalEarnings, pendingPayout, completedPayout } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message, data: { todayEarnings:0,weekEarnings:0,monthEarnings:0,totalEarnings:0,pendingPayout:0,completedPayout:0 } });
  }
};

const getRevenueTrend = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { period = "week" } = req.query;
    let startDate, groupFormat;
    switch(period) {
      case "month": startDate = new Date(); startDate.setDate(startDate.getDate()-30); groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }; break;
      case "year":  startDate = new Date(); startDate.setMonth(startDate.getMonth()-12); groupFormat = { $dateToString: { format: "%Y-%m", date: "$createdAt" } }; break;
      default:      startDate = new Date(); startDate.setDate(startDate.getDate()-7); groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };
    }
    const trend = await Order.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId), status: "delivered", createdAt: { $gte: startDate } } },
      { $group: { _id: groupFormat, revenue: { $sum: { $ifNull: ["$pricing.totalAmount","$totalAmount"] } }, orders: { $sum: 1 } } },
      { $sort: { "_id": 1 } }
    ]);
    res.json({ success: true, data: trend.map(item => ({ date: item._id, revenue: item.revenue, orders: item.orders })) });
  } catch(error) {
    res.status(500).json({ success: false, message: error.message, data: [] });
  }
};

const getPayoutHistory = async (req, res) => {
  try {
    const payouts = await Payout.find({ vendor: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: payouts });
  } catch(error) {
    res.status(500).json({ success: false, message: error.message, data: [] });
  }
};

const getTransactionBreakdown = async (req, res) => {
  try {
    const payout = await Payout.findById(req.params.id);
    if (!payout) return res.status(404).json({ message: "Payout not found" });
    if (payout.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });
    const orders = await Order.find({ _id: { $in: payout.orders } });
    const totalRevenue = orders.reduce((sum,o) => sum+o.totalAmount, 0);
    res.status(200).json({ success: true, data: { totalRevenue, platformFee: totalRevenue*0.1, tax: totalRevenue*0.05, netPayout: totalRevenue*0.85, orders } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== REVIEW CONTROLLERS ====================
const getVendorReviews = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { page = 1, limit = 20, rating } = req.query;
    const query = { vendor: vendorId };
    if (rating && rating !== "all") query.rating = parseInt(rating);
    const skip = (parseInt(page)-1) * parseInt(limit);
    const [reviews, total] = await Promise.all([
      Review.find(query).populate("user","name email avatar").populate("order","orderId totalAmount").sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Review.countDocuments(query)
    ]);
    res.json({ success: true, data: reviews, count: reviews.length, total, page: parseInt(page), pages: Math.ceil(total/parseInt(limit)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message, data: [] });
  }
};

const getReviewSummary = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const ratingData = await Review.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId) } },
      { $group: { _id: null, avgRating: { $avg: "$rating" }, totalReviews: { $sum: 1 } } }
    ]);
    const distribution = await Review.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId) } },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
      { $sort: { _id: -1 } }
    ]);
    const distributionObj = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    distribution.forEach(item => { distributionObj[item._id] = item.count; });
    res.json({ success: true, data: { averageRating: ratingData[0]?.avgRating || 0, totalReviews: ratingData[0]?.totalReviews || 0, distribution: distributionObj } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message, data: { averageRating:0,totalReviews:0,distribution:{5:0,4:0,3:0,2:0,1:0} } });
  }
};

const replyToReview = async (req, res) => {
  try {
    const { reply } = req.body;
    if (!reply || reply.trim() === "") return res.status(400).json({ success: false, message: "Reply message is required" });
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: "Review not found" });
    if (review.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: "Not authorized" });
    await review.addReply(reply.trim());
    await createNotification({ userId: review.user, title: "Vendor Replied to Your Review", message: `The vendor has responded to your review.`, type: "review" });
    res.json({ success: true, message: "Reply added successfully", data: review });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const editReviewReply = async (req, res) => {
  try {
    const { reply } = req.body;
    if (!reply || reply.trim() === "") return res.status(400).json({ success: false, message: "Reply message is required" });
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: "Review not found" });
    if (review.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: "Not authorized" });
    if (!review.reply) return res.status(400).json({ success: false, message: "No reply exists to update" });
    review.reply = reply.trim(); review.replyCreatedAt = new Date();
    await review.save();
    res.json({ success: true, message: "Reply updated successfully", data: review });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteReviewReply = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: "Review not found" });
    if (review.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: "Not authorized" });
    if (!review.reply) return res.status(400).json({ success: false, message: "No reply to delete" });
    await review.deleteReply();
    res.json({ success: true, message: "Reply deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== PROFILE MANAGEMENT ====================
const getProfile = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id).select("-password");
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    let restaurantData = null;
    const restaurantId = vendor.restaurantId || vendor.restaurant;
    if (restaurantId) {
      try { restaurantData = await Restaurant.findById(restaurantId); } catch (err) {}
    }

    res.status(200).json({ success: true, data: {
      basicInfo: { name: vendor.name, email: vendor.email, role: vendor.role, phone: vendor.phone || "" },
      restaurantInfo: {
        restaurantName: vendor.restaurantName || "", cuisine: vendor.cuisine || "",
        address: vendor.address || "", city: vendor.city || "", pincode: vendor.pincode || "",
        logo: vendor.logo || "", isOpen: vendor.isOpen !== false,
        businessType: vendor.businessType || "restaurant",
        type: vendor.type || (vendor.businessType === "cloud_kitchen" ? "Cloud Kitchen" : "Restaurant"),
        subscriptionTier: vendor.subscriptionTier || "free", subscriptionStatus: vendor.subscriptionStatus || "trial",
        isApproved: vendor.isApproved !== false, rejectionReason: vendor.rejectionReason || null
      },
      restaurant: restaurantData,
      deliverySettings: vendor.deliverySettings || {},
      bankDetails: vendor.bankDetails || {},
      operatingHours: vendor.operatingHours || {},
      features: vendor.features || {}
    }});
  } catch (error) {
    console.error("Error in getProfile:", error);
    res.status(500).json({ success: false, message: error.message, data: { basicInfo: { name: req.user.name, email: req.user.email, role: req.user.role }, restaurantInfo: { businessType: "restaurant", isApproved: false } } });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, restaurantName, cuisine, address, businessType } = req.body;
    const updatedData = { name, restaurantName, cuisine, address };
    if (businessType) updatedData.businessType = businessType;
    if (req.fileData) { updatedData.profilePic = req.fileData.imageUrl; updatedData.cloudinary_id = req.fileData.public_id; }
    const user = await User.findByIdAndUpdate(req.user.id, updatedData, { new: true }).select("-password");
    res.status(200).json({ message: "Profile updated", user });
  } catch (error) {
    res.status(500).json({ message: "Update failed" });
  }
};

const updateVendorLogo = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    if (!req.file) return res.status(400).json({ message: "Logo image is required" });
    vendor.logo = req.file.path;
    await vendor.save();
    res.status(200).json({ success: true, message: "Logo updated successfully", data: { logo: vendor.logo } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const toggleVendorStatus = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });
    vendor.isOpen = !vendor.isOpen;
    await vendor.save();
    res.status(200).json({ success: true, message: `Restaurant is now ${vendor.isOpen ? "Open" : "Closed"}`, data: { isOpen: vendor.isOpen } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateDeliverySettings = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    const { radius, minOrder, avgPrepTime } = req.body;
    if (!vendor.deliverySettings) vendor.deliverySettings = {};
    if (radius !== undefined) vendor.deliverySettings.radius = radius;
    if (minOrder !== undefined) vendor.deliverySettings.minOrder = minOrder;
    if (avgPrepTime !== undefined) vendor.deliverySettings.avgPrepTime = avgPrepTime;
    await vendor.save();
    res.status(200).json({ success: true, message: "Delivery settings updated", data: vendor.deliverySettings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateBankDetails = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    const { accountNumber, ifsc, bankName, accountHolderName } = req.body;
    if (!vendor.bankDetails) vendor.bankDetails = {};
    if (accountNumber) vendor.bankDetails.accountNumber = accountNumber;
    if (ifsc) vendor.bankDetails.ifsc = ifsc;
    if (bankName) vendor.bankDetails.bankName = bankName;
    if (accountHolderName) vendor.bankDetails.accountHolderName = accountHolderName;
    await vendor.save();
    res.status(200).json({ success: true, message: "Bank details updated", data: vendor.bankDetails });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== OPERATING HOURS ====================
const getOperatingHours = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id).select("operatingHours");
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    res.status(200).json({ success: true, data: vendor.operatingHours || {} });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getRestaurantStatus = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    const autoOpenStatus = isRestaurantOpenNow(vendor);
    res.status(200).json({ success: true, data: { isOpen: vendor.isOpen, autoOpenStatus, finalStatus: vendor.isOpen && autoOpenStatus, nextOpen: getNextOpeningTime(vendor) } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateFullWeeklySchedule = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    const { operatingHours } = req.body;
    if (!operatingHours) return res.status(400).json({ message: "Operating hours are required" });
    vendor.operatingHours = operatingHours;
    await vendor.save();
    res.status(200).json({ success: true, message: "Weekly schedule updated", data: vendor.operatingHours });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateSingleDayHours = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    const { day, open, close, isOpen } = req.body;
    if (!day) return res.status(400).json({ message: "Day is required" });
    if (!vendor.operatingHours) vendor.operatingHours = {};
    vendor.operatingHours[day.toLowerCase()] = { open, close, isOpen };
    await vendor.save();
    res.status(200).json({ success: true, message: `${day} schedule updated`, data: vendor.operatingHours[day.toLowerCase()] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const setHoliday = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    const { date, reason } = req.body;
    if (!date) return res.status(400).json({ message: "Date is required" });
    if (!vendor.holidays) vendor.holidays = [];
    vendor.holidays.push({ date, reason });
    await vendor.save();
    res.status(201).json({ success: true, message: "Holiday added successfully", data: vendor.holidays });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== NOTIFICATIONS ====================
const createNotification = async ({ userId, title, message, type, io }) => {
  try {
    const notification = await Notification.create({ user: userId, title, message, type });
    if (io) {
      io.to(userId.toString()).emit("newNotification", notification);
      const count = await Notification.countDocuments({ user: userId, isRead: false });
      io.to(userId.toString()).emit("notificationCount", count);
    }
    return notification;
  } catch (error) {
    console.error("Notification error:", error.message);
  }
};

const getVendorNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ success: true, notifications });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    if (notification.user.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });
    notification.isRead = true;
    await notification.save();
    res.status(200).json({ success: true, notification });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { $set: { isRead: true } });
    res.json({ success: true, message: "All notifications marked as read" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== SETTINGS ====================
const getSettings = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id).select("settings");
    res.status(200).json({ success: true, settings: vendor?.settings || { darkMode: false, notifications: true } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateSettings = async (req, res) => {
  try {
    const { darkMode, notifications } = req.body;
    const vendor = await User.findById(req.user._id);
    if (!vendor.settings) vendor.settings = {};
    if (darkMode !== undefined) vendor.settings.darkMode = darkMode;
    if (notifications !== undefined) vendor.settings.notifications = notifications;
    await vendor.save();
    const io = req.app.get("io");
    if (io) io.to(req.user._id.toString()).emit("settingsUpdated", vendor.settings);
    res.status(200).json({ success: true, settings: vendor.settings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== COMPLAINTS ====================
const getVendorComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ vendor: req.user._id }).populate('customer','name email phone avatar').populate('order','orderId totalAmount items createdAt').sort({ createdAt: -1 });
    res.json({ success: true, data: complaints, count: complaints.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const sendComplaintMessage = async (req, res) => {
  try {
    const { message, isOffer, offerDetails } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
    if (complaint.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: "Unauthorized" });
    const messageObj = { sender: req.user._id, senderRole: "vendor", message: message.trim(), isOffer: isOffer || false, read: false, createdAt: new Date() };
    if (isOffer && offerDetails) messageObj.offerDetails = offerDetails;
    complaint.messages.push(messageObj);
    if (isOffer && complaint.status === 'pending') complaint.status = 'in_review';
    await complaint.save();
    await createNotification({ userId: complaint.customer, title: "New Update on Your Complaint", message: `Vendor has responded: ${message.substring(0,100)}`, type: "complaint" });
    res.json({ success: true, message: "Message sent successfully", data: complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const resolveComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
    if (complaint.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: "Unauthorized" });
    if (complaint.status === 'resolved' || complaint.status === 'closed') return res.status(400).json({ success: false, message: "Complaint is already resolved" });
    complaint.status = "resolved"; complaint.resolvedAt = new Date();
    await complaint.save();
    await createNotification({ userId: complaint.customer, title: "Complaint Resolved", message: "Your complaint has been resolved by the vendor.", type: "complaint" });
    res.json({ success: true, message: "Complaint marked as resolved", data: complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getComplaintDetails = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id).populate('customer','name email phone avatar').populate('order','orderId totalAmount items paymentMethod');
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
    if (complaint.vendor.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: "Unauthorized" });
    res.json({ success: true, data: complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getComplaintStats = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const [total, pending, inReview, resolved, escalated] = await Promise.all([
      Complaint.countDocuments({ vendor: vendorId }),
      Complaint.countDocuments({ vendor: vendorId, status: 'pending' }),
      Complaint.countDocuments({ vendor: vendorId, status: 'in_review' }),
      Complaint.countDocuments({ vendor: vendorId, status: 'resolved' }),
      Complaint.countDocuments({ vendor: vendorId, status: 'escalated' })
    ]);
    res.json({ success: true, data: { total, pending, inReview, resolved, escalated, resolutionRate: total > 0 ? Math.round((resolved/total)*100) : 0 } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== SUBSCRIPTION (Cloud Kitchen Only) ====================
const getSubscriptionPlans = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (vendor.businessType !== 'cloud_kitchen') return res.status(403).json({ success: false, message: "Subscriptions are only available for cloud kitchens" });
    const plans = await SubscriptionPlan.find({ isActive: true }).sort({ 'price.monthly': 1 });
    res.json({ success: true, data: plans, currentSubscription: { tier: vendor.subscriptionTier, status: vendor.subscriptionStatus, endDate: vendor.subscriptionEndDate } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const subscribeToPlan = async (req, res) => {
  try {
    const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY, key_secret: process.env.RAZORPAY_SECRET });
    const { planId, duration } = req.body;
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    if (vendor.businessType !== 'cloud_kitchen') return res.status(403).json({ success: false, message: "Only cloud kitchens can subscribe to plans" });
    const plan = await SubscriptionPlan.findById(planId);
    if (!plan) return res.status(404).json({ success: false, message: "Plan not found" });
    const amount = duration === 'yearly' ? plan.price.yearly : plan.price.monthly;
    const razorpayOrder = await razorpay.orders.create({ amount: amount*100, currency: 'INR', receipt: `sub_${vendorId}_${Date.now()}` });
    req.session.tempSubscription = { planId: plan._id, planName: plan.name, duration, amount, startDate: new Date(), endDate: new Date(Date.now()+(duration==='yearly'?12:1)*30*24*60*60*1000), features: plan.features, commissionRate: plan.commissionRate };
    res.json({ success: true, orderId: razorpayOrder.id, amount, key: process.env.RAZORPAY_KEY_ID });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const verifySubscription = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const crypto = require('crypto');
    const expectedSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    if (expectedSignature !== razorpay_signature) return res.status(400).json({ success: false, message: "Invalid signature" });
    const tempSub = req.session.tempSubscription;
    if (!tempSub) return res.status(400).json({ success: false, message: "No pending subscription" });
    const vendor = await User.findById(req.user._id);
    vendor.subscriptionTier = tempSub.planName.toLowerCase(); vendor.subscriptionStatus = 'active';
    vendor.subscriptionStartDate = tempSub.startDate; vendor.subscriptionEndDate = tempSub.endDate;
    await vendor.save();
    await Subscription.create({ user: req.user._id, plan: tempSub.planId, planName: tempSub.planName, duration: tempSub.duration, amount: tempSub.amount, startDate: tempSub.startDate, endDate: tempSub.endDate, razorpayOrderId: razorpay_order_id, razorpayPaymentId: razorpay_payment_id, status: 'active' });
    delete req.session.tempSubscription;
    res.json({ success: true, message: "Subscription activated successfully", data: { tier: vendor.subscriptionTier, endDate: vendor.subscriptionEndDate } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const checkSubscription = async (req, res, next) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (vendor.businessType !== 'cloud_kitchen') return next();
    if (vendor.subscriptionStatus !== 'active' || (vendor.subscriptionEndDate && new Date() > vendor.subscriptionEndDate)) {
      return res.status(403).json({ success: false, message: "Subscription required.", requiresSubscription: true });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getSubscriptionStats = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    if (vendor.businessType !== 'cloud_kitchen') return res.status(403).json({ success: false, message: "Only cloud kitchens can access subscription stats" });
    const today = new Date(); today.setHours(0,0,0,0);
    const todayOrders = await Order.countDocuments({ vendor: vendorId, createdAt: { $gte: today } });
    const menuCount = await MenuItem.countDocuments({ vendor: vendorId });
    const daysRemaining = vendor.subscriptionEndDate ? Math.ceil((vendor.subscriptionEndDate - new Date()) / (1000*60*60*24)) : 0;
    res.json({ success: true, data: { tier: vendor.subscriptionTier, status: vendor.subscriptionStatus, daysRemaining: daysRemaining > 0 ? daysRemaining : 0, usage: { ordersToday: todayOrders, maxOrdersPerDay: vendor.maxConcurrentOrders, menuItems: menuCount, features: vendor.features }, endDate: vendor.subscriptionEndDate, autoRenew: vendor.autoRenew || false } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const cancelSubscription = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (vendor.businessType !== 'cloud_kitchen') return res.status(403).json({ success: false, message: "Only cloud kitchens can cancel subscriptions" });
    vendor.subscriptionStatus = 'cancelled'; vendor.autoRenew = false;
    await vendor.save();
    res.json({ success: true, message: "Subscription cancelled successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== CLOUD KITCHEN SPECIFIC ====================
const getCloudKitchenDashboard = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    const branches = await User.find({ parentVendor: vendorId, businessType: 'cloud_kitchen' });
    const branchIds = [vendorId, ...branches.map(b => b._id)];
    const stats = await Order.aggregate([{ $match: { vendor: { $in: branchIds } } }, { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" }, totalOrders: { $sum: 1 }, avgOrderValue: { $avg: "$totalAmount" } } }]);
    res.json({ success: true, data: { overall: stats[0] || { totalRevenue:0, totalOrders:0, avgOrderValue:0 }, subscriptionTier: vendor.subscriptionTier, features: vendor.features } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBulkAnalytics    = async (req, res) => res.json({ success: true, data: { message: "Bulk analytics available for premium users" } });
const getMultiBranchOrders = async (req, res) => { try { const orders = await Order.find({ vendor: req.user._id }); res.json({ success: true, data: orders }); } catch(e){ res.status(500).json({ success: false, message: e.message }); } };
const getInventoryAcrossBranches = async (req, res) => { try { const inventory = await Inventory.find({ vendor: req.user._id }); res.json({ success: true, data: inventory }); } catch(e){ res.status(500).json({ success: false, message: e.message }); } };
const getAdvancedReports  = async (req, res) => res.json({ success: true, message: "Report generation started" });

// ==================== RESTAURANT SPECIFIC ====================
const getRestaurantDashboard = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);
    const todayOrders = await Order.countDocuments({ vendor: vendorId, createdAt: { $gte: todayStart } });
    const todayRevenue = await Order.aggregate([{ $match: { vendor: new mongoose.Types.ObjectId(vendorId), status:"delivered", createdAt: { $gte: todayStart } } }, { $group: { _id: null, total: { $sum: "$totalAmount" } } }]);
    res.json({ success: true, data: { todayOrders, todayRevenue: todayRevenue[0]?.total||0, restaurantName: vendor.restaurantName, isOpen: vendor.isOpen } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBasicAnalytics = async (req, res) => {
  try {
    const weeklyOrders = await Order.aggregate([{ $match: { vendor: new mongoose.Types.ObjectId(req.user._id), createdAt: { $gte: new Date(Date.now()-7*24*60*60*1000) } } }, { $group: { _id: { $dayOfWeek: "$createdAt" }, count: { $sum: 1 } } }]);
    res.json({ success: true, data: weeklyOrders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getSimpleReports = async (req, res) => {
  try {
    const monthlyOrders = await Order.countDocuments({ vendor: req.user._id, createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } });
    res.json({ success: true, data: { monthlyOrders } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== UTILITIES ====================
const checkOrders = async (req, res) => {
  try {
    const pendingOrders = await Order.countDocuments({ vendor: req.user._id, status: { $in: ["pending","confirmed"] } });
    res.json({ success: true, pendingOrders, hasOrders: pendingOrders > 0 });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createRestaurantForVendor = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    if (vendor.restaurantId || vendor.restaurant) return res.json({ success: true, message: "Vendor already has a restaurant", restaurantId: vendor.restaurantId || vendor.restaurant });
    const restaurant = await Restaurant.create({ name: vendor.restaurantName||`${vendor.name}'s Restaurant`, owner: vendorId, cuisine: vendor.cuisine||"Multi-Cuisine", address: vendor.address||"Address not set", city: vendor.city||"Unknown", pincode: vendor.pincode||"000000", phone: vendor.phone||"", email: vendor.email, isActive: true, isOpen: true });
    vendor.restaurantId = restaurant._id; vendor.restaurant = restaurant._id;
    await vendor.save();
    res.json({ success: true, message: "Restaurant created successfully", data: { restaurantId: restaurant._id, restaurant } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const debugMenuItems = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    const menuItems = await MenuItem.find({ vendor: vendorId }).populate('category','name').lean();
    res.json({ success: true, data: { vendorId, restaurantId: vendor.restaurantId, menuCount: menuItems.length, menuItems: menuItems.map(item => ({ id: item._id, name: item.name, restaurant: item.restaurant, category: item.category?.name, isAvailable: item.isAvailable })) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const debugMenuAndRestaurant = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId).select('restaurantName restaurantId restaurant email');
    const menuItems = await MenuItem.find({ vendor: vendorId }).populate('category','name').lean();
    res.json({ success: true, data: { vendor: { id: vendorId, restaurantId: vendor.restaurantId, restaurantName: vendor.restaurantName, email: vendor.email }, menuStats: { total: menuItems.length, withRestaurant: menuItems.filter(i=>i.restaurant).length, withoutRestaurant: menuItems.filter(i=>!i.restaurant).length } } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== ANALYTICS ====================
const getAnalytics = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const days = parseInt(req.query.period || "7");
    const startDate = new Date(); startDate.setDate(startDate.getDate()-days);
    const orders = await Order.find({ vendor: vendorId, createdAt: { $gte: startDate } });
    const deliveredOrders = orders.filter(o => o.status === "delivered");
    const totalRevenue = deliveredOrders.reduce((sum,o) => sum+(o.pricing?.totalAmount||o.totalAmount||0), 0);
    const statusBreakdown = {};
    orders.forEach(o => { statusBreakdown[o.status||"pending"] = (statusBreakdown[o.status||"pending"]||0)+1; });
    res.json({ success: true, data: { totalRevenue, totalOrders: orders.length, deliveredOrders: deliveredOrders.length, cancelledOrders: orders.filter(o=>o.status==="cancelled").length, completionRate: orders.length>0?Math.round((deliveredOrders.length/orders.length)*100):0, avgOrderValue: orders.length>0?Math.round(totalRevenue/orders.length):0, statusBreakdown } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getPeakHours = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate()-30);
    const orders = await Order.find({ vendor: req.user._id, createdAt: { $gte: thirtyDaysAgo } });
    const hourCount = new Array(24).fill(0);
    orders.forEach(o => { hourCount[new Date(o.createdAt).getHours()]++; });
    const peakHours = hourCount.map((count,hour) => ({ hour, label: `${hour}:00`, orders: count })).filter(h=>h.orders>0).sort((a,b)=>b.orders-a.orders);
    res.json({ success: true, data: peakHours.slice(0,8) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBestItems = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate()-30);
    const topItems = await Order.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(req.user._id), createdAt: { $gte: thirtyDaysAgo }, status: "delivered" } },
      { $unwind: "$items" },
      { $group: { _id: "$items.menuItem", name: { $first: "$items.name" }, quantity: { $sum: "$items.quantity" }, revenue: { $sum: { $multiply: ["$items.price","$items.quantity"] } } } },
      { $sort: { quantity: -1 } }, { $limit: 10 }
    ]);
    res.json({ success: true, data: topItems });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== COUPONS ====================
const getVendorCoupons = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    const restaurantId = vendor.restaurantId || vendor.restaurant;
    const coupons = await Coupon.find({ $or: [{ restaurant: restaurantId },{ restaurant: { $exists: false } },{ isGlobal: true }], isActive: true }).sort({ createdAt: -1 });
    res.json({ success: true, data: coupons.map(c => ({ ...c.toObject(), vendorAccepted: c.vendorAcceptances?.includes(vendorId)||false })) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message, data: [] });
  }
};

const toggleCouponAcceptance = async (req, res) => {
  try {
    const { accepted } = req.body;
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ success: false, message: "Coupon not found" });
    if (!coupon.vendorAcceptances) coupon.vendorAcceptances = [];
    if (accepted) { if (!coupon.vendorAcceptances.includes(req.user._id)) coupon.vendorAcceptances.push(req.user._id); }
    else { coupon.vendorAcceptances = coupon.vendorAcceptances.filter(id => id.toString() !== req.user._id.toString()); }
    await coupon.save();
    res.json({ success: true, message: accepted ? "Coupon activated" : "Coupon deactivated" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== OFFERS ====================
const getVendorOffers = async (req, res) => {
  try {
    const offers = await Offer.find({ vendor: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: offers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message, data: [] });
  }
};

const createOffer = async (req, res) => {
  try {
    const { title, description, discountPercent, validFrom, validTo, offerType, isActive } = req.body;
    const offer = await Offer.create({ vendor: req.user._id, title, description, discountPercent: Number(discountPercent), validFrom: validFrom?new Date(validFrom):new Date(), validTo: validTo?new Date(validTo):null, offerType, isActive: isActive!==false });
    res.status(201).json({ success: true, data: offer, message: "Offer created successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateOffer = async (req, res) => {
  try {
    const offer = await Offer.findOne({ _id: req.params.id, vendor: req.user._id });
    if (!offer) return res.status(404).json({ success: false, message: "Offer not found" });
    Object.assign(offer, req.body);
    if (req.body.discountPercent) offer.discountPercent = Number(req.body.discountPercent);
    if (req.body.validFrom) offer.validFrom = new Date(req.body.validFrom);
    if (req.body.validTo) offer.validTo = new Date(req.body.validTo);
    await offer.save();
    res.json({ success: true, data: offer, message: "Offer updated successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteOffer = async (req, res) => {
  try {
    const offer = await Offer.findOneAndDelete({ _id: req.params.id, vendor: req.user._id });
    if (!offer) return res.status(404).json({ success: false, message: "Offer not found" });
    res.json({ success: true, message: "Offer deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== MENU PLAN ====================
const getMenuPlan = async (req, res) => {
  try {
    const plan = await MenuPlan.findOne({ vendor: req.user._id });
    if (!plan) {
      const emptyPlan = {};
      ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].forEach(day => { emptyPlan[day] = { lunch: [], dinner: [] }; });
      return res.json({ success: true, data: emptyPlan });
    }
    res.json({ success: true, data: plan.plan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const saveMenuPlan = async (req, res) => {
  try {
    const { plan } = req.body;
    await MenuPlan.findOneAndUpdate({ vendor: req.user._id }, { vendor: req.user._id, plan }, { upsert: true, new: true });
    res.json({ success: true, message: "Menu plan saved successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== UTILITY FUNCTIONS ====================
const isRestaurantOpenNow = (vendor) => {
  const now = new Date();
  const currentDay = now.toLocaleString("en-US", { weekday: "long" }).toLowerCase();
  const currentTime = now.toTimeString().slice(0,5);
  const todayHours = vendor.operatingHours?.[currentDay];
  if (!todayHours || !todayHours.isOpen) return false;
  return currentTime >= todayHours.open && currentTime <= todayHours.close;
};

const getNextOpeningTime = (vendor) => {
  const days = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
  const now = new Date();
  const todayIndex = now.getDay();
  for (let i = 0; i < 7; i++) {
    const day = days[(todayIndex+i)%7];
    const hours = vendor.operatingHours?.[day];
    if (hours && hours.isOpen && hours.open) {
      if (i === 0 && now.toTimeString().slice(0,5) < hours.open) return `Today at ${hours.open}`;
      if (i === 1) return `Tomorrow at ${hours.open}`;
      if (i > 1) return `${day.charAt(0).toUpperCase()+day.slice(1)} at ${hours.open}`;
    }
  }
  return "Closed for now";
};

// ==================== ONE-TIME FIX ====================
const fixBusinessType = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });
    vendor.businessType = "cloud_kitchen"; vendor.type = "Cloud Kitchen";
    await vendor.save();
    const restaurantId = vendor.restaurantId || vendor.restaurant;
    if (restaurantId) await Restaurant.findByIdAndUpdate(restaurantId, { $set: { type: "Cloud Kitchen", businessType: "cloud_kitchen" } });
    res.json({ success: true, message: "✅ Successfully updated to Cloud Kitchen! Please refresh the page.", data: { businessType: vendor.businessType, type: vendor.type } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== LEGACY/PLACEHOLDER ====================
const getVendorSubscriptions    = async (req, res) => res.json({ success: true, data: [] });
const cancelCustomerSubscription = async (req, res) => res.json({ success: true, message: "Not implemented yet" });
const placeOrder                 = async (req, res) => res.json({ success: true, message: "Use customer order endpoint" });
const handleToggleStatus         = async (req, res) => await toggleVendorStatus(req, res);

module.exports = {
  fixBusinessType,
  // Dashboard
  getOverview, getLiveOrders, getTopItems, getOrderStats, getWeeklyRevenue,
  // Orders
  getVendorOrders, getOrderDetail, acceptOrder, rejectOrder, startPreparing, markOrderReady,
  updatePrepTime, getOrderHistory, notifyDeliveryForPickup, getDeliveryStatus,
  reportDeliveryIssue, getDeliveryTrackingLink, cancelDeliveryAssignment,
  // Menu
  getMenu, getMenuItem, createMenuItem, updateMenuItem, deleteMenuItem,
  toggleAvailability, updateMenuPrice, bulkMenuAvailability,
  // Categories
  getAllCategories, createCategory, updateCategory, deleteCategory,
  toggleCategoryVisibility, reorderCategories, getCategories,
  // Inventory
  addIngredient, getIngredients, updateIngredient, deleteIngredient,
  getLowStockIngredients, restockIngredient,
  // Analytics & Earnings
  getEarningsSummary, getRevenueTrend, getPayoutHistory, getTransactionBreakdown,
  // Reviews
  getVendorReviews, getReviewSummary, replyToReview, editReviewReply, deleteReviewReply,
  // Profile
  getProfile, updateProfile, updateVendorLogo, toggleVendorStatus, updateDeliverySettings,
  updateBankDetails, getOperatingHours, getRestaurantStatus, updateFullWeeklySchedule,
  updateSingleDayHours, setHoliday,
  // Notifications
  createNotification, getVendorNotifications, markNotificationRead, markAllNotificationsRead,
  // Settings
  getSettings, updateSettings,
  // Complaints
  getVendorComplaints, sendComplaintMessage, resolveComplaint, getComplaintDetails, getComplaintStats,
  // Subscription
  getSubscriptionPlans, subscribeToPlan, verifySubscription, checkSubscription,
  getSubscriptionStats, cancelSubscription,
  // Cloud Kitchen
  getCloudKitchenDashboard, getBulkAnalytics, getMultiBranchOrders,
  getInventoryAcrossBranches, getAdvancedReports,
  // Restaurant
  getRestaurantDashboard, getBasicAnalytics, getSimpleReports,
  // Utilities
  checkOrders, createRestaurantForVendor, debugMenuItems, debugMenuAndRestaurant,
  placeOrder, handleToggleStatus,
  // Legacy
  getVendorSubscriptions, cancelCustomerSubscription,
  isRestaurantOpenNow, getNextOpeningTime,
  // Analytics
  getAnalytics, getPeakHours, getBestItems,
  // Coupons & Offers
  getVendorCoupons, toggleCouponAcceptance,
  getVendorOffers, createOffer, updateOffer, deleteOffer,
  // Menu Plan
  getMenuPlan, saveMenuPlan,
};