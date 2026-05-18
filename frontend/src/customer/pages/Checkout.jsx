import { useState, useEffect } from "react";
import { 
  FaMapMarkerAlt, 
  FaCreditCard, 
  FaMoneyBillWave, 
  FaMobile, 
  FaCheckCircle, 
  FaLock, 
  FaSpinner, 
  FaCrosshairs, 
  FaWallet,
  FaArrowRight,
  FaShieldAlt
} from "react-icons/fa";
import API from "../../services/axios";
import { triggerCartUpdate } from "../../services/helpers";
import PaymentModal from "../components/PaymentModal";

const RAZORPAY_KEY = "rzp_test_Sk3PQu4Ia7A5AG";

const paymentOptions = [
  { value: "wallet", label: "QuickBite Wallet", icon: <FaWallet className="text-orange-500" />, desc: "Pay using wallet balance" },
  { value: "cod",    label: "Cash on Delivery", icon: <FaMoneyBillWave className="text-green-500" />, desc: "Pay when your order arrives" },
  { value: "upi",    label: "UPI",              icon: <FaMobile className="text-blue-500" />,        desc: "PhonePe, GPay, Paytm" },
  { value: "card",   label: "Credit / Debit Card", icon: <FaCreditCard className="text-purple-500" />, desc: "Visa, Mastercard, RuPay" },
];

// Location Picker Component
function LocationPicker({ onLocationSelect, initialAddress = "" }) {
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState(initialAddress);
  const [coordinates, setCoordinates] = useState(null);
  const [locationError, setLocationError] = useState(null);

  const getCurrentLocation = () => {
    setLoading(true);
    setLocationError(null);
    
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setCoordinates({ lat: latitude, lng: longitude });
        
        try {
          const addressText = await reverseGeocode(latitude, longitude);
          setAddress(addressText);
          onLocationSelect(addressText, { lat: latitude, lng: longitude });
        } catch (error) {
          console.error("Reverse geocoding error:", error);
          onLocationSelect(address, { lat: latitude, lng: longitude });
        }
        setLoading(false);
      },
      (error) => {
        let errorMsg = "Unable to get your location. ";
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMsg += "Please enable location permissions.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMsg += "Location information is unavailable.";
            break;
          case error.TIMEOUT:
            errorMsg += "Location request timed out.";
            break;
        }
        setLocationError(errorMsg);
        setLoading(false);
      }
    );
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`
      );
      const data = await response.json();
      if (data.display_name) return data.display_name;
      return `${lat}, ${lng}`;
    } catch (error) {
      return `${lat}, ${lng}`;
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FaMapMarkerAlt className="text-orange-500" />
          <span className="text-sm font-medium text-gray-700">Pick Location</span>
        </div>
        <button
          type="button"
          onClick={getCurrentLocation}
          disabled={loading}
          className="flex items-center gap-2 text-xs bg-orange-500 text-white px-3 py-1.5 rounded-full hover:bg-orange-600 transition disabled:opacity-50"
        >
          {loading ? <FaSpinner className="animate-spin" /> : <FaCrosshairs />}
          Use Current Location
        </button>
      </div>

      <input
        type="text"
        value={address}
        onChange={(e) => {
          setAddress(e.target.value);
          onLocationSelect(e.target.value, coordinates);
        }}
        placeholder="Search or enter your full address..."
        className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-orange-400 transition"
      />

      {locationError && (
        <p className="text-xs text-red-500">{locationError}</p>
      )}

      {coordinates && (
        <p className="text-xs text-gray-400">
          📍 Coordinates: {coordinates.lat.toFixed(6)}, {coordinates.lng.toFixed(6)}
        </p>
      )}
    </div>
  );
}

// Load Razorpay script
function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function Checkout({ cart, setCart, setPage, setPayments }) {
  // Address states
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [address, setAddress] = useState("");
  const [addressType, setAddressType] = useState("Home");
  const [fetchingAddresses, setFetchingAddresses] = useState(true);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [pickedLocation, setPickedLocation] = useState(null);
  const [addressError, setAddressError] = useState("");
  
  // Payment states
  const [payment, setPayment] = useState("cod");
  const [loading, setLoading] = useState(false);
  const [cardDetails, setCardDetails] = useState({ number: "", expiry: "", cvv: "", name: "" });
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [user, setUser] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  
  // Additional address fields
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [landmark, setLandmark] = useState("");

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setFetchingAddresses(false);
        return;
      }

      try {
        const userRes = await API.get("/customer/me");
        if (userRes.data.success) setUser(userRes.data.data);

        const addressRes = await API.get("/customer/me/addresses");
        if (addressRes.data.success && addressRes.data.data.length > 0) {
          const transformedAddresses = addressRes.data.data.map(addr => ({
            ...addr,
            fullAddressText: formatAddressString(addr)
          }));
          setAddresses(transformedAddresses);
          
          const defaultAddr = transformedAddresses.find(addr => addr.isDefault);
          if (defaultAddr) {
            setSelectedAddressId(defaultAddr._id);
            setAddress(defaultAddr.fullAddressText || defaultAddr.address);
            setAddressType(defaultAddr.type || "Home");
            setPickedLocation(defaultAddr.location);
            if (defaultAddr.city) setCity(defaultAddr.city);
            if (defaultAddr.pincode) setPincode(defaultAddr.pincode);
            if (defaultAddr.landmark) setLandmark(defaultAddr.landmark);
          }
        }

        const cartRes = await API.get("/customer/me/cart");
        if (cartRes.data.success && cartRes.data.data.coupon) {
          setAppliedCoupon(cartRes.data.data.coupon);
        }

        const walletRes = await API.get("/customer/me/wallet/balance");
        if (walletRes.data.success) {
          setWalletBalance(walletRes.data.data.balance);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setFetchingAddresses(false);
      }
    };

    fetchData();
  }, []);

  const formatAddressString = (addr) => {
    const parts = [];
    if (addr.houseNo) parts.push(addr.houseNo);
    if (addr.street) parts.push(addr.street);
    if (addr.landmark) parts.push(`Landmark: ${addr.landmark}`);
    if (addr.city) parts.push(addr.city);
    if (addr.state) parts.push(addr.state);
    if (addr.pincode) parts.push(addr.pincode);
    return parts.length > 0 ? parts.join(", ") : (addr.address || addr.fullAddress);
  };

  // Calculate totals
  const subtotal = cart.reduce((sum, i) => sum + (i.price || 0) * (i.qty || 1), 0);
  const delivery = subtotal > 300 ? 0 : 40;
  const platformFee = 10;
  const tax = Math.round(subtotal * 0.05);
  const discountAmt = subtotal * (couponDiscount / 100);
  const total = subtotal + delivery + platformFee + tax - discountAmt;
  const isWalletInsufficient = payment === "wallet" && walletBalance < total;

  const handleAddressSelect = (addr) => {
    setSelectedAddressId(addr._id);
    const formattedAddress = formatAddressString(addr);
    setAddress(formattedAddress);
    setAddressType(addr.type || "Home");
    setPickedLocation(addr.location);
    setCity(addr.city || "");
    setPincode(addr.pincode || "");
    setLandmark(addr.landmark || "");
    setAddressError("");
  };

  const saveNewAddress = async () => {
    if (!address.trim()) return null;
    
    try {
      const response = await API.post("/customer/me/addresses", {
        type: addressType,
        address: address,
        fullAddress: address,
        isDefault: addresses.length === 0,
        city: city,
        pincode: pincode,
        landmark: landmark,
        location: pickedLocation
      });
      
      if (response.data.success) {
        const refreshRes = await API.get("/customer/me/addresses");
        if (refreshRes.data.success) {
          const transformed = refreshRes.data.data.map(addr => ({
            ...addr,
            fullAddressText: formatAddressString(addr)
          }));
          setAddresses(transformed);
          const newAddress = transformed[transformed.length - 1];
          return newAddress;
        }
      }
    } catch (error) {
      console.error("Error saving address:", error);
      throw error;
    }
    return null;
  };

  // Wallet Payment Handler - FIXED API endpoint
  const handleWalletPayment = async (orderPayload) => {
    if (walletBalance < total) {
      alert(`Insufficient wallet balance. Available: ₹${walletBalance}, Required: ₹${total}`);
      return false;
    }

    const walletPayResponse = await API.post("/customer/wallet/pay", {
      amount: total,
      orderId: null
    });

    if (walletPayResponse.data.success) {
      // ✅ FIXED: Added missing slash
      const orderResponse = await API.post("/customer/me/orders", {
        ...orderPayload,
        paymentId: walletPayResponse.data.data.transactionId,
        paymentStatus: "paid",
        paymentMethod: "wallet"
      });
      
      if (orderResponse.data.success) {
        const orderId = orderResponse.data.data?._id;
        if (orderId) {
          localStorage.setItem("lastOrderId", orderId);
          localStorage.setItem("trackingOrderId", orderId);
        }
        return true;
      }
    }
    return false;
  };

  // Razorpay Payment Handler for UPI/Card
  const handleRazorpayPayment = async (orderPayload) => {
    const scriptLoaded = await loadRazorpay();
    if (!scriptLoaded) { 
      alert("Failed to load Razorpay. Please try again."); 
      return false;
    }

    const rzpCreateRes = await API.post("/customer/payments/create-razorpay-order", {
      amount: total, 
      currency: "INR", 
      receipt: `receipt_${Date.now()}`, 
      paymentMethod: payment,
    });
    
    if (!rzpCreateRes.data.success) { 
      alert(rzpCreateRes.data.message || "Could not initiate payment"); 
      return false;
    }

    const rzpOrder = rzpCreateRes.data.data;

    return new Promise((resolve, reject) => {
      const options = {
        key: RAZORPAY_KEY,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency || "INR",
        name: "QuickBite",
        description: "Food Order Payment",
        image: "/logo.png",
        order_id: rzpOrder.id,
        prefill: { 
          name: user?.name || "", 
          email: user?.email || "", 
          contact: user?.phone || "" 
        },
        theme: { color: "#f97316" },
        handler: async (response) => {
          try {
            const verifyRes = await API.post("/customer/payments/verify-and-place-order", {
              ...orderPayload,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });

            if (verifyRes.data.success) {
              const orderId = verifyRes.data.data?._id;
              if (orderId) {
                localStorage.setItem("lastOrderId", orderId);
                localStorage.setItem("trackingOrderId", orderId);
              }
              
              if (payment === "card" && setPayments && cardDetails.number) {
                const saved = JSON.parse(localStorage.getItem("cards") || "[]");
                const updated = [...saved, { 
                  id: Date.now(), 
                  number: cardDetails.number.slice(-4),
                  expiry: cardDetails.expiry, 
                  name: cardDetails.name 
                }];
                localStorage.setItem("cards", JSON.stringify(updated));
                setPayments(updated);
              }
              resolve(true);
            } else {
              alert(verifyRes.data.message || "Payment verification failed.");
              reject(false);
            }
          } catch (err) {
            alert("Payment verification failed. Please contact support.");
            reject(false);
          }
        },
        modal: { 
          ondismiss: () => reject(new Error("Payment cancelled by user")) 
        },
      };
      
      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        alert(resp.error?.description || "Payment failed");
        reject(false);
      });
      rzp.open();
    });
  };

  const prepareOrderData = async () => {
    let finalAddress = address;
    let finalAddressId = selectedAddressId;
    
    if (!finalAddress || finalAddress.trim() === "") {
      setAddressError("Please select or enter a delivery address");
      alert("Please select or enter a delivery address");
      return null;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please login to place order");
      window.location.href = "/login";
      return null;
    }
    
    if (!selectedAddressId && finalAddress && finalAddress.trim()) {
      const savedAddress = await saveNewAddress();
      if (savedAddress) {
        finalAddressId = savedAddress._id;
      }
    }

    let customerLocation = pickedLocation;
    if (!customerLocation && navigator.geolocation) {
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        customerLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
      } catch (geoError) {
        console.log("Location permission denied:", geoError);
      }
    }

    // Return data in format backend expects
    return {
      addressId: finalAddressId,
      paymentMethod: payment,
      customerLocation: customerLocation,
      addressText: finalAddress,
      city: city || "Bhubaneswar",
      pincode: pincode || "751013",
      landmark: landmark || "",
      couponCode: appliedCoupon || undefined,
    };
  };

  const handlePlaceOrder = async () => {
  setLoading(true);
  
  try {
    console.log("===== STEP 1: Preparing order data =====");
    
    if (payment === "wallet" && walletBalance < total) {
      alert(`Insufficient wallet balance. Available: ₹${walletBalance}, Required: ₹${total}`);
      setLoading(false);
      return;
    }
    
    const orderData = await prepareOrderData();
    console.log("STEP 2: Order data prepared:", JSON.stringify(orderData, null, 2));
    
    if (!orderData) {
      console.log("STEP 2 FAILED: No order data");
      setLoading(false);
      return;
    }

    console.log("STEP 3: Payment method =", payment);
    
    // COD - Direct order
    if (payment === "cod") {
      console.log("STEP 4: Making COD API call to /customer/me/orders");
      console.log("Request payload:", orderData);
      
      try {
        const response = await API.post("/customer/me/orders", orderData);
        console.log("STEP 5: Response received:", response);
        console.log("Response data:", response.data);
        
        if (response.data.success) {
          console.log("STEP 6: Order successful!");
          const newOrderId = response.data.data?._id;
          console.log("Order ID:", newOrderId);
          
          if (newOrderId) {
            localStorage.setItem("lastOrderId", newOrderId);
            localStorage.setItem("trackingOrderId", newOrderId);
          }
          setCart([]);
          triggerCartUpdate();
          setPage("success");
        } else {
          console.log("STEP 6 FAILED: success = false");
          alert(response.data.message || "Failed to place order");
        }
      } catch (apiError) {
        console.error("STEP 5 ERROR: API call failed");
        console.error("Error details:", apiError);
        console.error("Response:", apiError.response?.data);
        console.error("Status:", apiError.response?.status);
        alert(apiError.response?.data?.message || "Network error. Please try again.");
      }
      setLoading(false);
      return;
    }

    // Wallet Payment
    if (payment === "wallet") {
      const success = await handleWalletPayment(orderData);
      if (success) {
        setCart([]);
        triggerCartUpdate();
        setPage("success");
      }
      setLoading(false);
      return;
    }

    // Razorpay Payments (UPI, Card)
    if (payment === "upi" || payment === "card") {
      const success = await handleRazorpayPayment(orderData);
      if (success) {
        setCart([]);
        triggerCartUpdate();
        setPage("success");
      }
      setLoading(false);
      return;
    }
    
  } catch (error) {
    console.error("===== CATCH BLOCK ERROR =====");
    console.error("Error:", error);
    console.error("Error response:", error.response?.data);
    console.error("Error status:", error.response?.status);
    alert(error.response?.data?.message || "Failed to process order");
    setLoading(false);
  }
};

  // Render address selection UI
  const renderAddressSection = () => {
    if (fetchingAddresses) {
      return (
        <div className="flex justify-center py-4">
          <FaSpinner className="animate-spin text-orange-500 text-xl" />
        </div>
      );
    }

    return (
      <>
        {addresses.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-gray-500 mb-2">Saved Addresses</p>
            <div className="space-y-2">
              {addresses.map((addr) => (
                <label
                  key={addr._id}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                    selectedAddressId === addr._id 
                      ? "border-orange-400 bg-orange-50" 
                      : "border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="savedAddress"
                    checked={selectedAddressId === addr._id}
                    onChange={() => handleAddressSelect(addr)}
                    className="accent-orange-500 mt-1"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-gray-700">{addr.type || "Home"}</span>
                      {addr.isDefault && (
                        <span className="text-[10px] bg-orange-100 text-orange-500 px-2 py-0.5 rounded-full">Default</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mt-0.5">{formatAddressString(addr)}</p>
                    {addr.location && (
                      <p className="text-xs text-gray-400 mt-0.5">📍 Live location saved</p>
                    )}
                  </div>
                </label>
              ))}
            </div>
            <div className="text-center my-3">
              <span className="text-xs text-gray-400">- OR -</span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setShowLocationPicker(!showLocationPicker);
            if (addresses.length > 0) setSelectedAddressId("");
          }}
          className="mb-3 text-xs text-orange-500 flex items-center gap-1 hover:underline"
        >
          📍 {showLocationPicker ? "Hide Location Picker" : "Use Live Location"}
        </button>

        {showLocationPicker && (
          <div className="mb-3 p-3 bg-gray-50 rounded-xl">
            <LocationPicker 
              onLocationSelect={(addr, coords) => {
                setAddress(addr);
                setPickedLocation(coords);
                setSelectedAddressId("");
                setAddressError("");
              }}
              initialAddress={address}
            />
          </div>
        )}

        {!showLocationPicker && (
          <div>
            <textarea
              rows={3}
              placeholder={addresses.length > 0 ? "Enter a new delivery address..." : "Enter your full delivery address..."}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                setSelectedAddressId("");
                setAddressError("");
              }}
              className={`w-full border p-3 rounded-xl text-sm outline-none focus:border-orange-400 transition resize-none ${
                addressError ? "border-red-400" : "border-gray-200"
              }`}
            />
            {addressError && (
              <p className="text-xs text-red-500 mt-1">{addressError}</p>
            )}
            
            {/* City and Pincode inputs */}
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="flex-1 border border-gray-200 p-2 rounded-xl text-sm outline-none focus:border-orange-400"
              />
              <input
                type="text"
                placeholder="Pincode"
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="flex-1 border border-gray-200 p-2 rounded-xl text-sm outline-none focus:border-orange-400"
              />
            </div>
            
            <input
              type="text"
              placeholder="Landmark (optional)"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              className="w-full border border-gray-200 p-2 rounded-xl text-sm outline-none focus:border-orange-400 transition mt-2"
            />
            
            <div className="flex gap-2 mt-2">
              {["Home", "Work", "Other"].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setAddressType(tag)}
                  className={`text-xs border px-3 py-1 rounded-full transition ${
                    addressType === tag 
                      ? "border-orange-400 bg-orange-50 text-orange-500" 
                      : "border-gray-200 text-gray-500 hover:border-orange-400 hover:text-orange-500"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">
              Example: 123, Main Street, Andheri West, Mumbai - 400053
            </p>
          </div>
        )}
      </>
    );
  };

  return (
    <>
      <div className="bg-gray-50 min-h-screen pb-8">
        <div className="max-w-2xl mx-auto px-4 pt-4">
          <h2 className="text-xl font-extrabold text-gray-800 mb-5">Checkout 🧾</h2>

          {/* ADDRESS SECTION */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <FaMapMarkerAlt className="text-orange-500" />
              <h3 className="font-bold text-sm text-gray-700">Delivery Address</h3>
            </div>
            {renderAddressSection()}
          </div>

          {/* PAYMENT SECTION */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <FaLock className="text-orange-500" />
              <h3 className="font-bold text-sm text-gray-700">Payment Method</h3>
            </div>
            <div className="space-y-2">
              {paymentOptions.map((opt) => (
                <label
                  key={opt.value}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${
                    payment === opt.value 
                      ? "border-orange-400 bg-orange-50" 
                      : "border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <input 
                    type="radio" 
                    name="payment" 
                    value={opt.value} 
                    checked={payment === opt.value} 
                    onChange={() => setPayment(opt.value)} 
                    className="accent-orange-500" 
                  />
                  <span className="text-lg">{opt.icon}</span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-700">{opt.label}</p>
                    <p className="text-xs text-gray-400">{opt.desc}</p>
                  </div>
                  {opt.value !== "cod" && opt.value !== "wallet" && (
                    <span className="text-[10px] text-orange-500 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full font-semibold">
                      Razorpay
                    </span>
                  )}
                </label>
              ))}
            </div>

            {/* Wallet Balance Display */}
            {payment === "wallet" && (
              <div className="mt-3 p-3 bg-orange-50 rounded-xl">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Available Balance:</span>
                  <span className="font-bold text-orange-500">₹{walletBalance}</span>
                </div>
                {isWalletInsufficient && (
                  <p className="text-xs text-red-500 mt-2">
                    Insufficient balance. Available: ₹{walletBalance}, Required: ₹{total.toFixed(0)}
                  </p>
                )}
                <button 
                  onClick={() => window.location.href = "/customer/payments"}
                  className="text-xs text-orange-500 mt-2 hover:underline flex items-center gap-1"
                >
                  + Add Money to Wallet <FaArrowRight className="text-[10px]" />
                </button>
              </div>
            )}

            {/* Card Details Form */}
            {payment === "card" && (
              <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
                <input 
                  placeholder="Cardholder Name" 
                  value={cardDetails.name}
                  onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                  className="w-full border border-gray-200 p-2.5 rounded-xl text-sm outline-none focus:border-orange-400 transition" 
                />
                <input 
                  placeholder="Card Number (16 digits)" 
                  value={cardDetails.number} 
                  maxLength={16}
                  onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value.replace(/\D/g, '') })}
                  className="w-full border border-gray-200 p-2.5 rounded-xl text-sm outline-none focus:border-orange-400 transition" 
                />
                <div className="flex gap-2">
                  <input 
                    placeholder="MM/YY" 
                    value={cardDetails.expiry}
                    onChange={(e) => {
                      let value = e.target.value.replace(/\D/g, '');
                      if (value.length >= 2) {
                        value = value.slice(0, 2) + '/' + value.slice(2, 4);
                      }
                      setCardDetails({ ...cardDetails, expiry: value });
                    }}
                    className="flex-1 border border-gray-200 p-2.5 rounded-xl text-sm outline-none focus:border-orange-400 transition" 
                  />
                  <input 
                    placeholder="CVV" 
                    value={cardDetails.cvv} 
                    maxLength={4} 
                    type="password"
                    onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                    className="flex-1 border border-gray-200 p-2.5 rounded-xl text-sm outline-none focus:border-orange-400 transition" 
                  />
                </div>
                <p className="text-xs text-gray-400 flex items-center gap-1">
                  <FaLock className="text-green-400" /> Your card details are encrypted & secure
                </p>
              </div>
            )}

            {/* Security Note for Online Payments */}
            {payment !== "cod" && payment !== "wallet" && (
              <div className="mt-3 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 flex items-start gap-3">
                <FaShieldAlt className="text-blue-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-blue-700">Secured by Razorpay</p>
                  <p className="text-xs text-blue-500 mt-0.5">Your payment details are encrypted and never stored.</p>
                </div>
              </div>
            )}
          </div>

          {/* ORDER SUMMARY */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-5">
            <h3 className="font-bold text-sm text-gray-700 mb-3">Order Summary</h3>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.id} className="flex justify-between text-sm text-gray-600">
                  <span className="truncate mr-2">{item.name} <span className="text-gray-400">× {item.qty || 1}</span></span>
                  <span className="font-semibold shrink-0">₹{(item.price || 0) * (item.qty || 1)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-dashed border-gray-100 mt-3 pt-3 space-y-1 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              {discountAmt > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Coupon Discount</span>
                  <span>- ₹{discountAmt.toFixed(0)}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-500">
                <span>Delivery Fee</span>
                <span className={delivery === 0 ? "text-green-600 font-semibold" : ""}>
                  {delivery === 0 ? "FREE" : `₹${delivery}`}
                </span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Platform Fee</span>
                <span>₹{platformFee}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Tax (5%)</span>
                <span>₹{tax}</span>
              </div>
              <div className="flex justify-between font-extrabold text-base text-gray-800 pt-1 border-t border-dashed border-gray-100 mt-1">
                <span>Total</span>
                <span className="text-orange-500">₹{total.toFixed(0)}</span>
              </div>
            </div>
          </div>

          {/* PLACE ORDER BUTTON */}
          <button
            onClick={handlePlaceOrder}
            disabled={loading || (payment === "wallet" && isWalletInsufficient)}
            className={`w-full py-4 rounded-2xl text-white font-extrabold text-base transition shadow-xl flex items-center justify-center gap-2 ${
              loading || (payment === "wallet" && isWalletInsufficient)
                ? "bg-gray-300 cursor-not-allowed" 
                : "bg-gradient-to-r from-orange-500 to-yellow-400 hover:from-orange-600 hover:to-yellow-500"
            }`}
          >
            {loading ? (
              <><FaSpinner className="animate-spin" /> Processing...</>
            ) : payment === "cod" ? (
              <><FaCheckCircle /> Place Order — ₹{total.toFixed(0)}</>
            ) : payment === "wallet" ? (
              <><FaWallet /> Pay ₹{total.toFixed(0)} from Wallet</>
            ) : (
              <><FaLock /> Pay ₹{total.toFixed(0)} via Razorpay</>
            )}
          </button>
          
          {payment !== "cod" && payment !== "wallet" && !loading && (
            <p className="text-center text-xs text-gray-400 mt-3 flex items-center justify-center gap-1">
              <FaShieldAlt className="text-green-400" /> 256-bit SSL · PCI DSS compliant · Powered by Razorpay
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export default Checkout;