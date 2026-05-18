// FeedbackReviews.jsx
import { useEffect, useState } from "react";
import API from "../../services/axios";
import { Star, ChevronRight, Eye } from "lucide-react";
import toast from "react-hot-toast";

export default function FeedbackReviews() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [showReviewsModal, setShowReviewsModal] = useState(false);

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/restaurants");
      console.log("Restaurants response:", res.data);
      
      // Handle different response structures
      let restaurantsData = [];
      if (res.data?.data) {
        restaurantsData = res.data.data;
      } else if (Array.isArray(res.data)) {
        restaurantsData = res.data;
      } else if (res.data?.restaurants) {
        restaurantsData = res.data.restaurants;
      } else {
        restaurantsData = [];
      }
      
      setRestaurants(restaurantsData);
    } catch (error) {
      console.error("Error fetching restaurants:", error);
      toast.error(error.response?.data?.message || "Failed to load restaurants");
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchRestaurantReviews = async (restaurantId, restaurantName) => {
    try {
      setLoading(true);
      const res = await API.get(`/admin/restaurants/${restaurantId}/ratings`);
      console.log("Reviews response:", res.data);
      
      let reviewsData = [];
      if (res.data?.reviews) {
        reviewsData = res.data.reviews;
      } else if (Array.isArray(res.data)) {
        reviewsData = res.data;
      } else if (res.data?.data) {
        reviewsData = res.data.data;
      } else {
        reviewsData = [];
      }
      
      setReviews(reviewsData);
      setSelectedRestaurant({ id: restaurantId, name: restaurantName });
      setShowReviewsModal(true);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      toast.error(error.response?.data?.message || "Failed to load reviews");
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={14}
          className={i <= Math.round(rating || 0) ? "fill-yellow-400 text-yellow-400" : "text-gray-200 fill-gray-200"}
        />
      ))}
    </div>
  );

  if (loading && restaurants.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Info Banner */}
      <div className="bg-orange-50 border border-orange-100 rounded-2xl p-5">
        <p className="text-sm text-orange-700 font-medium">
          📝 Click on any restaurant to view its customer reviews and ratings.
        </p>
      </div>

      {/* Restaurants Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {restaurants.length === 0 ? (
          <div className="col-span-3 text-center py-16 bg-white rounded-2xl border border-gray-100">
            <p className="text-4xl mb-3">🏪</p>
            <p className="text-gray-500 font-medium">No restaurants found</p>
            <p className="text-gray-400 text-sm mt-1">Add restaurants to see their reviews</p>
          </div>
        ) : (
          restaurants.map((restaurant) => (
            <div
              key={restaurant._id}
              onClick={() => fetchRestaurantReviews(restaurant._id, restaurant.name || restaurant.restaurantName)}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group"
            >
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-orange-400 to-amber-500 text-white flex items-center justify-center font-bold text-lg shadow-md">
                      {(restaurant.name || restaurant.restaurantName)?.[0]?.toUpperCase() || "R"}
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">
                        {restaurant.name || restaurant.restaurantName || "Restaurant"}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {restaurant.type === "Cloud Kitchen" ? "☁️ Cloud Kitchen" : "🍴 Restaurant"}
                      </p>
                    </div>
                  </div>
                  <Eye className="text-gray-300 group-hover:text-orange-500 transition" size={18} />
                </div>

                {/* Rating Section */}
                <div className="flex items-center justify-between mt-2">
                  <div>
                    {renderStars(restaurant.avgRating || restaurant.rating || 0)}
                  </div>
                  <span className="text-lg font-bold text-gray-700">
                    {(restaurant.avgRating || restaurant.rating || 0).toFixed(1)}
                  </span>
                </div>

                {/* Review Count */}
                <div className="mt-3 pt-3 border-t border-gray-50 flex items-center justify-between">
                  <span className="text-xs text-gray-400">
                    {(restaurant.reviewCount || restaurant.totalReviews || 0)} customer reviews
                  </span>
                  <ChevronRight size={16} className="text-gray-300 group-hover:text-orange-500 transition" />
                </div>

                {/* Cuisine Tags */}
                {restaurant.cuisine && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {Array.isArray(restaurant.cuisine) ? (
                      restaurant.cuisine.slice(0, 2).map((c, idx) => (
                        <span key={idx} className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                          {c}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                        {restaurant.cuisine}
                      </span>
                    )}
                    {Array.isArray(restaurant.cuisine) && restaurant.cuisine.length > 2 && (
                      <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                        +{restaurant.cuisine.length - 2}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Reviews Modal */}
      {showReviewsModal && selectedRestaurant && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-gray-800">Customer Reviews</h2>
                <p className="text-sm text-gray-500">{selectedRestaurant.name}</p>
              </div>
              <button
                onClick={() => {
                  setShowReviewsModal(false);
                  setSelectedRestaurant(null);
                  setReviews([]);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 transition text-gray-500"
              >
                ✕
              </button>
            </div>

            {/* Reviews List */}
            <div className="overflow-y-auto p-6 space-y-4 max-h-[70vh]">
              {reviews.length === 0 ? (
                <div className="text-center py-12">
                  <span className="text-5xl mb-3 block">⭐</span>
                  <p className="text-gray-400 font-medium">No reviews yet</p>
                  <p className="text-gray-300 text-sm mt-1">Customers haven't reviewed this restaurant</p>
                </div>
              ) : (
                reviews.map((review) => (
                  <div key={review._id} className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold">
                          {review.user?.name?.[0]?.toUpperCase() || "C"}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">{review.user?.name || "Anonymous"}</p>
                          <p className="text-xs text-gray-400">
                            {new Date(review.createdAt).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric"
                            })}
                          </p>
                        </div>
                      </div>
                      {renderStars(review.rating)}
                    </div>
                    <p className="text-gray-600 text-sm mt-3 leading-relaxed pl-2 border-l-2 border-orange-200">
                      "{review.comment}"
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-100 px-6 py-3 text-center">
              <p className="text-xs text-gray-400">
                {reviews.length} total {reviews.length === 1 ? "review" : "reviews"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}