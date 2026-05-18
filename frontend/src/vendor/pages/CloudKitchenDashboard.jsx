// src/vendor/pages/CloudKitchenDashboard.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../services/axios";
import {
  FaRupeeSign, FaShoppingBag, FaStar, FaClock,
  FaCrown, FaArrowUp, FaArrowDown, FaSpinner,
  FaUtensils, FaChartLine, FaCalendarAlt, FaUsers
} from "react-icons/fa";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

function StatCard({ icon, label, value, sub, color = "purple", trend }) {
  const colors = {
    purple: "bg-purple-50 text-purple-500 border-purple-100",
    green:  "bg-green-50  text-green-500  border-green-100",
    blue:   "bg-blue-50   text-blue-500   border-blue-100",
    orange: "bg-orange-50 text-orange-500 border-orange-100",
  };
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg border ${colors[color]}`}>
          {icon}
        </div>
        {trend !== undefined && trend !== null && (
          <span className={`text-xs font-bold flex items-center gap-0.5 ${trend >= 0 ? "text-green-600" : "text-red-500"}`}>
            {trend >= 0 ? <FaArrowUp className="text-[9px]" /> : <FaArrowDown className="text-[9px]" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-black text-gray-800 mt-3">{value ?? "—"}</p>
      <p className="text-sm font-semibold text-gray-500 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function CloudKitchenDashboard({ restaurant }) {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [liveOrders, setLiveOrders] = useState([]);
  const [topItems, setTopItems] = useState([]);
  const [revenue, setRevenue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [ov, lo, ti, rv] = await Promise.allSettled([
          API.get("/vendor/overview"),
          API.get("/vendor/live-orders"),
          API.get("/vendor/top-items"),
          API.get("/vendor/weekly-revenue"),
        ]);
        
        if (ov.status === "fulfilled") {
          const ovData = ov.value.data.data || ov.value.data;
          setOverview(ovData);
        }
        if (lo.status === "fulfilled") {
          const loData = lo.value.data.orders || lo.value.data.data || [];
          setLiveOrders(loData);
        }
        if (ti.status === "fulfilled") {
          const tiData = ti.value.data.items || ti.value.data.data || [];
          setTopItems(tiData);
        }
        if (rv.status === "fulfilled") {
          const rvData = rv.value.data.revenue || rv.value.data.data || [];
          setRevenue(rvData);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      }
      setLoading(false);
    };
    fetchAll();
    
    const interval = setInterval(() => {
      API.get("/vendor/live-orders").then(({ data }) => {
        const loData = data.orders || data.data || [];
        setLiveOrders(loData);
      }).catch(() => {});
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <FaSpinner className="animate-spin text-purple-500 text-3xl" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Welcome Banner */}
      <div className="rounded-2xl p-6 text-white relative overflow-hidden bg-gradient-to-r from-purple-600 to-indigo-500">
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-10 translate-x-10" />
        <p className="text-white/80 text-sm font-medium">Welcome back 👋</p>
        <h1 className="text-2xl font-black mt-1">{restaurant?.name || restaurant?.restaurantName || "Your Cloud Kitchen"}</h1>
        <p className="text-white/70 text-sm mt-0.5">Cloud Kitchen · Subscription Meals</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<FaRupeeSign />}    
          label="Today's Revenue"  
          value={`₹${overview?.todayRevenue ?? 0}`}       
          color="orange" 
          trend={overview?.revenueTrend} 
        />
        <StatCard 
          icon={<FaShoppingBag />}  
          label="Total Orders"     
          value={overview?.totalOrders ?? 0}                
          color="blue"   
          trend={overview?.orderTrend} 
        />
        <StatCard 
          icon={<FaStar />}         
          label="Avg Rating"       
          value={overview?.avgRating?.toFixed(1) || "—"}                
          color="purple" 
        />
        <StatCard
          icon={<FaCrown />}
          label="Active Subscribers"
          value={overview?.activeSubscribers ?? 0}
          color="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Orders */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
              <h3 className="font-black text-gray-800">Live Orders</h3>
              <span className="text-xs bg-red-100 text-red-600 font-bold px-2 py-0.5 rounded-full">{liveOrders.length}</span>
            </div>
            <button onClick={() => navigate("/vendor/orders")} className="text-xs text-purple-500 font-semibold hover:underline">View All →</button>
          </div>

          {liveOrders.length === 0 ? (
            <div className="text-center py-10">
              <span className="text-4xl">🍽️</span>
              <p className="text-gray-400 text-sm font-medium mt-2">No active orders right now</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {liveOrders.slice(0, 5).map(order => (
                <div key={order._id} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition cursor-pointer"
                  onClick={() => navigate("/vendor/orders")}>
                  <div className={`px-2.5 py-1 rounded-lg text-xs font-black ${
                    order.status === "pending"  ? "bg-yellow-100 text-yellow-700" :
                    order.status === "confirmed"? "bg-blue-100 text-blue-700" :
                    order.status === "preparing"? "bg-orange-100 text-orange-700" : 
                    order.status === "ready" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                  }`}>
                    {(order.status || "pending").toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-800 truncate">#{order.orderId || order._id?.slice(-6)}</p>
                    <p className="text-xs text-gray-400">{order.items?.length || 0} items · ₹{order.totalAmount || order.pricing?.totalAmount || 0}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-400">
                    <FaClock className="text-[10px]" />
                    {new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Items */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50">
            <h3 className="font-black text-gray-800">Top Items</h3>
            <p className="text-xs text-gray-400 mt-0.5">Most ordered this week</p>
          </div>
          {topItems.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400 text-sm">No data yet</p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {topItems.slice(0, 5).map((item, i) => (
                <div key={item._id || i} className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                    i === 0 ? "bg-yellow-100 text-yellow-700" :
                    i === 1 ? "bg-gray-100 text-gray-600" :
                    i === 2 ? "bg-purple-100 text-purple-700" : "bg-gray-50 text-gray-500"
                  }`}>{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{item.name || "Unknown Item"}</p>
                    <p className="text-xs text-gray-400">{item.orderCount || item.quantity || 0} orders</p>
                  </div>
                  <span className="text-sm font-bold text-purple-500">₹{item.price || 0}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions for Cloud Kitchen */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <button onClick={() => navigate("/vendor/menu")} className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-md transition">
          <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center text-purple-500"><FaUtensils size={18} /></div>
          <div className="text-left"><p className="font-bold text-gray-800">Subscription Menu</p><p className="text-xs text-gray-400">Manage meals</p></div>
        </button>
        <button onClick={() => navigate("/vendor/subscriptions")} className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-md transition">
          <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center text-yellow-500"><FaCrown size={18} /></div>
          <div className="text-left"><p className="font-bold text-gray-800">Subscribers</p><p className="text-xs text-gray-400">Manage customers</p></div>
        </button>
        <button onClick={() => navigate("/vendor/delivery-schedule")} className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-md transition">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-500"><FaCalendarAlt size={18} /></div>
          <div className="text-left"><p className="font-bold text-gray-800">Delivery Schedule</p><p className="text-xs text-gray-400">Plan deliveries</p></div>
        </button>
        <button onClick={() => navigate("/vendor/menu-planner")} className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-md transition">
          <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center text-green-500"><FaChartLine size={18} /></div>
          <div className="text-left"><p className="font-bold text-gray-800">Menu Planner</p><p className="text-xs text-gray-400">Weekly planning</p></div>
        </button>
      </div>

      {/* Revenue Chart */}
      {revenue.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-black text-gray-800 mb-4">Weekly Revenue</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={revenue}>
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => [`₹${v}`, "Revenue"]} />
              <Bar dataKey="revenue" fill="#8b5cf6" radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}