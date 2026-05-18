// src/customer/components/CategorySection.jsx
import { useState, useEffect } from "react";
import API from "../../services/axios";

export default function CategorySection({ activeCategory, setActiveCategory }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await API.get("/customer/categories");
      console.log("Categories response:", response.data);
      
      let categoriesData = [];
      if (response.data?.data) {
        categoriesData = response.data.data;
      } else if (Array.isArray(response.data)) {
        categoriesData = response.data;
      }
      
      // Add "All" category at the beginning
      setCategories([{ _id: "all", name: "All", image: null }, ...categoriesData]);
    } catch (error) {
      console.error("Error fetching categories:", error);
      // Fallback to default categories if API fails
      setCategories([
        { _id: "all", name: "All", image: null },
        { _id: "1", name: "Pizza", image: "https://img.icons8.com/color/96/pizza.png" },
        { _id: "2", name: "Biryani", image: "https://img.icons8.com/color/96/biryani.png" },
        { _id: "3", name: "Burger", image: "https://img.icons8.com/color/96/hamburger.png" },
        { _id: "4", name: "Dosa", image: "https://img.icons8.com/color/96/dosa.png" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryClick = (categoryName) => {
    setActiveCategory(categoryName);
    // Dispatch event for Home page to listen
    window.dispatchEvent(new CustomEvent('categoryChange', { 
      detail: { category: categoryName } 
    }));
  };

  if (loading) {
    return (
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1 animate-pulse">
            <div className="w-14 h-14 rounded-full bg-gray-200" />
            <div className="h-3 w-12 bg-gray-200 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
      {categories.map((cat) => (
        <button
          key={cat._id}
          onClick={() => handleCategoryClick(cat.name)}
          className={`flex flex-col items-center gap-1 transition-all duration-200 flex-shrink-0 ${
            activeCategory === cat.name
              ? "opacity-100 scale-105"
              : "opacity-70 hover:opacity-100"
          }`}
        >
          <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
            activeCategory === cat.name
              ? "bg-orange-500 shadow-lg"
              : "bg-gray-100"
          }`}>
            {cat.image ? (
              <img src={cat.image} alt={cat.name} className="w-8 h-8 object-contain" />
            ) : (
              <span className="text-2xl">
                {cat.name === "All" ? "🍽️" : "🍕"}
              </span>
            )}
          </div>
          <span className={`text-xs font-semibold ${
            activeCategory === cat.name ? "text-orange-500" : "text-gray-600"
          }`}>
            {cat.name}
          </span>
        </button>
      ))}
    </div>
  );
}