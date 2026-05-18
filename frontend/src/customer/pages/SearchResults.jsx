// customer/pages/SearchResults.jsx
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaStar, FaClock, FaStore, FaUtensils, FaSpinner, FaHeart } from 'react-icons/fa';
import API from '../../services/axios';

const SearchResults = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [likedItems, setLikedItems] = useState([]);
  
  const searchQuery = new URLSearchParams(location.search).get('q');

  useEffect(() => {
    if (searchQuery) {
      performSearch();
    }
  }, [searchQuery]);

  const performSearch = async () => {
    try {
      setLoading(true);
      
      // Search both restaurants and menu items in parallel
      const [restaurantRes, menuRes] = await Promise.all([
        API.get(`/customer/restaurants/search?q=${encodeURIComponent(searchQuery)}`),
        API.get(`/customer/menu/search?q=${encodeURIComponent(searchQuery)}`)
      ]);
      
      let allResults = [];
      
      // Add restaurants to results
      if (restaurantRes.data.success) {
        const restaurants = (restaurantRes.data.data || []).map(r => ({
          ...r,
          type: 'restaurant',
          id: r._id,
          name: r.name,
          image: r.logo || r.image,
          rating: r.rating || '4.5',
          deliveryTime: r.deliveryTime || '30-40',
          cuisine: r.cuisine,
          price: null,
          isVeg: null
        }));
        allResults = [...allResults, ...restaurants];
      }
      
      // Add menu items to results
      if (menuRes.data.success) {
        const items = (menuRes.data.data || []).map(item => ({
          ...item,
          type: 'item',
          id: item._id,
          name: item.name,
          image: item.image,
          price: item.price,
          isVeg: item.isVeg,
          restaurantName: item.restaurant?.name,
          restaurantId: item.restaurant?._id,
          rating: null,
          deliveryTime: null
        }));
        allResults = [...allResults, ...items];
      }
      
      // Sort results (restaurants first, then items)
      allResults.sort((a, b) => {
        if (a.type === 'restaurant' && b.type === 'item') return -1;
        if (a.type === 'item' && b.type === 'restaurant') return 1;
        return 0;
      });
      
      setResults(allResults);
      
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleLike = (id, e) => {
    e.stopPropagation();
    setLikedItems(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const addToCart = async (item, e) => {
    e.stopPropagation();
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please login to add items to cart");
      navigate("/login");
      return;
    }

    try {
      await API.post("/customer/me/cart/items", {
        menuItem: item._id,
        quantity: 1,
        customization: {}
      });
      alert(`${item.name} added to cart!`);
      window.dispatchEvent(new CustomEvent('cartUpdated'));
    } catch (error) {
      console.error("Error adding to cart:", error);
      alert("Failed to add to cart");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <FaSpinner className="animate-spin text-orange-500 text-3xl" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      {/* Back Button */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-600 mb-4 hover:text-orange-500">
        <FaArrowLeft size={18} /> Back
      </button>
      
      {/* Header */}
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Search Results for "{searchQuery}"</h1>
      <p className="text-gray-500 mb-6">Found {results.length} results</p>

      {/* Results Grid */}
      {results.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🔍</div>
          <p className text-gray-400 text-lg>No results found for "{searchQuery}"</p>
          <p className="text-gray-400 text-sm mt-2">Try searching for a different restaurant or dish</p>
          <button
            onClick={() => navigate("/customer/home")}
            className="mt-6 bg-orange-500 text-white px-6 py-2 rounded-lg hover:bg-orange-600 transition"
          >
            Back to Home
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {results.map((result) => (
            <div
              key={`${result.type}-${result.id}`}
              onClick={() => {
                if (result.type === 'restaurant') {
                  navigate(`/customer/restaurant/${result.id}`);
                } else {
                  navigate(`/customer/restaurant/${result.restaurantId}`);
                }
              }}
              className="bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition cursor-pointer group"
            >
              {/* Image */}
              <div className="relative h-40 overflow-hidden">
                <img
                  src={result.image || "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=400&q=80"}
                  alt={result.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                
                {/* Type Badge */}
                <div className="absolute top-2 left-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${
                    result.type === 'restaurant' 
                      ? 'bg-purple-600 text-white' 
                      : 'bg-orange-500 text-white'
                  }`}>
                    {result.type === 'restaurant' ? <FaStore size={10} /> : <FaUtensils size={10} />}
                    {result.type === 'restaurant' ? 'Restaurant' : 'Food Item'}
                  </span>
                </div>
                
                {/* Veg/Non-Veg Badge for items */}
                {result.type === 'item' && result.isVeg !== undefined && (
                  <div className="absolute top-2 right-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      result.isVeg ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                    }`}>
                      {result.isVeg ? 'Veg' : 'Non-Veg'}
                    </span>
                  </div>
                )}
                
                {/* Like Button */}
                <button
                  onClick={(e) => toggleLike(result.id, e)}
                  className="absolute bottom-2 right-2 w-8 h-8 bg-white/80 backdrop-blur rounded-full flex items-center justify-center shadow-md hover:bg-white transition"
                >
                  <FaHeart className={`text-sm ${likedItems.includes(result.id) ? 'text-red-500' : 'text-gray-400'}`} />
                </button>
              </div>
              
              {/* Content */}
              <div className="p-4">
                <h3 className="font-bold text-gray-800 text-lg truncate">{result.name}</h3>
                
                {result.type === 'restaurant' ? (
                  <>
                    <p className="text-sm text-gray-500 mt-1">{result.cuisine || 'Multi-Cuisine'}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-1">
                        <FaStar className="text-yellow-400 text-sm" />
                        <span className="text-sm font-semibold">{result.rating}</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-500 text-sm">
                        <FaClock size={12} />
                        <span>{result.deliveryTime} min</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-gray-500 mt-1">{result.restaurantName || 'Restaurant'}</p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="font-bold text-orange-600 text-lg">₹{result.price}</p>
                      <button
                        onClick={(e) => addToCart(result, e)}
                        className="bg-orange-500 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-orange-600 transition"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchResults;