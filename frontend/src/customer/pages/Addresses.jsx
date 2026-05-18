import { useState, useEffect, useCallback, useMemo } from "react";
import { FaMapMarkerAlt, FaHome, FaBriefcase, FaPlus, FaTrash, FaCheck, FaSpinner, FaEdit, FaUser, FaPhone, FaBuilding, FaRoad, FaCity, FaGlobe, FaMailBulk } from "react-icons/fa";
import API from "../../services/axios";

const typeConfig = {
  Home: { icon: <FaHome />, color: "text-blue-500", bg: "bg-blue-50", border: "border-blue-200" },
  Work: { icon: <FaBriefcase />, color: "text-purple-500", bg: "bg-purple-50", border: "border-purple-200" },
  Other: { icon: <FaMapMarkerAlt />, color: "text-green-500", bg: "bg-green-50", border: "border-green-200" },
};

// Separate Address Form Component to prevent re-renders
const AddressForm = ({ formData, setFormData, onSubmit, onCancel, submitting, editingId }) => {
  // Local state for input changes to prevent parent re-renders on every keystroke
  const [localFormData, setLocalFormData] = useState(formData);

  // Update local form when props change (edit scenario)
  useEffect(() => {
    setLocalFormData(formData);
  }, [formData]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setLocalFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = () => {
    setFormData(localFormData);
    onSubmit();
  };

  const handleCancel = () => {
    setLocalFormData(formData);
    onCancel();
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-5 mb-4">
      <h3 className="font-bold text-lg text-gray-800 mb-4">
        {editingId ? "Edit Address" : "Add New Address"}
      </h3>
      
      <div className="space-y-4">
        {/* Name & Phone */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <FaUser className="inline mr-1 text-orange-500" /> Full Name *
            </label>
            <input
              type="text"
              name="name"
              value={localFormData.name}
              onChange={handleChange}
              placeholder="Recipient name"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-orange-400 transition"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <FaPhone className="inline mr-1 text-orange-500" /> Phone Number *
            </label>
            <input
              type="tel"
              name="phone"
              value={localFormData.phone}
              onChange={handleChange}
              placeholder="10-digit mobile number"
              maxLength="10"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-orange-400 transition"
            />
          </div>
        </div>

        {/* House/Flat No & Street */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <FaBuilding className="inline mr-1 text-orange-500" /> House/Flat No. *
            </label>
            <input
              type="text"
              name="houseNo"
              value={localFormData.houseNo}
              onChange={handleChange}
              placeholder="House number, building name"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-orange-400 transition"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <FaRoad className="inline mr-1 text-orange-500" /> Street/Road *
            </label>
            <input
              type="text"
              name="street"
              value={localFormData.street}
              onChange={handleChange}
              placeholder="Street name, area"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-orange-400 transition"
            />
          </div>
        </div>

        {/* Landmark */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <FaMapMarkerAlt className="inline mr-1 text-orange-500" /> Landmark (Optional)
          </label>
          <input
            type="text"
            name="landmark"
            value={localFormData.landmark}
            onChange={handleChange}
            placeholder="Nearby landmark (e.g., near metro station)"
            className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-orange-400 transition"
          />
        </div>

        {/* City, State, Pincode */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <FaCity className="inline mr-1 text-orange-500" /> City *
            </label>
            <input
              type="text"
              name="city"
              value={localFormData.city}
              onChange={handleChange}
              placeholder="City"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-orange-400 transition"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <FaGlobe className="inline mr-1 text-orange-500" /> State *
            </label>
            <input
              type="text"
              name="state"
              value={localFormData.state}
              onChange={handleChange}
              placeholder="State"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-orange-400 transition"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <FaMailBulk className="inline mr-1 text-orange-500" /> Pincode *
            </label>
            <input
              type="text"
              name="pincode"
              value={localFormData.pincode}
              onChange={handleChange}
              placeholder="6-digit pincode"
              maxLength="6"
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-orange-400 transition"
            />
          </div>
        </div>

        {/* Address Type & Default Checkbox */}
        <div className="flex items-center justify-between pt-2 flex-wrap gap-3">
          <div className="flex gap-2">
            {["Home", "Work", "Other"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setLocalFormData(prev => ({ ...prev, type }))}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
                  localFormData.type === type
                    ? `${typeConfig[type].bg} ${typeConfig[type].color} ${typeConfig[type].border} border-2`
                    : "bg-gray-50 text-gray-500 border border-gray-200"
                }`}
              >
                {typeConfig[type].icon}
                {type}
              </button>
            ))}
          </div>
          
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              name="isDefault"
              checked={localFormData.isDefault}
              onChange={handleChange}
              className="w-4 h-4 accent-orange-500"
            />
            <span className="text-sm text-gray-600">Set as default address</span>
          </label>
        </div>

        {/* Form Actions */}
        <div className="flex gap-3 pt-3">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white py-2.5 rounded-xl font-bold text-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting ? <FaSpinner className="animate-spin" /> : null}
            {submitting ? "Saving..." : (editingId ? "Update Address" : "Save Address")}
          </button>
          <button
            onClick={handleCancel}
            className="px-5 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2.5 rounded-xl font-bold text-sm transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

// Address Card Component
const AddressCard = ({ address, onSetDefault, onEdit, onDelete }) => {
  const cfg = typeConfig[address.type] || typeConfig.Other;
  
  return (
    <div className={`bg-white rounded-2xl shadow-sm border p-4 transition-all ${
      address.isDefault ? "border-orange-300 shadow-md" : "border-gray-100 hover:shadow-md"
    }`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${cfg.bg} ${cfg.color}`}>
            {cfg.icon}
          </div>
          <span className={`text-sm font-bold ${cfg.color}`}>{address.type}</span>
        </div>
        {address.isDefault && (
          <span className="text-[10px] bg-orange-500 text-white px-2 py-1 rounded-full font-bold flex items-center gap-1">
            <FaCheck className="text-[8px]" /> Default
          </span>
        )}
      </div>

      <div className="space-y-1.5 mb-3">
        <p className="text-sm font-semibold text-gray-800">{address.name}</p>
        <p className="text-xs text-gray-500 flex items-center gap-1">
          <FaPhone className="text-[10px]" /> {address.phone}
        </p>
        <p className="text-sm text-gray-600 leading-relaxed">
          {address.houseNo && <span>{address.houseNo}, </span>}
          {address.street && <span>{address.street}</span>}
          {address.landmark && <span className="block text-xs text-gray-400 mt-1">📍 {address.landmark}</span>}
          <span className="block mt-1">
            {address.city && <span>{address.city}, </span>}
            {address.state && <span>{address.state} - </span>}
            {address.pincode && <span>{address.pincode}</span>}
          </span>
        </p>
      </div>

      <div className="flex gap-2 pt-2 border-t border-gray-100 flex-wrap">
        {!address.isDefault && (
          <button
            onClick={() => onSetDefault(address.id || address._id)}
            className="flex items-center gap-1 text-xs text-green-600 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full hover:bg-green-100 transition font-semibold"
          >
            <FaCheck className="text-[9px]" /> Set Default
          </button>
        )}
        <button
          onClick={() => onEdit(address)}
          className="flex items-center gap-1 text-xs text-blue-500 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-full hover:bg-blue-100 transition font-semibold"
        >
          <FaEdit className="text-[9px]" /> Edit
        </button>
        <button
          onClick={() => onDelete(address.id || address._id)}
          className="flex items-center gap-1 text-xs text-red-500 bg-red-50 border border-red-200 px-3 py-1.5 rounded-full hover:bg-red-100 transition font-semibold ml-auto"
        >
          <FaTrash className="text-[9px]" /> Delete
        </button>
      </div>
    </div>
  );
};

function Addresses() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    houseNo: "",
    street: "",
    landmark: "",
    city: "",
    state: "",
    pincode: "",
    type: "Home",
    isDefault: false
  });

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await API.get("/customer/me/addresses");
      
      if (response.data.success) {
        const transformedAddresses = response.data.data.map((addr) => ({
          id: addr._id,
          _id: addr._id,
          name: addr.name || "",
          phone: addr.phone || "",
          houseNo: addr.houseNo || "",
          street: addr.street || "",
          landmark: addr.landmark || "",
          city: addr.city || "",
          state: addr.state || "",
          pincode: addr.pincode || "",
          type: addr.type || "Home",
          isDefault: addr.isDefault || false,
        }));
        setAddresses(transformedAddresses);
      }
    } catch (error) {
      console.error("Error fetching addresses:", error);
      alert(error.response?.data?.message || "Failed to load addresses");
    } finally {
      setLoading(false);
    }
  };

  const formatFullAddress = useCallback(() => {
    const parts = [];
    if (formData.houseNo) parts.push(formData.houseNo);
    if (formData.street) parts.push(formData.street);
    if (formData.landmark) parts.push(`Landmark: ${formData.landmark}`);
    if (formData.city) parts.push(formData.city);
    if (formData.state) parts.push(formData.state);
    if (formData.pincode) parts.push(formData.pincode);
    return parts.join(", ");
  }, [formData.houseNo, formData.street, formData.landmark, formData.city, formData.state, formData.pincode]);

  const resetForm = useCallback(() => {
    setFormData({
      name: "",
      phone: "",
      houseNo: "",
      street: "",
      landmark: "",
      city: "",
      state: "",
      pincode: "",
      type: "Home",
      isDefault: false
    });
    setEditingId(null);
  }, []);

  const validateForm = useCallback(() => {
    if (!formData.name.trim()) {
      alert("Please enter recipient name");
      return false;
    }
    if (!formData.phone.trim() || formData.phone.length < 10) {
      alert("Please enter a valid phone number");
      return false;
    }
    if (!formData.houseNo.trim()) {
      alert("Please enter house/flat number");
      return false;
    }
    if (!formData.street.trim()) {
      alert("Please enter street name");
      return false;
    }
    if (!formData.city.trim()) {
      alert("Please enter city");
      return false;
    }
    if (!formData.state.trim()) {
      alert("Please enter state");
      return false;
    }
    if (!formData.pincode.trim() || formData.pincode.length < 6) {
      alert("Please enter a valid pincode");
      return false;
    }
    return true;
  }, [formData]);

  const addAddress = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    
    try {
      const fullAddress = formatFullAddress();
      
      const response = await API.post("/customer/me/addresses", {
        name: formData.name,
        phone: formData.phone,
        houseNo: formData.houseNo,
        street: formData.street,
        landmark: formData.landmark,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        type: formData.type,
        isDefault: formData.isDefault || addresses.length === 0,
        fullAddress: fullAddress
      });

      if (response.data.success) {
        await fetchAddresses();
        resetForm();
        setAdding(false);
        alert("Address added successfully!");
      }
    } catch (error) {
      console.error("Error adding address:", error);
      alert(error.response?.data?.message || "Failed to add address");
    } finally {
      setSubmitting(false);
    }
  };

  const updateAddress = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    
    try {
      const fullAddress = formatFullAddress();
      
      const response = await API.put(`/customer/me/addresses/${editingId}`, {
        name: formData.name,
        phone: formData.phone,
        houseNo: formData.houseNo,
        street: formData.street,
        landmark: formData.landmark,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        type: formData.type,
        isDefault: formData.isDefault,
        fullAddress: fullAddress
      });

      if (response.data.success) {
        await fetchAddresses();
        resetForm();
        setEditingId(null);
        setAdding(false);
        alert("Address updated successfully!");
      }
    } catch (error) {
      console.error("Error updating address:", error);
      alert(error.response?.data?.message || "Failed to update address");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = useCallback((address) => {
    setFormData({
      name: address.name || "",
      phone: address.phone || "",
      houseNo: address.houseNo || "",
      street: address.street || "",
      landmark: address.landmark || "",
      city: address.city || "",
      state: address.state || "",
      pincode: address.pincode || "",
      type: address.type || "Home",
      isDefault: address.isDefault || false
    });
    setEditingId(address.id || address._id);
    setAdding(true);
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to remove this address?")) return;
    
    try {
      const response = await API.delete(`/customer/me/addresses/${id}`);
      
      if (response.data.success) {
        setAddresses((prev) => prev.filter((a) => a.id !== id && a._id !== id));
        alert("Address removed successfully!");
      }
    } catch (error) {
      console.error("Error removing address:", error);
      alert(error.response?.data?.message || "Failed to remove address");
    }
  };

  const handleSetDefault = async (id) => {
    try {
      const response = await API.patch(`/customer/me/addresses/${id}/default`);
      
      if (response.data.success) {
        setAddresses((prev) =>
          prev.map((a) => ({
            ...a,
            isDefault: a.id === id || a._id === id,
          }))
        );
        alert("Default address updated!");
      }
    } catch (error) {
      console.error("Error setting default:", error);
      alert(error.response?.data?.message || "Failed to set default address");
    }
  };

  const handleSubmit = () => {
    if (editingId) {
      updateAddress();
    } else {
      addAddress();
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-50 min-h-screen pb-8">
        <div className="max-w-2xl mx-auto px-4 pt-4">
          <div className="flex items-center gap-2 mb-5">
            <FaMapMarkerAlt className="text-orange-500" />
            <h2 className="text-xl font-extrabold text-gray-800">My Addresses</h2>
          </div>
          <div className="flex justify-center items-center py-12">
            <FaSpinner className="animate-spin text-orange-500 text-2xl" />
            <span className="ml-2 text-gray-500">Loading addresses...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen pb-8">
      <div className="max-w-2xl mx-auto px-4 pt-4">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <FaMapMarkerAlt className="text-orange-500" />
            <h2 className="text-xl font-extrabold text-gray-800">My Addresses</h2>
            <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
              {addresses.length}
            </span>
          </div>
          {!adding && (
            <button
              onClick={() => {
                resetForm();
                setAdding(true);
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-orange-500 bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-full hover:bg-orange-100 transition"
            >
              <FaPlus className="text-[10px]" /> Add New Address
            </button>
          )}
        </div>

        {/* Address Form - Separate component prevents re-render issues */}
        {adding && (
          <AddressForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleSubmit}
            onCancel={() => {
              resetForm();
              setAdding(false);
              setEditingId(null);
            }}
            submitting={submitting}
            editingId={editingId}
          />
        )}

        {/* Empty State */}
        {addresses.length === 0 && !adding && (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
            <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaMapMarkerAlt className="text-3xl text-orange-400" />
            </div>
            <p className="text-gray-400 font-medium">No addresses saved yet</p>
            <p className="text-xs text-gray-300 mt-1">Add your first delivery address</p>
            <button
              onClick={() => {
                resetForm();
                setAdding(true);
              }}
              className="mt-4 bg-orange-500 text-white px-6 py-2 rounded-xl font-semibold text-sm hover:bg-orange-600 transition"
            >
              + Add Address
            </button>
          </div>
        )}

        {/* Address Cards Grid */}
        {addresses.length > 0 && !adding && (
          <div className="space-y-3">
            {addresses.map((address) => (
              <AddressCard
                key={address.id || address._id}
                address={address}
                onSetDefault={handleSetDefault}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Addresses;