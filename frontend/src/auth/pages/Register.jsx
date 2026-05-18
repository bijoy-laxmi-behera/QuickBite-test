import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import API from "@/services/axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  EyeOff,
  User,
  Store,
  Bike,
  Phone,
  Mail,
  Lock,
  BadgeCheck,
  Car,
  Hash,
  ArrowRight,
  MapPin,
  Utensils,
  Clock,
  IndianRupee,
  Building2,
  ChefHat,
} from "lucide-react";

function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const roleFromUrl = searchParams.get("role");
  const redirectFromUrl = searchParams.get("redirect");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "",
    phone: "",
    vehicle: "",
    licensePlate: "",
    restaurantName: "",
    restaurantType: "Restaurant",
    cuisine: "",
    address: "",
    city: "",
    pincode: "",
    description: "",
    deliveryTime: "30",
    minOrder: "199",
    businessType: "restaurant", // restaurant or cloud_kitchen
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (["customer", "vendor", "delivery"].includes(roleFromUrl)) {
      setFormData((prev) => ({
        ...prev,
        role: roleFromUrl,
      }));
    }
  }, [roleFromUrl]);

  const roles = [
    {
      value: "customer",
      title: "Customer",
      desc: "Order food and subscribe to meal plans",
      icon: User,
    },
    {
      value: "vendor",
      title: "Vendor",
      desc: "Sell food and manage restaurant orders",
      icon: Store,
    },
    {
      value: "delivery",
      title: "Delivery",
      desc: "Deliver orders and manage assigned trips",
      icon: Bike,
    },
  ];

  const passwordStrength = useMemo(() => {
    const password = formData.password;

    let score = 0;
    if (password.length >= 6) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (!password) {
      return {
        label: "",
        width: "0%",
        color: "bg-transparent",
      };
    }

    if (score <= 1) {
      return {
        label: "Weak",
        width: "33%",
        color: "bg-red-400",
      };
    }

    if (score <= 3) {
      return {
        label: "Medium",
        width: "66%",
        color: "bg-yellow-400",
      };
    }

    return {
      label: "Strong",
      width: "100%",
      color: "bg-green-400",
    };
  }, [formData.password]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setError("");

    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "role" && value !== "delivery"
        ? { vehicle: "", licensePlate: "" }
        : {}),
    }));
  };

  const handleRoleSelect = (role) => {
    setError("");

    setFormData((prev) => ({
      ...prev,
      role,
      ...(role !== "delivery" ? { vehicle: "", licensePlate: "" } : {}),
    }));
  };

  const validateForm = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[6-9]\d{9}$/;

    if (!formData.name.trim()) return "Full name is required";
    if (!emailRegex.test(formData.email.trim())) return "Enter a valid email address";
    if (!formData.role) return "Please select your role";
    if (!phoneRegex.test(formData.phone.trim())) {
      return "Enter a valid 10-digit Indian phone number";
    }
    if (formData.password.length < 6) {
      return "Password must be at least 6 characters";
    }

    if (formData.role === "delivery") {
      if (!formData.vehicle.trim()) {
        return "Vehicle information is required for delivery partners";
      }

      if (!formData.licensePlate.trim()) {
        return "License plate is required for delivery partners";
      }
    }

    if (formData.role === "vendor") {
      if (!formData.restaurantName.trim()) {
        return "Restaurant name is required for vendors";
      }
      if (!formData.cuisine.trim()) {
        return "Cuisine type is required";
      }
      if (!formData.address.trim()) {
        return "Address is required";
      }
      if (!formData.city.trim()) {
        return "City is required";
      }
      if (!formData.pincode.trim() || formData.pincode.length !== 6) {
        return "Valid 6-digit pincode is required";
      }
    }

    return null;
  };

  const getRedirectPath = (role) => {
    if (role === "customer" && redirectFromUrl === "plans") {
      return "/customer/subscriptions";
    }

    if (role === "customer") return "/customer/dashboard";
    if (role === "vendor") return "/vendor/dashboard";
    if (role === "delivery") return "/delivery/dashboard";

    return "/login";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: formData.role,
        phone: formData.phone.trim(),
      };

      if (formData.role === "delivery") {
        payload.vehicle = formData.vehicle.trim();
        payload.licensePlate = formData.licensePlate.trim().toUpperCase();
      }

      if (formData.role === "vendor") {
        payload.restaurantName = formData.restaurantName.trim();
        payload.businessType = formData.businessType;
        payload.restaurantType = formData.restaurantType;
        payload.cuisine = formData.cuisine.trim();
        payload.address = formData.address.trim();
        payload.city = formData.city.trim();
        payload.pincode = formData.pincode.trim();
        payload.description = formData.description.trim();
        payload.deliveryTime = parseInt(formData.deliveryTime);
        payload.minOrder = parseInt(formData.minOrder);
      }

      // Use API directly, not `${API}`
      const res = await API.post("/auth/register", payload);

      if (res.data?.token) {
        localStorage.setItem("token", res.data.token);
        if (res.data?.user) {
          localStorage.setItem("user", JSON.stringify(res.data.user));
        }
      }

      navigate(getRedirectPath(formData.role));
    } catch (err) {
      const message =
        err.response?.data?.message || "Registration failed. Try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "peer w-full rounded-2xl border border-white/30 bg-white/20 px-12 pb-3 pt-5 text-white placeholder-transparent shadow-inner outline-none backdrop-blur-xl transition focus:border-white/70 focus:ring-2 focus:ring-white/40";

  const labelClass =
    "absolute left-12 top-2 text-xs font-medium text-white/70 transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-sm peer-placeholder-shown:text-white/60 peer-focus:top-2 peer-focus:text-xs peer-focus:text-white";

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-orange-500 via-red-500 to-yellow-400 p-5 sm:p-6">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-[0.25]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.45)_1px,transparent_0)] [background-size:28px_28px]" />
      </div>

      {/* Background blur shapes */}
      <motion.div
        animate={{ x: [0, 40, 0], y: [0, -25, 0], scale: [1, 1.08, 1] }}
        transition={{ repeat: Infinity, duration: 13, ease: "easeInOut" }}
        className="absolute left-10 top-10 h-96 w-96 rounded-full bg-white/20 blur-3xl"
      />

      <motion.div
        animate={{ x: [0, -35, 0], y: [0, 25, 0], scale: [1, 1.1, 1] }}
        transition={{ repeat: Infinity, duration: 15, ease: "easeInOut" }}
        className="absolute bottom-10 right-10 h-96 w-96 rounded-full bg-yellow-300/25 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 45, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: "easeOut" }}
        className="relative w-full max-w-2xl rounded-[2rem] border border-white/30 bg-white/20 p-6 shadow-[0_30px_90px_rgba(0,0,0,0.25)] backdrop-blur-2xl sm:p-8 lg:p-10"
      >
        {/* Top Highlight */}
        <div className="absolute left-8 right-8 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent" />

        {/* Logo Section */}
        <div className="mb-8 flex flex-col items-center">
          <h1 className="text-3xl font-black tracking-tight text-white">
            Create Account
          </h1>

          <p className="mt-2 text-sm text-white/80">
            Join QuickBite as a customer, vendor, or delivery partner
          </p>
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-5 rounded-2xl border border-red-200/40 bg-red-500/30 p-4 text-sm font-medium text-red-50"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Full Name */}
          <div className="relative">
            <User className="absolute left-4 top-4 text-white/70" size={19} />
            <input
              id="name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="Full Name"
              autoComplete="name"
              className={inputClass}
            />
            <label htmlFor="name" className={labelClass}>
              Full Name
            </label>
          </div>

          {/* Email */}
          <div className="relative">
            <Mail className="absolute left-4 top-4 text-white/70" size={19} />
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Email"
              autoComplete="email"
              className={inputClass}
            />
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
          </div>

          {/* ROLE CARDS */}
          <div>
            <p className="mb-3 text-sm font-semibold text-white/85">
              Select your role
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              {roles.map((role) => {
                const Icon = role.icon;
                const active = formData.role === role.value;

                return (
                  <motion.button
                    key={role.value}
                    type="button"
                    whileHover={{ y: -4, scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleRoleSelect(role.value)}
                    className={`relative rounded-2xl border p-4 text-left transition ${
                      active
                        ? "border-white bg-white text-orange-600 shadow-xl"
                        : "border-white/25 bg-white/15 text-white hover:bg-white/25"
                    }`}
                  >
                    {active && (
                      <BadgeCheck
                        size={18}
                        className="absolute right-3 top-3 text-green-500"
                      />
                    )}

                    <Icon
                      size={24}
                      className={active ? "text-orange-500" : "text-white"}
                    />

                    <h3 className="mt-3 text-sm font-black">{role.title}</h3>

                    <p
                      className={`mt-1 text-xs leading-5 ${
                        active ? "text-orange-700/80" : "text-white/70"
                      }`}
                    >
                      {role.desc}
                    </p>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Phone */}
          <div className="relative">
            <Phone className="absolute left-4 top-4 text-white/70" size={19} />
            <input
              id="phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              required
              placeholder="Phone Number"
              autoComplete="tel"
              inputMode="numeric"
              maxLength={10}
              className={inputClass}
            />
            <label htmlFor="phone" className={labelClass}>
              Phone Number
            </label>
          </div>

          {/* DELIVERY EXTRA FIELDS */}
          <AnimatePresence>
            {formData.role === "delivery" && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="grid gap-5 sm:grid-cols-2"
              >
                {/* Vehicle */}
                <div className="relative">
                  <Car className="absolute left-4 top-4 text-white/70" size={19} />
                  <input
                    id="vehicle"
                    type="text"
                    name="vehicle"
                    value={formData.vehicle}
                    onChange={handleChange}
                    placeholder="Vehicle"
                    className={inputClass}
                  />
                  <label htmlFor="vehicle" className={labelClass}>
                    Vehicle
                  </label>
                </div>

                {/* License Plate */}
                <div className="relative">
                  <Hash className="absolute left-4 top-4 text-white/70" size={19} />
                  <input
                    id="licensePlate"
                    type="text"
                    name="licensePlate"
                    value={formData.licensePlate}
                    onChange={handleChange}
                    placeholder="License Plate"
                    className={inputClass}
                  />
                  <label htmlFor="licensePlate" className={labelClass}>
                    License Plate
                  </label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* VENDOR EXTRA FIELDS */}
          <AnimatePresence>
            {formData.role === "vendor" && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="space-y-4"
              >
                {/* Business Type Selection */}
                <div>
                  <p className="mb-2 text-sm font-semibold text-white/85">
                    Business Type
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, businessType: "restaurant", restaurantType: "Restaurant" }))}
                      className={`rounded-xl border p-3 text-center transition ${
                        formData.businessType === "restaurant"
                          ? "border-white bg-white text-orange-600"
                          : "border-white/25 bg-white/15 text-white"
                      }`}
                    >
                      <Store size={20} className="mx-auto mb-1" />
                      <span className="text-xs font-semibold">Restaurant</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, businessType: "cloud_kitchen", restaurantType: "Cloud Kitchen" }))}
                      className={`rounded-xl border p-3 text-center transition ${
                        formData.businessType === "cloud_kitchen"
                          ? "border-white bg-white text-purple-600"
                          : "border-white/25 bg-white/15 text-white"
                      }`}
                    >
                      <ChefHat size={20} className="mx-auto mb-1" />
                      <span className="text-xs font-semibold">Cloud Kitchen</span>
                    </button>
                  </div>
                </div>

                {/* Restaurant Name */}
                <div className="relative">
                  <Building2 className="absolute left-4 top-4 text-white/70" size={19} />
                  <input
                    id="restaurantName"
                    type="text"
                    name="restaurantName"
                    value={formData.restaurantName}
                    onChange={handleChange}
                    placeholder="Restaurant Name"
                    className={inputClass}
                  />
                  <label htmlFor="restaurantName" className={labelClass}>
                    Restaurant Name
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Cuisine */}
                  <div className="relative">
                    <Utensils className="absolute left-4 top-4 text-white/70" size={19} />
                    <input
                      id="cuisine"
                      type="text"
                      name="cuisine"
                      value={formData.cuisine}
                      onChange={handleChange}
                      placeholder="Cuisine (e.g., Indian, Chinese)"
                      className={inputClass}
                    />
                    <label htmlFor="cuisine" className={labelClass}>
                      Cuisine
                    </label>
                  </div>

                  {/* Delivery Time */}
                  <div className="relative">
                    <Clock className="absolute left-4 top-4 text-white/70" size={19} />
                    <input
                      id="deliveryTime"
                      type="number"
                      name="deliveryTime"
                      value={formData.deliveryTime}
                      onChange={handleChange}
                      placeholder="Delivery Time (mins)"
                      className={inputClass}
                    />
                    <label htmlFor="deliveryTime" className={labelClass}>
                      Delivery Time
                    </label>
                  </div>
                </div>

                {/* Address */}
                <div className="relative">
                  <MapPin className="absolute left-4 top-4 text-white/70" size={19} />
                  <textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows={2}
                    placeholder="Address"
                    className="peer w-full rounded-2xl border border-white/30 bg-white/20 px-12 pb-3 pt-5 text-white placeholder-transparent shadow-inner outline-none backdrop-blur-xl transition focus:border-white/70 focus:ring-2 focus:ring-white/40"
                  />
                  <label htmlFor="address" className={labelClass}>
                    Address
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  {/* City */}
                  <div className="relative">
                    <Building2 className="absolute left-4 top-4 text-white/70" size={19} />
                    <input
                      id="city"
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="City"
                      className={inputClass}
                    />
                    <label htmlFor="city" className={labelClass}>
                      City
                    </label>
                  </div>

                  {/* Pincode */}
                  <div className="relative">
                    <Hash className="absolute left-4 top-4 text-white/70" size={19} />
                    <input
                      id="pincode"
                      type="text"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleChange}
                      placeholder="Pincode"
                      maxLength={6}
                      className={inputClass}
                    />
                    <label htmlFor="pincode" className={labelClass}>
                      Pincode
                    </label>
                  </div>

                  {/* Min Order */}
                  <div className="relative">
                    <IndianRupee className="absolute left-4 top-4 text-white/70" size={19} />
                    <input
                      id="minOrder"
                      type="number"
                      name="minOrder"
                      value={formData.minOrder}
                      onChange={handleChange}
                      placeholder="Min Order (₹)"
                      className={inputClass}
                    />
                    <label htmlFor="minOrder" className={labelClass}>
                      Min Order
                    </label>
                  </div>
                </div>

                {/* Description */}
                <div className="relative">
                  <Utensils className="absolute left-4 top-4 text-white/70" size={19} />
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={2}
                    placeholder="Restaurant Description"
                    className="peer w-full rounded-2xl border border-white/30 bg-white/20 px-12 pb-3 pt-5 text-white placeholder-transparent shadow-inner outline-none backdrop-blur-xl transition focus:border-white/70 focus:ring-2 focus:ring-white/40"
                  />
                  <label htmlFor="description" className={labelClass}>
                    Description
                  </label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Password */}
          <div>
            <div className="relative">
              <Lock className="absolute left-4 top-4 text-white/70" size={19} />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                minLength={6}
                placeholder="Password"
                autoComplete="new-password"
                className="peer w-full rounded-2xl border border-white/30 bg-white/20 px-12 pb-3 pt-5 pr-12 text-white placeholder-transparent shadow-inner outline-none backdrop-blur-xl transition focus:border-white/70 focus:ring-2 focus:ring-white/40"
              />
              <label htmlFor="password" className={labelClass}>
                Password
              </label>

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-4 top-4 text-white/70 transition hover:text-white"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            {formData.password && (
              <div className="mt-3">
                <div className="h-2 overflow-hidden rounded-full bg-white/20">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${passwordStrength.color}`}
                    style={{ width: passwordStrength.width }}
                  />
                </div>

                <p className="mt-1 text-xs font-medium text-white/75">
                  Password strength: {passwordStrength.label}
                </p>
              </div>
            )}
          </div>

          {/* Submit */}
          <motion.button
            whileHover={!loading ? { scale: 1.02, y: -1 } : {}}
            whileTap={!loading ? { scale: 0.97 } : {}}
            type="submit"
            disabled={loading}
            className={`group flex w-full items-center justify-center gap-3 rounded-2xl py-4 font-black text-white transition ${
              loading
                ? "cursor-not-allowed bg-gray-400"
                : "bg-gradient-to-r from-orange-500 to-red-600 shadow-xl shadow-red-700/20 hover:shadow-2xl"
            }`}
          >
            {loading ? "Registering..." : "Create Account"}
            {!loading && (
              <ArrowRight
                size={18}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            )}
          </motion.button>
        </form>

        <p className="mt-8 text-center text-sm text-white/80">
          Already have an account?{" "}
          <Link to="/login" className="font-bold text-white hover:underline">
            Login
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

export default Register;