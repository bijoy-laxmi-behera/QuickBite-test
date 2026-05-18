// src/vendor/pages/Subscriptions.jsx (Enhanced Version)
import { useState, useEffect } from "react";
import API from "../../services/axios";
import { 
  FaCrown, FaSpinner, FaSearch, FaLeaf, FaDrumstickBite, 
  FaClock, FaMapMarkerAlt, FaPhone, FaEnvelope, FaCalendarAlt,
  FaPause, FaPlay, FaTimes, FaCheckCircle, FaUserCircle,
  FaUtensils, FaTruck, FaStar
} from "react-icons/fa";

export default function Subscriptions() {
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("active");
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchSubscribers();
    // Refresh every 30 seconds
    const interval = setInterval(fetchSubscribers, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchSubscribers = async () => {
    try {
      const res = await API.get("/vendor/subscriptions");
      const data = res.data?.data || [];
      setSubscribers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Subscriptions fetch error:", err?.response?.data || err.message);
      setSubscribers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (subscriptionId, action) => {
    if (!window.confirm(`Are you sure you want to ${action} this subscription?`)) return;
    
    setActionLoading(subscriptionId);
    try {
      await API.patch(`/vendor/subscriptions/${subscriptionId}/status`, { action });
      await fetchSubscribers();
      if (selected?._id === subscriptionId) {
        const updated = subscribers.find(s => s._id === subscriptionId);
        setSelected(updated);
      }
      alert(`Subscription ${action}ed successfully!`);
    } catch (err) {
      alert(err.response?.data?.message || `Failed to ${action} subscription`);
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = subscribers.filter(s => {
    const matchTab = tab === "all" || s.status === tab;
    const matchSearch = !search ||
      s.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.user?.email?.toLowerCase().includes(search.toLowerCase()) ||
      s.user?.phone?.includes(search);
    return matchTab && matchSearch;
  });

  const counts = {
    active: subscribers.filter(s => s.status === "active").length,
    paused: subscribers.filter(s => s.status === "paused").length,
    cancelled: subscribers.filter(s => s.status === "cancelled").length,
  };

  const formatDate = (date) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const getDaysLeft = (endDate) => {
    if (!endDate) return 0;
    const days = Math.ceil((new Date(endDate) - new Date()) / (1000 * 60 * 60 * 24));
    return Math.max(0, days);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left Panel - Subscribers List */}
      <div className="w-full md:w-96 flex-shrink-0 flex flex-col bg-white border-r border-gray-100">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-purple-50 to-white">
          <div className="flex items-center gap-2 mb-3">
            <FaCrown className="text-yellow-500 text-xl" />
            <h2 className="font-black text-gray-800 text-lg">Subscribers</h2>
            <span className="ml-auto bg-purple-100 text-purple-700 text-xs font-black px-2.5 py-1 rounded-full">
              {counts.active} active
            </span>
          </div>
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
            <input 
              value={search} 
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, email or phone..."
              className="w-full pl-8 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 transition"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 bg-white">
          {[
            ["active", "Active", "bg-green-100 text-green-700"],
            ["paused", "Paused", "bg-yellow-100 text-yellow-700"],
            ["all", "All", "bg-gray-100 text-gray-700"]
          ].map(([val, label, color]) => (
            <button 
              key={val} 
              onClick={() => setTab(val)}
              className={`flex-1 py-3 text-xs font-bold transition border-b-2 ${
                tab === val 
                  ? "border-purple-500 text-purple-600" 
                  : "border-transparent text-gray-400"
              }`}
            >
              {label}
              {val !== "all" && (
                <span className={`ml-2 px-1.5 py-0.5 rounded-full text-[10px] ${color}`}>
                  {counts[val] || 0}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {loading ? (
            <div className="flex justify-center py-12">
              <FaSpinner className="animate-spin text-purple-500 text-2xl" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <FaCrown className="text-gray-200 text-5xl mx-auto mb-3" />
              <p className="text-gray-400 text-sm font-medium">No subscribers yet</p>
              <p className="text-gray-300 text-xs mt-1">
                {search ? "Try different search terms" : "Customers will appear here when they subscribe"}
              </p>
            </div>
          ) : (
            filtered.map(sub => {
              const isActive = selected?._id === sub._id;
              const daysLeft = getDaysLeft(sub.endDate);
              
              return (
                <div 
                  key={sub._id} 
                  onClick={() => setSelected(sub)}
                  className={`px-4 py-3 cursor-pointer transition-all duration-200 ${
                    isActive 
                      ? "bg-purple-50 border-l-4 border-purple-500" 
                      : "hover:bg-gray-50 border-l-4 border-transparent"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <FaUserCircle className="text-purple-500 text-lg" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-gray-800 truncate">
                            {sub.user?.name || "Customer"}
                          </p>
                          <p className="text-xs text-gray-400 truncate">
                            {sub.user?.email || sub.user?.phone || "No contact"}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${
                        sub.status === "active" ? "bg-green-100 text-green-700" :
                        sub.status === "paused" ? "bg-yellow-100 text-yellow-700" :
                        "bg-red-100 text-red-600"
                      }`}>
                        {sub.status?.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 text-gray-500">
                        {sub.mealType === "veg" ? 
                          <FaLeaf className="text-green-500 text-[10px]" /> : 
                          <FaDrumstickBite className="text-red-500 text-[10px]" />
                        }
                        {sub.mealType === "veg" ? "Veg" : "Non-Veg"}
                      </span>
                      <span className="text-gray-300">•</span>
                      <span className="font-semibold text-purple-600 capitalize">
                        {sub.planType}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-gray-400">
                      <FaCalendarAlt className="text-[9px]" />
                      <span>{daysLeft} days left</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Panel - Subscriber Details */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        {!selected ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="w-24 h-24 bg-purple-100 rounded-full flex items-center justify-center mb-4">
              <FaCrown className="text-purple-400 text-4xl" />
            </div>
            <h3 className="text-lg font-black text-gray-700">Select a Subscriber</h3>
            <p className="text-gray-400 text-sm mt-1 max-w-xs">
              Click on any subscriber from the left panel to view their complete subscription details
            </p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto p-6 space-y-5">
            {/* Customer Profile Card */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className={`px-6 py-4 ${
                selected.status === "active" ? "bg-gradient-to-r from-green-50 to-white" :
                selected.status === "paused" ? "bg-gradient-to-r from-yellow-50 to-white" :
                "bg-gradient-to-r from-red-50 to-white"
              }`}>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center">
                    <FaUserCircle className="text-purple-500 text-4xl" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-black text-gray-800">
                      {selected.user?.name || "Customer"}
                    </h2>
                    <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <FaEnvelope className="text-xs" />
                        {selected.user?.email || "No email"}
                      </span>
                      <span className="flex items-center gap-1">
                        <FaPhone className="text-xs" />
                        {selected.user?.phone || "No phone"}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-purple-500">₹{selected.price}</p>
                    <p className="text-xs text-gray-400 capitalize">{selected.planType} plan</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Subscription Details */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h3 className="font-black text-gray-800 mb-4 flex items-center gap-2">
                <FaCalendarAlt className="text-purple-500" />
                Subscription Details
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400">Start Date</p>
                  <p className="text-sm font-semibold text-gray-800">{formatDate(selected.startDate)}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400">End Date</p>
                  <p className="text-sm font-semibold text-gray-800">{formatDate(selected.endDate)}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400">Meal Type</p>
                  <p className="text-sm font-semibold text-gray-800 flex items-center gap-1">
                    {selected.mealType === "veg" ? 
                      <FaLeaf className="text-green-500" /> : 
                      <FaDrumstickBite className="text-red-500" />
                    }
                    {selected.mealType === "veg" ? "Vegetarian" : "Non-Vegetarian"}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400">Status</p>
                  <p className={`text-sm font-semibold ${
                    selected.status === "active" ? "text-green-600" :
                    selected.status === "paused" ? "text-yellow-600" : "text-red-600"
                  }`}>
                    {selected.status?.toUpperCase()}
                  </p>
                </div>
              </div>
            </div>

            {/* Delivery Schedule */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h3 className="font-black text-gray-800 mb-4 flex items-center gap-2">
                <FaClock className="text-purple-500" />
                Delivery Schedule
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <span className="text-sm text-gray-600">Lunch Slot</span>
                  <span className="text-sm font-semibold text-gray-800 flex items-center gap-1">
                    <span className="text-base">🌤️</span>
                    {selected.lunchSlot || "Not set"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <span className="text-sm text-gray-600">Dinner Slot</span>
                  <span className="text-sm font-semibold text-gray-800 flex items-center gap-1">
                    <span className="text-base">🌙</span>
                    {selected.dinnerSlot || "Not set"}
                  </span>
                </div>
                {selected.address && (
                  <div className="flex items-start justify-between py-2">
                    <span className="text-sm text-gray-600">Delivery Address</span>
                    <span className="text-sm font-semibold text-gray-800 text-right max-w-[60%]">
                      {selected.address}
                      {selected.city && `, ${selected.city}`}
                      {selected.pincode && ` - ${selected.pincode}`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            {selected.status !== "cancelled" && (
              <div className="flex gap-3">
                {selected.status === "active" && (
                  <button
                    onClick={() => handleStatusUpdate(selected._id, "pause")}
                    disabled={actionLoading === selected._id}
                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-yellow-500 hover:bg-yellow-600 text-white font-bold rounded-xl transition disabled:opacity-50"
                  >
                    {actionLoading === selected._id ? <FaSpinner className="animate-spin" /> : <FaPause />}
                    Pause Subscription
                  </button>
                )}
                {selected.status === "paused" && (
                  <button
                    onClick={() => handleStatusUpdate(selected._id, "resume")}
                    disabled={actionLoading === selected._id}
                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl transition disabled:opacity-50"
                  >
                    {actionLoading === selected._id ? <FaSpinner className="animate-spin" /> : <FaPlay />}
                    Resume Subscription
                  </button>
                )}
                <button
                  onClick={() => handleStatusUpdate(selected._id, "cancel")}
                  disabled={actionLoading === selected._id}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition disabled:opacity-50"
                >
                  {actionLoading === selected._id ? <FaSpinner className="animate-spin" /> : <FaTimes />}
                  Cancel Subscription
                </button>
              </div>
            )}

            {/* Info Note */}
            <div className="bg-blue-50 rounded-xl p-4">
              <p className="text-xs text-blue-700 font-medium flex items-center gap-2">
                <FaCheckCircle className="text-blue-500" />
                Subscription meals are prepared according to the customer's meal type preference.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}