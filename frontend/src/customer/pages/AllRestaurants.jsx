// customer/pages/AllRestaurants.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaSearch, FaStar, FaClock, FaMotorcycle, FaArrowLeft, FaLeaf, FaDrumstickBite, FaSpinner, FaHeart, FaRegHeart, FaFilter, FaUtensils, FaTag, FaStore } from 'react-icons/fa';
import API from '../../services/axios';

const AllRestaurants = () => {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState([]);
  const [filteredRestaurants, setFilteredRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Filter states
  const [activeFilters, setActiveFilters] = useState({
    veg: false,
    nonVeg: false,
    cuisine: '',
    rating: 0,
    openNow: false,
    sortBy: 'rating'
  });
  
  const [favoriteRestaurants, setFavoriteRestaurants] = useState([]);
  const [availableCuisines, setAvailableCuisines] = useState([]);

  useEffect(() => {
    fetchAllRestaurants();
  }, []);

  useEffect(() => {
    filterAndSortRestaurants();
  }, [searchTerm, activeFilters, restaurants]);

  const fetchAllRestaurants = async () => {
    try {
      setLoading(true);
      const response = await API.get('/customer/restaurants');
      if (response.data.success) {
        const restaurantData = response.data.data || [];
        const sanitizedData = restaurantData.map(rest => ({
          ...rest,
          cuisine: rest.cuisine ? String(rest.cuisine) : "",
          isOpen: rest.isOpen !== undefined ? rest.isOpen : true,
          deliveryFee: rest.deliveryFee || 0,
          offer: rest.offer || null
        }));
        setRestaurants(sanitizedData);
        setFilteredRestaurants(sanitizedData);
        // src/customer/pages/AllRestaurants.jsx (FIXED - added getCuisineString)
// Add this function at the top of the component:

const getCuisineString = (cuisine) => {
  if (!cuisine) return "";
  if (typeof cuisine === 'string') return cuisine;
  if (Array.isArray(cuisine)) return cuisine.join(", ");
  return String(cuisine);
};

// And use it consistently throughout the component
        // Extract unique cuisines for filter
        const cuisines = [...new Set(sanitizedData.map(r => 
          getCuisineString(r.cuisine).split(',').map(c => c.trim())
        ).flat())].filter(Boolean);
        setAvailableCuisines(cuisines.slice(0, 10)); // Top 10 cuisines
      }
    } catch (error) {
      console.error('Error fetching restaurants:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCuisineString = (cuisine) => {
    if (!cuisine) return "";
    if (typeof cuisine === 'string') return cuisine;
    if (Array.isArray(cuisine)) return cuisine.join(", ");
    return String(cuisine);
  };

  const hasVegOptions = (restaurant) => {
    const cuisine = getCuisineString(restaurant.cuisine).toLowerCase();
    const name = restaurant.name?.toLowerCase() || "";
    return cuisine.includes('veg') || cuisine.includes('vegetarian') ||
           name.includes('veg') || name.includes('pure veg');
  };

  const hasNonVegOptions = (restaurant) => {
    const cuisine = getCuisineString(restaurant.cuisine).toLowerCase();
    const name = restaurant.name?.toLowerCase() || "";
    return cuisine.includes('chicken') || cuisine.includes('mutton') ||
           cuisine.includes('fish') || cuisine.includes('egg') ||
           cuisine.includes('prawn') || name.includes('biryani');
  };

  const isRestaurantOpen = (restaurant) => {
    // Assuming restaurant has openTime and closeTime fields
    if (!restaurant.openTime || !restaurant.closeTime) return restaurant.isOpen !== false;
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTime = currentHour * 60 + currentMinute;
    
    const [openHour, openMinute] = restaurant.openTime.split(':').map(Number);
    const [closeHour, closeMinute] = restaurant.closeTime.split(':').map(Number);
    const openTime = openHour * 60 + openMinute;
    const closeTime = closeHour * 60 + closeMinute;
    
    return currentTime >= openTime && currentTime <= closeTime;
  };

  const toggleFavorite = (restaurantId) => {
    setFavoriteRestaurants(prev => 
      prev.includes(restaurantId) 
        ? prev.filter(id => id !== restaurantId)
        : [...prev, restaurantId]
    );
  };

  const filterAndSortRestaurants = () => {
    let filtered = [...restaurants];
    
    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(restaurant =>
        restaurant.name?.toLowerCase().includes(term) ||
        getCuisineString(restaurant.cuisine).toLowerCase().includes(term) ||
        restaurant.address?.city?.toLowerCase().includes(term)
      );
    }
    
    // Veg filter
    if (activeFilters.veg) {
      filtered = filtered.filter(restaurant => hasVegOptions(restaurant));
    }
    
    // Non-veg filter
    if (activeFilters.nonVeg) {
      filtered = filtered.filter(restaurant => hasNonVegOptions(restaurant));
    }
    
    // Cuisine filter
    if (activeFilters.cuisine) {
      filtered = filtered.filter(restaurant => 
        getCuisineString(restaurant.cuisine).toLowerCase().includes(activeFilters.cuisine.toLowerCase())
      );
    }
    
    // Rating filter
    if (activeFilters.rating > 0) {
      filtered = filtered.filter(restaurant => (restaurant.rating || 0) >= activeFilters.rating);
    }
    
    // Open now filter
    if (activeFilters.openNow) {
      filtered = filtered.filter(restaurant => isRestaurantOpen(restaurant));
    }
    
    // Sorting
    if (activeFilters.sortBy === 'rating') {
      filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (activeFilters.sortBy === 'time') {
      const getTime = (time) => {
        if (!time) return 40;
        if (typeof time === 'string') return parseInt(time.split('-')[0]) || 40;
        return parseInt(time) || 40;
      };
      filtered.sort((a, b) => getTime(a.deliveryTime) - getTime(b.deliveryTime));
    } else if (activeFilters.sortBy === 'price') {
      filtered.sort((a, b) => (a.minOrder || 999) - (b.minOrder || 999));
    } else if (activeFilters.sortBy === 'deliveryFee') {
      filtered.sort((a, b) => (a.deliveryFee || 0) - (b.deliveryFee || 0));
    }
    
    setFilteredRestaurants(filtered);
  };

  const clearFilters = () => {
    setActiveFilters({
      veg: false,
      nonVeg: false,
      cuisine: '',
      rating: 0,
      openNow: false,
      sortBy: 'rating'
    });
    setSearchTerm('');
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (activeFilters.veg) count++;
    if (activeFilters.nonVeg) count++;
    if (activeFilters.cuisine) count++;
    if (activeFilters.rating > 0) count++;
    if (activeFilters.openNow) count++;
    return count;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <FaSpinner className="animate-spin text-orange-500 text-3xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-6">
        
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <FaArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-800">All Restaurants</h1>
        </div>

        {/* Search Bar */}
        <div className="relative mb-6">
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by restaurant name, cuisine, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white shadow-sm"
          />
        </div>

        {/* Filter Chips Section */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="text-sm font-semibold text-gray-700 mr-2">Filters:</span>
            
            {/* Veg Filter Chip */}
            <button
              onClick={() => setActiveFilters({...activeFilters, veg: !activeFilters.veg, nonVeg: false})}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                activeFilters.veg
                  ? 'bg-green-600 text-white shadow-md'
                  : 'bg-white text-gray-700 hover:bg-green-50 border border-gray-200'
              }`}
            >
              <FaLeaf className={activeFilters.veg ? 'text-white' : 'text-green-600'} />
              Veg
            </button>
            
            {/* Non-Veg Filter Chip */}
            <button
              onClick={() => setActiveFilters({...activeFilters, nonVeg: !activeFilters.nonVeg, veg: false})}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                activeFilters.nonVeg
                  ? 'bg-red-600 text-white shadow-md'
                  : 'bg-white text-gray-700 hover:bg-red-50 border border-gray-200'
              }`}
            >
              <FaDrumstickBite className={activeFilters.nonVeg ? 'text-white' : 'text-red-600'} />
              Non-Veg
            </button>
            
            {/* Cuisine Filter Dropdown */}
            <div className="relative">
              <select
                value={activeFilters.cuisine}
                onChange={(e) => setActiveFilters({...activeFilters, cuisine: e.target.value})}
                className="px-4 py-2 rounded-full text-sm font-semibold bg-white border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none cursor-pointer"
              >
                <option value="">All Cuisines</option>
                {availableCuisines.map(cuisine => (
                  <option key={cuisine} value={cuisine}>{cuisine}</option>
                ))}
              </select>
            </div>
            
            {/* Rating Filter Dropdown */}
            <div className="relative">
              <select
                value={activeFilters.rating}
                onChange={(e) => setActiveFilters({...activeFilters, rating: Number(e.target.value)})}
                className="px-4 py-2 rounded-full text-sm font-semibold bg-white border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none cursor-pointer"
              >
                <option value="0">All Ratings</option>
                <option value="4">4.0+ Stars</option>
                <option value="4.5">4.5+ Stars</option>
                <option value="4.8">4.8+ Stars</option>
              </select>
            </div>
            
            {/* Open Now Filter Chip */}
            <button
              onClick={() => setActiveFilters({...activeFilters, openNow: !activeFilters.openNow})}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                activeFilters.openNow
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-white text-gray-700 hover:bg-blue-50 border border-gray-200'
              }`}
            >
              <FaStore className={activeFilters.openNow ? 'text-white' : 'text-blue-600'} />
              Open Now
            </button>
            
            {/* Sort By Dropdown */}
            <div className="relative">
              <select
                value={activeFilters.sortBy}
                onChange={(e) => setActiveFilters({...activeFilters, sortBy: e.target.value})}
                className="px-4 py-2 rounded-full text-sm font-semibold bg-white border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none cursor-pointer"
              >
                <option value="rating">Sort by Rating ⭐</option>
                <option value="time">Sort by Delivery Time ⏱️</option>
                <option value="price">Sort by Min Order 💰</option>
                <option value="deliveryFee">Sort by Delivery Fee 🛵</option>
              </select>
            </div>
            
            {/* Clear Filters Button */}
            {getActiveFilterCount() > 0 && (
              <button
                onClick={clearFilters}
                className="px-3 py-2 rounded-full text-sm text-red-600 hover:bg-red-50 transition-all"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Results Count */}
        <div className="flex justify-between items-center mb-4">
          <p className="text-sm text-gray-500">
            Found {filteredRestaurants.length} restaurant{filteredRestaurants.length !== 1 ? 's' : ''}
          </p>
          {getActiveFilterCount() > 0 && (
            <p className="text-xs text-orange-500">
              {getActiveFilterCount()} active filter(s)
            </p>
          )}
        </div>

        {/* Restaurants Grid */}
        {filteredRestaurants.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm">
            <p className="text-gray-400">No restaurants found matching your criteria</p>
            <button
              onClick={clearFilters}
              className="mt-3 text-orange-500 hover:underline font-semibold"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredRestaurants.map((restaurant) => {
              const isOpen = isRestaurantOpen(restaurant);
              const isFavorite = favoriteRestaurants.includes(restaurant._id);
              
              return (
                <div
                  key={restaurant._id}
                  className="bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 group border border-gray-100"
                >
                  {/* Image Section */}
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={restaurant.logo || "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=400&q=80"}
                      alt={restaurant.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    
                    {/* Open/Closed Badge */}
                    <div className="absolute top-3 left-3">
                      <span className={`px-2 py-1 rounded-lg text-xs font-bold ${
                        isOpen 
                          ? 'bg-green-500 text-white' 
                          : 'bg-red-500 text-white'
                      }`}>
                        {isOpen ? 'Open Now' : 'Closed'}
                      </span>
                    </div>
                    
                    {/* Favorite Icon */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(restaurant._id);
                      }}
                      className="absolute top-3 right-3 bg-white rounded-full p-2 hover:scale-110 transition-transform shadow-md"
                    >
                      {isFavorite ? (
                        <FaHeart className="text-red-500 text-lg" />
                      ) : (
                        <FaRegHeart className="text-gray-600 text-lg hover:text-red-500" />
                      )}
                    </button>
                    
                    {/* Offer Badge */}
                    {restaurant.offer && (
                      <div className="absolute bottom-3 left-3 bg-orange-500 text-white px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                        <FaTag size={10} />
                        {restaurant.offer}
                      </div>
                    )}
                  </div>
                  
                  {/* Content Section */}
                  <div className="p-4">
                    {/* Restaurant Name */}
                    <h3 className="font-bold text-gray-800 text-lg mb-1 truncate">
                      {restaurant.name}
                    </h3>
                    
                    {/* Cuisine */}
                    <p className="text-sm text-gray-500 mb-2 truncate">
                      {getCuisineString(restaurant.cuisine) || 'Multi-Cuisine'}
                    </p>
                    
                    {/* Rating */}
                    <div className="flex items-center gap-1 mb-2">
                      <FaStar className="text-yellow-400 text-sm" />
                      <span className="text-sm font-semibold">{restaurant.rating || '4.5'}</span>
                      <span className="text-xs text-gray-400">({restaurant.reviewCount || 100}+ reviews)</span>
                    </div>
                    
                    {/* Delivery Time & Fee */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-gray-600 text-sm">
                        <FaClock size={12} />
                        <span>{restaurant.deliveryTime || '30-40'} min</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-600 text-sm">
                        <FaMotorcycle size={12} />
                        <span>₹{restaurant.deliveryFee || 0} delivery</span>
                      </div>
                    </div>
                    
                    {/* Min Order Info */}
                    <p className="text-xs text-gray-400 mb-3">
                      Min order: ₹{restaurant.minOrder || 99}
                    </p>
                    
                    {/* View Menu Button */}
                    <button
                      onClick={() => navigate(`/customer/restaurant/${restaurant._id}`)}
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 rounded-lg transition-colors duration-200"
                    >
                      View Menu
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AllRestaurants;