// src/customer/components/CategorySection.jsx
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FaSpinner } from "react-icons/fa";
import API from "../../services/axios";

// Default fallback images
const defaultImages = {
  "Pizza": "https://img.icons8.com/color/96/pizza.png",
  "Biryani": "https://img.icons8.com/color/96/biryani.png",
  "Burger": "https://img.icons8.com/color/96/hamburger.png",
  "Cake": "https://img.icons8.com/color/96/birthday-cake.png",
  "Chicken": "https://img.icons8.com/color/96/chicken.png",
  "Coffee": "https://img.icons8.com/color/96/coffee.png",
  "Dessert": "https://img.icons8.com/color/96/ice-cream-cone.png",
  "Dosa": "https://img.icons8.com/color/96/dosa.png",
  "Egg": "https://img.icons8.com/color/96/eggs.png",
  "Fish": "https://img.icons8.com/color/96/fish-food.png",
  "Fried Rice": "https://img.icons8.com/color/96/fried-rice.png",
  "Healthy": "https://img.icons8.com/color/96/salad.png",
  "Juice": "https://img.icons8.com/color/96/juice.png",
  "Meal Box": "https://img.icons8.com/color/96/bento.png",
  "Noodles": "https://img.icons8.com/color/96/noodles.png",
  "Paneer": "https://img.icons8.com/color/96/cheese.png",
  "Pasta": "https://img.icons8.com/color/96/pasta.png",
  "Roti": "https://img.icons8.com/color/96/bread.png",
  "Tiffin": "https://img.icons8.com/color/96/tiffin.png"
};

export default function Categories({ activeCategory, setActiveCategory }) {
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
      } else if (response.data?.categories) {
        categoriesData = response.data.categories;
      }
      
      // Add "All" category at the beginning
      const allCategories = [
        { _id: "all", name: "All", image: "https://img.icons8.com/color/96/restaurant.png" },
        ...categoriesData
      ];
      
      setCategories(allCategories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      // Fallback to default if API fails
      setCategories([
        { _id: "all", name: "All", image: "https://img.icons8.com/color/96/restaurant.png" }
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

  const getCategoryImage = (categoryName, customImage) => {
    if (customImage) return customImage;
    return defaultImages[categoryName] || "https://img.icons8.com/color/96/restaurant.png";
  };

  if (loading) {
    return (
      <div className="flex justify-center py-4">
        <FaSpinner className="animate-spin text-orange-500 text-xl" />
      </div>
    );
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide mb-6">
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
            <img 
              src={getCategoryImage(cat.name, cat.image)} 
              alt={cat.name}
              className="w-8 h-8 object-contain"
            />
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