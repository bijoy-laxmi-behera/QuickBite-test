import { useState, useEffect } from "react";
import { FaTimes, FaCopy, FaCheck, FaSpinner, FaCreditCard, FaMobile, FaEdit, FaSave } from "react-icons/fa";
import { SiGooglepay, SiPhonepe, SiPaytm } from "react-icons/si";
import API from "../../services/axios";

function PaymentModal({ isOpen, onClose, amount, orderId, onSuccess, paymentMethod }) {
  const [loading, setLoading] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [customerUpiId, setCustomerUpiId] = useState("");
  const [showUpiInput, setShowUpiInput] = useState(true);
  const [cardDetails, setCardDetails] = useState({ number: "", expiry: "", cvv: "", name: "" });
  const [copied, setCopied] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [showUpiScreen, setShowUpiScreen] = useState(false);
  const [showCardForm, setShowCardForm] = useState(false);
  const [selectedUpiApp, setSelectedUpiApp] = useState(null);

  const upiApps = [
    { 
      id: "gpay", 
      name: "Google Pay", 
      icon: <SiGooglepay className="text-blue-600 text-2xl" />,
      packageName: "com.google.android.apps.nbu.pay",
      scheme: "gpay://",
      upiIntent: "googlepay://upi/pay"
    },
    { 
      id: "phonepe", 
      name: "PhonePe", 
      icon: <SiPhonepe className="text-purple-600 text-2xl" />,
      packageName: "com.phonepe.app",
      scheme: "phonepe://",
      upiIntent: "phonepe://pay"
    },
    { 
      id: "paytm", 
      name: "Paytm", 
      icon: <SiPaytm className="text-blue-500 text-2xl" />,
      packageName: "net.one97.paytm",
      scheme: "paytm://",
      upiIntent: "paytmmp://pay"
    }
  ];

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      // Don't auto-initiate, wait for user to enter UPI ID
      setShowUpiInput(true);
      setShowUpiScreen(false);
    } else {
      setPaymentData(null);
      setShowUpiScreen(false);
      setShowCardForm(false);
      setPaymentStatus(null);
      setCustomerUpiId("");
      setShowUpiInput(true);
      setCardDetails({ number: "", expiry: "", cvv: "", name: "" });
    }
  }, [isOpen]);

  // Check payment status periodically for UPI
  useEffect(() => {
    let interval;
    if (paymentData && paymentMethod === "upi" && paymentStatus !== "completed") {
      interval = setInterval(async () => {
        try {
          const response = await API.get(`/customer/payment/status/${paymentData.paymentId}`);
          if (response.data.success && response.data.data.status === "completed") {
            setPaymentStatus("completed");
            clearInterval(interval);
            onSuccess?.(paymentData);
            setTimeout(() => onClose(), 2000);
          }
        } catch (error) {
          console.error("Error checking payment status:", error);
        }
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [paymentData, paymentMethod, paymentStatus]);

  const generateUpiPaymentUrl = (vpa, payeeName, amount, transactionNote, appScheme = null) => {
    let upiIntent = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(transactionNote)}`;
    
    if (appScheme === "gpay") {
      upiIntent = `googlepay://upi/pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR`;
    } else if (appScheme === "phonepe") {
      upiIntent = `phonepe://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR`;
    } else if (appScheme === "paytm") {
      upiIntent = `paytmmp://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR`;
    }
    
    const upiQrString = `pay?pa=${vpa}&pn=${payeeName}&am=${amount}&cu=INR&tn=${transactionNote}`;
    return { upiIntent, upiQrString };
  };

  const initiatePayment = async () => {
    // Validate UPI ID
    if (!customerUpiId || customerUpiId.trim() === "") {
      alert("Please enter your UPI ID (e.g., username@okhdfcbank)");
      return;
    }
    
    // Basic UPI ID validation
    if (!customerUpiId.includes("@")) {
      alert("Please enter a valid UPI ID (must contain @ symbol)");
      return;
    }

    setLoading(true);
    
    try {
      let paymentDetails = { vpa: customerUpiId };
      
      const response = await API.post("/customer/payment/initiate", {
        amount,
        orderId,
        paymentMethod: "upi",
        paymentDetails
      });

      if (response.data.success) {
        const data = response.data.data;
        const { upiIntent, upiQrString } = generateUpiPaymentUrl(
          customerUpiId, // Use customer's UPI ID
          "QuickBite",
          amount,
          `Order ${orderId || Date.now()}`
        );
        setPaymentData({ ...data, upiIntent, upiQrString, customerUpiId });
        setShowUpiInput(false);
        setShowUpiScreen(true);
      }
    } catch (error) {
      console.error("Payment initiation error:", error);
      alert(error.response?.data?.message || "Payment initiation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const openUpiApp = async (app) => {
    setSelectedUpiApp(app.id);
    
    const upiIntentUrl = `upi://pay?pa=${encodeURIComponent(customerUpiId)}&pn=QuickBite&am=${amount}&cu=INR&tn=Order Payment`;
    
    window.location.href = upiIntentUrl;
    
    setTimeout(() => {
      alert(`If ${app.name} didn't open:\n1. Make sure ${app.name} is installed\n2. Copy the UPI ID below and pay manually\n3. Then click 'I've Completed the Payment'`);
    }, 1000);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const processCardPayment = async () => {
    if (!cardDetails.number || !cardDetails.expiry || !cardDetails.cvv) {
      alert("Please fill all card details");
      return;
    }
    
    if (cardDetails.number.replace(/\D/g, '').length < 15) {
      alert("Please enter a valid card number");
      return;
    }

    setLoading(true);
    
    try {
      const response = await API.post("/customer/payment/initiate", {
        amount,
        orderId,
        paymentMethod: "card",
        paymentDetails: cardDetails
      });

      if (response.data.success) {
        alert("Payment successful!");
        onSuccess?.(response.data.data);
        onClose();
      }
    } catch (error) {
      console.error("Card payment error:", error);
      alert(error.response?.data?.message || "Card payment failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  // UPI ID Input Screen
  if (paymentMethod === "upi" && showUpiInput && !showUpiScreen) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl max-w-md w-full">
          <div className="flex justify-between items-center p-4 border-b">
            <h2 className="text-xl font-bold">UPI Payment</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <FaTimes />
            </button>
          </div>
          
          <div className="p-6">
            <div className="bg-gradient-to-r from-orange-500 to-yellow-400 text-white rounded-xl p-4 mb-6 text-center">
              <p className="text-sm opacity-90">Amount to Pay</p>
              <p className="text-3xl font-bold">₹{amount}</p>
            </div>
            
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Enter your UPI ID
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g., username@okhdfcbank"
                  value={customerUpiId}
                  onChange={(e) => setCustomerUpiId(e.target.value)}
                  className="flex-1 border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-orange-400 transition"
                  autoFocus
                />
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Supported banks: @okhdfcbank, @oksbi, @ybl, @paytm, @icici, @axisbank
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {["username@okhdfcbank", "username@oksbi", "username@ybl", "username@paytm"].map((example) => (
                  <button
                    key={example}
                    onClick={() => setCustomerUpiId(example)}
                    className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full hover:bg-orange-100 hover:text-orange-600 transition"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
            
            <button
              onClick={initiatePayment}
              disabled={loading || !customerUpiId}
              className={`w-full py-3 rounded-xl font-bold text-white transition flex items-center justify-center gap-2 ${
                loading || !customerUpiId
                  ? "bg-gray-300 cursor-not-allowed"
                  : "bg-gradient-to-r from-orange-500 to-yellow-400 hover:from-orange-600 hover:to-yellow-500"
              }`}
            >
              {loading ? (
                <><FaSpinner className="animate-spin" /> Processing...</>
              ) : (
                <>Proceed to Pay ₹{amount} →</>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // UPI Payment Interface (QR Code & Apps)
  if (paymentMethod === "upi" && showUpiScreen && paymentData) {
    const qrCodeUrl = `https://quickchart.io/qr?text=${encodeURIComponent(paymentData.upiQrString)}&size=280&margin=2`;
    
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
          <div className="flex justify-between items-center p-4 border-b sticky top-0 bg-white">
            <h2 className="text-xl font-bold">Pay via UPI</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <FaTimes />
            </button>
          </div>
          
          <div className="p-5">
            {/* Amount Display */}
            <div className="bg-gradient-to-r from-orange-500 to-yellow-400 text-white rounded-xl p-4 mb-5 text-center">
              <p className="text-sm opacity-90">Amount to Pay</p>
              <p className="text-3xl font-bold">₹{amount}</p>
            </div>
            
            {/* Payment Status Indicator */}
            {paymentStatus === "completed" && (
              <div className="bg-green-100 border border-green-300 rounded-xl p-3 mb-4 text-center">
                <p className="text-green-600 font-semibold">✓ Payment Successful!</p>
              </div>
            )}
            
            {/* Customer UPI ID Display */}
            <div className="mb-4 p-3 bg-blue-50 rounded-xl border border-blue-200">
              <p className="text-xs text-blue-600 font-semibold mb-1">Paying from:</p>
              <p className="text-sm font-mono font-bold text-gray-800">{customerUpiId}</p>
              <button 
                onClick={() => {
                  setShowUpiScreen(false);
                  setShowUpiInput(true);
                }}
                className="text-xs text-blue-500 mt-1 hover:underline flex items-center gap-1"
              >
                <FaEdit className="text-[10px]" /> Change UPI ID
              </button>
            </div>
            
            {/* QR Code Section */}
            <div className="text-center mb-5">
              <div className="bg-white p-3 rounded-2xl shadow-lg inline-block mb-2">
                <img 
                  src={qrCodeUrl} 
                  alt="UPI QR Code" 
                  className="w-48 h-48 mx-auto"
                  onError={(e) => {
                    e.target.src = "https://quickchart.io/qr?text=UPI%20Payment&size=200";
                  }}
                />
              </div>
              <p className="text-xs text-gray-500">Scan this QR code with any UPI app to pay</p>
            </div>
            
            {/* UPI Apps Section */}
            <div className="mb-5">
              <p className="text-sm font-semibold text-gray-700 mb-3 text-center">Or pay using UPI apps:</p>
              <div className="grid grid-cols-3 gap-3">
                {upiApps.map(app => (
                  <button
                    key={app.id}
                    onClick={() => openUpiApp(app)}
                    className="p-3 bg-gray-50 rounded-xl hover:bg-orange-50 transition text-center border border-gray-100 hover:border-orange-200"
                  >
                    <div className="flex justify-center mb-1">{app.icon}</div>
                    <p className="text-xs font-medium text-gray-700">{app.name}</p>
                  </button>
                ))}
              </div>
            </div>
            
            {/* Payment Instructions */}
            <div className="mb-5 p-3 bg-yellow-50 rounded-xl border border-yellow-200">
              <p className="text-xs font-semibold text-yellow-700 mb-1">📌 Payment Instructions:</p>
              <ol className="text-xs text-gray-600 space-y-1 list-decimal list-inside">
                <li>Scan QR code or click on your UPI app</li>
                <li>Complete the payment using your UPI PIN</li>
                <li>Return here and click "I've Completed the Payment"</li>
              </ol>
            </div>
            
            {/* I've Paid Button */}
            <button
              onClick={async () => {
                setLoading(true);
                try {
                  const response = await API.get(`/customer/payment/status/${paymentData.paymentId}`);
                  if (response.data.success && response.data.data.status === "completed") {
                    setPaymentStatus("completed");
                    onSuccess?.(paymentData);
                    setTimeout(() => onClose(), 1500);
                  } else {
                    alert("Payment not received yet. Please complete the payment and try again.");
                  }
                } catch (error) {
                  alert("Could not verify payment. Please check your transaction and click 'I've Paid' again.");
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
              className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-xl font-semibold hover:from-green-600 hover:to-green-700 transition disabled:opacity-50"
            >
              {loading ? (
                <><FaSpinner className="animate-spin" /> Verifying...</>
              ) : (
                "✓ I've Completed the Payment"
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Card Payment Form
  if (paymentMethod === "card" && showCardForm) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl max-w-md w-full">
          <div className="flex justify-between items-center p-4 border-b">
            <h2 className="text-xl font-bold">Card Payment</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <FaTimes />
            </button>
          </div>
          
          <div className="p-6">
            <div className="bg-gradient-to-r from-orange-500 to-yellow-400 text-white rounded-xl p-4 mb-6 text-center">
              <p className="text-sm opacity-90">Amount to Pay</p>
              <p className="text-3xl font-bold">₹{amount}</p>
            </div>
            
            <div className="space-y-3 mb-6">
              <input
                type="text"
                placeholder="Cardholder Name"
                value={cardDetails.name}
                onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-orange-400"
              />
              <input
                type="text"
                placeholder="Card Number (16 digits)"
                value={cardDetails.number}
                maxLength={16}
                onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value.replace(/\D/g, '') })}
                className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-orange-400"
              />
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="MM/YY"
                  value={cardDetails.expiry}
                  onChange={(e) => {
                    let value = e.target.value.replace(/\D/g, '');
                    if (value.length >= 2) {
                      value = value.slice(0, 2) + '/' + value.slice(2, 4);
                    }
                    setCardDetails({ ...cardDetails, expiry: value });
                  }}
                  className="flex-1 border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-orange-400"
                />
                <input
                  type="password"
                  placeholder="CVV"
                  maxLength={4}
                  value={cardDetails.cvv}
                  onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value.replace(/\D/g, '') })}
                  className="flex-1 border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-orange-400"
                />
              </div>
            </div>
            
            <button
              onClick={processCardPayment}
              disabled={loading}
              className="w-full bg-gradient-to-r from-orange-500 to-yellow-400 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2"
            >
              {loading ? <FaSpinner className="animate-spin" /> : null}
              {loading ? "Processing..." : `Pay ₹${amount}`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default PaymentModal;