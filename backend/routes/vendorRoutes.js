const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const uploadToCloudinary = require("../middleware/uploadMiddleware");
const { protect, authorize } = require("../middleware/authMiddleware");
// FIXED: Remove customerController import here - sendComplaintMessage should come from vendorController
// const { checkOrders, sendComplaintMessage } = require("../controllers/customerController");

const {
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
  startPreparing,  // ADD THIS - was missing
  markOrderReady,
  updatePrepTime,
  getOrderHistory,
  notifyDeliveryForPickup,
  getDeliveryStatus,
  getDeliveryTrackingLink,
  reportDeliveryIssue,
  cancelDeliveryAssignment,
  
  // Menu
  getMenu,
  getMenuItem,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  toggleAvailability,
  updateMenuPrice,
  bulkMenuAvailability,
  
  // Categories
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
  getVendorNotifications,
  markNotificationRead,
  markAllNotificationsRead,  // ADD THIS - was missing
  
  // Settings
  getSettings,
  updateSettings,
  
  // Complaints
  getVendorComplaints,
  sendComplaintMessage,  // ADD THIS - should come from vendorController, not customerController
  getComplaintStats,
  getComplaintDetails,
  resolveComplaint,
  
  // Subscription (Cloud Kitchen)
  getSubscriptionPlans,
  subscribeToPlan,
  verifySubscription,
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
  checkOrders,  // ADD THIS - checkOrders from vendorController
  createRestaurantForVendor,
  debugMenuItems,
  
  // Analytics
  getAnalytics,  // ADD THIS
  getPeakHours,  // ADD THIS
  getBestItems,  // ADD THIS
  
  // Offers & Coupons
  getVendorCoupons,  // ADD THIS
  toggleCouponAcceptance,  // ADD THIS
  getVendorOffers,  // ADD THIS
  createOffer,  // ADD THIS
  updateOffer,  // ADD THIS
  deleteOffer,  // ADD THIS
  
  // Menu Plan
  getMenuPlan,  // ADD THIS
  saveMenuPlan,  // ADD THIS
  
  // Legacy
  getVendorSubscriptions,
  cancelCustomerSubscription,
  updateSubscriptionStatus,
  getSubscriberMeals,
  getSubscriberById,
  getSubscribers
} = require("../controllers/vendorController");

// ==================== MIDDLEWARE ====================
// All routes require vendor authentication
router.use(protect, authorize("vendor"));

// ==================== DASHBOARD ROUTES ====================
router.get("/overview", getOverview);
router.get("/live-orders", getLiveOrders);
router.get("/top-items", getTopItems);
router.get("/order-stats", getOrderStats);
router.get("/weekly-revenue", getWeeklyRevenue);

// ==================== ORDER MANAGEMENT ====================
router.get("/order/history", getOrderHistory);
router.get("/orders", getVendorOrders);
router.get("/orders/:id", getOrderDetail);
router.patch("/orders/:id/accept", acceptOrder);
router.patch("/orders/:id/reject", rejectOrder);
router.patch("/orders/:id/prepare", startPreparing);
router.patch("/orders/:id/ready", markOrderReady);
router.patch("/orders/:id/prep-time", updatePrepTime);
router.patch("/orders/:id/ready-for-pickup", notifyDeliveryForPickup);
router.get("/orders/:id/delivery-status", getDeliveryStatus);
router.get("/orders/delivery-tracking/:id", getDeliveryTrackingLink);
router.post("/orders/:id/delivery-issue", reportDeliveryIssue);
router.post("/orders/:id/cancel-delivery", cancelDeliveryAssignment);

// ==================== MENU MANAGEMENT ====================
router.get("/menu", getMenu);
router.get("/menu/:id", getMenuItem);
router.post("/menu", upload.single("image"), createMenuItem);
router.put("/menu/:id", upload.single("image"), updateMenuItem);
router.delete("/menu/:id", deleteMenuItem);
router.patch("/menu/:id/availability", toggleAvailability);
router.patch("/menu/:id/price", updateMenuPrice);
router.patch("/menu/bulk-availability", bulkMenuAvailability);

// ==================== CATEGORY MANAGEMENT ====================
router.post("/categories", createCategory);
router.get("/categories", getCategories);
router.patch("/categories/reorder", reorderCategories);
router.put("/categories/:id", updateCategory);
router.delete("/categories/:id", deleteCategory);
router.patch("/categories/:id/visibility", toggleCategoryVisibility);

// ==================== INVENTORY MANAGEMENT ====================
router.post("/inventory", addIngredient);
router.get("/inventory", getIngredients);
router.put("/inventory/:id", updateIngredient);
router.delete("/inventory/:id", deleteIngredient);
router.get("/inventory/low-stock", getLowStockIngredients);
router.patch("/inventory/:id/restock", restockIngredient);

// ==================== ANALYTICS & EARNINGS ====================
router.get("/earnings-summary", getEarningsSummary);
router.get("/revenue-trend", getRevenueTrend);

// ==================== PAYOUT MANAGEMENT ====================
router.get("/payout-history", getPayoutHistory);
router.get("/payout-history/:id/transactions", getTransactionBreakdown);

// ==================== REVIEW MANAGEMENT ====================
router.get("/reviews", getVendorReviews);
router.get("/reviews/summary", getReviewSummary);
router.post("/reviews/:id/reply", replyToReview);
router.put("/reviews/:id/reply", editReviewReply);
router.delete("/reviews/:id/reply", deleteReviewReply);  // MOVED to correct section

// ==================== PROFILE MANAGEMENT ====================
router.get("/profile", getProfile);
router.put("/profile", upload.single("image"), uploadToCloudinary, updateProfile);
router.patch("/profile/logo", upload.single("logo"), updateVendorLogo);
router.patch("/profile/status", toggleVendorStatus);
router.patch("/profile/delivery-settings", updateDeliverySettings);
router.patch("/profile/bank", updateBankDetails);

// ==================== OPERATING HOURS ====================
router.get("/profile/hours", getOperatingHours);
router.get("/profile/status", getRestaurantStatus);
router.put("/profile/hours", updateFullWeeklySchedule);
router.patch("/profile/hours/day", updateSingleDayHours);
router.post("/profile/holidays", setHoliday);

// ==================== NOTIFICATIONS ====================
router.get("/notifications", getVendorNotifications);
router.put("/notifications/:id/read", markNotificationRead);
router.put("/notifications/read-all", markAllNotificationsRead);  // MOVED to correct section

// ==================== SETTINGS ====================
router.get("/settings", getSettings);
router.put("/settings", updateSettings);

// ==================== COMPLAINT MANAGEMENT ====================
router.get("/complaints", getVendorComplaints);
router.get("/complaints/stats", getComplaintStats);
router.get("/complaints/:id", getComplaintDetails);
router.post("/complaints/:id/message", sendComplaintMessage);  // FIXED: Now using vendorController version
router.patch("/complaints/:id/resolve", resolveComplaint);

// ==================== SUBSCRIPTION (Cloud Kitchen Only) ====================
router.get("/subscription/plans", getSubscriptionPlans);
router.post("/subscription/subscribe", subscribeToPlan);
router.post("/subscription/verify", verifySubscription);
router.get("/subscription/stats", getSubscriptionStats);
router.post("/subscription/cancel", cancelSubscription);

// ==================== CLOUD KITCHEN SPECIFIC ====================
router.get("/cloud-kitchen/dashboard", getCloudKitchenDashboard);
router.get("/cloud-kitchen/analytics/bulk", getBulkAnalytics);
router.get("/cloud-kitchen/orders/multi-branch", getMultiBranchOrders);
router.get("/cloud-kitchen/inventory/all", getInventoryAcrossBranches);
router.get("/cloud-kitchen/reports/advanced", getAdvancedReports);

// ==================== REGULAR RESTAURANT SPECIFIC ====================
router.get("/restaurant/dashboard", getRestaurantDashboard);
router.get("/restaurant/analytics/basic", getBasicAnalytics);
router.get("/restaurant/reports/simple", getSimpleReports);

// ==================== UTILITY & DEBUG ROUTES ====================
router.get("/check-orders", checkOrders);
router.post("/create-restaurant", createRestaurantForVendor);
router.get("/debug/menu-items", debugMenuItems);

// ==================== LEGACY/CUSTOMER SUBSCRIPTION ====================
router.get("/subscriptions", getVendorSubscriptions);
router.post("/subscriptions/:id/cancel", cancelCustomerSubscription);

// ==================== ANALYTICS ROUTES ====================
router.get("/analytics", getAnalytics);
router.get("/analytics/peak-hours", getPeakHours);
router.get("/analytics/best-items", getBestItems);

// ==================== COUPON ROUTES (Restaurant only) ====================
router.get("/coupons", getVendorCoupons);
router.patch("/coupons/:id/accept", toggleCouponAcceptance);

// ==================== OFFER ROUTES (Restaurant only) ====================
router.get("/offers", getVendorOffers);
router.post("/offers", createOffer);
router.put("/offers/:id", updateOffer);
router.delete("/offers/:id", deleteOffer);

// ==================== MENU PLAN ROUTES (Cloud Kitchen only) ====================
router.get("/menu-plan", getMenuPlan);
router.post("/menu-plan", saveMenuPlan);
// In routes/vendorRoutes.js - Add these routes

// Subscription Management Routes (for Cloud Kitchen)
router.get("/subscriptions",  getSubscribers);
router.get("/subscriptions/:id", getSubscriberById);
router.get("/subscriptions/:id/meals", getSubscriberMeals);
router.patch("/subscriptions/:id/status", updateSubscriptionStatus);
module.exports = router;