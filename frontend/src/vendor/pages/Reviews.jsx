// src/vendor/pages/Reviews.jsx
import { useState, useEffect } from "react";
import API from "../../services/axios";
import { FaStar, FaSpinner, FaReply, FaEdit, FaTrash, FaCheck, FaTimes, FaUser } from "react-icons/fa";

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [replyId, setReplyId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [editingReplyId, setEditingReplyId] = useState(null);
  const [editText, setEditText] = useState("");
  const [filter, setFilter] = useState("all"); // all, 5,4,3,2,1
  const [sortBy, setSortBy] = useState("newest"); // newest, oldest, highest, lowest

  const fetchAll = async () => {
    setLoading(true);
    try {
      console.log("Fetching reviews...");
      
      const [r, s] = await Promise.all([
        API.get("/vendor/reviews"),
        API.get("/vendor/reviews/summary")
      ]);
      
      // Handle reviews response
      let reviewsData = r.data.data || r.data || [];
      if (!Array.isArray(reviewsData)) {
        reviewsData = Object.values(reviewsData);
      }
      setReviews(reviewsData);
      
      // Handle summary response
      let summaryData = s.data.data || s.data;
      setSummary({
        avgRating: summaryData?.averageRating || summaryData?.avgRating || 0,
        totalReviews: summaryData?.totalReviews || 0,
        distribution: summaryData?.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
      });
      
      console.log(`Loaded ${reviewsData.length} reviews`);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      setReviews([]);
      setSummary({
        avgRating: 0,
        totalReviews: 0,
        distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const sendReply = async (id) => {
    if (!replyText.trim()) {
      alert("Please enter a reply message");
      return;
    }
    
    setSending(true);
    try {
      await API.post(`/vendor/reviews/${id}/reply`, { reply: replyText });
      setReplyId(null);
      setReplyText("");
      fetchAll();
      alert("Reply sent successfully!");
    } catch (error) {
      console.error("Error sending reply:", error);
      alert(error.response?.data?.message || "Failed to send reply");
    } finally {
      setSending(false);
    }
  };

  const updateReply = async (id) => {
    if (!editText.trim()) {
      alert("Please enter a reply message");
      return;
    }
    
    setSending(true);
    try {
      await API.put(`/vendor/reviews/${id}/reply`, { reply: editText });
      setEditingReplyId(null);
      setEditText("");
      fetchAll();
      alert("Reply updated successfully!");
    } catch (error) {
      console.error("Error updating reply:", error);
      alert(error.response?.data?.message || "Failed to update reply");
    } finally {
      setSending(false);
    }
  };

  const deleteReply = async (id) => {
    if (!window.confirm("Are you sure you want to delete your reply?")) return;
    
    setSending(true);
    try {
      await API.delete(`/vendor/reviews/${id}/reply`);
      fetchAll();
      alert("Reply deleted successfully!");
    } catch (error) {
      console.error("Error deleting reply:", error);
      alert(error.response?.data?.message || "Failed to delete reply");
    } finally {
      setSending(false);
    }
  };

  // Filter and sort reviews
  const getFilteredReviews = () => {
    let filtered = [...reviews];
    
    // Filter by rating
    if (filter !== "all") {
      filtered = filtered.filter(r => r.rating === parseInt(filter));
    }
    
    // Sort
    switch(sortBy) {
      case "newest":
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case "oldest":
        filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        break;
      case "highest":
        filtered.sort((a, b) => b.rating - a.rating);
        break;
      case "lowest":
        filtered.sort((a, b) => a.rating - b.rating);
        break;
      default:
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    
    return filtered;
  };

  const filteredReviews = getFilteredReviews();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <FaSpinner className="animate-spin text-orange-500 text-4xl mb-3" />
        <p className="text-gray-400 text-sm">Loading reviews...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800">Customer Reviews</h1>
          <p className="text-gray-400 text-sm mt-1">Read and respond to customer feedback</p>
        </div>
      </div>

      {/* Rating Summary Card */}
      {summary && (
        <div className="bg-gradient-to-r from-orange-50 to-white rounded-2xl border border-orange-100 p-6 shadow-sm">
          <div className="flex flex-col md:flex-row items-center gap-6">
            {/* Average Rating */}
            <div className="text-center">
              <p className="text-6xl font-black text-gray-800">{summary.avgRating?.toFixed(1) || "0.0"}</p>
              <div className="flex gap-0.5 justify-center mt-2">
                {[1, 2, 3, 4, 5].map(s => (
                  <FaStar 
                    key={s} 
                    className={`text-lg ${s <= Math.round(summary.avgRating || 0) ? "text-yellow-400" : "text-gray-300"}`} 
                  />
                ))}
              </div>
              <p className="text-sm text-gray-500 mt-2">Based on {summary.totalReviews || 0} reviews</p>
            </div>
            
            {/* Rating Distribution */}
            <div className="flex-1 space-y-2">
              {[5, 4, 3, 2, 1].map(star => {
                const count = summary.distribution?.[star] || 0;
                const percentage = summary.totalReviews ? Math.round((count / summary.totalReviews) * 100) : 0;
                return (
                  <button
                    key={star}
                    onClick={() => setFilter(filter === star.toString() ? "all" : star.toString())}
                    className="flex items-center gap-3 w-full group"
                  >
                    <span className="w-12 text-sm font-semibold text-gray-600">{star} ★</span>
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-yellow-400 rounded-full transition-all duration-300"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="w-12 text-sm text-gray-500 text-right">{count}</span>
                    <span className="w-12 text-xs text-gray-400">{percentage}%</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Filter and Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              filter === "all" 
                ? "bg-orange-500 text-white" 
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All Reviews ({reviews.length})
          </button>
          {[5, 4, 3, 2, 1].map(star => {
            const count = summary?.distribution?.[star] || 0;
            return count > 0 && (
              <button
                key={star}
                onClick={() => setFilter(star.toString())}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filter === star.toString()
                    ? "bg-orange-500 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {star} ★ ({count})
              </button>
            );
          })}
        </div>
        
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-600 focus:outline-none focus:border-orange-400"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="highest">Highest Rated</option>
          <option value="lowest">Lowest Rated</option>
        </select>
      </div>

      {/* Reviews List */}
      {filteredReviews.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaStar className="text-gray-300 text-3xl" />
          </div>
          <p className="text-gray-400 font-medium">No reviews found</p>
          <p className="text-gray-300 text-sm mt-1">
            {filter !== "all" ? "Try changing the rating filter" : "Customers haven't reviewed you yet"}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReviews.map((review) => (
            <div 
              key={review._id} 
              className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
            >
              <div className="p-5 space-y-4">
                {/* Customer Info */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-orange-400 to-amber-500 rounded-full flex items-center justify-center text-white font-black text-lg shadow-md">
                      {(review.user?.name || review.customer?.name || "C")[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">{review.user?.name || review.customer?.name || "Anonymous Customer"}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map(s => (
                            <FaStar 
                              key={s} 
                              className={`text-xs ${s <= review.rating ? "text-yellow-400" : "text-gray-200"}`} 
                            />
                          ))}
                        </div>
                        <span className="text-xs text-gray-400">•</span>
                        <p className="text-xs text-gray-400">
                          {new Date(review.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric"
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Order Reference if available */}
                  {review.order && (
                    <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-1 rounded-full">
                      Order #{review.order?.orderId?.slice(-6) || review.order?._id?.slice(-6)}
                    </span>
                  )}
                </div>

                {/* Review Comment */}
                <p className="text-gray-600 leading-relaxed pl-2 border-l-2 border-orange-200">
                  "{review.comment}"
                </p>

                {/* Existing Reply */}
                {review.reply && (
                  <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 ml-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
                          <FaReply className="text-white text-[8px]" />
                        </div>
                        <p className="text-xs font-bold text-orange-600">Your Reply</p>
                      </div>
                      {editingReplyId !== review._id && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditingReplyId(review._id);
                              setEditText(review.reply);
                            }}
                            className="text-blue-500 hover:text-blue-600 transition text-xs flex items-center gap-1"
                          >
                            <FaEdit className="text-[10px]" /> Edit
                          </button>
                          <button
                            onClick={() => deleteReply(review._id)}
                            disabled={sending}
                            className="text-red-500 hover:text-red-600 transition text-xs flex items-center gap-1"
                          >
                            <FaTrash className="text-[10px]" /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                    
                    {editingReplyId === review._id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-orange-400 transition resize-none"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateReply(review._id)}
                            disabled={sending}
                            className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg transition flex items-center gap-1"
                          >
                            {sending ? <FaSpinner className="animate-spin" /> : <FaCheck />}
                            Update
                          </button>
                          <button
                            onClick={() => {
                              setEditingReplyId(null);
                              setEditText("");
                            }}
                            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-bold rounded-lg transition"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-700">{review.reply}</p>
                    )}
                  </div>
                )}

                {/* Reply Button / Form */}
                {!review.reply && replyId !== review._id && (
                  <button
                    onClick={() => setReplyId(review._id)}
                    className="flex items-center gap-2 text-sm text-orange-500 font-semibold hover:text-orange-600 transition ml-4"
                  >
                    <FaReply className="text-xs" />
                    Reply to Customer
                  </button>
                )}

                {/* Reply Form */}
                {replyId === review._id && (
                  <div className="space-y-3 ml-4">
                    <textarea
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write your reply to this customer..."
                      className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-400 transition resize-none"
                    />
                    <div className="flex gap-3">
                      <button
                        onClick={() => sendReply(review._id)}
                        disabled={sending}
                        className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold rounded-xl transition disabled:opacity-50 flex items-center gap-2"
                      >
                        {sending ? <FaSpinner className="animate-spin" /> : <FaCheck />}
                        Send Reply
                      </button>
                      <button
                        onClick={() => {
                          setReplyId(null);
                          setReplyText("");
                        }}
                        className="px-5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm font-bold rounded-xl transition flex items-center gap-2"
                      >
                        <FaTimes /> Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}