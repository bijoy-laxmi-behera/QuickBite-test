// src/vendor/pages/Complaint.jsx
import { useState, useEffect } from "react";
import API from "../../services/axios";
import { 
  FaSpinner, FaSearch, FaFilter, FaEye, FaReply, 
  FaCheckCircle, FaTimesCircle, FaClock, FaUser,
  FaShoppingBag, FaStar, FaInfoCircle, FaFileAlt,
  FaImage, FaComment, FaPhone, FaEnvelope, FaChartBar
} from "react-icons/fa";
import { MdLocalOffer } from "react-icons/md";

const STATUS_COLORS = {
  pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
  in_review: "bg-blue-100 text-blue-700 border-blue-200",
  resolved: "bg-green-100 text-green-700 border-green-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
  escalated: "bg-red-100 text-red-600 border-red-200"
};

const STATUS_ICONS = {
  pending: <FaClock className="text-yellow-500" />,
  in_review: <FaEye className="text-blue-500" />,
  resolved: <FaCheckCircle className="text-green-500" />,
  closed: <FaTimesCircle className="text-gray-500" />,
  escalated: <FaInfoCircle className="text-red-500" />
};

const ISSUE_TYPES = {
  food_quality: { label: "Food Quality", icon: "🍽️", color: "orange" },
  missing_items: { label: "Missing Items", icon: "📦", color: "red" },
  wrong_items: { label: "Wrong Items", icon: "🔄", color: "purple" },
  delayed: { label: "Delayed Delivery", icon: "⏰", color: "blue" },
  rude_delivery: { label: "Rude Delivery", icon: "😤", color: "red" },
  other: { label: "Other", icon: "📝", color: "gray" }
};

export default function Complaint() {
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tab, setTab] = useState("list"); // list, details

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const [complaintsRes, statsRes] = await Promise.all([
        API.get("/vendor/complaints"),
        API.get("/vendor/complaints/stats")
      ]);
      
      setComplaints(complaintsRes.data.data || []);
      setStats(statsRes.data.data);
    } catch (error) {
      console.error("Error fetching complaints:", error);
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
    // Poll every 30 seconds for updates
    const interval = setInterval(fetchComplaints, 30000);
    return () => clearInterval(interval);
  }, []);

  const sendReply = async (complaintId) => {
    if (!replyText.trim()) {
      alert("Please enter a reply message");
      return;
    }
    
    setSending(true);
    try {
      await API.post(`/vendor/complaints/${complaintId}/message`, { 
        message: replyText 
      });
      setReplyText("");
      fetchComplaints();
      alert("Reply sent successfully!");
    } catch (error) {
      console.error("Error sending reply:", error);
      alert(error.response?.data?.message || "Failed to send reply");
    } finally {
      setSending(false);
    }
  };

  const sendOffer = async (complaintId, offerDetails) => {
    setSending(true);
    try {
      await API.post(`/vendor/complaints/${complaintId}/message`, {
        message: `We'd like to offer you a ${offerDetails.discount}% discount on your next order as compensation.`,
        isOffer: true,
        offerDetails: {
          type: offerDetails.type,
          discount: offerDetails.discount,
          code: offerDetails.code,
          validUntil: offerDetails.validUntil
        }
      });
      fetchComplaints();
      alert("Offer sent to customer!");
    } catch (error) {
      console.error("Error sending offer:", error);
      alert("Failed to send offer");
    } finally {
      setSending(false);
    }
  };

  const resolveComplaint = async (complaintId) => {
    if (!window.confirm("Mark this complaint as resolved?")) return;
    
    try {
      await API.patch(`/vendor/complaints/${complaintId}/resolve`);
      fetchComplaints();
      alert("Complaint marked as resolved");
    } catch (error) {
      console.error("Error resolving complaint:", error);
      alert("Failed to resolve complaint");
    }
  };

  const getFilteredComplaints = () => {
    let filtered = [...complaints];
    
    if (statusFilter !== "all") {
      filtered = filtered.filter(c => c.status === statusFilter);
    }
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(c => 
        c.order?.orderId?.toLowerCase().includes(term) ||
        c.customer?.name?.toLowerCase().includes(term) ||
        c.customer?.phone?.includes(term) ||
        c.description?.toLowerCase().includes(term)
      );
    }
    
    return filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  const filteredComplaints = getFilteredComplaints();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <FaSpinner className="animate-spin text-orange-500 text-4xl mb-3" />
        <p className="text-gray-400 text-sm">Loading complaints...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800">Customer Complaints</h1>
          <p className="text-gray-400 text-sm mt-1">Manage and respond to customer issues</p>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                <FaFileAlt className="text-orange-500" />
              </div>
              <span className="text-2xl font-black text-gray-800">{stats.total || 0}</span>
            </div>
            <p className="text-xs text-gray-400 mt-2">Total Complaints</p>
          </div>
          
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
                <FaClock className="text-yellow-500" />
              </div>
              <span className="text-2xl font-black text-gray-800">{stats.pending || 0}</span>
            </div>
            <p className="text-xs text-gray-400 mt-2">Pending</p>
          </div>
          
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <FaEye className="text-blue-500" />
              </div>
              <span className="text-2xl font-black text-gray-800">{stats.inReview || 0}</span>
            </div>
            <p className="text-xs text-gray-400 mt-2">In Review</p>
          </div>
          
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                <FaCheckCircle className="text-green-500" />
              </div>
              <span className="text-2xl font-black text-gray-800">{stats.resolved || 0}</span>
            </div>
            <p className="text-xs text-gray-400 mt-2">Resolved</p>
          </div>
          
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                <FaChartBar className="text-purple-500" />
              </div>
              <span className="text-2xl font-black text-gray-800">{stats.resolutionRate || 0}%</span>
            </div>
            <p className="text-xs text-gray-400 mt-2">Resolution Rate</p>
          </div>
        </div>
      )}

      {/* Search and Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
        <div className="flex items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
            <input
              type="text"
              placeholder="Search by order ID, customer name, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition"
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 focus:outline-none focus:border-orange-400 bg-white"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="in_review">In Review</option>
            <option value="resolved">Resolved</option>
            <option value="escalated">Escalated</option>
          </select>
        </div>
        
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <FaFilter className="text-[10px]" />
          <span>{filteredComplaints.length} complaints</span>
        </div>
      </div>

      {/* Complaints List */}
      {filteredComplaints.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaFileAlt className="text-gray-300 text-3xl" />
          </div>
          <p className="text-gray-400 font-medium">No complaints found</p>
          <p className="text-gray-300 text-sm mt-1">
            {searchTerm || statusFilter !== "all" ? "Try changing your filters" : "No customer complaints yet"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredComplaints.map((complaint) => {
            const issueType = ISSUE_TYPES[complaint.issue] || ISSUE_TYPES.other;
            
            return (
              <div
                key={complaint._id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer"
                onClick={() => {
                  setSelectedComplaint(complaint);
                  setTab("details");
                }}
              >
                {/* Header */}
                <div className={`px-5 py-4 border-b flex items-center justify-between ${STATUS_COLORS[complaint.status]?.split(' ')[0] + '-50'}`}>
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{issueType.icon}</span>
                    <div>
                      <p className="text-xs text-gray-400 font-medium">Order #{complaint.order?.orderId?.slice(-8) || "N/A"}</p>
                      <p className="text-sm font-bold text-gray-800">{issueType.label}</p>
                    </div>
                  </div>
                  <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold ${STATUS_COLORS[complaint.status]}`}>
                    {STATUS_ICONS[complaint.status]}
                    <span>{complaint.status?.replace("_", " ").toUpperCase()}</span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 space-y-3">
                  {/* Customer Info */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                      <FaUser className="text-gray-400" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{complaint.customer?.name || "Customer"}</p>
                      <p className="text-xs text-gray-400">{complaint.customer?.phone || "No phone"}</p>
                    </div>
                    <div className="ml-auto text-right">
                      <p className="text-xs text-gray-400">
                        {new Date(complaint.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short"
                        })}
                      </p>
                    </div>
                  </div>

                  {/* Complaint Description */}
                  <p className="text-sm text-gray-600 line-clamp-2 pl-2 border-l-2 border-red-200">
                    "{complaint.description}"
                  </p>

                  {/* Photos if any */}
                  {complaint.photos && complaint.photos.length > 0 && (
                    <div className="flex gap-2">
                      <FaImage className="text-gray-400 text-xs mt-0.5" />
                      <p className="text-xs text-gray-400">{complaint.photos.length} photo(s) attached</p>
                    </div>
                  )}

                  {/* Resolution if any */}
                  {complaint.resolution && (
                    <div className="bg-green-50 rounded-xl p-3">
                      <p className="text-xs font-bold text-green-600 mb-1">Resolution Offered</p>
                      <p className="text-xs text-green-700">{complaint.resolution.message}</p>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <FaComment className="text-[10px]" />
                    <span>{complaint.messages?.length || 0} messages</span>
                  </div>
                  {complaint.status !== "resolved" && complaint.status !== "closed" && (
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedComplaint(complaint);
                          setTab("details");
                        }}
                        className="text-xs font-semibold text-orange-500 hover:text-orange-600"
                      >
                        View & Reply →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Complaint Detail Modal/Side Panel */}
      {selectedComplaint && tab === "details" && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-black text-gray-800">Complaint Details</h2>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_COLORS[selectedComplaint.status]}`}>
                  {selectedComplaint.status?.replace("_", " ").toUpperCase()}
                </span>
              </div>
              <button
                onClick={() => {
                  setSelectedComplaint(null);
                  setTab("list");
                  setReplyText("");
                }}
                className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 text-gray-500"
              >
                <FaTimesCircle />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Order Info */}
              <div className="bg-orange-50 rounded-2xl p-4 border border-orange-100">
                <div className="flex items-center gap-3 mb-3">
                  <FaShoppingBag className="text-orange-500" />
                  <h3 className="font-black text-gray-800">Order Information</h3>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-gray-400">Order ID</p>
                    <p className="font-semibold text-gray-800">#{selectedComplaint.order?.orderId || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Total Amount</p>
                    <p className="font-semibold text-gray-800">₹{selectedComplaint.order?.totalAmount || 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Order Date</p>
                    <p className="font-semibold text-gray-800">
                      {new Date(selectedComplaint.order?.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Customer Info */}
              <div className="bg-gray-50 rounded-2xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <FaUser className="text-gray-500" />
                  <h3 className="font-black text-gray-800">Customer Details</h3>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-gray-400 w-24">Name:</span>
                    <span className="font-semibold text-gray-800">{selectedComplaint.customer?.name || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-gray-400 w-24">Phone:</span>
                    <span className="font-semibold text-gray-800">{selectedComplaint.customer?.phone || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-gray-400 w-24">Email:</span>
                    <span className="font-semibold text-gray-800">{selectedComplaint.customer?.email || "—"}</span>
                  </div>
                </div>
              </div>

              {/* Complaint Details */}
              <div className="bg-red-50 rounded-2xl p-4 border border-red-100">
                <div className="flex items-center gap-3 mb-3">
                  <FaInfoCircle className="text-red-500" />
                  <h3 className="font-black text-gray-800">Complaint Details</h3>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-400">Issue Type</p>
                    <p className="font-semibold text-gray-800">
                      {ISSUE_TYPES[selectedComplaint.issue]?.label || selectedComplaint.issue}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Description</p>
                    <p className="text-sm text-gray-700 mt-1">{selectedComplaint.description}</p>
                  </div>
                  {selectedComplaint.photos && selectedComplaint.photos.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-400 mb-2">Attached Photos</p>
                      <div className="flex gap-2">
                        {selectedComplaint.photos.map((photo, idx) => (
                          <img
                            key={idx}
                            src={photo}
                            alt={`Evidence ${idx + 1}`}
                            className="w-20 h-20 rounded-lg object-cover border border-gray-200 cursor-pointer hover:opacity-80"
                            onClick={() => window.open(photo, "_blank")}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Message Thread */}
              {selectedComplaint.messages && selectedComplaint.messages.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <h3 className="font-black text-gray-800 text-sm">Conversation Thread</h3>
                  </div>
                  <div className="p-4 space-y-3 max-h-64 overflow-y-auto">
                    {selectedComplaint.messages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex ${msg.senderRole === "vendor" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                            msg.senderRole === "vendor"
                              ? "bg-orange-500 text-white"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          <p className="text-sm">{msg.message}</p>
                          <p className={`text-[10px] mt-1 ${msg.senderRole === "vendor" ? "text-orange-200" : "text-gray-400"}`}>
                            {msg.senderRole === "vendor" ? "You" : "Customer"} • {new Date(msg.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reply Box */}
              {selectedComplaint.status !== "resolved" && selectedComplaint.status !== "closed" && (
                <div className="space-y-3">
                  <label className="text-xs text-gray-400 font-semibold uppercase tracking-wide">
                    Your Reply
                  </label>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type your response to the customer..."
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-400 transition resize-none"
                  />
                  <div className="flex gap-3">
                    <button
                      onClick={() => sendReply(selectedComplaint._id)}
                      disabled={sending || !replyText.trim()}
                      className="flex-1 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold rounded-xl transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {sending ? <FaSpinner className="animate-spin" /> : <FaReply />}
                      Send Reply
                    </button>
                    <button
                      onClick={() => resolveComplaint(selectedComplaint._id)}
                      disabled={sending}
                      className="px-5 py-2.5 bg-green-500 hover:bg-green-600 text-white text-sm font-bold rounded-xl transition flex items-center gap-2"
                    >
                      <FaCheckCircle /> Mark Resolved
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}