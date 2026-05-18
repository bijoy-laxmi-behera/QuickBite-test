// src/customer/pages/OrderTracking.jsx (UPDATED)
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FaSpinner, FaClock, FaArrowLeft, FaMotorcycle, FaStar, FaHome } from "react-icons/fa";
import API from "../../services/axios";

const trackingSteps = [
  { label: "Order Confirmed", icon: "✅", key: "confirmed" },
  { label: "Preparing", icon: "🍳", key: "preparing" },
  { label: "On the Way", icon: "🚚", key: "on-the-way" },
  { label: "Out for Delivery", icon: "🛵", key: "out_for_delivery" },
  { label: "Delivered", icon: "🎉", key: "delivered" },
];

function OrderTracking({ setPage }) {
  const { orderId: paramOrderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);

  const getOrderId = () => {
    if (paramOrderId && paramOrderId !== "undefined") return paramOrderId;
    const storedId = localStorage.getItem("trackingOrderId");
    if (storedId && storedId !== "undefined") return storedId;
    const lastOrderId = localStorage.getItem("lastOrderId");
    if (lastOrderId && lastOrderId !== "undefined") return lastOrderId;
    return null;
  };

  const trackingOrderId = getOrderId();

  useEffect(() => {
    if (trackingOrderId) {
      fetchOrderDetails();
    } else {
      setError("No order ID found");
      setLoading(false);
    }
  }, [trackingOrderId]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await API.get(`/customer/me/orders/${trackingOrderId}`);
      
      if (response.data.success) {
        const orderData = response.data.data;
        setOrder(orderData);
        const status = orderData.deliveryStatus || orderData.status;
        const stepIndex = getStepIndex(status);
        setCurrentStep(stepIndex);
      } else {
        setError("Order not found");
      }
    } catch (err) {
      console.error("Error fetching order:", err);
      setError(err.response?.data?.message || "Failed to load order details");
    } finally {
      setLoading(false);
    }
  };

  const getStepIndex = (status) => {
    const statusMap = {
      'pending': 0, 'confirmed': 0, 'preparing': 1,
      'on-the-way': 2, 'out_for_delivery': 3, 'delivered': 4, 'cancelled': -1
    };
    const key = status?.toLowerCase().replace(/ /g, '_');
    return statusMap[key] !== undefined ? statusMap[key] : 0;
  };

  const handleBack = () => {
    if (setPage) {
      setPage("orders");
    } else {
      navigate("/customer/orders");
    }
  };

  const handleGoHome = () => {
    if (setPage) {
      setPage("home");
    } else {
      navigate("/customer/home");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <FaSpinner className="animate-spin text-orange-500 text-4xl mb-4" />
        <p className="text-gray-500">Loading order details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">❌</div>
          <p className="text-red-500 text-lg mb-2">{error || "Order not found"}</p>
          <div className="flex gap-3 justify-center mt-6">
            <button onClick={handleBack} className="bg-orange-500 text-white px-6 py-2 rounded-lg">
              Back to Orders
            </button>
            <button onClick={handleGoHome} className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg">
              Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isDelivered = currentStep === 4;
  const isCancelled = currentStep === -1;

  if (isCancelled) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="text-6xl mb-4">❌</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Order Cancelled</h1>
          <p className="text-gray-500 mb-6">This order has been cancelled</p>
          <div className="flex gap-3 justify-center">
            <button onClick={handleBack} className="bg-orange-500 text-white px-6 py-2 rounded-lg">
              Back to Orders
            </button>
            <button onClick={handleGoHome} className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg">
              Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        
        {/* Header with Back Buttons */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={handleBack} className="flex items-center gap-2 text-gray-600 hover:text-orange-500 transition">
            <FaArrowLeft size={18} /> Back to Orders
          </button>
          <button onClick={handleGoHome} className="flex items-center gap-1 text-gray-400 hover:text-orange-500 transition text-sm">
            <FaHome size={14} /> Home
          </button>
        </div>

        {/* Order Info */}
        <div className="bg-white rounded-2xl shadow-sm p-5 mb-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-gray-400">Order #{order.orderId || trackingOrderId?.slice(-8)}</p>
              <p className="text-sm font-medium text-gray-800 mt-1">{order.vendor?.name || "Restaurant"}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-orange-500">₹{order.totalAmount}</p>
              <p className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleDateString()}</p>
            </div>
          </div>
        </div>

        {/* Estimated Time Banner */}
        <div className="bg-gradient-to-r from-orange-500 to-yellow-400 rounded-2xl p-4 mb-6 text-white">
          <div className="flex items-center gap-3">
            <FaClock className="text-2xl" />
            <div>
              <p className="text-sm opacity-90">Estimated Delivery Time</p>
              <p className="text-xl font-bold">
                {isDelivered ? "Delivered! 🎉" : "30-40 minutes"}
              </p>
            </div>
          </div>
        </div>

        {/* Order Progress Steps */}
        <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
          <h2 className="font-semibold text-gray-800 mb-6">Order Status</h2>
          <div className="space-y-4">
            {trackingSteps.map((step, idx) => {
              const isCompleted = idx < currentStep;
              const isCurrent = idx === currentStep;
              
              return (
                <div key={step.key} className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                    isCompleted ? "bg-green-500 text-white" :
                    isCurrent ? "bg-orange-500 text-white scale-110 shadow-lg" :
                    "bg-gray-200 text-gray-400"
                  }`}>
                    {isCompleted ? "✓" : step.icon}
                  </div>
                  <div className="flex-1">
                    <p className={`font-semibold ${
                      isCompleted ? "text-green-600" :
                      isCurrent ? "text-orange-500" :
                      "text-gray-400"
                    }`}>
                      {step.label}
                    </p>
                    {isCurrent && !isDelivered && (
                      <p className="text-xs text-orange-500 mt-0.5">In Progress...</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <h3 className="font-semibold text-gray-800 mb-3">Order Items</h3>
          <div className="space-y-2">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${item.menuItem?.isVeg ? "bg-green-500" : "bg-red-500"}`} />
                  <span>{item.name || item.menuItem?.name} × {item.quantity}</span>
                </div>
                <span className="font-semibold">₹{(item.price || item.menuItem?.price) * item.quantity}</span>
              </div>
            ))}
          </div>
          <div className="border-t pt-3 mt-3">
            <div className="flex justify-between font-bold">
              <span>Total</span>
              <span className="text-orange-500">₹{order.totalAmount}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button onClick={handleBack} className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-300 transition">
            Back to Orders
          </button>
          <button onClick={handleGoHome} className="flex-1 bg-orange-500 text-white py-3 rounded-xl font-semibold hover:bg-orange-600 transition">
            Browse More
          </button>
        </div>
      </div>
    </div>
  );
}

export default OrderTracking;