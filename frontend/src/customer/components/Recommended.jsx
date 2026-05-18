// src/customer/components/Recommended.jsx
import { useState, useEffect } from "react";
import RestaurantCard from "./RestaurantCard";
import API from "../../services/axios";

// Keep static images as fallbacks
import spiceKitchen from "../../assets/restaurants/spice-kitchen1.jpg";
import biryaniHub from "../../assets/restaurants/biryanihub1.jpg";
import chineseWok from "../../assets/restaurants/chinese-wok.jpg";
import dailyTiffin from "../../assets/restaurants/daily-tiffin.jpg";
import greenBowl from "../../assets/restaurants/green-bowl1.jpg";
import pizzaTown from "../../assets/restaurants/pizzatown1.jpg";

const fallbackImages = {
  "Spice Kitchen": spiceKitchen,
  "Biryani Hub": biryaniHub,
  "Pizza Town": pizzaTown,
  "Green Bowl": greenBowl,
  "Daily Tiffin": dailyTiffin,
  "Chinese Wok": chineseWok,
};

const defaultFallback = "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=400&q=80";

const getRestaurantImage = (restaurantName) => {
  return fallbackImages[restaurantName] || defaultFallback;
};

function Recommended({ activeCategory, setPage, setSelectedRestaurant, setFavourites }) {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        setLoading(true);
        setError(null);
        
        let url = "/customer/restaurants";
        
        if (activeCategory && activeCategory !== "All") {
          url += `?cuisine=${encodeURIComponent(activeCategory)}`;
        }
        
        const response = await API.get(url);
        
        if (response.data.success) {
          const transformedData = response.data.data.map((restaurant) => ({
            id: restaurant._id,
            _id: restaurant._id,
            name: restaurant.name,
            type: restaurant.type || "Restaurant",
            rating: restaurant.rating || "4.0",
            image: restaurant.logo || getRestaurantImage(restaurant.name),
            cuisine: restaurant.cuisine || "", // Ensure it's always a string
            address: restaurant.address,
            location: restaurant.location,
            deliveryTime: restaurant.deliveryTime,
            minOrder: restaurant.minOrder,
            items: restaurant.menuItems || []
          }));
          
          setRestaurants(transformedData);
        } else {
          setError("Failed to load restaurants");
        }
      } catch (err) {
        console.error("Error fetching restaurants:", err);
        setError(err.response?.data?.message || "Failed to fetch restaurants");
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, [activeCategory]);

  const handleSeeAll = () => {
    window.dispatchEvent(new CustomEvent('seeAllRestaurants'));
  };

  // FIXED: Safe filtering with proper null checks
  const filteredData = restaurants.filter((res) => {
    if (activeCategory === "All") return true;
    
    // SAFE: Convert cuisine to string before calling toLowerCase
    const cuisineStr = res.cuisine ? String(res.cuisine).toLowerCase() : "";
    const categoryLower = String(activeCategory).toLowerCase();
    
    if (cuisineStr && cuisineStr.includes(categoryLower)) {
      return true;
    }
    
    // Check if any menu item matches the category
    if (res.items && res.items.length > 0) {
      return res.items.some((item) => {
        const itemCategory = item.category?.name ? String(item.category.name).toLowerCase() : "";
        const itemName = item.name ? String(item.name).toLowerCase() : "";
        return itemCategory.includes(categoryLower) || itemName.includes(categoryLower);
      });
    }
    
    return false;
  });

  if (loading) {
    return (
      <div className="mt-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg sm:text-xl font-bold text-gray-800">
            🍴 Restaurants For You
          </h2>
          <span className="text-orange-500 text-xs sm:text-sm font-medium cursor-pointer hover:underline">
            See All
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl shadow-sm overflow-hidden animate-pulse">
              <div className="h-40 bg-gray-200"></div>
              <div className="p-3">
                <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg sm:text-xl font-bold text-gray-800">
            🍴 Restaurants For You
          </h2>
        </div>
        <div className="text-center py-12 text-red-400">
          <p className="text-3xl mb-2">⚠️</p>
          <p className="font-semibold">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-4 text-orange-500 underline"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg sm:text-xl font-bold text-gray-800">
          🍴 Restaurants For You
        </h2>
        <span 
          onClick={handleSeeAll}
          className="text-orange-500 text-xs sm:text-sm font-medium cursor-pointer hover:underline"
        >
          See All
        </span>
      </div>

      {filteredData.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-3xl mb-2">🔍</p>
          <p className="font-semibold">No restaurants found for this category</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
          {filteredData.map((res) => (
            <RestaurantCard
              key={res.id || res._id}
              restaurant={res}
              setPage={setPage}
              setSelectedRestaurant={setSelectedRestaurant}
              setFavourites={setFavourites}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default Recommended;