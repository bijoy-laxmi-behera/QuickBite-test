import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";

// ─── Components ───────────────────────────────────────────────────────────────
import Sidebar from "./components/Sidebar";

// ─── Pages ────────────────────────────────────────────────────────────────────
import Home from "./pages/Home";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Favourites from "./pages/Favourites";
import Orders from "./pages/Orders";
import OrderSuccess from "./pages/OrderSuccess";
import OrderTracking from "./pages/OrderTracking";
import Payments from "./pages/Payments";
import Profile from "./pages/Profile";
import Restaurant from "./pages/Restaurant";
import Reviews from "./pages/Reviews";
import Addresses from "./pages/Addresses";
import Notifications from "./pages/Notifications";
import SubscriptionLanding   from "./pages/SubscriptionLanding";
import SubscriptionCheckout  from "./pages/SubscriptionCheckout";
import SubscriptionSuccess   from "./pages/SubscriptionSuccess";
import SubscriptionDashboard from "./pages/SubscriptionDashboard";
import Categories from "./pages/Categories";
import SearchResults from './pages/SearchResults';
import AllRestaurants from './pages/AllRestaurants';

import API from "../services/axios";

const CustomerLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // ─── Shared State for All Pages ─────────────────────────────────────────────
  const [cart, setCart] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [cartLoading, setCartLoading] = useState(true);
  const [favouritesLoading, setFavouritesLoading] = useState(true);

  // Derive activePage correctly - only take the LAST segment
  const pathSegments = location.pathname.split("/").filter(Boolean);
  const relevantSegments = pathSegments.filter(seg => seg !== "customer");
  const activePage = relevantSegments[relevantSegments.length - 1] || "home";

  // Close sidebar when route changes (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Close sidebar on escape key press
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [sidebarOpen]);

  // ─── Fetch Cart on Mount ────────────────────────────────────────────────────
  useEffect(() => {
    const fetchCart = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setCartLoading(false);
        return;
      }

      try {
        const response = await API.get("/customer/me/cart");
        if (response.data.success) {
          const cartItems = response.data.data.items || [];
          const transformedCart = cartItems.map(item => ({
            id: item.menuItem?._id || item._id,
            _id: item.menuItem?._id || item._id,
            name: item.menuItem?.name,
            price: item.menuItem?.price,
            qty: item.quantity,
            quantity: item.quantity,
            type: item.menuItem?.isVeg ? "veg" : "non-veg",
            image: item.menuItem?.image,
            cartItemId: item._id
          }));
          setCart(transformedCart);
        }
      } catch (error) {
        console.error("Error fetching cart:", error);
      } finally {
        setCartLoading(false);
      }
    };

    fetchCart();
  }, []);

  // ─── Fetch Favourites on Mount ──────────────────────────────────────────────
  useEffect(() => {
    const fetchFavourites = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setFavouritesLoading(false);
        return;
      }

      try {
        const response = await API.get("/customer/me/favourites");
        if (response.data.success) {
          const favs = response.data.data || [];
          const transformedFavs = favs.map(fav => ({
            id: fav._id || fav.restaurant?._id,
            _id: fav._id || fav.restaurant?._id,
            name: fav.name || fav.restaurant?.name,
            type: fav.type || fav.restaurant?.type,
            rating: fav.rating || fav.restaurant?.rating,
            image: fav.image || fav.restaurant?.logo,
            items: fav.items || fav.restaurant?.items || []
          }));
          setFavourites(transformedFavs);
        }
      } catch (error) {
        console.error("Error fetching favourites:", error);
      } finally {
        setFavouritesLoading(false);
      }
    };

    fetchFavourites();
  }, []);

  // ─── Listen for cart updates from other components ──────────────────────────
  useEffect(() => {
    const handleCartUpdate = () => {
      const refreshCart = async () => {
        const token = localStorage.getItem("token");
        if (!token) return;

        try {
          const response = await API.get("/customer/me/cart");
          if (response.data.success) {
            const cartItems = response.data.data.items || [];
            const transformedCart = cartItems.map(item => ({
              id: item.menuItem?._id || item._id,
              _id: item.menuItem?._id || item._id,
              name: item.menuItem?.name,
              price: item.menuItem?.price,
              qty: item.quantity,
              quantity: item.quantity,
              type: item.menuItem?.isVeg ? "veg" : "non-veg",
              image: item.menuItem?.image,
              cartItemId: item._id
            }));
            setCart(transformedCart);
          }
        } catch (error) {
          console.error("Error refreshing cart:", error);
        }
      };
      refreshCart();
    };

    window.addEventListener('cartUpdated', handleCartUpdate);
    return () => window.removeEventListener('cartUpdated', handleCartUpdate);
  }, []);

  // Navigation handler
  const setPage = (page) => {
    if (!page) return;
    
    if (activePage === page) return;
    
    const pageMap = {
      home: "/customer/home",
      cart: "/customer/cart",
      checkout: "/customer/checkout",
      favourites: "/customer/favourites",
      orders: "/customer/orders",
      success: "/customer/order-success",
      tracking: "/customer/order-tracking",
      payments: "/customer/payments",
      profile: "/customer/profile",
      settings: "/customer/profile",
      reviews: "/customer/reviews",
      addresses: "/customer/addresses",
      notifications: "/customer/notifications",
      subscriptionLanding: "/customer/subscription-landing",
      subscriptionCheckout: "/customer/subscription-checkout",
      subscriptionSuccess: "/customer/subscription-success",
      subscriptionDashboard: "/customer/subscription-dashboard",
      categories: "/customer/categories"
    };
    
    if (pageMap[page]) {
      navigate(pageMap[page]);
    } else if (page === "restaurant" && selectedRestaurant) {
      navigate(`/customer/restaurant/${selectedRestaurant.id || selectedRestaurant._id}`);
    } else {
      navigate(`/customer/${page}`);
    }
  };

  // Get current page title for mobile header
  const getPageTitle = () => {
    const titles = {
      home: "Home",
      cart: "My Cart",
      checkout: "Checkout",
      favourites: "Favourites",
      orders: "My Orders",
      "order-success": "Order Success",
      "order-tracking": "Track Order",
      payments: "Payments",
      profile: "My Profile",
      reviews: "Reviews",
      addresses: "Addresses",
      notifications: "Notifications",
      "subscription-landing": "Meal Plans",
      "subscription-checkout": "Subscription",
      "subscription-success": "Success",
      "subscription-dashboard": "My Subscription",
      categories: "Categories",
      search: "Search Results",
      restaurants: "Restaurants"
    };
    return titles[activePage] || "QuickBite";
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      {/* Mobile dark overlay when sidebar is open */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar (gets activePage for highlighting) ── */}
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        activePage={activePage}
      />

      {/* ── Right side: topbar + scrollable page ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header - Hamburger + Title */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white shadow-sm shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-gray-100 transition text-gray-600"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          
          <h1 className="text-lg font-bold text-gray-800">
            {getPageTitle()}
          </h1>
          
          <div className="w-10" /> {/* Spacer for alignment */}
        </div>

        {/* Desktop Header - Hidden on mobile */}
        <div className="hidden md:block bg-white border-b border-gray-100 px-6 py-4 shadow-sm">
          <h1 className="text-xl font-bold text-gray-800">
            {getPageTitle()}
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Welcome to QuickBite
          </p>
        </div>

        {/* Page content — scrollable */}
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Navigate to="/customer/home" replace />} />
            
            <Route 
              path="home" 
              element={
                <Home 
                  cart={cart}
                  setCart={setCart}
                  setSelectedRestaurant={setSelectedRestaurant}
                  setFavourites={setFavourites}
                  setPage={setPage}
                />
              } 
            />
            
            <Route 
              path="cart" 
              element={
                <Cart 
                  cart={cart}
                  setCart={setCart}
                  setPage={setPage}
                />
              } 
            />
            
            <Route 
              path="checkout" 
              element={
                <Checkout 
                  cart={cart}
                  setCart={setCart}
                  setPage={setPage}
                />
              } 
            />
            
            <Route 
              path="favourites" 
              element={
                <Favourites 
                  favourites={favourites}
                  setFavourites={setFavourites}
                  setPage={setPage}
                  setSelectedRestaurant={setSelectedRestaurant}
                />
              } 
            />
            
            <Route 
              path="orders" 
              element={<Orders setPage={setPage} />} 
            />
            
            <Route 
              path="order-tracking" 
              element={<OrderTracking setPage={setPage} />} 
            />
            
            <Route 
              path="order-success" 
              element={<OrderSuccess setPage={setPage} />} 
            />
            
            <Route 
              path="order-tracking/:orderId" 
              element={<OrderTracking setPage={setPage} />} 
            />
            
            <Route 
              path="payments" 
              element={<Payments />} 
            />
            
            <Route 
              path="profile" 
              element={<Profile setPage={setPage} />} 
            />
            
            <Route 
              path="restaurant/:restaurantId" 
              element={
                <Restaurant 
                  restaurant={selectedRestaurant}
                  setCart={setCart}
                  cart={cart}
                  setPage={setPage}
                  setFavourites={setFavourites}
                />
              } 
            />
            
            <Route 
              path="reviews" 
              element={<Reviews />} 
            />
            
            <Route 
              path="addresses" 
              element={<Addresses />} 
            />
            
            <Route 
              path="notifications" 
              element={<Notifications />} 
            />
            
            <Route 
              path="categories" 
              element={<Categories />} 
            />
            
            <Route path="search" element={<SearchResults />} />
            <Route path="restaurants" element={<AllRestaurants />} />
            <Route path="subscription-landing" element={<SubscriptionLanding />} />
            <Route path="subscription-checkout" element={<SubscriptionCheckout />} />
            <Route path="subscription-success" element={<SubscriptionSuccess />} />
            <Route path="subscription-dashboard" element={<SubscriptionDashboard />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default CustomerLayout;