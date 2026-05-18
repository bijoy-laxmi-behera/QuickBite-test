// src/customer/components/Sidebar.jsx
import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import API from "../../services/axios";
import { getSocket } from "../../services/axios";
import {
  FaHome, FaThLarge, FaShoppingCart, FaUtensils, FaClipboardList,
  FaHeart, FaBell, FaCog, FaSignOutAlt, FaCrown, FaSpinner
} from "react-icons/fa";

function Sidebar({ sidebarOpen, setSidebarOpen, activePage }) {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [subscriptionChecking, setSubscriptionChecking] = useState(false);

  // Memoized navigation items
  const mainNavItems = useMemo(() => [
    { icon: FaHome, label: "Dashboard", page: "home", badge: false, ariaLabel: "Go to dashboard" },
    { icon: FaUtensils, label: "Restaurants", page: "restaurants", badge: false, ariaLabel: "Browse restaurants" },
    { icon: FaThLarge, label: "Categories", page: "categories", badge: false, ariaLabel: "View categories" },
    { icon: FaCrown, label: "Subscription", page: "subscription", badge: "subscription", isDynamic: true, ariaLabel: "Manage subscription" },
  ], []);

  const shoppingNavItems = useMemo(() => [
    { icon: FaShoppingCart, label: "Cart", page: "cart", badge: "cart", ariaLabel: "View shopping cart" },
    { icon: FaClipboardList, label: "Orders", page: "orders", badge: false, ariaLabel: "View order history" },
    { icon: FaHeart, label: "Favorites", page: "favourites", badge: false, ariaLabel: "View favorite items" },
  ], []);

  const accountNavItems = useMemo(() => [
    { icon: FaBell, label: "Notifications", page: "notifications", badge: "notification", ariaLabel: "View notifications" },
    { icon: FaCog, label: "Settings", page: "settings", badge: false, ariaLabel: "Account settings" },
  ], []);

  // Check subscription status function
  const checkSubscriptionStatus = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setHasSubscription(false);
      return false;
    }

    try {
      setSubscriptionChecking(true);
      const response = await API.get("/customer/subscription/status");
      
      if (response.data.success && response.data.data) {
        const subData = response.data.data;
        // Check if subscription is active
        const isActive = subData.status === "active" || subData.active === true;
        
        setHasSubscription(isActive);
        
        // Update localStorage
        if (isActive) {
          localStorage.setItem("hasSubscription", "true");
        } else {
          localStorage.removeItem("hasSubscription");
        }
        
        return isActive;
      }
    } catch (error) {
      console.error("Error checking subscription status:", error);
      const cached = localStorage.getItem("hasSubscription");
      setHasSubscription(cached === "true");
    } finally {
      setSubscriptionChecking(false);
    }
    return false;
  }, []);

  // Smart navigation for subscription
  const handleSubscriptionNavigation = useCallback(async () => {
    const token = localStorage.getItem("token");
    
    if (!token) {
      navigate("/customer/subscription-landing");
      if (setSidebarOpen) setSidebarOpen(false);
      return;
    }
    
    // Show loading state briefly
    setSubscriptionChecking(true);
    
    try {
      const response = await API.get("/customer/subscription/status");
      
      if (response.data.success && response.data.data) {
        const subData = response.data.data;
        const isActive = subData.status === "active" || subData.active === true;
        
        if (isActive) {
          navigate("/customer/subscription-dashboard");
        } else {
          navigate("/customer/subscription-landing");
        }
      } else {
        navigate("/customer/subscription-landing");
      }
    } catch (error) {
      console.error("Error navigating to subscription:", error);
      // Fallback to localStorage
      const hasLocalSub = localStorage.getItem("hasSubscription") === "true";
      if (hasLocalSub) {
        navigate("/customer/subscription-dashboard");
      } else {
        navigate("/customer/subscription-landing");
      }
    } finally {
      setSubscriptionChecking(false);
      if (setSidebarOpen) setSidebarOpen(false);
    }
  }, [navigate, setSidebarOpen]);

  // Fetch user data and subscription status
  useEffect(() => {
    const fetchUserData = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const [profileRes, cartRes, notifRes] = await Promise.allSettled([
          API.get("/customer/me"),
          API.get("/customer/me/cart"),
          API.get("/customer/me/notifications")
        ]);

        if (profileRes.status === 'fulfilled' && profileRes.value.data.success) {
          setUser(profileRes.value.data.data);
        }

        if (cartRes.status === 'fulfilled' && cartRes.value.data.success) {
          const items = cartRes.value.data.data?.items || [];
          const totalItems = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
          setCartCount(totalItems);
        }

        if (notifRes.status === 'fulfilled' && notifRes.value.data.success) {
          const unread = notifRes.value.data.data.filter(n => !n.isRead).length;
          setUnreadNotifications(unread);
        }

        await checkSubscriptionStatus();
        
      } catch (error) {
        console.error("Error fetching user data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [checkSubscriptionStatus]);

  // Listen for subscription updates
  useEffect(() => {
    const handleSubscriptionUpdate = () => {
      checkSubscriptionStatus();
    };
    
    const handleCartUpdate = async () => {
      await checkSubscriptionStatus();
      try {
        const cartRes = await API.get("/customer/me/cart");
        if (cartRes.data.success) {
          const items = cartRes.data.data?.items || [];
          const totalItems = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
          setCartCount(totalItems);
        }
      } catch (error) {
        console.error("Error refreshing cart:", error);
      }
    };
    
    window.addEventListener('subscriptionUpdated', handleSubscriptionUpdate);
    window.addEventListener('cartUpdated', handleCartUpdate);
    
    return () => {
      window.removeEventListener('subscriptionUpdated', handleSubscriptionUpdate);
      window.removeEventListener('cartUpdated', handleCartUpdate);
    };
  }, [checkSubscriptionStatus]);

  // Socket connection for real-time updates
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token || !user?._id) return;

    const socket = getSocket();
    if (!socket) return;

    const handleNotification = (data) => {
      if (data.userId === user._id) {
        setUnreadNotifications(prev => prev + 1);
      }
    };

    const handleCartUpdate = (data) => {
      if (data.userId === user._id) {
        setCartCount(data.totalItems || 0);
      }
    };

    const handleSubscriptionUpdateSocket = (data) => {
      if (data.userId === user._id) {
        checkSubscriptionStatus();
      }
    };

    try {
      socket.on('newNotification', handleNotification);
      socket.on('cartUpdated', handleCartUpdate);
      socket.on('subscriptionUpdated', handleSubscriptionUpdateSocket);

      return () => {
        socket.off('newNotification', handleNotification);
        socket.off('cartUpdated', handleCartUpdate);
        socket.off('subscriptionUpdated', handleSubscriptionUpdateSocket);
      };
    } catch (error) {
      console.error("Failed to setup socket listeners:", error);
    }
  }, [user?._id, checkSubscriptionStatus]);

  // Close sidebar on escape key
  useEffect(() => {
    const handleEscapeKey = (event) => {
      if (event.key === 'Escape' && sidebarOpen && setSidebarOpen) {
        setSidebarOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscapeKey);
    return () => document.removeEventListener('keydown', handleEscapeKey);
  }, [sidebarOpen, setSidebarOpen]);

  // Close sidebar when clicking outside on mobile
  useEffect(() => {
    const handleClickOutside = (event) => {
      const sidebar = document.querySelector('aside');
      const hamburgerBtn = document.querySelector('.hamburger-btn');
      
      if (sidebarOpen && sidebar && !sidebar.contains(event.target) && 
          hamburgerBtn && !hamburgerBtn.contains(event.target)) {
        setSidebarOpen(false);
      }
    };

    if (sidebarOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = 'unset';
    };
  }, [sidebarOpen, setSidebarOpen]);

  const handleNav = useCallback((page) => {
    // Special handling for subscription page
    if (page === "subscription") {
      handleSubscriptionNavigation();
      return;
    }
    
    const currentPath = location.pathname;
    const targetPath = getRoutePath(page);
    
    if (currentPath === targetPath) {
      if (setSidebarOpen) setSidebarOpen(false);
      return;
    }
    
    navigate(targetPath);
    if (setSidebarOpen) setSidebarOpen(false);
  }, [location.pathname, navigate, setSidebarOpen, handleSubscriptionNavigation]);

  const getRoutePath = (page) => {
    const routeMap = {
      home: "/customer/home",
      restaurants: "/customer/restaurants",
      categories: "/customer/categories",
      cart: "/customer/cart",
      orders: "/customer/orders",
      favourites: "/customer/favourites",
      notifications: "/customer/notifications",
      settings: "/customer/profile",
      // Default landing page, but will be overridden by handleNav logic
      subscription: "/customer/subscription-landing"
    };
    return routeMap[page] || `/customer/${page}`;
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        await API.post("/auth/logout").catch(() => {});
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("hasSubscription");
      navigate("/login");
    }
  };

  const getUserInitials = useCallback(() => {
    if (!user?.name) return "U";
    return user.name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }, [user?.name]);

  const getUserRole = useCallback(() => {
    if (user?.role === "admin") return "Admin";
    if (user?.role === "vendor") return "Partner";
    return "Customer";
  }, [user?.role]);

  const renderNavItems = useCallback((items) => {
    return items.map(({ icon: Icon, label, page, badge, ariaLabel, isDynamic }) => {
      const isActive = page === "settings" ? activePage === "profile" : activePage === page;
      
      let badgeCount = 0;
      if (badge === "cart") badgeCount = cartCount;
      if (badge === "notification") badgeCount = unreadNotifications;
      if (badge === "subscription") {
        // Show crown badge if has subscription
        return (
          <button
            key={page}
            onClick={() => handleNav(page)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleNav(page);
              }
            }}
            aria-current={isActive ? "page" : undefined}
            aria-label={ariaLabel || `Navigate to ${label}`}
            className={`
              w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold
              transition-all duration-200 text-left focus:outline-none focus:ring-2 
              focus:ring-orange-500 focus:ring-offset-2 focus:ring-offset-transparent
              ${isActive
                ? "bg-orange-500 text-white shadow-lg shadow-orange-500/30"
                : "text-white/70 hover:text-white hover:bg-white/10"
              }
            `}
          >
            <Icon className={`text-base shrink-0 ${isActive ? "text-white" : "text-white/50"}`} aria-hidden="true" />
            <span>{label}</span>
            {hasSubscription && (
              <span className="ml-auto text-[10px] bg-yellow-500 text-white font-bold px-1.5 py-0.5 rounded-full">
                Active
              </span>
            )}
          </button>
        );
      }
      
      const showBadge = badgeCount > 0;
      
      return (
        <button
          key={page}
          onClick={() => handleNav(page)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleNav(page);
            }
          }}
          aria-current={isActive ? "page" : undefined}
          aria-label={ariaLabel || `Navigate to ${label}`}
          className={`
            w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold
            transition-all duration-200 text-left focus:outline-none focus:ring-2 
            focus:ring-orange-500 focus:ring-offset-2 focus:ring-offset-transparent
            ${isActive
              ? "bg-orange-500 text-white shadow-lg shadow-orange-500/30"
              : "text-white/70 hover:text-white hover:bg-white/10"
            }
          `}
        >
          <Icon className={`text-base shrink-0 ${isActive ? "text-white" : "text-white/50"}`} aria-hidden="true" />
          <span>{label}</span>
          
          {showBadge && (
            <span 
              className="ml-auto bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center"
              aria-label={`${badgeCount} ${badge === 'cart' ? 'items in cart' : 'unread notifications'}`}
            >
              {badgeCount > 99 ? "99+" : badgeCount}
            </span>
          )}
        </button>
      );
    });
  }, [activePage, cartCount, unreadNotifications, hasSubscription, handleNav]);

  if (loading) {
    return (
      <aside className="fixed md:static top-0 left-0 h-full w-64 shrink-0 bg-gradient-to-b from-[#1a0a04] to-[#2c1506] text-white flex flex-col transform transition-transform duration-300 ease-in-out z-50 md:translate-x-0">
        <div className="px-6 py-5 border-b border-white/10">
          <div className="animate-pulse flex items-center gap-3">
            <div className="w-8 h-8 bg-orange-500/30 rounded-xl"></div>
            <div className="h-6 bg-orange-500/30 rounded w-24"></div>
          </div>
        </div>
        <div className="flex-1 px-3 py-4 space-y-6">
          {[1, 2, 3].map((section) => (
            <div key={section}>
              <div className="h-3 bg-white/10 rounded w-16 mb-2 mx-3 animate-pulse"></div>
              <div className="space-y-2">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="h-10 bg-white/5 rounded-xl mx-3 animate-pulse"></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <>
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}
      
      <aside
        className={`
          fixed md:static top-0 left-0 h-full w-64 shrink-0
          bg-gradient-to-b from-[#1a0a04] to-[#2c1506]
          text-white flex flex-col
          transform transition-transform duration-300 ease-in-out z-50
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0 shadow-2xl
        `}
        aria-label="Main navigation sidebar"
      >
        {/* LOGO */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center gap-3 shrink-0">
          <div 
            className="w-8 h-8 bg-orange-500 rounded-xl flex items-center justify-center text-lg font-extrabold shadow-lg cursor-pointer hover:bg-orange-600 transition-colors"
            onClick={() => handleNav('home')}
            role="button"
            aria-label="Go to home"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleNav('home');
              }
            }}
          >
            Q
          </div>
          <h1 className="text-xl font-extrabold text-orange-400 tracking-tight">QuickBite</h1>
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-hide" aria-label="Navigation menu">
          <div>
            <p className="text-[10px] text-white/40 uppercase tracking-wider px-3 mb-2" aria-hidden="true">Main</p>
            <div className="space-y-1" role="list">
              {renderNavItems(mainNavItems)}
            </div>
          </div>

          <div>
            <p className="text-[10px] text-white/40 uppercase tracking-wider px-3 mb-2" aria-hidden="true">Shopping</p>
            <div className="space-y-1" role="list">
              {renderNavItems(shoppingNavItems)}
            </div>
          </div>

          <div>
            <p className="text-[10px] text-white/40 uppercase tracking-wider px-3 mb-2" aria-hidden="true">Account</p>
            <div className="space-y-1" role="list">
              {renderNavItems(accountNavItems)}
            </div>
          </div>
        </nav>

        {/* USER CARD */}
        <div className="px-3 py-4 border-t border-white/10 shrink-0">
          <div className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2.5 mb-3">
            <div 
              className="w-8 h-8 bg-orange-400 rounded-full flex items-center justify-center text-sm font-extrabold shrink-0"
              aria-label={`User avatar: ${getUserInitials()}`}
            >
              {getUserInitials()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{user?.name || "My Account"}</p>
              <p className="text-[10px] text-white/40 truncate">{getUserRole()}</p>
            </div>
            {subscriptionChecking ? (
              <FaSpinner className="text-yellow-500 text-xs animate-spin" aria-label="Checking subscription" />
            ) : hasSubscription ? (
              <FaCrown className="text-yellow-500 text-xs" aria-label="Premium subscriber" />
            ) : null}
          </div>
          
          <button
            onClick={handleLogout}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleLogout();
              }
            }}
            aria-label="Logout from account"
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-red-500/80 hover:bg-red-600 transition text-sm font-bold focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-transparent"
          >
            <FaSignOutAlt className="text-xs" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;