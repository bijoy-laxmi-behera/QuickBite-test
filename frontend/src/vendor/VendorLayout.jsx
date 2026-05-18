// src/vendor/VendorLayout.jsx
import { useState, useEffect } from "react";
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import API from "../services/axios";
import {
  initializeSocket,
  getSocket,
  disconnectSocket,
} from "../services/axios";

// Components
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";

// Pages
import RestaurantDashboard from "./pages/RestaurantDashboard";
import CloudKitchenDashboard from "./pages/CloudKitchenDashboard"; // Fixed: removed duplicate "Dashboard"
import Orders from "./pages/Orders";
import Menu from "./pages/Menu";
import Subscriptions from "./pages/Subscriptions";
import DeliverySchedule from "./pages/DeliverySchedule";
import Earnings from "./pages/Earnings";
import Reviews from "./pages/Reviews";
import Profile from "./pages/Profile";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";
import Analytics from "./pages/Analytics";
import Coupons from "./pages/Coupons";
import Offers from "./pages/Offers";
import MenuPlanner from "./pages/MenuPlanner";
import Complaint from "./pages/Complaint";

export default function VendorLayout() {
  const loc = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [vendorType, setVendorType] = useState(null);
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await API.get("/vendor/profile");
        console.log("Profile data:", data);

        // Handle different response structures
        let vendorData = data.data || data;
        let restData =
          vendorData.restaurantInfo || vendorData.restaurant || vendorData;

        setRestaurant(restData);

        // Determine business type
        // ✅ REPLACE WITH - catches all cloud kitchen variations
        // ✅ REPLACE WITH:
        const businessType =
          vendorData.businessType ||
          vendorData.restaurantInfo?.businessType ||
          vendorData.restaurant?.businessType ||
          vendorData.restaurant?.type || // ← checks Restaurant doc type
          restData?.businessType ||
          restData?.type || // ← catches "Cloud Kitchen" string
          "restaurant";

        // ✅ Detects all cloud kitchen variations
        const isCloud =
          businessType === "cloud_kitchen" ||
          (typeof businessType === "string" &&
            businessType.toLowerCase().includes("cloud"));

        setVendorType(isCloud ? "cloud_kitchen" : "restaurant");

        // Initialize socket connection
        const userId = localStorage.getItem("userId");
        if (userId) {
          initializeSocket(userId, "vendor");
        }
      } catch (error) {
        console.error("Error loading vendor profile:", error);
        setVendorType("restaurant");
      } finally {
        setLoading(false);
      }
    };
    load();

    // Cleanup socket on unmount
    return () => {
      disconnectSocket();
    };
  }, []);

  const isCloudKitchen = vendorType === "cloud_kitchen";
  const seg = loc.pathname.split("/").filter(Boolean);
  const activePage = seg[seg.length - 1] || "dashboard";

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        activePage={activePage}
        isCloudKitchen={isCloudKitchen}
        navigate={navigate}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar
          setSidebarOpen={setSidebarOpen}
          restaurant={restaurant}
          isCloudKitchen={isCloudKitchen}
          loading={loading}
        />

        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route
              path="/"
              element={<Navigate to="/vendor/dashboard" replace />}
            />

            {/* Dashboard - Shows different dashboard based on business type */}
            <Route
              path="dashboard"
              element={
                isCloudKitchen ? (
                  <CloudKitchenDashboard restaurant={restaurant} />
                ) : (
                  <RestaurantDashboard restaurant={restaurant} />
                )
              }
            />

            <Route
              path="orders"
              element={<Orders isCloudKitchen={isCloudKitchen} />}
            />
            <Route
              path="menu"
              element={<Menu isCloudKitchen={isCloudKitchen} />}
            />
            <Route path="earnings" element={<Earnings />} />
            <Route path="reviews" element={<Reviews />} />
            <Route
              path="profile"
              element={
                <Profile
                  restaurant={restaurant}
                  setRestaurant={setRestaurant}
                  isCloudKitchen={isCloudKitchen}
                />
              }
            />
            <Route path="notifications" element={<Notifications />} />
            <Route path="settings" element={<Settings />} />
            <Route
              path="analytics"
              element={<Analytics isCloudKitchen={isCloudKitchen} />}
            />

            {/* Complaint route - available for both */}
            <Route path="complaints" element={<Complaint />} />

            {/* Restaurant only */}
            {!isCloudKitchen && (
              <>
                <Route path="coupons" element={<Coupons />} />
                <Route path="offers" element={<Offers />} />
              </>
            )}

            {/* Cloud Kitchen only */}
            {isCloudKitchen && (
              <>
                <Route path="subscriptions" element={<Subscriptions />} />
                <Route
                  path="delivery-schedule"
                  element={<DeliverySchedule />}
                />
                <Route path="menu-planner" element={<MenuPlanner />} />
              </>
            )}

            <Route
              path="*"
              element={<Navigate to="/vendor/dashboard" replace />}
            />
          </Routes>
        </main>
      </div>
    </div>
  );
}
