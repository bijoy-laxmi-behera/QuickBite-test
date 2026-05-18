import { useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import axios from "@/services/axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  EyeOff,
  Lock,
  ArrowRight,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const passwordStrength = useMemo(() => {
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
  }, [password]);

  const clearAlerts = () => {
    setError("");
    setMessage("");
  };

  const validateForm = () => {
    if (!token) return "Reset token is missing. Please request a new reset link.";

    if (!password.trim()) return "New password is required";

    if (password.length < 6) {
      return "Password must be at least 6 characters";
    }

    if (password !== confirmPassword) {
      return "Passwords do not match";
    }

    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      setMessage("");
      return;
    }

    try {
      setLoading(true);
      clearAlerts();

      const res = await axios.post(`/auth/reset-password/${token}`, {
        password,
        confirmPassword,
      });

      setMessage(res.data?.message || "Password updated successfully.");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1800);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Invalid or expired token.";

      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "peer w-full rounded-2xl border border-white/30 bg-white/20 px-12 pb-3 pt-5 pr-12 text-white placeholder-transparent shadow-inner outline-none backdrop-blur-xl transition focus:border-white/70 focus:ring-2 focus:ring-white/40";

  const labelClass =
    "absolute left-12 top-2 text-xs font-medium text-white/70 transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-sm peer-placeholder-shown:text-white/60 peer-focus:top-2 peer-focus:text-xs peer-focus:text-white";

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-orange-500 via-red-500 to-yellow-400 p-5 sm:p-6">
      {/* Background Pattern */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.25]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.45)_1px,transparent_0)] [background-size:28px_28px]" />
      </div>

      {/* Background glow */}
      <motion.div
        animate={{ x: [0, 40, 0], y: [0, -25, 0], scale: [1, 1.08, 1] }}
        transition={{ repeat: Infinity, duration: 13, ease: "easeInOut" }}
        className="pointer-events-none absolute left-10 top-10 h-96 w-96 rounded-full bg-white/20 blur-3xl"
      />

      <motion.div
        animate={{ x: [0, -35, 0], y: [0, 25, 0], scale: [1, 1.1, 1] }}
        transition={{ repeat: Infinity, duration: 15, ease: "easeInOut" }}
        className="pointer-events-none absolute bottom-10 right-10 h-96 w-96 rounded-full bg-yellow-300/25 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 45, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md rounded-[2rem] border border-white/30 bg-white/20 p-6 shadow-[0_30px_90px_rgba(0,0,0,0.25)] backdrop-blur-2xl sm:p-8 lg:p-10"
      >
        {/* Top Highlight */}
        <div className="absolute left-8 right-8 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent" />

        {/* Logo */}
        <div className="mb-8 flex flex-col items-center">
          <motion.div
            whileHover={{ rotate: -4, scale: 1.06 }}
            transition={{ type: "spring", stiffness: 220, damping: 15 }}
            className="mb-5 flex h-28 w-28 items-center justify-center rounded-full border border-white/40 bg-white/25 shadow-2xl backdrop-blur-md"
          >
            
          </motion.div>

          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-bold tracking-wider text-white shadow-sm backdrop-blur-xl">
            <Sparkles size={14} />
            SECURE RESET
          </div>

          <h1 className="text-3xl font-black tracking-tight text-white">
            Reset Password
          </h1>

          <p className="mt-2 text-center text-sm text-white/80">
            Create a new password for your QuickBite account
          </p>
        </div>

        {/* Alerts */}
        <AnimatePresence>
          {message && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-5 rounded-2xl border border-green-200/40 bg-green-500/30 p-4 text-sm font-medium text-green-50"
            >
              {message}
            </motion.div>
          )}
        </AnimatePresence>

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

        {!token && (
          <div className="mb-5 rounded-2xl border border-yellow-200/40 bg-yellow-500/30 p-4 text-sm font-medium text-yellow-50">
            Reset token is missing. Please request a new password reset link.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Password */}
          <div>
            <div className="relative">
              <Lock className="absolute left-4 top-4 text-white/70" size={19} />

              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="New Password"
                required
                minLength={6}
                value={password}
                onChange={(e) => {
                  clearAlerts();
                  setPassword(e.target.value);
                }}
                autoComplete="new-password"
                className={inputClass}
              />

              <label htmlFor="password" className={labelClass}>
                New Password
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

            {password && (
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

          {/* Confirm Password */}
          <div className="relative">
            <ShieldCheck
              className="absolute left-4 top-4 text-white/70"
              size={19}
            />

            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm Password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => {
                clearAlerts();
                setConfirmPassword(e.target.value);
              }}
              autoComplete="new-password"
              className={inputClass}
            />

            <label htmlFor="confirmPassword" className={labelClass}>
              Confirm Password
            </label>

            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
              className="absolute right-4 top-4 text-white/70 transition hover:text-white"
            >
              {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <motion.button
            whileHover={!loading && token ? { scale: 1.02, y: -1 } : {}}
            whileTap={!loading && token ? { scale: 0.97 } : {}}
            type="submit"
            disabled={loading || !token}
            className={`group flex w-full items-center justify-center gap-3 rounded-2xl py-4 font-black text-white transition ${
              loading || !token
                ? "cursor-not-allowed bg-gray-400"
                : "bg-gradient-to-r from-orange-500 to-red-600 shadow-xl shadow-red-700/20 hover:shadow-2xl"
            }`}
          >
            {loading ? "Updating..." : "Reset Password"}
            {!loading && token && (
              <ArrowRight
                size={18}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            )}
          </motion.button>
        </form>

        <p className="mt-8 text-center text-sm text-white/80">
          Remember your password?{" "}
          <Link to="/login" className="font-bold text-white hover:underline">
            Back to Login
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

export default ResetPassword;