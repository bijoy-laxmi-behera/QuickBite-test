// src/vendor/pages/Orders.jsx
import { useState, useEffect } from "react";
import API from "../../services/axios";
import { FaCheck, FaTimes, FaClock, FaSpinner, FaSearch, FaMotorcycle, FaMapMarkerAlt, FaUser, FaPhone, FaRupeeSign, FaBox, FaCalendarAlt } from "react-icons/fa";

const STATUS_TABS = ["all", "pending", "confirmed", "preparing", "ready", "delivered", "cancelled"];

const STATUS_COLORS = {
  pending:   "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  preparing: "bg-orange-100 text-orange-700",
  ready:     "bg-green-100 text-green-700",
  delivered: "bg-gray-100 text-gray-600",
  cancelled: "bg-red-100 text-red-600",
};

const STATUS_ICONS = {
  pending:   "⏳",
  confirmed: "✓",
  preparing: "🍳",
  ready:     "✅",
  delivered: "🚚",
  cancelled: "❌",
};

export default function Orders({ isCloudKitchen }) {
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState("pending");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(null);

  const fetchOrders = async () => {
    try {
      const { data } = await API.get("/vendor/orders");
      const ordersData = data.orders || data.data || [];
      setOrders(ordersData);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const t = setInterval(fetchOrders, 20000);
    return () => clearInterval(t);
  }, []);

  const act = async (orderId, action) => {
    setActing(orderId + action);
    try {
      if (action === "accept") await API.patch(`/vendor/orders/${orderId}/accept`);
      if (action === "reject") await API.patch(`/vendor/orders/${orderId}/reject`);
      if (action === "ready") await API.patch(`/vendor/orders/${orderId}/ready`);
      if (action === "pickup") await API.patch(`/vendor/orders/${orderId}/ready-for-pickup`);
      await fetchOrders();
      if (selected?._id === orderId) {
        const { data } = await API.get(`/vendor/orders/${orderId}`);
        setSelected(data.data);
      }
    } catch (e) {
      alert(e.response?.data?.message || "Action failed");
    }
    setActing(null);
  };

  const filtered = orders.filter(o => {
    const matchTab = tab === "all" || o.status === tab;
    const matchSearch = !search || o.orderId?.includes(search) || o.user?.name?.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  // Format date nicely
  const formatDate = (date) => {
    const d = new Date(date);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    
    if (isToday) {
      return `Today, ${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
    }
    return d.toLocaleDateString("en-IN", { 
      day: "numeric", 
      month: "short", 
      hour: "2-digit", 
      minute: "2-digit" 
    });
  };

  // Get time ago string
  const getTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    if (seconds < 60) return `${seconds} sec ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return formatDate(date);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="text-center">
          <FaSpinner className="animate-spin text-orange-500 text-4xl mx-auto mb-3" />
          <p className="text-gray-400 text-sm">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full overflow-hidden bg-gray-50">
      {/* Left Panel - Orders List */}
      <div className="w-full md:w-96 flex-shrink-0 flex flex-col bg-white shadow-xl z-10">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-orange-50 to-white">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-black text-gray-800">Orders</h2>
              <p className="text-xs text-gray-400 mt-0.5">Manage and track customer orders</p>
            </div>
            <div className="bg-orange-100 rounded-full px-3 py-1">
              <span className="text-xs font-bold text-orange-600">{orders.length} total</span>
            </div>
          </div>
          
          {/* Search Bar */}
          <div className="relative">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 text-sm" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by order ID or customer name..."
              className="w-full pl-11 pr-4 py-3 text-sm border border-gray-200 rounded-2xl focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition-all"
            />
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex gap-1 px-4 py-3 overflow-x-auto border-b border-gray-100 bg-white sticky top-0 z-10">
          {STATUS_TABS.map(t => {
            const count = orders.filter(o => t === "all" || o.status === t).length;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                  tab === t
                    ? "bg-orange-500 text-white shadow-lg shadow-orange-200"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                }`}
              >
                {t === "all" ? "All Orders" : t.charAt(0).toUpperCase() + t.slice(1)}
                {count > 0 && (
                  <span className={`ml-2 px-1.5 py-0.5 rounded-full text-[10px] ${
                    tab === t ? "bg-white/20" : "bg-gray-200 text-gray-600"
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Orders List */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaBox className="text-gray-300 text-3xl" />
              </div>
              <p className="text-gray-400 font-medium">No orders found</p>
              <p className="text-gray-300 text-xs mt-1">Try changing the status filter</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {filtered.map(order => {
                const isSelected = selected?._id === order._id;
                const statusIcon = STATUS_ICONS[order.status] || "📦";
                
                return (
                  <div
                    key={order._id}
                    onClick={() => setSelected(order)}
                    className={`p-4 cursor-pointer transition-all duration-200 ${
                      isSelected
                        ? "bg-gradient-to-r from-orange-50 to-white border-l-4 border-orange-500 shadow-md"
                        : "hover:bg-gray-50 border-l-4 border-transparent"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-black text-gray-800">
                            #{order.orderId || order._id?.slice(-6)}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_COLORS[order.status] || "bg-gray-100 text-gray-600"}`}>
                            {statusIcon} {(order.status || "pending").toUpperCase()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                          <FaUser className="text-[10px]" />
                          <span className="font-medium">{order.user?.name || "Guest Customer"}</span>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center gap-3 text-xs">
                            <span className="text-gray-400">{order.items?.length || 0} item(s)</span>
                            <span className="text-orange-500 font-bold">₹{order.pricing?.totalAmount || order.totalAmount || 0}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-gray-300">
                            <FaCalendarAlt className="text-[8px]" />
                            {getTimeAgo(order.createdAt)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Order Details */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        {!selected ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center shadow-lg mb-6">
              <FaBox className="text-orange-200 text-5xl" />
            </div>
            <h3 className="text-xl font-black text-gray-700 mb-2">No Order Selected</h3>
            <p className="text-gray-400 text-sm max-w-xs">
              Click on any order from the left panel to view detailed information
            </p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto p-6 space-y-5">
            {/* Order Header Card */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className={`px-6 py-4 ${
                selected.status === "pending" ? "bg-gradient-to-r from-yellow-50 to-white border-b border-yellow-100" :
                selected.status === "confirmed" ? "bg-gradient-to-r from-blue-50 to-white border-b border-blue-100" :
                selected.status === "preparing" ? "bg-gradient-to-r from-orange-50 to-white border-b border-orange-100" :
                selected.status === "ready" ? "bg-gradient-to-r from-green-50 to-white border-b border-green-100" :
                "bg-gray-50 border-b border-gray-100"
              }`}>
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs text-gray-400 font-medium">Order ID</span>
                      <span className="text-xs bg-gray-100 px-2 py-0.5 rounded-full">#{selected.orderId || selected._id?.slice(-6)}</span>
                    </div>
                    <h2 className="text-2xl font-black text-gray-800">
                      {selected.orderId || selected._id?.slice(-6)}
                    </h2>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`px-3 py-1 rounded-xl text-xs font-bold ${STATUS_COLORS[selected.status] || "bg-gray-100 text-gray-600"}`}>
                        {STATUS_ICONS[selected.status]} {(selected.status || "pending").toUpperCase()}
                      </span>
                      <span className="text-xs text-gray-400">
                        <FaCalendarAlt className="inline mr-1 text-[10px]" />
                        {new Date(selected.createdAt).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </span>
                    </div>
                  </div>
                  
                  {/* Order Actions */}
                  <div className="flex gap-2">
                    {selected.status === "pending" && (
                      <>
                        <button
                          onClick={() => act(selected._id, "accept")}
                          disabled={!!acting}
                          className="flex items-center gap-2 px-5 py-2.5 bg-green-500 hover:bg-green-600 text-white text-sm font-bold rounded-xl transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50"
                        >
                          {acting === selected._id + "accept" ? <FaSpinner className="animate-spin" /> : <FaCheck />}
                          Accept Order
                        </button>
                        <button
                          onClick={() => act(selected._id, "reject")}
                          disabled={!!acting}
                          className="flex items-center gap-2 px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-bold rounded-xl transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50"
                        >
                          {acting === selected._id + "reject" ? <FaSpinner className="animate-spin" /> : <FaTimes />}
                          Reject
                        </button>
                      </>
                    )}
                    {selected.status === "confirmed" && (
                      <button
                        onClick={() => act(selected._id, "ready")}
                        disabled={!!acting}
                        className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold rounded-xl transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50"
                      >
                        {acting === selected._id + "ready" ? <FaSpinner className="animate-spin" /> : <FaClock />}
                        Start Preparing
                      </button>
                    )}
                    {selected.status === "preparing" && (
                      <button
                        onClick={() => act(selected._id, "pickup")}
                        disabled={!!acting}
                        className="flex items-center gap-2 px-5 py-2.5 bg-blue-500 hover:bg-blue-600 text-white text-sm font-bold rounded-xl transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50"
                      >
                        {acting === selected._id + "pickup" ? <FaSpinner className="animate-spin" /> : <FaMotorcycle />}
                        Ready for Pickup
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Order Items Card */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="font-black text-gray-800">Order Items</h3>
                <p className="text-xs text-gray-400 mt-0.5">{selected.items?.length || 0} items in this order</p>
              </div>
              <div className="divide-y divide-gray-50">
                {(selected.items || []).map((item, idx) => (
                  <div key={idx} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          item.menuItem?.isVeg !== false ? "bg-green-50" : "bg-red-50"
                        }`}>
                          <span className={`w-2.5 h-2.5 rounded-full ${item.menuItem?.isVeg !== false ? "bg-green-600" : "bg-red-600"}`} />
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="font-bold text-gray-800">{item.name || item.menuItem?.name}</h4>
                            {item.customization && Object.keys(item.customization).length > 0 && (
                              <p className="text-xs text-gray-400 mt-1">
                                {Object.entries(item.customization).map(([key, val]) => `${key}: ${val}`).join(", ")}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-black text-orange-500">₹{(item.price || 0) * item.quantity}</p>
                            <p className="text-xs text-gray-400">₹{item.price || 0} × {item.quantity}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Price Breakdown */}
              <div className="bg-gray-50 px-6 py-4 border-t border-gray-100">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Items Total</span>
                    <span className="font-semibold text-gray-700">₹{selected.pricing?.itemsTotal || 0}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Delivery Fee</span>
                    <span className="font-semibold text-gray-700">₹{selected.pricing?.deliveryFee || 0}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Tax (GST)</span>
                    <span className="font-semibold text-gray-700">₹{selected.pricing?.tax || 0}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Platform Fee</span>
                    <span className="font-semibold text-gray-700">₹{selected.pricing?.platformFee || 0}</span>
                  </div>
                  <div className="pt-2 mt-2 border-t border-gray-200 flex justify-between">
                    <span className="font-black text-gray-800">Total Amount</span>
                    <span className="text-xl font-black text-orange-500">₹{selected.pricing?.totalAmount || 0}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Information Card */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="font-black text-gray-800">Customer Information</h3>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <FaUser className="text-orange-500" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 font-medium">Customer Name</p>
                    <p className="font-semibold text-gray-800">{selected.user?.name || selected.address?.fullName || "—"}</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <FaPhone className="text-green-500" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 font-medium">Phone Number</p>
                    <p className="font-semibold text-gray-800">{selected.user?.phone || selected.address?.phone || "—"}</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <FaMapMarkerAlt className="text-blue-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-400 font-medium">Delivery Address</p>
                    <p className="font-semibold text-gray-800">
                      {selected.address?.street || "—"}
                      {selected.address?.city && `, ${selected.address.city}`}
                      {selected.address?.pincode && ` - ${selected.address.pincode}`}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <FaRupeeSign className="text-purple-500" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 font-medium">Payment Method</p>
                    <p className="font-semibold text-gray-800 capitalize">{selected.paymentMethod || "—"}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Timeline (if you want to add) */}
            {selected.status !== "pending" && (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h3 className="font-black text-gray-800">Order Timeline</h3>
                </div>
                <div className="p-6">
                  <div className="relative">
                    <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
                    {selected.acceptedAt && (
                      <div className="relative flex gap-4 mb-6">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center z-10">
                          <FaCheck className="text-green-500 text-xs" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">Order Accepted</p>
                          <p className="text-xs text-gray-400">{new Date(selected.acceptedAt).toLocaleString()}</p>
                        </div>
                      </div>
                    )}
                    {selected.status === "preparing" && (
                      <div className="relative flex gap-4">
                        <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center z-10">
                          <FaClock className="text-orange-500 text-xs" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">Order Being Prepared</p>
                          <p className="text-xs text-gray-400">Chef is preparing your food</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}