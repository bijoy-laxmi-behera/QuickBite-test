// src/vendor/pages/Earnings.jsx
import { useState, useEffect } from "react";
import API from "../../services/axios";
import { 
  FaRupeeSign, FaSpinner, FaArrowUp, FaArrowDown, 
  FaWallet, FaHistory, FaDownload, FaCalendarAlt,
  FaChartLine, FaCreditCard, FaUniversity, FaMoneyBillWave
} from "react-icons/fa";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  LineChart, Line, CartesianGrid, Area, AreaChart 
} from "recharts";

export default function Earnings() {
  const [summary, setSummary] = useState({
    todayEarnings: 0,
    weekEarnings: 0,
    monthEarnings: 0,
    totalEarnings: 0,
    pendingPayout: 0,
    completedPayout: 0
  });
  const [trend, setTrend] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("overview");
  const [period, setPeriod] = useState("week");

  const fetchData = async () => {
    setLoading(true);
    try {
      console.log("Fetching earnings data...");
      
      const [s, t, p] = await Promise.allSettled([
        API.get("/vendor/earnings-summary"),
        API.get(`/vendor/revenue-trend?period=${period}`),
        API.get("/vendor/payout-history"),
      ]);
      
      // Handle earnings summary
      if (s.status === "fulfilled" && s.value?.data?.success) {
        const summaryData = s.value.data.data || s.value.data;
        console.log("Summary data:", summaryData);
        setSummary({
          todayEarnings: Number(summaryData?.todayEarnings) || 0,
          weekEarnings: Number(summaryData?.weekEarnings) || 0,
          monthEarnings: Number(summaryData?.monthEarnings) || 0,
          totalEarnings: Number(summaryData?.totalEarnings) || 0,
          pendingPayout: Number(summaryData?.pendingPayout) || 0,
          completedPayout: Number(summaryData?.completedPayout) || 0
        });
      } else {
        console.error("Failed to fetch summary:", s);
        setSummary({
          todayEarnings: 0,
          weekEarnings: 0,
          monthEarnings: 0,
          totalEarnings: 0,
          pendingPayout: 0,
          completedPayout: 0
        });
      }
      
      // Handle revenue trend
      if (t.status === "fulfilled" && t.value?.data) {
        let trendData = t.value.data.data || t.value.data || [];
        if (!Array.isArray(trendData)) {
          trendData = [];
        }
        // Format trend data for charts
        const formattedTrend = trendData.map(item => ({
          date: item.date || item._id || "",
          revenue: Number(item.revenue) || Number(item.totalRevenue) || Number(item.amount) || 0,
          orders: Number(item.orders) || Number(item.count) || 0
        }));
        setTrend(formattedTrend);
        console.log("Trend data:", formattedTrend.length);
      } else {
        setTrend([]);
      }
      
      // Handle payouts
      if (p.status === "fulfilled" && p.value?.data) {
        let payoutsData = p.value.data.data || p.value.data || [];
        if (!Array.isArray(payoutsData)) {
          payoutsData = [];
        }
        setPayouts(payoutsData);
        console.log("Payouts data:", payoutsData.length);
      } else {
        setPayouts([]);
      }
      
    } catch (error) {
      console.error("Error fetching earnings data:", error);
      setSummary({
        todayEarnings: 0,
        weekEarnings: 0,
        monthEarnings: 0,
        totalEarnings: 0,
        pendingPayout: 0,
        completedPayout: 0
      });
      setTrend([]);
      setPayouts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [period]);

  const formatCurrency = (amount) => {
    const numAmount = Number(amount) || 0;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(numAmount);
  };

  const StatCard = ({ icon, label, value, subValue, color = "orange", trend }) => {
    const colors = {
      orange: "from-orange-500 to-amber-400",
      green: "from-green-500 to-emerald-400",
      blue: "from-blue-500 to-indigo-400",
      purple: "from-purple-500 to-pink-400",
    };
    
    const displayValue = typeof value === 'number' ? formatCurrency(value) : value;
    
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-200">
        <div className="flex items-start justify-between">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg bg-gradient-to-r ${colors[color]} text-white shadow-lg`}>
            {icon}
          </div>
          {trend !== undefined && trend !== null && !isNaN(trend) && (
            <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${
              trend >= 0 ? "bg-green-100 text-green-600" : "bg-red-100 text-red-500"
            }`}>
              {trend >= 0 ? <FaArrowUp className="text-[9px]" /> : <FaArrowDown className="text-[9px]" />}
              {Math.abs(trend)}%
            </div>
          )}
        </div>
        <p className="text-2xl font-black text-gray-800 mt-3">{displayValue}</p>
        <p className="text-sm font-semibold text-gray-500 mt-0.5">{label}</p>
        {subValue && <p className="text-xs text-gray-400 mt-1">{subValue}</p>}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <FaSpinner className="animate-spin text-orange-500 text-4xl mb-3" />
        <p className="text-gray-400 text-sm">Loading earnings data...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800">Earnings & Revenue</h1>
          <p className="text-gray-400 text-sm mt-1">Track your restaurant's financial performance</p>
        </div>
        <div className="flex gap-2">
          {["week", "month", "year"].map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
                period === p
                  ? "bg-orange-500 text-white shadow-md"
                  : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              }`}
            >
              {p === "week" ? "This Week" : p === "month" ? "This Month" : "This Year"}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<FaRupeeSign />} 
          label="Today's Earnings" 
          value={summary?.todayEarnings || 0}
          color="orange"
        />
        <StatCard 
          icon={<FaCalendarAlt />} 
          label="This Week" 
          value={summary?.weekEarnings || 0}
          color="blue"
        />
        <StatCard 
          icon={<FaChartLine />} 
          label="This Month" 
          value={summary?.monthEarnings || 0}
          color="purple"
        />
        <StatCard 
          icon={<FaWallet />} 
          label="Total Earnings" 
          value={summary?.totalEarnings || 0}
          color="green"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gradient-to-r from-blue-50 to-white rounded-2xl border border-blue-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center">
              <FaCreditCard className="text-white text-sm" />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Pending Payout</p>
              <p className="text-xl font-black text-blue-600">{formatCurrency(summary?.pendingPayout || 0)}</p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-green-50 to-white rounded-2xl border border-green-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
              <FaUniversity className="text-white text-sm" />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Completed Payouts</p>
              <p className="text-xl font-black text-green-600">{formatCurrency(summary?.completedPayout || 0)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-100 pb-2">
        {[
          { id: "overview", label: "Revenue Overview", icon: <FaChartLine /> },
          { id: "payouts", label: "Payout History", icon: <FaHistory /> }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 ${
              tab === t.id
                ? "bg-orange-500 text-white shadow-md"
                : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === "overview" && (
        <>
          {/* Revenue Chart */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-black text-gray-800">Revenue Trend</h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {period === "week" ? "Last 7 days" : period === "month" ? "Last 30 days" : "Last 12 months"}
                  </p>
                </div>
                {trend.length > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-3 h-3 bg-orange-500 rounded-full"></span>
                    <span className="text-gray-500">Revenue</span>
                    {trend[0]?.orders !== undefined && trend[0]?.orders > 0 && (
                      <>
                        <span className="w-3 h-3 bg-blue-400 rounded-full ml-2"></span>
                        <span className="text-gray-500">Orders</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="p-6">
              {trend.length === 0 ? (
                <div className="text-center py-12">
                  <FaChartLine className="text-gray-200 text-5xl mx-auto mb-3" />
                  <p className="text-gray-400 font-medium">No revenue data available</p>
                  <p className="text-gray-300 text-sm mt-1">Complete orders to see your earnings</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={320}>
                  <AreaChart data={trend}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 11, fill: "#6b7280" }}
                      tickLine={false}
                      axisLine={{ stroke: "#e5e7eb" }}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: "#6b7280" }}
                      tickLine={false}
                      axisLine={{ stroke: "#e5e7eb" }}
                      tickFormatter={(v) => `₹${v}`}
                    />
                    <Tooltip 
                      formatter={(value, name) => {
                        if (name === "revenue") return [`₹${value}`, "Revenue"];
                        if (name === "orders") return [value, "Orders"];
                        return [value, name];
                      }}
                      contentStyle={{
                        backgroundColor: "white",
                        border: "1px solid #e5e7eb",
                        borderRadius: "12px",
                        padding: "8px 12px"
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="#f97316" 
                      strokeWidth={2}
                      fill="url(#colorRevenue)"
                    />
                    {trend[0]?.orders !== undefined && trend[0]?.orders > 0 && (
                      <Line 
                        type="monotone" 
                        dataKey="orders" 
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        dot={{ fill: "#3b82f6", r: 4 }}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Additional Stats */}
          {trend.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Average Daily Revenue</p>
                <p className="text-2xl font-black text-gray-800 mt-1">
                  {formatCurrency(Math.round(trend.reduce((sum, t) => sum + (Number(t.revenue) || 0), 0) / trend.length))}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Best Day</p>
                <p className="text-2xl font-black text-gray-800 mt-1">
                  {trend.reduce((best, t) => (Number(t.revenue) || 0) > (Number(best.revenue) || 0) ? t : best, trend[0])?.date || "—"}
                </p>
                <p className="text-xs text-green-600 mt-1">
                  {formatCurrency(Math.max(...trend.map(t => Number(t.revenue) || 0), 0))}
                </p>
              </div>
            </div>
          )}
        </>
      )}

      {/* Payouts Tab */}
      {tab === "payouts" && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-black text-gray-800">Payout History</h3>
                <p className="text-xs text-gray-400 mt-0.5">Track your completed and pending payouts</p>
              </div>
              <button 
                onClick={() => window.location.href = "/vendor/payout-request"}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold rounded-xl transition-all duration-200 shadow-md"
              >
                <FaMoneyBillWave className="text-xs" />
                Request Payout
              </button>
            </div>
          </div>
          
          {payouts.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaHistory className="text-gray-300 text-3xl" />
              </div>
              <p className="text-gray-400 font-medium">No payout history yet</p>
              <p className="text-gray-300 text-sm mt-1">Your payouts will appear here once processed</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {payouts.map((payout, index) => (
                <div key={payout._id || index} className="p-5 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between flex-wrap gap-3">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        payout.status === "paid" ? "bg-green-100" : 
                        payout.status === "pending" ? "bg-yellow-100" : "bg-red-100"
                      }`}>
                        {payout.status === "paid" ? (
                          <FaUniversity className="text-green-600 text-lg" />
                        ) : payout.status === "pending" ? (
                          <FaHistory className="text-yellow-600 text-lg" />
                        ) : (
                          <FaRupeeSign className="text-red-600 text-lg" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-black text-gray-800">Payout #{payout._id?.slice(-8) || `PAY-${index + 1}`}</p>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            payout.status === "paid" ? "bg-green-100 text-green-700" :
                            payout.status === "pending" ? "bg-yellow-100 text-yellow-700" :
                            "bg-red-100 text-red-600"
                          }`}>
                            {(payout.status || "pending").toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400">
                          {payout.createdAt ? new Date(payout.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric"
                          }) : "Processing"}
                        </p>
                        {payout.method && (
                          <p className="text-xs text-gray-400 mt-1">
                            Method: {payout.method === "bank" ? "Bank Transfer" : "UPI"}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-black text-green-600">{formatCurrency(payout.amount || 0)}</p>
                      {payout.transactionId && (
                        <p className="text-[10px] text-gray-400 mt-1">TXID: {payout.transactionId}</p>
                      )}
                    </div>
                  </div>
                  
                  {/* Breakdown if available */}
                  {payout.breakdown && (
                    <div className="mt-3 pt-3 border-t border-gray-50 flex gap-4 text-xs">
                      {payout.breakdown.orderEarnings > 0 && (
                        <span>Orders: {formatCurrency(payout.breakdown.orderEarnings)}</span>
                      )}
                      {payout.breakdown.tips > 0 && (
                        <span>Tips: {formatCurrency(payout.breakdown.tips)}</span>
                      )}
                      {payout.breakdown.bonuses > 0 && (
                        <span>Bonuses: {formatCurrency(payout.breakdown.bonuses)}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Info Banner */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-4 border border-blue-100">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
            <FaRupeeSign className="text-white text-xs" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800">How earnings are calculated?</p>
            <p className="text-xs text-gray-500 mt-1">
              Your earnings include order revenue minus platform fees and taxes. 
              Payouts are processed weekly on Mondays for the previous week's earnings.
              Minimum payout amount is ₹500.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}