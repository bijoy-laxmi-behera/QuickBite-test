const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const uploadToCloudinary = require("../middleware/uploadMiddleware");
const { protect, authorize } = require("../middleware/authMiddleware");

const {
  fixBusinessType,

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
  getCategories,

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
  deleteReviewReply,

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
  markAllNotificationsRead,

  // Settings
  getSettings,
  updateSettings,

  // Complaints
  getVendorComplaints,
  sendComplaintMessage,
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
  checkOrders,
  createRestaurantForVendor,
  debugMenuItems,

  // Analytics
  getAnalytics,
  getPeakHours,
  getBestItems,

  // Offers & Coupons
  getVendorCoupons,
  toggleCouponAcceptance,
  getVendorOffers,
  createOffer,
  updateOffer,
  deleteOffer,

  // Menu Plan
  getMenuPlan,
  saveMenuPlan,

  // Legacy
  getVendorSubscriptions,
  cancelCustomerSubscription,
} = require("../controllers/vendorController");

// ==================== MIDDLEWARE ====================
router.use(protect, authorize("vendor"));

// ==================== ONE-TIME FIX ROUTE ====================
router.post("/fix-business-type", fixBusinessType);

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
router.delete("/reviews/:id/reply", deleteReviewReply);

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
router.put("/notifications/read-all", markAllNotificationsRead);

// ==================== SETTINGS ====================
router.get("/settings", getSettings);
router.put("/settings", updateSettings);

// ==================== COMPLAINT MANAGEMENT ====================
router.get("/complaints", getVendorComplaints);
router.get("/complaints/stats", getComplaintStats);
router.get("/complaints/:id", getComplaintDetails);
router.post("/complaints/:id/message", sendComplaintMessage);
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

// ==================== COUPON ROUTES ====================
router.get("/coupons", getVendorCoupons);
router.patch("/coupons/:id/accept", toggleCouponAcceptance);

// ==================== OFFER ROUTES ====================
router.get("/offers", getVendorOffers);
router.post("/offers", createOffer);
router.put("/offers/:id", updateOffer);
router.delete("/offers/:id", deleteOffer);

// ==================== MENU PLAN ROUTES ====================
router.get("/menu-plan", getMenuPlan);
router.post("/menu-plan", saveMenuPlan);

module.exports = router;