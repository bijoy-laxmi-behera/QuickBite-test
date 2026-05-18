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
const Coupon = require("../models/Coupon");  // ADD THIS if not present
const SupportTicket = require('../models/SupportTicket');  // ADD THIS if used
const Razorpay = require('razorpay');

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY,
  key_secret: process.env.RAZORPAY_SECRET
});
const getOverview = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    
    // Get ALL orders for stats (not just today)
    const allOrders = await Order.find({ vendor: vendorId });
    const totalOrdersCount = allOrders.length;
    
    // Get today's orders
    const todayOrders = await Order.find({
      vendor: vendorId,
      createdAt: { $gte: todayStart, $lte: todayEnd }
    });
    
    const todayOrderCount = todayOrders.length;
    
    // Calculate today's revenue from delivered orders
    const todayRevenue = todayOrders.reduce((sum, order) => {
      const amount = order.pricing?.totalAmount || order.totalAmount || 0;
      return order.status === "delivered" ? sum + amount : sum;
    }, 0);
    
    // Calculate average preparation time from all orders
    const avgPrepTime = allOrders.reduce((sum, o) => sum + (o.prepTime || 30), 0) / (allOrders.length || 1);
    
    // Get average rating
    const rating = await Review.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId) } },
      { $group: { _id: null, avgRating: { $avg: "$rating" } } }
    ]);
    
    // Calculate yesterday's revenue for trend
    const yesterdayStart = new Date();
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);
    yesterdayStart.setHours(0, 0, 0, 0);
    const yesterdayEnd = new Date();
    yesterdayEnd.setDate(yesterdayEnd.getDate() - 1);
    yesterdayEnd.setHours(23, 59, 59, 999);
    
    const yesterdayOrders = await Order.find({
      vendor: vendorId,
      status: "delivered",
      createdAt: { $gte: yesterdayStart, $lte: yesterdayEnd }
    });
    
    const yesterdayRevenue = yesterdayOrders.reduce((sum, order) => {
      const amount = order.pricing?.totalAmount || order.totalAmount || 0;
      return sum + amount;
    }, 0);
    
    // Calculate trends
    const revenueTrend = yesterdayRevenue > 0 
      ? Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100)
      : todayRevenue > 0 ? 100 : 0;
    
    const yesterdayAllOrders = await Order.countDocuments({
      vendor: vendorId,
      createdAt: { $gte: yesterdayStart, $lte: yesterdayEnd }
    });
    
    const orderTrend = yesterdayAllOrders > 0
      ? Math.round(((todayOrderCount - yesterdayAllOrders) / yesterdayAllOrders) * 100)
      : todayOrderCount > 0 ? 100 : 0;
    
    // Get unique customers today
    const uniqueCustomers = new Set(todayOrders.map(o => o.user?.toString())).size;
    
    // Get active subscribers (for cloud kitchen)
    let activeSubscribers = 0;
    const vendor = await User.findById(vendorId);
    if (vendor.businessType === 'cloud_kitchen') {
      const Subscription = require("../models/Subscription");
      activeSubscribers = await Subscription.countDocuments({
        kitchen: vendor.restaurantId,
        status: 'active',
        endDate: { $gt: new Date() }
      });
    }
    
    console.log("Overview stats:", {
      totalOrders: totalOrdersCount,
      todayOrders: todayOrderCount,
      todayRevenue,
      revenueTrend,
      orderTrend,
      avgRating: rating[0]?.avgRating || 0
    });
    
    res.json({
      success: true,
      data: {
        totalOrders: totalOrdersCount,
        todayRevenue: todayRevenue,
        revenueTrend: revenueTrend,
        orderTrend: orderTrend,
        avgRating: rating[0]?.avgRating || 0,
        customersToday: uniqueCustomers,
        activeSubscribers: activeSubscribers,
        avgPrepTime: Math.round(avgPrepTime)
      }
    });
  } catch(error) {
    console.error("Error in getOverview:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      data: {
        totalOrders: 0,
        todayRevenue: 0,
        revenueTrend: 0,
        orderTrend: 0,
        avgRating: 0,
        customersToday: 0,
        activeSubscribers: 0,
        avgPrepTime: 0
      }
    });
  }
};
const getLiveOrders = async (req, res) => {
  try {
    const vendorId = req.user._id;
    
    // Get orders that are not delivered or cancelled
    const orders = await Order.find({
      vendor: vendorId,
      status: { $in: ["pending", "confirmed", "preparing", "ready", "on-the-way", "out_for_delivery"] }
    })
      .populate("user", "name phone")
      .sort({ createdAt: -1 });
    
    console.log(`Found ${orders.length} live orders for vendor ${vendorId}`);
    
    // Transform orders for frontend compatibility
    const transformedOrders = orders.map(order => ({
      _id: order._id,
      orderId: order.orderId || order._id.toString().slice(-6),
      status: order.status,
      items: order.items || [],
      totalAmount: order.pricing?.totalAmount || order.totalAmount || 0,
      createdAt: order.createdAt,
      customer: order.user,
      pricing: order.pricing || { totalAmount: order.totalAmount || 0 }
    }));
    
    res.json({
      success: true,
      count: transformedOrders.length,
      orders: transformedOrders,
      data: transformedOrders
    });
  } catch (error) {
    console.error("Error in getLiveOrders:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message, 
      orders: [],
      data: []
    });
  }
};
const getTopItems = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 7);
    
    const topItems = await Order.aggregate([
      {
        $match: {
          vendor: new mongoose.Types.ObjectId(vendorId),
          createdAt: { $gte: weekStart }
        }
      },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.menuItem",
          name: { $first: "$items.name" },
          totalSold: { $sum: "$items.quantity" },
          price: { $first: "$items.price" }
        }
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 }
    ]);
    
    console.log(`Found ${topItems.length} top items`);
    
    // Format the response
    const formattedItems = topItems.map(item => ({
      _id: item._id,
      name: item.name || "Unknown Item",
      quantity: item.totalSold,
      price: item.price || 0,
      orderCount: item.totalSold
    }));
    
    res.json({
      success: true,
      items: formattedItems,
      data: formattedItems
    });
  } catch(error) {
    console.error("Error in getTopItems:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      items: [],
      data: []
    });
  }
};
const getOrderStats = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    const stats = await Order.aggregate([
      {
        $match: {
          vendor: new mongoose.Types.ObjectId(vendorId),
          createdAt: { $gte: todayStart }
        }
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);
    
    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// In vendorController.js - Update getWeeklyRevenue
const getWeeklyRevenue = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 7);
    
    const revenue = await Order.aggregate([
      {
        $match: {
          vendor: new mongoose.Types.ObjectId(vendorId),
          status: "delivered",
          createdAt: { $gte: weekStart }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          totalRevenue: { $sum: "$totalAmount" }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    // Format for chart - ensure all 7 days are present
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const revenueMap = new Map();
    revenue.forEach(r => {
      const date = new Date(r._id);
      const dayName = days[date.getDay() === 0 ? 6 : date.getDay() - 1];
      revenueMap.set(dayName, r.totalRevenue);
    });
    
    const formattedRevenue = days.map(day => ({
      day: day,
      revenue: revenueMap.get(day) || 0
    }));
    
    res.json({
      success: true,
      revenue: formattedRevenue,
      data: formattedRevenue
    });
  } catch(error) {
    console.error("Error in getWeeklyRevenue:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      revenue: [],
      data: []
    });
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
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      query.createdAt = { $gte: start, $lte: end };
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate("user", "name phone")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Order.countDocuments(query)
    ]);
    
    res.json({
      success: true,
      count: orders.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      orders
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrderDetail = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name phone email")
      .populate("items.menuItem", "name price image");
    
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    
    res.json({
      success: true,
      order
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const acceptOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    
    order.status = "confirmed";
    order.deliveryStatus = "pending";
    order.acceptedAt = new Date();
    await order.save();
    
    // Send notification to customer
    await createNotification({
      userId: order.user,
      title: "Order Accepted",
      message: `Your order #${order.orderId} has been accepted and will be prepared soon.`,
      type: "order"
    });
    
    res.json({
      success: true,
      message: "Order accepted successfully",
      order
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const rejectOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    
    order.status = "cancelled";
    order.rejectReason = reason;
    await order.save();
    
    // Send notification to customer
    await createNotification({
      userId: order.user,
      title: "Order Rejected",
      message: `Your order #${order.orderId} has been rejected. Reason: ${reason}`,
      type: "order"
    });
    
    res.json({
      success: true,
      message: "Order rejected",
      order
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const startPreparing = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    
    order.status = "preparing";
    order.deliveryStatus = "pending";
    await order.save();
    
    // Send notification to customer
    await createNotification({
      userId: order.user,
      title: "Order Being Prepared",
      message: `Your order #${order.orderId} is now being prepared.`,
      type: "order"
    });
    
    res.json({
      success: true,
      message: "Order preparation started",
      data: order
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const markOrderReady = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    
    order.status = "ready";
    order.deliveryStatus = "pending";
    await order.save();
    
    // Send notification to customer
    await createNotification({
      userId: order.user,
      title: "Order Ready",
      message: `Your order #${order.orderId} is ready for pickup/delivery.`,
      type: "order"
    });
    
    res.json({
      success: true,
      message: "Order is ready for pickup",
      data: order
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updatePrepTime = async (req, res) => {
  try {
    const { prepTime } = req.body;
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    
    order.prepTime = prepTime;
    await order.save();
    
    res.json({
      success: true,
      message: "Preparation time updated",
      order
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrderHistory = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { page = 1, limit = 20 } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [orders, total] = await Promise.all([
      Order.find({
        vendor: new mongoose.Types.ObjectId(vendorId),
        status: { $in: ["delivered", "cancelled"] }
      })
        .populate("user", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Order.countDocuments({
        vendor: new mongoose.Types.ObjectId(vendorId),
        status: { $in: ["delivered", "cancelled"] }
      })
    ]);
    
    res.json({
      success: true,
      count: orders.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      orders
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const notifyDeliveryForPickup = async (req, res) => {
  try {
    const orderId = req.params.id;
    const vendorId = req.user._id;
    
    const order = await Order.findOne({
      _id: orderId,
      $or: [{ vendor: vendorId }, { vendorId: vendorId }]
    });
    
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    
    order.status = "on-the-way";
    order.deliveryStatus = "ready_for_pickup";
    await order.save();
    
    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(order.user.toString()).emit('orderStatusUpdate', {
        orderId: order._id,
        status: "on-the-way",
        message: "Your order is on the way!"
      });
    }
    
    res.json({
      success: true,
      message: "Delivery partner notified successfully",
      data: {
        _id: order._id,
        status: order.status,
        deliveryStatus: order.deliveryStatus
      }
    });
  } catch (error) {
    console.error("Error notifying delivery:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getDeliveryStatus = async (req, res) => {
  try {
    const orderId = req.params.id;
    const vendorId = req.user.id;
    
    const order = await Order.findOne({
      _id: orderId,
      $or: [{ vendor: vendorId }, { vendorId: vendorId }]
    });
    
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    
    res.status(200).json({
      success: true,
      data: {
        status: order.deliveryStatus || order.status,
        orderStatus: order.status,
        deliveryPartner: order.deliveryPartner || null,
        deliveryAddress: order.address,
        estimatedArrival: order.estimatedArrival || null
      }
    });
  } catch (error) {
    console.error("Error in getDeliveryStatus:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const reportDeliveryIssue = async (req, res) => {
  try {
    const { issueType, description } = req.body;
    const orderId = req.params.id;
    const vendorId = req.user.id;
    
    const validIssues = ['late_pickup', 'wrong_driver', 'driver_unresponsive', 'other'];
    if (!validIssues.includes(issueType)) {
      return res.status(400).json({ success: false, message: 'Invalid issue type' });
    }
    
    const order = await Order.findOne({ _id: orderId, vendorId: vendorId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    
    // Create support ticket
    const SupportTicket = require('../models/SupportTicket');
    await SupportTicket.create({
      user: vendorId,
      orderId: orderId,
      subject: `Delivery Issue - ${issueType}`,
      message: description,
      category: "delivery",
      priority: "high"
    });
    
    res.status(200).json({
      success: true,
      message: 'Delivery issue reported successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getDeliveryTrackingLink = async (req, res) => {
  try {
    const orderId = req.params.id;
    const vendorId = req.user.id;
    
    const order = await Order.findOne({ _id: orderId, vendorId: vendorId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    
    const trackingLink = `${process.env.FRONTEND_URL}/track-order/${orderId}`;
    
    res.status(200).json({
      success: true,
      data: { trackingLink }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const cancelDeliveryAssignment = async (req, res) => {
  try {
    const orderId = req.params.id;
    const vendorId = req.user.id;
    const { reason } = req.body;
    
    if (!reason) {
      return res.status(400).json({ success: false, message: 'Cancel reason is required' });
    }
    
    const order = await Order.findOne({ _id: orderId, vendorId: vendorId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    
    order.deliveryStatus = 'cancelled';
    order.status = 'ready_for_pickup';
    await order.save();
    
    res.status(200).json({
      success: true,
      message: 'Delivery assignment cancelled successfully'
    });
  } catch (error) {
    console.error('Error in cancelDeliveryAssignment:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ==================== MENU MANAGEMENT ====================

const getMenu = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    const restaurantId = vendor.restaurantId || vendor.restaurant;
    
    let items = [];
    
    if (restaurantId) {
      items = await MenuItem.find({
        restaurant: restaurantId,
        vendor: vendorId
      }).populate('category', 'name').sort({ createdAt: -1 });
    } else {
      items = await MenuItem.find({ vendor: vendorId })
        .populate('category', 'name').sort({ createdAt: -1 });
    }
    
    const transformedItems = items.map(item => ({
  _id: item._id,
  name: item.name,
  description: item.description,
  price: item.price,
  category: item.category ? (item.category.name || item.category) : 'Uncategorized',
  categoryId: item.category?._id,
  isveg: item.isveg,
  isAvailable: item.isAvailable,
  preparationTime: item.preparationTime,
  image: item.image,
  vendor: item.vendor,
  restaurant: item.restaurant,
  mealSlot: item.mealSlot, 
  dayOfWeek: item.dayOfWeek || "daily",
}));
    
    res.json({
      success: true,
      count: transformedItems.length,
      items: transformedItems
    });
  } catch (error) {
    console.error("Error in getMenu:", error);
    res.status(500).json({ success: false, message: error.message, items: [] });
  }
};

const getMenuItem = async (req, res) => {
  try {
    const item = await MenuItem.findOne({
      _id: req.params.id,
      vendor: req.user._id
    }).populate('category', 'name');
    
    if (!item) {
      return res.status(404).json({ message: "Menu item not found" });
    }
    
    res.json({ success: true, item });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateMenuItem = async (req, res) => {
  try {
    const { name, description, price, category, isveg, preparationTime, isAvailable } = req.body;
    
    const menuItem = await MenuItem.findById(req.params.id);
    if (!menuItem) {
      return res.status(404).json({ success: false, message: "Menu item not found" });
    }
    
    if (menuItem.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }
    
    if (category && category !== menuItem.category.toString()) {
      await Category.findByIdAndUpdate(menuItem.category, { $inc: { itemCount: -1 } });
      await Category.findByIdAndUpdate(category, { $inc: { itemCount: 1 } });
      menuItem.category = category;
    }
    
    if (name) menuItem.name = name.trim();
    if (description !== undefined) menuItem.description = description;
    if (price) menuItem.price = Number(price);
    if (isveg !== undefined) menuItem.isveg = isveg === 'true' || isveg === true;
    if (preparationTime) menuItem.preparationTime = Number(preparationTime);
    if (isAvailable !== undefined) menuItem.isAvailable = isAvailable === 'true' || isAvailable === true;
    if (req.body.mealSlot) menuItem.mealSlot = req.body.mealSlot;
if (req.body.dayOfWeek) menuItem.dayOfWeek = req.body.dayOfWeek;
    
    if (req.file) {
      menuItem.image = req.file.path || req.fileUrl;
    }
    
    await menuItem.save();
    
    res.status(200).json({
      success: true,
      data: menuItem,
      message: "Menu item updated successfully"
    });
  } catch (error) {
    console.error("Error in updateMenuItem:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteMenuItem = async (req, res) => {
  try {
    const menu = await MenuItem.findById(req.params.id);
    if (!menu) {
      return res.status(404).json({ message: "Menu item not found" });
    }
    if (menu.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    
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
    if (menu.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    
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
    if (menu.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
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
    if (!menuIds || menuIds.length === 0) {
      return res.status(400).json({ message: "Menu IDs are required" });
    }
    
    await MenuItem.updateMany(
      { _id: { $in: menuIds }, vendor: req.user._id },
      { $set: { isAvailable } }
    );
    
    res.status(200).json({ success: true, message: "Menu availability updated successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// controllers/adminController.js - createCategory (Admin only)
const createCategory = async (req, res) => {
  try {
    const { name, description, image, isActive } = req.body;
    
    // Check if category already exists (global)
    const existingCategory = await Category.findOne({ 
      name: { $regex: new RegExp(`^${name}$`, 'i') },
      vendor: { $exists: false }  // Check only global categories
    });
    
    if (existingCategory) {
      return res.status(400).json({ 
        success: false, 
        message: "Category already exists" 
      });
    }
    
    // Create category WITHOUT vendor field (global category)
    const category = await Category.create({
      name,
      description,
      image,
      isActive: isActive !== undefined ? isActive : true,
      // DO NOT set vendor field - leave it undefined/null for admin categories
    });
    
    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category
    });
  } catch (error) {
    console.error('Error in createCategory:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update getAllCategories for admin panel
const getAllCategories = async (req, res) => {
  try {
    // Get ALL categories (admin global categories only)
    const categories = await Category.find({ 
      vendor: { $exists: false }  // Only admin-created global categories
    }).sort({ order: 1, createdAt: -1 });
    
    // Get item count for each category
    const categoriesWithCount = await Promise.all(
      categories.map(async (category) => {
        const itemCount = await MenuItem.countDocuments({ 
          category: category._id,
          isAvailable: true 
        });
        return {
          ...category.toObject(),
          itemCount
        };
      })
    );
    
    res.json({
      success: true,
      data: categoriesWithCount
    });
  } catch (error) {
    console.error('Error in getAllCategories:', error);
    res.status(500).json({ message: error.message });
  }
};
const updateCategory = async (req, res) => {
  try {
    const { name, description, isActive, order } = req.body;
    const category = await Category.findById(req.params.id);
    
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });
    if (category.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }
    
    if (name && name !== category.name) {
      const existing = await Category.findOne({
        name: { $regex: `^${name.trim()}$`, $options: "i" },
        vendor: req.user._id,
        _id: { $ne: req.params.id }
      });
      
      if (existing) {
        return res.status(400).json({ success: false, message: "Category with this name already exists" });
      }
      
      category.name = name.trim();
      category.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }
    
    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;
    if (order !== undefined) category.order = order;
    
    await category.save();
    res.status(200).json({ success: true, data: category, message: "Category updated successfully" });
  } catch (error) {
    console.error("Error in updateCategory:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });
    if (category.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }
    
    const menuExists = await MenuItem.findOne({ category: req.params.id, vendor: req.user._id });
    if (menuExists) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete category with menu items. Please reassign or delete the items first."
      });
    }
    
    await Category.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: `Category "${category.name}" deleted successfully` });
  } catch (error) {
    console.error("Error in deleteCategory:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const toggleCategoryVisibility = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });
    if (category.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }
    
    category.isActive = !category.isActive;
    await category.save();
    res.status(200).json({
      success: true,
      message: `Category ${category.isActive ? 'shown' : 'hidden'} successfully`,
      data: category
    });
  } catch (error) {
    console.error("Error in toggleCategoryVisibility:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const reorderCategories = async (req, res) => {
  try {
    const { categories } = req.body;
    if (!categories || !Array.isArray(categories)) {
      return res.status(400).json({ success: false, message: "Categories array is required" });
    }
    
    for (let i = 0; i < categories.length; i++) {
      const categoryId = categories[i].id || categories[i];
      await Category.findOneAndUpdate(
        { _id: categoryId, vendor: req.user._id },
        { order: i }
      );
    }
    
    res.status(200).json({ success: true, message: "Categories reordered successfully" });
  } catch (error) {
    console.error("Error in reorderCategories:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== INVENTORY MANAGEMENT ====================

const addIngredient = async (req, res) => {
  try {
    const { name, quantity, unit, threshold } = req.body;
    if (!name) return res.status(400).json({ message: "Ingredient name is required" });
    
    const existing = await Inventory.findOne({
      name: { $regex: `^${name}$`, $options: "i" },
      vendor: req.user._id
    });
    
    if (existing) return res.status(400).json({ message: "Ingredient already exists" });
    
    const ingredient = await Inventory.create({
      name, quantity, unit, threshold, vendor: req.user._id
    });
    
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
    if (ingredient.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    
    if (name) {
      const existing = await Inventory.findOne({
        name: { $regex: `^${name}$`, $options: "i" },
        vendor: req.user._id,
        _id: { $ne: req.params.id }
      });
      if (existing) return res.status(400).json({ message: "Ingredient already exists" });
      ingredient.name = name;
    }
    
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
    if (ingredient.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    
    await ingredient.deleteOne();
    res.status(200).json({ success: true, message: "Ingredient deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getLowStockIngredients = async (req, res) => {
  try {
    const ingredients = await Inventory.find({
      vendor: req.user._id,
      $expr: { $lte: ["$quantity", "$threshold"] }
    }).sort({ quantity: 1 });
    
    res.status(200).json({ success: true, count: ingredients.length, data: ingredients });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const restockIngredient = async (req, res) => {
  try {
    const { quantity } = req.body;
    if (!quantity || quantity <= 0) {
      return res.status(400).json({ message: "Valid quantity is required" });
    }
    
    const ingredient = await Inventory.findById(req.params.id);
    if (!ingredient) return res.status(404).json({ message: "Ingredient not found" });
    if (ingredient.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    
    ingredient.quantity += quantity;
    await ingredient.save();
    
    res.status(200).json({ success: true, message: "Ingredient restocked successfully", data: ingredient });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// Add to vendorController.js

// Get earnings summary
const getEarningsSummary = async (req, res) => {
  try {
    const vendorId = req.user._id;
    
    // Get all delivered orders
    const deliveredOrders = await Order.find({
      vendor: vendorId,
      status: "delivered"
    });
    
    const totalEarnings = deliveredOrders.reduce((sum, order) => {
      return sum + (order.pricing?.totalAmount || order.totalAmount || 0);
    }, 0);
    
    // Today's earnings
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayOrders = deliveredOrders.filter(o => new Date(o.createdAt) >= today);
    const todayEarnings = todayOrders.reduce((sum, o) => sum + (o.pricing?.totalAmount || o.totalAmount || 0), 0);
    
    // This week's earnings
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const weekOrders = deliveredOrders.filter(o => new Date(o.createdAt) >= weekStart);
    const weekEarnings = weekOrders.reduce((sum, o) => sum + (o.pricing?.totalAmount || o.totalAmount || 0), 0);
    
    // This month's earnings
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const monthOrders = deliveredOrders.filter(o => new Date(o.createdAt) >= monthStart);
    const monthEarnings = monthOrders.reduce((sum, o) => sum + (o.pricing?.totalAmount || o.totalAmount || 0), 0);
    
    // Payout stats
    const payouts = await Payout.find({ vendor: vendorId });
    const pendingPayout = payouts
      .filter(p => p.status === "pending")
      .reduce((sum, p) => sum + p.amount, 0);
    const completedPayout = payouts
      .filter(p => p.status === "paid")
      .reduce((sum, p) => sum + p.amount, 0);
    
    res.json({
      success: true,
      data: {
        todayEarnings,
        weekEarnings,
        monthEarnings,
        totalEarnings,
        pendingPayout,
        completedPayout
      }
    });
  } catch (error) {
    console.error("Error in getEarningsSummary:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      data: {
        todayEarnings: 0,
        weekEarnings: 0,
        monthEarnings: 0,
        totalEarnings: 0,
        pendingPayout: 0,
        completedPayout: 0
      }
    });
  }
};

// Get revenue trend with period filter
const getRevenueTrend = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { period = "week" } = req.query;
    
    let startDate;
    let groupFormat;
    
    switch(period) {
      case "week":
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };
        break;
      case "month":
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
        groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };
        break;
      case "year":
        startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 12);
        groupFormat = { $dateToString: { format: "%Y-%m", date: "$createdAt" } };
        break;
      default:
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };
    }
    
    const trend = await Order.aggregate([
      {
        $match: {
          vendor: new mongoose.Types.ObjectId(vendorId),
          status: "delivered",
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: groupFormat,
          revenue: { $sum: { $ifNull: ["$pricing.totalAmount", "$totalAmount"] } },
          orders: { $sum: 1 }
        }
      },
      { $sort: { "_id": 1 } }
    ]);
    
    const formattedTrend = trend.map(item => ({
      date: item._id,
      revenue: item.revenue,
      orders: item.orders
    }));
    
    res.json({
      success: true,
      data: formattedTrend
    });
  } catch(error) {
    console.error("Error in getRevenueTrend:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      data: []
    });
  }
};

// Get payout history
const getPayoutHistory = async (req, res) => {
  try {
    const payouts = await Payout.find({ vendor: req.user._id })
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: payouts
    });
  } catch(error) {
    console.error("Error in getPayoutHistory:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      data: []
    });
  }
};
const getTransactionBreakdown = async (req, res) => {
  try {
    const payout = await Payout.findById(req.params.id);
    if (!payout) return res.status(404).json({ message: "Payout not found" });
    if (payout.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    
    const orders = await Order.find({ _id: { $in: payout.orders } });
    const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    const platformFee = totalRevenue * 0.1;
    const tax = totalRevenue * 0.05;
    const netPayout = totalRevenue - platformFee - tax;
    
    res.status(200).json({
      success: true,
      data: { totalRevenue, platformFee, tax, netPayout, orders }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// ==================== REVIEW CONTROLLERS ====================

// Get vendor reviews with pagination and filters
const getVendorReviews = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { page = 1, limit = 20, rating } = req.query;
    
    const query = { vendor: vendorId };
    if (rating && rating !== "all") {
      query.rating = parseInt(rating);
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [reviews, total] = await Promise.all([
      Review.find(query)
        .populate("user", "name email avatar")
        .populate("order", "orderId totalAmount")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Review.countDocuments(query)
    ]);
    
    res.json({
      success: true,
      data: reviews,
      count: reviews.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    console.error("Error in getVendorReviews:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      data: []
    });
  }
};

// Get review summary (ratings distribution)
const getReviewSummary = async (req, res) => {
  try {
    const vendorId = req.user._id;
    
    // Get average rating and total count
    const ratingData = await Review.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId) } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 }
        }
      }
    ]);
    
    // Get rating distribution
    const distribution = await Review.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId) } },
      {
        $group: {
          _id: "$rating",
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } }
    ]);
    
    const distributionObj = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    distribution.forEach(item => {
      distributionObj[item._id] = item.count;
    });
    
    res.json({
      success: true,
      data: {
        averageRating: ratingData[0]?.avgRating || 0,
        totalReviews: ratingData[0]?.totalReviews || 0,
        distribution: distributionObj
      }
    });
  } catch (error) {
    console.error("Error in getReviewSummary:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      data: {
        averageRating: 0,
        totalReviews: 0,
        distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
      }
    });
  }
};

// Reply to a review
const replyToReview = async (req, res) => {
  try {
    const { reply } = req.body;
    const reviewId = req.params.id;
    const vendorId = req.user._id;
    
    if (!reply || reply.trim() === "") {
      return res.status(400).json({ 
        success: false, 
        message: "Reply message is required" 
      });
    }
    
    const review = await Review.findById(reviewId);
    
    if (!review) {
      return res.status(404).json({ 
        success: false, 
        message: "Review not found" 
      });
    }
    
    // Check if this review belongs to the vendor
    if (review.vendor.toString() !== vendorId.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: "Not authorized to reply to this review" 
      });
    }
    
    await review.addReply(reply.trim());
    
    // Send notification to customer
    await createNotification({
      userId: review.user,
      title: "Vendor Replied to Your Review",
      message: `The vendor has responded to your review: "${reply.substring(0, 100)}${reply.length > 100 ? '...' : ''}"`,
      type: "review"
    });
    
    res.json({
      success: true,
      message: "Reply added successfully",
      data: review
    });
  } catch (error) {
    console.error("Error in replyToReview:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

// Edit/Update review reply
const editReviewReply = async (req, res) => {
  try {
    const { reply } = req.body;
    const reviewId = req.params.id;
    const vendorId = req.user._id;
    
    if (!reply || reply.trim() === "") {
      return res.status(400).json({ 
        success: false, 
        message: "Reply message is required" 
      });
    }
    
    const review = await Review.findById(reviewId);
    
    if (!review) {
      return res.status(404).json({ 
        success: false, 
        message: "Review not found" 
      });
    }
    
    if (review.vendor.toString() !== vendorId.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: "Not authorized" 
      });
    }
    
    if (!review.reply) {
      return res.status(400).json({ 
        success: false, 
        message: "No reply exists to update" 
      });
    }
    
    review.reply = reply.trim();
    review.replyCreatedAt = new Date();
    await review.save();
    
    res.json({
      success: true,
      message: "Reply updated successfully",
      data: review
    });
  } catch (error) {
    console.error("Error in editReviewReply:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

// Delete review reply
const deleteReviewReply = async (req, res) => {
  try {
    const reviewId = req.params.id;
    const vendorId = req.user._id;
    
    const review = await Review.findById(reviewId);
    
    if (!review) {
      return res.status(404).json({ 
        success: false, 
        message: "Review not found" 
      });
    }
    
    if (review.vendor.toString() !== vendorId.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: "Not authorized" 
      });
    }
    
    if (!review.reply) {
      return res.status(400).json({ 
        success: false, 
        message: "No reply to delete" 
      });
    }
    
    await review.deleteReply();
    
    res.json({
      success: true,
      message: "Reply deleted successfully"
    });
  } catch (error) {
    console.error("Error in deleteReviewReply:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};
// ==================== PROFILE MANAGEMENT ====================
// controllers/vendorController.js - getProfile
const getProfile = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id).select("-password");
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    
    // Fetch restaurant data safely
    let restaurantData = null;
    const restaurantId = vendor.restaurantId || vendor.restaurant;
    if (restaurantId) {
      try {
        restaurantData = await Restaurant.findById(restaurantId);
      } catch (err) {
        console.log("Restaurant not found:", err.message);
      }
    }
    
    res.status(200).json({
      success: true,
      data: {
        basicInfo: { 
          name: vendor.name, 
          email: vendor.email, 
          role: vendor.role,
          phone: vendor.phone || ""
        },
        restaurantInfo: {
          restaurantName: vendor.restaurantName || "",
          cuisine: vendor.cuisine || "",
          address: vendor.address || "",
          city: vendor.city || "",
          pincode: vendor.pincode || "",
          logo: vendor.logo || "",
          isOpen: vendor.isOpen !== false,
          businessType: vendor.businessType || "restaurant",
          type: vendor.type || (vendor.businessType === "cloud_kitchen" ? "Cloud Kitchen" : "Restaurant"),
          subscriptionTier: vendor.subscriptionTier || "free",
          subscriptionStatus: vendor.subscriptionStatus || "trial",
          isApproved: vendor.isApproved !== false,
          rejectionReason: vendor.rejectionReason || null
        },
        restaurant: restaurantData,
        deliverySettings: vendor.deliverySettings || {},
        bankDetails: vendor.bankDetails || {},
        operatingHours: vendor.operatingHours || {},
        features: vendor.features || {}
      }
    });
  } catch (error) {
    console.error("Error in getProfile:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      data: {
        basicInfo: { name: req.user.name, email: req.user.email, role: req.user.role },
        restaurantInfo: { businessType: "restaurant", isApproved: false }
      }
    });
  }
};
const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, restaurantName, cuisine, address, businessType } = req.body;
    
    const updatedData = { name, restaurantName, cuisine, address };
    if (businessType) updatedData.businessType = businessType;
    
    if (req.fileData) {
      updatedData.profilePic = req.fileData.imageUrl;
      updatedData.cloudinary_id = req.fileData.public_id;
    }
    
    const user = await User.findByIdAndUpdate(userId, updatedData, { new: true }).select("-password");
    res.status(200).json({ message: "Profile updated", user });
  } catch (error) {
    console.error(error);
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
    
    res.status(200).json({
      success: true,
      message: `Restaurant is now ${vendor.isOpen ? "Open" : "Closed"}`,
      data: { isOpen: vendor.isOpen }
    });
  } catch (error) {
    console.error("Error toggling vendor status:", error);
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
    const finalStatus = vendor.isOpen && autoOpenStatus;
    const nextOpen = getNextOpeningTime(vendor);
    
    res.status(200).json({
      success: true,
      data: { isOpen: vendor.isOpen, autoOpenStatus, finalStatus, nextOpen }
    });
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
    
    const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    for (const day of days) {
      const hours = operatingHours[day];
      if (hours) {
        if (hours.isOpen && (!hours.open || !hours.close)) {
          return res.status(400).json({ message: `${day} must have open and close time` });
        }
        if (hours.open >= hours.close) {
          return res.status(400).json({ message: `${day} opening time must be before closing time` });
        }
      }
    }
    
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
    
    const validDays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    if (!validDays.includes(day.toLowerCase())) {
      return res.status(400).json({ message: "Invalid day" });
    }
    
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
    const exists = vendor.holidays.find(h => new Date(h.date).toDateString() === new Date(date).toDateString());
    if (exists) return res.status(400).json({ message: "Holiday already exists" });
    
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
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.status(200).json({ success: true, notifications });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    
    notification.isRead = true;
    await notification.save();
    res.status(200).json({ success: true, notification });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== SETTINGS ====================

const getSettings = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id).select("settings");
    res.status(200).json({
      success: true,
      settings: vendor?.settings || { darkMode: false, notifications: true }
    });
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
    const vendorId = req.user._id;
    const complaints = await Complaint.find({ vendor: vendorId })
      .populate('customer', 'name email phone avatar')
      .populate('order', 'orderId totalAmount items createdAt')
      .sort({ createdAt: -1 });
    
    res.json({ success: true, data: complaints, count: complaints.length });
  } catch (error) {
    console.error("Error in getVendorComplaints:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const sendComplaintMessage = async (req, res) => {
  try {
    const { message, isOffer, offerDetails } = req.body;
    const complaintId = req.params.id;
    const vendorId = req.user._id;
    
    const complaint = await Complaint.findById(complaintId);
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
    if (complaint.vendor.toString() !== vendorId.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    const messageObj = {
      sender: vendorId,
      senderRole: "vendor",
      message: message.trim(),
      isOffer: isOffer || false,
      read: false,
      createdAt: new Date()
    };
    
    if (isOffer && offerDetails) messageObj.offerDetails = offerDetails;
    complaint.messages.push(messageObj);
    
    if (isOffer && complaint.status === 'pending') complaint.status = 'in_review';
    await complaint.save();
    
    await createNotification({
      userId: complaint.customer,
      title: "New Update on Your Complaint",
      message: `Vendor has responded to your complaint: ${message.substring(0, 100)}`,
      type: "complaint"
    });
    
    res.json({ success: true, message: "Message sent successfully", data: complaint });
  } catch (error) {
    console.error("Error sending message:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const resolveComplaint = async (req, res) => {
  try {
    const complaintId = req.params.id;
    const vendorId = req.user._id;
    
    const complaint = await Complaint.findById(complaintId);
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
    if (complaint.vendor.toString() !== vendorId.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    if (complaint.status === 'resolved' || complaint.status === 'closed') {
      return res.status(400).json({ success: false, message: "Complaint is already resolved" });
    }
    
    complaint.status = "resolved";
    complaint.resolvedAt = new Date();
    await complaint.save();
    
    await createNotification({
      userId: complaint.customer,
      title: "Complaint Resolved",
      message: `Your complaint has been marked as resolved by the vendor.`,
      type: "complaint"
    });
    
    res.json({ success: true, message: "Complaint marked as resolved", data: complaint });
  } catch (error) {
    console.error("Error resolving complaint:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// controllers/vendorController.js - Fixed getCategories
const getCategories = async (req, res) => {
  try {
    console.log("=== getCategories called for vendor ===");
    console.log("Vendor ID:", req.user?._id);
    
    // Check if vendor exists
    if (!req.user || !req.user._id) {
      console.error("No vendor ID found in request");
      return res.status(401).json({
        success: false,
        message: "Unauthorized - No vendor found",
        count: 0,
        data: []
      });
    }
    
    // Get vendor to check business type
    const vendor = await User.findById(req.user._id).select('businessType');
    
    if (!vendor) {
      console.error("Vendor not found in database");
      return res.status(404).json({
        success: false,
        message: "Vendor not found",
        count: 0,
        data: []
      });
    }
    
    console.log("Vendor business type:", vendor.businessType);
    
    // Cloud Kitchen vendors don't use categories
    if (vendor.businessType === 'cloud_kitchen') {
      console.log("Cloud kitchen vendor - returning empty categories");
      return res.status(200).json({
        success: true,
        count: 0,
        data: []
      });
    }
    
    // For Restaurant vendors - fetch ALL admin-created categories
    // Categories where vendor field does NOT exist (admin created)
    let categories = await Category.find({ 
      vendor: { $exists: false }  // Only admin-created categories
    }).sort({ order: 1, name: 1 });
    
    console.log(`Found ${categories.length} total admin categories`);
    
    // Filter active categories if isActive field exists
    const activeCategories = categories.filter(cat => cat.isActive !== false);
    
    console.log(`Active categories: ${activeCategories.length}`);
    
    // Return active categories, or all if none active
    const finalCategories = activeCategories.length > 0 ? activeCategories : categories;
    
    res.status(200).json({
      success: true,
      count: finalCategories.length,
      data: finalCategories
    });
    
  } catch (error) {
    console.error("Error in getCategories:", error);
    // Return 500 status for server errors
    res.status(500).json({ 
      success: false, 
      message: error.message || "Failed to fetch categories",
      count: 0,
      data: []
    });
  }
};
const getComplaintDetails = async (req, res) => {
  try {
    const complaintId = req.params.id;
    const vendorId = req.user._id;
    
    const complaint = await Complaint.findById(complaintId)
      .populate('customer', 'name email phone avatar')
      .populate('order', 'orderId totalAmount items paymentMethod');
    
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
    if (complaint.vendor.toString() !== vendorId.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    res.json({ success: true, data: complaint });
  } catch (error) {
    console.error("Error fetching complaint details:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getComplaintStats = async (req, res) => {
  try {
    const vendorId = req.user._id;
    
    const totalComplaints = await Complaint.countDocuments({ vendor: vendorId });
    const pendingComplaints = await Complaint.countDocuments({ vendor: vendorId, status: 'pending' });
    const inReviewComplaints = await Complaint.countDocuments({ vendor: vendorId, status: 'in_review' });
    const resolvedComplaints = await Complaint.countDocuments({ vendor: vendorId, status: 'resolved' });
    const escalatedComplaints = await Complaint.countDocuments({ vendor: vendorId, status: 'escalated' });
    
    const issueStats = await Complaint.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId) } },
      { $group: { _id: "$issue", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    const resolutionTime = await Complaint.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId), status: 'resolved', resolvedAt: { $exists: true } } },
      { $project: { resolutionTime: { $subtract: ["$resolvedAt", "$createdAt"] } } },
      { $group: { _id: null, avgResolutionTime: { $avg: "$resolutionTime" } } }
    ]);
    
    const avgResolutionHours = resolutionTime[0]?.avgResolutionTime 
      ? Math.round(resolutionTime[0].avgResolutionTime / (1000 * 60 * 60)) : 0;
    
    res.json({
      success: true,
      data: {
        total: totalComplaints,
        pending: pendingComplaints,
        inReview: inReviewComplaints,
        resolved: resolvedComplaints,
        escalated: escalatedComplaints,
        issueBreakdown: issueStats,
        averageResolutionHours: avgResolutionHours,
        resolutionRate: totalComplaints > 0 ? Math.round((resolvedComplaints / totalComplaints) * 100) : 0
      }
    });
  } catch (error) {
    console.error("Error fetching complaint stats:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== SUBSCRIPTION (Cloud Kitchen Only) ====================
// controllers/vendorController.js - Add these functions

// Get all subscribers for this cloud kitchen
const getSubscribers = async (req, res) => {
  try {
    const vendorId = req.user.id;
    
    // Find all active/paused/cancelled subscriptions for this vendor's kitchen
    const subscriptions = await Subscription.find({ 
      kitchen: vendorId,  // or kitchenId depending on your schema
      status: { $in: ["active", "paused", "cancelled"] }
    })
    .populate("user", "name email phone avatar")
    .sort({ createdAt: -1 });
    
    console.log(`Found ${subscriptions.length} subscriptions for vendor ${vendorId}`);
    
    res.json({ 
      success: true, 
      data: subscriptions,
      count: subscriptions.length
    });
    
  } catch (error) {
    console.error("Error fetching subscribers:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single subscriber details
const getSubscriberById = async (req, res) => {
  try {
    const subscription = await Subscription.findById(req.params.id)
      .populate("user", "name email phone avatar address")
      .populate("kitchen", "name address phone");
    
    if (!subscription) {
      return res.status(404).json({ success: false, message: "Subscription not found" });
    }
    
    // Check if this subscription belongs to this vendor
    if (subscription.kitchen.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    res.json({ success: true, data: subscription });
    
  } catch (error) {
    console.error("Error fetching subscriber:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get subscription meals/delivery schedule for a subscriber
const getSubscriberMeals = async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;
    
    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return res.status(404).json({ success: false, message: "Subscription not found" });
    }
    
    // Check authorization
    if (subscription.kitchen.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    // Get meals for this subscription (if you have SubscriptionMeal model)
    let meals = [];
    try {
      const SubscriptionMeal = require("../models/SubscriptionMeal");
      const query = { subscription: id };
      if (startDate && endDate) {
        query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
      }
      meals = await SubscriptionMeal.find(query).sort({ date: 1, slot: 1 });
    } catch (error) {
      console.log("SubscriptionMeal model not found, returning empty meals");
    }
    
    res.json({ 
      success: true, 
      data: {
        subscription,
        meals,
        upcomingMeals: meals.filter(m => new Date(m.date) >= new Date() && m.status === "pending")
      }
    });
    
  } catch (error) {
    console.error("Error fetching subscriber meals:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update subscription status (pause/resume/cancel)
const updateSubscriptionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body; // 'pause', 'resume', 'cancel'
    
    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return res.status(404).json({ success: false, message: "Subscription not found" });
    }
    
    // Check authorization
    if (subscription.kitchen.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    
    let newStatus = subscription.status;
    let message = "";
    
    switch(action) {
      case "pause":
        if (subscription.status === "active") {
          newStatus = "paused";
          subscription.pausedAt = new Date();
          message = "Subscription paused successfully";
        }
        break;
      case "resume":
        if (subscription.status === "paused") {
          newStatus = "active";
          subscription.resumedAt = new Date();
          message = "Subscription resumed successfully";
        }
        break;
      case "cancel":
        if (subscription.status !== "cancelled") {
          newStatus = "cancelled";
          subscription.cancelledAt = new Date();
          message = "Subscription cancelled successfully";
        }
        break;
      default:
        return res.status(400).json({ success: false, message: "Invalid action" });
    }
    
    subscription.status = newStatus;
    await subscription.save();
    
    // Send notification to customer
    try {
      await Notification.create({
        user: subscription.user,
        title: `Subscription ${action === "pause" ? "Paused" : action === "resume" ? "Resumed" : "Cancelled"}`,
        message: `Your subscription has been ${action === "pause" ? "paused" : action === "resume" ? "resumed" : "cancelled"} by the kitchen.`,
        type: "subscription",
        isRead: false,
        metadata: { subscriptionId: subscription._id }
      });
    } catch (notifError) {
      console.error("Notification error:", notifError.message);
    }
    
    res.json({ success: true, message, data: subscription });
    
  } catch (error) {
    console.error("Error updating subscription:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const getSubscriptionPlans = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    
    if (vendor.businessType !== 'cloud_kitchen') {
      return res.status(403).json({
        success: false,
        message: "Subscriptions are only available for cloud kitchens"
      });
    }
    
    const plans = await SubscriptionPlan.find({ isActive: true }).sort({ 'price.monthly': 1 });
    
    res.json({
      success: true,
      data: plans,
      currentSubscription: {
        tier: vendor.subscriptionTier,
        status: vendor.subscriptionStatus,
        endDate: vendor.subscriptionEndDate
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const subscribeToPlan = async (req, res) => {
  try {
    const { planId, duration } = req.body;
    const vendorId = req.user._id;
    
    const vendor = await User.findById(vendorId);
    if (vendor.businessType !== 'cloud_kitchen') {
      return res.status(403).json({ success: false, message: "Only cloud kitchens can subscribe to plans" });
    }
    
    const plan = await SubscriptionPlan.findById(planId);
    if (!plan) return res.status(404).json({ success: false, message: "Plan not found" });
    
    const amount = duration === 'yearly' ? plan.price.yearly : plan.price.monthly;
    const durationMonths = duration === 'yearly' ? 12 : 1;
    
    const razorpayOrder = await razorpay.orders.create({
      amount: amount * 100,
      currency: 'INR',
      receipt: `sub_${vendorId}_${Date.now()}`,
      notes: { vendorId: vendorId.toString(), planId, duration }
    });
    
    req.session.tempSubscription = {
      planId: plan._id,
      planName: plan.name,
      duration,
      amount,
      startDate: new Date(),
      endDate: new Date(Date.now() + durationMonths * 30 * 24 * 60 * 60 * 1000),
      features: plan.features,
      commissionRate: plan.commissionRate
    };
    
    res.json({ success: true, orderId: razorpayOrder.id, amount, key: process.env.RAZORPAY_KEY_ID });
  } catch (error) {
    console.error('Subscription error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const verifySubscription = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const vendorId = req.user._id;
    
    const crypto = require('crypto');
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');
    
    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: "Invalid signature" });
    }
    
    const tempSub = req.session.tempSubscription;
    if (!tempSub) return res.status(400).json({ success: false, message: "No pending subscription" });
    
    const vendor = await User.findById(vendorId);
    vendor.subscriptionTier = tempSub.planName.toLowerCase();
    vendor.subscriptionStatus = 'active';
    vendor.subscriptionStartDate = tempSub.startDate;
    vendor.subscriptionEndDate = tempSub.endDate;
    vendor.commissionRate = tempSub.commissionRate;
    vendor.features = {
      analytics: tempSub.features.analyticsAccess,
      bulkOperations: tempSub.features.bulkOperations,
      advancedReports: tempSub.features.advancedReports,
      apiAccess: tempSub.features.apiAccess,
      prioritySupport: tempSub.features.prioritySupport,
      multipleBranches: tempSub.features.multipleBranches > 1
    };
    vendor.maxConcurrentOrders = tempSub.features.maxOrdersPerDay;
    await vendor.save();
    
    await Subscription.create({
      user: vendorId,
      plan: tempSub.planId,
      planName: tempSub.planName,
      duration: tempSub.duration,
      amount: tempSub.amount,
      startDate: tempSub.startDate,
      endDate: tempSub.endDate,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      status: 'active'
    });
    
    await createNotification({
      userId: vendorId,
      title: "Subscription Activated",
      message: `Your ${tempSub.planName} plan has been activated successfully!`,
      type: "subscription"
    });
    
    delete req.session.tempSubscription;
    
    res.json({
      success: true,
      message: "Subscription activated successfully",
      data: { tier: vendor.subscriptionTier, endDate: vendor.subscriptionEndDate, features: vendor.features }
    });
  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const checkSubscription = async (req, res, next) => {
  try {
    const vendor = await User.findById(req.user._id);
    
    if (vendor.businessType !== 'cloud_kitchen') return next();
    
    if (vendor.subscriptionStatus !== 'active' || (vendor.subscriptionEndDate && new Date() > vendor.subscriptionEndDate)) {
      if (vendor.subscriptionEndDate && new Date() > vendor.subscriptionEndDate) {
        vendor.subscriptionStatus = 'expired';
        await vendor.save();
      }
      
      return res.status(403).json({
        success: false,
        message: "Subscription required. Please activate a plan to continue.",
        requiresSubscription: true
      });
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
    
    if (vendor.businessType !== 'cloud_kitchen') {
      return res.status(403).json({ success: false, message: "Only cloud kitchens can access subscription stats" });
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayOrders = await Order.countDocuments({ vendor: vendorId, createdAt: { $gte: today } });
    const menuCount = await MenuItem.countDocuments({ vendor: vendorId });
    const daysRemaining = vendor.subscriptionEndDate ? Math.ceil((vendor.subscriptionEndDate - new Date()) / (1000 * 60 * 60 * 24)) : 0;
    
    res.json({
      success: true,
      data: {
        tier: vendor.subscriptionTier,
        status: vendor.subscriptionStatus,
        daysRemaining: daysRemaining > 0 ? daysRemaining : 0,
        usage: {
          ordersToday: todayOrders,
          maxOrdersPerDay: vendor.maxConcurrentOrders,
          menuItems: menuCount,
          features: vendor.features
        },
        endDate: vendor.subscriptionEndDate,
        autoRenew: vendor.autoRenew || false
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const cancelSubscription = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    
    if (vendor.businessType !== 'cloud_kitchen') {
      return res.status(403).json({ success: false, message: "Only cloud kitchens can cancel subscriptions" });
    }
    
    vendor.subscriptionStatus = 'cancelled';
    vendor.autoRenew = false;
    await vendor.save();
    
    await createNotification({
      userId: vendorId,
      title: "Subscription Cancelled",
      message: "Your subscription has been cancelled. You'll have access until the end of your billing period.",
      type: "subscription"
    });
    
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
    
    if (!vendor.features?.analytics) {
      return res.status(403).json({ success: false, message: "Upgrade your plan to access analytics" });
    }
    
    const branches = await User.find({ parentVendor: vendorId, businessType: 'cloud_kitchen' });
    const branchIds = [vendorId, ...branches.map(b => b._id)];
    
    const stats = await Order.aggregate([
      { $match: { vendor: { $in: branchIds } } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
          totalOrders: { $sum: 1 },
          avgOrderValue: { $avg: "$totalAmount" }
        }
      }
    ]);
    
    const branchStats = await Promise.all(branches.map(async (branch) => {
      const orders = await Order.find({ vendor: branch._id });
      return {
        branchId: branch._id,
        branchName: branch.restaurantName,
        orderCount: orders.length,
        revenue: orders.reduce((sum, o) => sum + o.totalAmount, 0)
      };
    }));
    
    res.json({
      success: true,
      data: {
        overall: stats[0] || { totalRevenue: 0, totalOrders: 0, avgOrderValue: 0 },
        branchBreakdown: branchStats,
        subscriptionTier: vendor.subscriptionTier,
        features: vendor.features
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBulkAnalytics = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor.features?.advancedReports) {
      return res.status(403).json({ success: false, message: "Advanced reports require Premium or Enterprise plan" });
    }
    
    res.json({ success: true, data: { message: "Bulk analytics available for premium users" } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMultiBranchOrders = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    
    if (!vendor.features?.multipleBranches) {
      return res.status(403).json({ success: false, message: "Multi-branch management requires Enterprise plan" });
    }
    
    const branches = await User.find({ parentVendor: vendorId });
    const branchIds = [vendorId, ...branches.map(b => b._id)];
    
    const orders = await Order.find({ vendor: { $in: branchIds } }).populate('vendor', 'restaurantName');
    res.json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getInventoryAcrossBranches = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const branches = await User.find({ parentVendor: vendorId });
    const branchIds = [vendorId, ...branches.map(b => b._id)];
    
    const inventory = await Inventory.find({ vendor: { $in: branchIds } }).populate('vendor', 'restaurantName');
    
    const groupedInventory = inventory.reduce((acc, item) => {
      if (!acc[item.name]) {
        acc[item.name] = { name: item.name, totalQuantity: 0, branches: [] };
      }
      acc[item.name].totalQuantity += item.quantity;
      acc[item.name].branches.push({
        branch: item.vendor.restaurantName,
        quantity: item.quantity,
        threshold: item.threshold
      });
      return acc;
    }, {});
    
    res.json({ success: true, data: Object.values(groupedInventory) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAdvancedReports = async (req, res) => {
  try {
    const vendor = await User.findById(req.user._id);
    if (!vendor.features?.advancedReports) {
      return res.status(403).json({ success: false, message: "Advanced reports require Premium or Enterprise plan" });
    }
    
    res.json({ success: true, message: "Report generation started" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== UTILITY FUNCTIONS ====================

const checkOrders = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const pendingOrders = await Order.countDocuments({
      vendor: vendorId,
      status: { $in: ["pending", "confirmed"] }
    });
    
    res.json({ success: true, pendingOrders, hasOrders: pendingOrders > 0 });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createRestaurantForVendor = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    
    if (vendor.restaurantId || vendor.restaurant) {
      return res.json({ success: true, message: "Vendor already has a restaurant", restaurantId: vendor.restaurantId || vendor.restaurant });
    }
    
    const restaurant = await Restaurant.create({
      name: vendor.restaurantName || `${vendor.name}'s Restaurant`,
      owner: vendorId,
      cuisine: vendor.cuisine || "Multi-Cuisine",
      address: vendor.address || "Address not set",
      city: vendor.city || "Unknown",
      pincode: vendor.pincode || "000000",
      phone: vendor.phone || "",
      email: vendor.email,
      isActive: true,
      isOpen: true
    });
    
    vendor.restaurantId = restaurant._id;
    vendor.restaurant = restaurant._id;
    await vendor.save();
    
    res.json({ success: true, message: "Restaurant created successfully", data: { restaurantId: restaurant._id, restaurant } });
  } catch (error) {
    console.error("Error creating restaurant:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const debugMenuItems = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    const menuItems = await MenuItem.find({ vendor: vendorId }).populate('category', 'name').lean();
    
    res.json({
      success: true,
      data: {
        vendorId,
        restaurantId: vendor.restaurantId,
        menuCount: menuItems.length,
        menuItems: menuItems.map(item => ({
          id: item._id,
          name: item.name,
          restaurant: item.restaurant,
          category: item.category?.name,
          isAvailable: item.isAvailable
        }))
      }
    });
  } catch (error) {
    console.error("Debug error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const debugMenuAndRestaurant = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId).select('restaurantName restaurantId restaurant email');
    const menuItems = await MenuItem.find({ vendor: vendorId }).populate('category', 'name').lean();
    
    const itemsWithRestaurant = menuItems.filter(item => item.restaurant);
    const itemsWithoutRestaurant = menuItems.filter(item => !item.restaurant);
    
    res.json({
      success: true,
      data: {
        vendor: { id: vendorId, restaurantId: vendor.restaurantId, restaurantName: vendor.restaurantName, email: vendor.email },
        menuStats: { total: menuItems.length, withRestaurant: itemsWithRestaurant.length, withoutRestaurant: itemsWithoutRestaurant.length },
        menuItems: menuItems.map(item => ({
          id: item._id, name: item.name, vendor: item.vendor, restaurant: item.restaurant, category: item.category?.name, isAvailable: item.isAvailable
        }))
      }
    });
  } catch (error) {
    console.error("Debug error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Placeholder functions for restaurant dashboard (regular restaurants)
const getRestaurantDashboard = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    const todayOrders = await Order.countDocuments({ vendor: vendorId, createdAt: { $gte: todayStart } });
    const todayRevenue = await Order.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId), status: "delivered", createdAt: { $gte: todayStart } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);
    
    res.json({
      success: true,
      data: {
        todayOrders,
        todayRevenue: todayRevenue[0]?.total || 0,
        restaurantName: vendor.restaurantName,
        isOpen: vendor.isOpen
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBasicAnalytics = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const weeklyOrders = await Order.aggregate([
      { $match: { vendor: new mongoose.Types.ObjectId(vendorId), createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $dayOfWeek: "$createdAt" }, count: { $sum: 1 } } }
    ]);
    
    res.json({ success: true, data: weeklyOrders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getSimpleReports = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const monthlyOrders = await Order.countDocuments({
      vendor: vendorId,
      createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) }
    });
    
    res.json({ success: true, data: { monthlyOrders } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Dummy functions for customer subscription (to be implemented)
const getVendorSubscriptions = async (req, res) => {
  res.json({ success: true, data: [] });
};

const cancelCustomerSubscription = async (req, res) => {
  res.json({ success: true, message: "Not implemented yet" });
};

const placeOrder = async (req, res) => {
  res.json({ success: true, message: "Use customer order endpoint" });
};

const handleToggleStatus = async (req, res) => {
  await toggleVendorStatus(req, res);
};
// ==================== ANALYTICS CONTROLLERS ====================

const getAnalytics = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { period = "7" } = req.query;
    const days = parseInt(period);
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    // Get all orders in period
    const orders = await Order.find({
      vendor: vendorId,
      createdAt: { $gte: startDate }
    });
    
    // Calculate stats
    const totalOrders = orders.length;
    const deliveredOrders = orders.filter(o => o.status === "delivered");
    const cancelledOrders = orders.filter(o => o.status === "cancelled");
    const totalRevenue = deliveredOrders.reduce((sum, o) => sum + (o.pricing?.totalAmount || o.totalAmount || 0), 0);
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const completionRate = totalOrders > 0 ? (deliveredOrders.length / totalOrders) * 100 : 0;
    
    // Status breakdown
    const statusBreakdown = {};
    orders.forEach(order => {
      const status = order.status || "pending";
      statusBreakdown[status] = (statusBreakdown[status] || 0) + 1;
    });
    
    // Daily revenue
    const dailyRevenueMap = new Map();
    deliveredOrders.forEach(order => {
      const date = order.createdAt.toISOString().split("T")[0];
      const amount = order.pricing?.totalAmount || order.totalAmount || 0;
      dailyRevenueMap.set(date, (dailyRevenueMap.get(date) || 0) + amount);
    });
    
    const dailyRevenue = Array.from(dailyRevenueMap.entries())
      .map(([date, revenue]) => ({ date, revenue }))
      .sort((a, b) => a.date.localeCompare(b.date));
    
    res.json({
      success: true,
      data: {
        totalRevenue,
        totalOrders,
        deliveredOrders: deliveredOrders.length,
        cancelledOrders: cancelledOrders.length,
        completionRate: Math.round(completionRate),
        avgOrderValue: Math.round(avgOrderValue),
        statusBreakdown,
        dailyRevenue
      }
    });
  } catch (error) {
    console.error("Error in getAnalytics:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getPeakHours = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const orders = await Order.find({
      vendor: vendorId,
      createdAt: { $gte: thirtyDaysAgo }
    });
    
    // Count orders by hour
    const hourCount = new Array(24).fill(0);
    orders.forEach(order => {
      const hour = new Date(order.createdAt).getHours();
      hourCount[hour]++;
    });
    
    const peakHours = hourCount.map((count, hour) => ({
      hour,
      label: `${hour}:00`,
      orders: count
    })).filter(h => h.orders > 0).sort((a, b) => b.orders - a.orders);
    
    res.json({
      success: true,
      data: peakHours.slice(0, 8) // Top 8 peak hours
    });
  } catch (error) {
    console.error("Error in getPeakHours:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBestItems = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const topItems = await Order.aggregate([
      {
        $match: {
          vendor: new mongoose.Types.ObjectId(vendorId),
          createdAt: { $gte: thirtyDaysAgo },
          status: "delivered"
        }
      },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.menuItem",
          name: { $first: "$items.name" },
          quantity: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } }
        }
      },
      { $sort: { quantity: -1 } },
      { $limit: 10 }
    ]);
    
    // Populate item names if missing
    const populatedItems = await Promise.all(topItems.map(async (item) => {
      if (!item.name && item._id) {
        const menuItem = await MenuItem.findById(item._id);
        return { ...item, name: menuItem?.name || "Unknown Item" };
      }
      return item;
    }));
    
    res.json({
      success: true,
      data: populatedItems
    });
  } catch (error) {
    console.error("Error in getBestItems:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== COUPON CONTROLLERS ====================

const getVendorCoupons = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const vendor = await User.findById(vendorId);
    const restaurantId = vendor.restaurantId || vendor.restaurant;
    
    // Get coupons applicable to this vendor (admin created)
    const Coupon = require("../models/Coupon");
    const coupons = await Coupon.find({
      $or: [
        { restaurant: restaurantId },
        { restaurant: { $exists: false } },
        { isGlobal: true }
      ],
      isActive: true,
      $or: [
        { expiresAt: { $gt: new Date() } },
        { expiresAt: { $exists: false } }
      ]
    }).sort({ createdAt: -1 });
    
    // Get vendor's acceptance status from a vendor_coupons collection or from vendor settings
    // For now, assume all are not accepted by default
    const couponsWithAcceptance = coupons.map(coupon => ({
      ...coupon.toObject(),
      vendorAccepted: coupon.vendorAcceptances?.includes(vendorId) || false
    }));
    
    res.json({
      success: true,
      data: couponsWithAcceptance
    });
  } catch (error) {
    console.error("Error in getVendorCoupons:", error);
    res.status(500).json({ success: false, message: error.message, data: [] });
  }
};

const toggleCouponAcceptance = async (req, res) => {
  try {
    const { id } = req.params;
    const { accepted } = req.body;
    const vendorId = req.user._id;
    
    const Coupon = require("../models/Coupon");
    const coupon = await Coupon.findById(id);
    
    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }
    
    // Store acceptance in a separate collection or in coupon's vendorAcceptances array
    if (!coupon.vendorAcceptances) coupon.vendorAcceptances = [];
    
    if (accepted) {
      if (!coupon.vendorAcceptances.includes(vendorId)) {
        coupon.vendorAcceptances.push(vendorId);
      }
    } else {
      coupon.vendorAcceptances = coupon.vendorAcceptances.filter(
        id => id.toString() !== vendorId.toString()
      );
    }
    
    await coupon.save();
    
    res.json({
      success: true,
      message: accepted ? "Coupon activated" : "Coupon deactivated"
    });
  } catch (error) {
    console.error("Error in toggleCouponAcceptance:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== OFFER CONTROLLERS ====================

const getVendorOffers = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const Offer = require("../models/Offer");
    
    const offers = await Offer.find({ vendor: vendorId }).sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: offers
    });
  } catch (error) {
    console.error("Error in getVendorOffers:", error);
    res.status(500).json({ success: false, message: error.message, data: [] });
  }
};

const createOffer = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { title, description, discountPercent, validFrom, validTo, offerType, isActive } = req.body;
    
    const Offer = require("../models/Offer");
    
    const offer = await Offer.create({
      vendor: vendorId,
      title,
      description,
      discountPercent: Number(discountPercent),
      validFrom: validFrom ? new Date(validFrom) : new Date(),
      validTo: validTo ? new Date(validTo) : null,
      offerType,
      isActive: isActive !== false
    });
    
    res.status(201).json({
      success: true,
      data: offer,
      message: "Offer created successfully"
    });
  } catch (error) {
    console.error("Error in createOffer:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateOffer = async (req, res) => {
  try {
    const { id } = req.params;
    const vendorId = req.user._id;
    const updates = req.body;
    
    const Offer = require("../models/Offer");
    const offer = await Offer.findOne({ _id: id, vendor: vendorId });
    
    if (!offer) {
      return res.status(404).json({ success: false, message: "Offer not found" });
    }
    
    Object.assign(offer, updates);
    if (updates.discountPercent) offer.discountPercent = Number(updates.discountPercent);
    if (updates.validFrom) offer.validFrom = new Date(updates.validFrom);
    if (updates.validTo) offer.validTo = new Date(updates.validTo);
    
    await offer.save();
    
    res.json({
      success: true,
      data: offer,
      message: "Offer updated successfully"
    });
  } catch (error) {
    console.error("Error in updateOffer:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteOffer = async (req, res) => {
  try {
    const { id } = req.params;
    const vendorId = req.user._id;
    
    const Offer = require("../models/Offer");
    const offer = await Offer.findOneAndDelete({ _id: id, vendor: vendorId });
    
    if (!offer) {
      return res.status(404).json({ success: false, message: "Offer not found" });
    }
    
    res.json({
      success: true,
      message: "Offer deleted successfully"
    });
  } catch (error) {
    console.error("Error in deleteOffer:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== MENU PLAN CONTROLLERS ====================

const getMenuPlan = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const MenuPlan = require("../models/MenuPlan");
    
    let plan = await MenuPlan.findOne({ vendor: vendorId });
    
    if (!plan) {
      // Return empty plan structure
      const emptyPlan = {};
      const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
      days.forEach(day => {
        emptyPlan[day] = { lunch: [], dinner: [] };
      });
      return res.json({ success: true, data: emptyPlan });
    }
    
    res.json({ success: true, data: plan.plan });
  } catch (error) {
    console.error("Error in getMenuPlan:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const saveMenuPlan = async (req, res) => {
  try {
    const vendorId = req.user._id;
    const { plan } = req.body;
    
    const MenuPlan = require("../models/MenuPlan");
    
    await MenuPlan.findOneAndUpdate(
      { vendor: vendorId },
      { vendor: vendorId, plan },
      { upsert: true, new: true }
    );
    
    res.json({
      success: true,
      message: "Menu plan saved successfully"
    });
  } catch (error) {
    console.error("Error in saveMenuPlan:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== NOTIFICATION CONTROLLERS ====================

const markAllNotificationsRead = async (req, res) => {
  try {
    const vendorId = req.user._id;
    
    await Notification.updateMany(
      { user: vendorId, isRead: false },
      { $set: { isRead: true } }
    );
    
    res.json({
      success: true,
      message: "All notifications marked as read"
    });
  } catch (error) {
    console.error("Error in markAllNotificationsRead:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const createMenuItem = async (req, res) => {
  try {

    const { name, description, price, category, isveg, 
            preparationTime, isAvailable, mealSlot, dayOfWeek } = req.body;

    // ✅ Fetch vendor FIRST
    const vendor = await User.findById(req.user._id);
    const isCloudKitchen = vendor.businessType === 'cloud_kitchen';

    // ✅ Now safe to use vendor/isCloudKitchen in validations
    if (!name) {
      return res.status(400).json({ success: false, message: "Menu item name is required" });
    }

    if (!isCloudKitchen && (!price || price <= 0)) {
      return res.status(400).json({ success: false, message: "Valid price is required" });
    }

    // For restaurants, category is required
    if (!isCloudKitchen && !category) {
      return res.status(400).json({ success: false, message: "Category is required for restaurant items" });
    }
    console.log("=== CREATE MENU ITEM ===");
    console.log("Request body:", req.body);
    console.log("Request file:", req.file);

  
    

    // FIXED: Verify category exists - Check if it's a valid global category
    if (category) {
      // First check if it's a valid ObjectId
      if (!mongoose.Types.ObjectId.isValid(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID format"
        });
      }
      
      // Check if category exists AND is a global category (no vendor field)
      const categoryExists = await Category.findOne({ 
        _id: category,
        $or: [
          { vendor: { $exists: false } },  // Global admin category
          { vendor: null },                  // Another way to check
          { vendor: req.user._id }          // Or vendor's own category (if allowed)
        ]
      });
      
      if (!categoryExists) {
        // Log the attempted category for debugging
        console.log(`Category not found: ${category}`);
        
        // Get all available categories for debugging
        const availableCategories = await Category.find({ 
          vendor: { $exists: false } 
        }).select('_id name');
        console.log("Available categories:", availableCategories);
        
        return res.status(400).json({
          success: false,
          message: "Invalid category selected. Please select a valid category from the list.",
          availableCategories: availableCategories.map(c => ({ id: c._id, name: c.name }))
        });
      }
    }

    // Rest of your function remains the same...
    // Get or create restaurant
    let restaurantId = vendor.restaurantId || vendor.restaurant;
    
    if (!restaurantId) {
      const restaurant = await Restaurant.create({
        name: vendor.restaurantName || `${vendor.name}'s Restaurant`,
        owner: vendor._id,
        cuisine: vendor.cuisine || "Multi-Cuisine",
        address: vendor.address || "Address not set",
        city: vendor.city || "Unknown",
        pincode: vendor.pincode || "000000",
        phone: vendor.phone || "",
        email: vendor.email,
        isActive: true,
        isOpen: true
      });
      
      restaurantId = restaurant._id;
      vendor.restaurantId = restaurantId;
      vendor.restaurant = restaurantId;
      await vendor.save();
    }

    // Prepare menu data
    // ✅ REPLACE your existing menuData block in createMenuItem with this:

const menuData = {
  name: name.trim(),
  description: description || '',
  price: Number(price) || 0,          // cloud kitchen sends "0", that's fine
  vendor: req.user._id,
  restaurant: restaurantId,
  isAvailable: isAvailable === 'true' || isAvailable === true,
  isveg: isveg === 'true' || isveg === true,   // ✅ FIXED: was item.isveg
  preparationTime: preparationTime ? Number(preparationTime) : 30,
  mealSlot: mealSlot || 'lunch',               // ✅ ADDED
  dayOfWeek: dayOfWeek || 'daily',             // ✅ ADDED
  stock: -1,
};

    // Add category only if provided
    if (category && mongoose.Types.ObjectId.isValid(category)) {
      menuData.category = category;
    }

    // Handle image upload
    if (req.file) {
      // Your existing image upload logic
      if (process.env.VERCEL === '1' && req.file.buffer) {
        const uploadResult = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "menu-items" },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          stream.end(req.file.buffer);
        });
        menuData.image = uploadResult.secure_url;
      } else if (req.file.path) {
        menuData.image = req.file.path;
      }
    }

    const menuItem = await MenuItem.create(menuData);

    // Update category item count if category exists
    if (category && mongoose.Types.ObjectId.isValid(category)) {
      await Category.findByIdAndUpdate(category, {
        $inc: { itemCount: 1 }
      });
    }

    res.status(201).json({
      success: true,
      data: menuItem,
      message: "Menu item created successfully"
    });

  } catch (error) {
    console.error("Error in createMenuItem:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to create menu item"
    });
  }
};
// Add these functions if missing (they should be defined before exports):

const isRestaurantOpenNow = (vendor) => {
  const now = new Date();
  const currentDay = now.toLocaleString("en-US", { weekday: "long" }).toLowerCase();
  const currentTime = now.toTimeString().slice(0, 5);
  const todayHours = vendor.operatingHours?.[currentDay];
  if (!todayHours || !todayHours.isOpen) return false;
  return currentTime >= todayHours.open && currentTime <= todayHours.close;
};

const getNextOpeningTime = (vendor) => {
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const now = new Date();
  const todayIndex = now.getDay();
  
  for (let i = 0; i < 7; i++) {
    const index = (todayIndex + i) % 7;
    const day = days[index];
    const hours = vendor.operatingHours?.[day];
    if (hours && hours.isOpen && hours.open) {
      if (i === 0) {
        const currentTime = now.toTimeString().slice(0, 5);
        if (currentTime < hours.open) return `Today at ${hours.open}`;
      } else if (i === 1) {
        return `Tomorrow at ${hours.open}`;
      } else {
        return `${day.charAt(0).toUpperCase() + day.slice(1)} at ${hours.open}`;
      }
    }
  }
  return "Closed for now";
};
module.exports = {
  // Dashboard
  getOverview,
  getLiveOrders,
  getTopItems,
  getOrderStats,
  getWeeklyRevenue,
  
  // Orders
  getVendorOrders,
  getOrderDetail,
  acceptOrder,
  rejectOrder,
  startPreparing,
  markOrderReady,
  updatePrepTime,
  getOrderHistory,
  notifyDeliveryForPickup,
  getDeliveryStatus,
  reportDeliveryIssue,
  getDeliveryTrackingLink,
  cancelDeliveryAssignment,
  
  // Menu
  getMenu,
  getMenuItem,
  createMenuItem,  // Only ONE createMenuItem
  updateMenuItem,
  deleteMenuItem,
  toggleAvailability,
  updateMenuPrice,
  bulkMenuAvailability,
  
  // Categories
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  toggleCategoryVisibility,
  reorderCategories,
  getCategories,  // ADD THIS - was missing
  
  // Inventory
  addIngredient,
  getIngredients,
  updateIngredient,
  deleteIngredient,
  getLowStockIngredients,
  restockIngredient,
  
  // Analytics & Earnings
  getEarningsSummary,
  getRevenueTrend,
  getPayoutHistory,
  getTransactionBreakdown,
  
  // Reviews
  getVendorReviews,
  getReviewSummary,
  replyToReview,
  editReviewReply,
  deleteReviewReply,  // ADD THIS - was missing
  
  // Profile
  getProfile,
  updateProfile,
  updateVendorLogo,
  toggleVendorStatus,
  updateDeliverySettings,
  updateBankDetails,
  getOperatingHours,
  getRestaurantStatus,
  updateFullWeeklySchedule,
  updateSingleDayHours,
  setHoliday,
  
  // Notifications
  createNotification,
  getVendorNotifications,
  markNotificationRead,
  
  // Settings
  getSettings,
  updateSettings,
  
  // Complaints
  getVendorComplaints,
  sendComplaintMessage,
  resolveComplaint,
  getComplaintDetails,
  getComplaintStats,
  
  // Subscription (Cloud Kitchen)
  getSubscriptionPlans,
  subscribeToPlan,
  verifySubscription,
  checkSubscription,
  getSubscriptionStats,
  cancelSubscription,
  
  // Cloud Kitchen Specific
  getCloudKitchenDashboard,
  getBulkAnalytics,
  getMultiBranchOrders,
  getInventoryAcrossBranches,
  getAdvancedReports,
  
  // Restaurant Specific
  getRestaurantDashboard,
  getBasicAnalytics,
  getSimpleReports,
  
  // Utilities
  checkOrders,
  createRestaurantForVendor,
  debugMenuItems,
  debugMenuAndRestaurant,
  placeOrder,
  handleToggleStatus,
  
  // Legacy/Placeholders
  getVendorSubscriptions,
  cancelCustomerSubscription,
  isRestaurantOpenNow,
  getNextOpeningTime,
  getAnalytics,
  getPeakHours,
  getBestItems,
  getVendorCoupons,
  toggleCouponAcceptance,
  getVendorOffers,
  createOffer,
  updateOffer,
  deleteOffer,
  getMenuPlan,
  saveMenuPlan,
  markAllNotificationsRead,
  getSubscribers,
  getSubscriberById,
  getSubscriberMeals,
  updateSubscriptionStatus
};
