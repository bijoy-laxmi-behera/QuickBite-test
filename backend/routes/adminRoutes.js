const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const { protect, authorize } = require("../middleware/authMiddleware");

const {
  getAllRestaurants,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  blockUser,
  unblockUser,
  getUserStats,
  getMyProfile,
  updateMyProfile,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  toggleRestaurantStatus,
  getRestaurantOrders,
  searchMenuItems,
  getRestaurantMenu,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  toggleAvailability,
  placeOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
  getLiveOrders,
  getAllAgents,
  createAgent,
  updateAgent,
  deleteAgent,
  toggleAgentStatus,
  assignAgentToOrder,
  getAgentDeliveries,
  initiatePayment,
  verifyPayment,
  getAllPayments,
  getPaymentSummary,
  getPaymentById,
  refundPayment,
  validateCoupon,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  toggleCoupon,
  getOverview,
  getRevenueAnalytics,
  getOrderAnalytics,
  getTopRestaurants,
  getPeakHours,
  rateOrder,
  getRestaurantRatings,
  deleteReview,
  getSettings,
  updateSettings,
  toggleCategoryStatus,
  deleteCategory,
  updateCategory,
  createCategory,
  getCategoryById,
  getAllCategories,
  deleteVendor,
  toggleVendorStatus,
  rejectRestaurant,
  approveRestaurant,
  getPendingRestaurants,
} = require("../controllers/adminController");

// ================= USERS =================
router.get("/users", protect, authorize("admin"), getAllUsers);
router.get("/users/stats", protect, authorize("admin"), getUserStats);  // MOVED: specific before param
router.get("/users/:id", protect, authorize("admin"), getUserById);
router.put("/users/:id", protect, authorize("admin"), updateUser);
router.delete("/users/:id", protect, authorize("admin"), deleteUser);
router.put("/users/:id/block", protect, authorize("admin"), blockUser);
router.put("/users/:id/unblock", protect, authorize("admin"), unblockUser);

router.get("/me", protect, authorize("admin"), getMyProfile);
router.put("/me", protect, authorize("admin"), updateMyProfile);

// ================= RESTAURANTS/VENDORS =================
// SPECIFIC routes FIRST (before parameterized routes)
router.get("/restaurants/pending", protect, authorize("admin"), getPendingRestaurants);
router.patch("/restaurants/:id/approve", protect, authorize("admin"), approveRestaurant);
router.patch("/restaurants/:id/reject", protect, authorize("admin"), rejectRestaurant);
router.patch("/restaurants/:id/toggle-status", protect, authorize("admin"), toggleVendorStatus);
router.delete("/restaurants/:id/delete", protect, authorize("admin"), deleteVendor);
router.patch("/restaurants/:id/status", protect, authorize("admin"), toggleRestaurantStatus);
router.get("/restaurants/:id/orders", protect, authorize("admin"), getRestaurantOrders);
router.get("/restaurants/:id/menu", getRestaurantMenu);  // Public or protected?

// PARAMETERIZED routes AFTER specific ones
router.get("/restaurants", protect, authorize("admin"), getAllRestaurants);
router.get("/restaurants/:id", getRestaurantById);
router.post("/restaurants", protect, authorize("admin"), createRestaurant);
router.put("/restaurants/:id", protect, authorize("admin"), updateRestaurant);
router.delete("/restaurants/:id", protect, authorize("admin"), deleteRestaurant);

// ================= MENU =================
router.get("/menu/search", searchMenuItems);
router.post("/menu", protect, authorize("admin"), upload.single("image"), createMenuItem);
router.put("/menu/:id", protect, authorize("admin"), upload.single("image"), updateMenuItem);
router.delete("/menu/:id", protect, authorize("admin"), deleteMenuItem);
router.patch("/menu/:id/availability", protect, authorize("admin"), toggleAvailability);

// ================= ORDERS =================
// IMPORTANT: Specific routes BEFORE parameterized routes
router.post("/orders", protect, placeOrder);
router.get("/orders/my", protect, getMyOrders);
router.get("/orders/live", protect, authorize("admin"), getLiveOrders);
router.get("/orders", protect, authorize("admin"), getAllOrders);
router.get("/orders/:id", protect, getOrderById);
router.patch("/orders/:id/status", protect, authorize("admin"), updateOrderStatus);
router.patch("/orders/:id/cancel", protect, cancelOrder);

// ================= AGENTS =================
router.get("/agents", protect, authorize("admin"), getAllAgents);
router.post("/agents", protect, authorize("admin"), createAgent);
router.put("/agents/:id", protect, authorize("admin"), updateAgent);
router.delete("/agents/:id", protect, authorize("admin"), deleteAgent);
router.patch("/agents/:id/status", protect, authorize("admin"), toggleAgentStatus);
router.get("/agents/:id/deliveries", protect, authorize("admin"), getAgentDeliveries);
router.post("/orders/:id/assign-agent", protect, authorize("admin"), assignAgentToOrder);

// ================= PAYMENTS =================
router.post("/payments/initiate", protect, initiatePayment);
router.post("/payments/verify", protect, verifyPayment);
router.get("/payments/summary", protect, authorize("admin"), getPaymentSummary);  // MOVED: before param
router.get("/payments", protect, authorize("admin"), getAllPayments);
router.get("/payments/:id", protect, authorize("admin"), getPaymentById);
router.post("/payments/:id/refund", protect, authorize("admin"), refundPayment);

// ================= COUPONS =================
router.get("/coupons/validate", protect, validateCoupon);  // MOVED: before param
router.get("/coupons", protect, authorize("admin"), getAllCoupons);
router.post("/coupons", protect, authorize("admin"), createCoupon);
router.put("/coupons/:id", protect, authorize("admin"), updateCoupon);
router.delete("/coupons/:id", protect, authorize("admin"), deleteCoupon);
router.patch("/coupons/:id/toggle", protect, authorize("admin"), toggleCoupon);

// ================= ANALYTICS =================
router.get("/analytics/overview", getOverview);
router.get("/analytics/revenue", getRevenueAnalytics);
router.get("/analytics/orders", getOrderAnalytics);
router.get("/analytics/restaurants/top", getTopRestaurants);  // RENAMED to avoid conflict
router.get("/analytics/peak-hours", getPeakHours);

// ================= RATINGS & REVIEWS =================
router.post("/orders/:id/rate", protect, rateOrder);
router.get("/restaurants/:id/ratings", getRestaurantRatings);
router.delete("/ratings/:id", protect, authorize("admin"), deleteReview);

// ================= SETTINGS =================
router.get("/settings", protect, authorize("admin"), getSettings);
router.put("/settings", protect, authorize("admin"), updateSettings);

// ================= CATEGORIES =================
router.get("/categories", protect, authorize("admin"), getAllCategories);
router.get("/categories/:id", protect, authorize("admin"), getCategoryById);
router.post("/categories", protect, authorize("admin"), createCategory);
router.put("/categories/:id", protect, authorize("admin"), updateCategory);
router.delete("/categories/:id", protect, authorize("admin"), deleteCategory);
router.patch("/categories/:id/toggle", protect, authorize("admin"), toggleCategoryStatus);

module.exports = router;