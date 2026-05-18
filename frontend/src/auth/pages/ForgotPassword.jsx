import { useMemo, useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "@/services/axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  ShieldCheck,
  ArrowRight,
  RotateCcw,
  Sparkles,
} from "lucide-react";

function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [timer, setTimer] = useState(0);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [sendingOtp, setSendingOtp] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  useEffect(() => {
    if (timer <= 0) return;

    const interval = setInterval(() => {
      setTimer((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  const passwordStrength = useMemo(() => {
    let score = 0;

    if (newPassword.length >= 6) score++;
    if (/[A-Z]/.test(newPassword)) score++;
    if (/[0-9]/.test(newPassword)) score++;
    if (/[^A-Za-z0-9]/.test(newPassword)) score++;

    if (!newPassword) {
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
  }, [newPassword]);

  const clearAlerts = () => {
    setError("");
    setMessage("");
  };

  const validateEmail = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) return "Email is required";
    if (!emailRegex.test(email.trim())) return "Enter a valid email address";

    return null;
  };

  const validateResetForm = () => {
    if (!otp.trim()) return "OTP is required";
    if (otp.trim().length < 4) return "Enter a valid OTP";
    if (!newPassword.trim()) return "New password is required";
    if (newPassword.length < 6) {
      return "Password must be at least 6 characters";
    }
    if (newPassword !== confirmPassword) {
      return "Passwords do not match";
    }
    if (timer <= 0) {
      return "OTP has expired. Please resend OTP.";
    }

    return null;
  };

  const handleSendOTP = async () => {
    const validationError = validateEmail();

    if (validationError) {
      setError(validationError);
      setMessage("");
      return;
    }

    try {
      setSendingOtp(true);
      clearAlerts();

      const res = await axios.post("/auth/forgot-password", {
        email: email.trim().toLowerCase(),
      });

      setMessage(res.data?.message || "OTP sent successfully");
      setStep(2);
      setTimer(600);
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.response?.data?.message || "Error sending OTP");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResetPassword = async () => {
    const validationError = validateResetForm();

    if (validationError) {
      setError(validationError);
      setMessage("");
      return;
    }

    try {
      setResetting(true);
      clearAlerts();

      const res = await axios.post("/auth/reset-password", {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
        confirmPassword,
      });

      setMessage(res.data?.message || "Password reset successful");

      setTimeout(() => {
        navigate("/login");
      }, 1800);
    } catch (err) {
      setError(err.response?.data?.message || "Reset failed");
    } finally {
      setResetting(false);
    }
  };

  const inputClass =
    "peer w-full rounded-2xl border border-white/30 bg-white/20 px-12 pb-3 pt-5 text-white placeholder-transparent shadow-inner outline-none backdrop-blur-xl transition focus:border-white/70 focus:ring-2 focus:ring-white/40";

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
            ACCOUNT RECOVERY
          </div>

          <h1 className="text-3xl font-black tracking-tight text-white">
            Forgot Password
          </h1>

          <p className="mt-2 text-center text-sm text-white/80">
            {step === 1
              ? "Enter your email to receive a password reset OTP"
              : "Enter the OTP and create a new password"}
          </p>
        </div>

        {/* Step indicator */}
        <div className="mb-6 grid grid-cols-2 gap-3">
          <div
            className={`h-2 rounded-full transition ${
              step >= 1 ? "bg-white" : "bg-white/20"
            }`}
          />
          <div
            className={`h-2 rounded-full transition ${
              step >= 2 ? "bg-white" : "bg-white/20"
            }`}
          />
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

        {/* Step 1 */}
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-one"
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 18 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              <div className="relative">
                <Mail className="absolute left-4 top-4 text-white/70" size={19} />

                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    clearAlerts();
                    setEmail(e.target.value);
                  }}
                  placeholder="Email"
                  autoComplete="email"
                  className={inputClass}
                />

                <label htmlFor="email" className={labelClass}>
                  Email
                </label>
              </div>

              <motion.button
                whileHover={!sendingOtp ? { scale: 1.02, y: -1 } : {}}
                whileTap={!sendingOtp ? { scale: 0.97 } : {}}
                onClick={handleSendOTP}
                disabled={sendingOtp}
                className={`group flex w-full items-center justify-center gap-3 rounded-2xl py-4 font-black text-white transition ${
                  sendingOtp
                    ? "cursor-not-allowed bg-gray-400"
                    : "bg-gradient-to-r from-orange-500 to-red-600 shadow-xl shadow-red-700/20 hover:shadow-2xl"
                }`}
              >
                {sendingOtp ? "Sending OTP..." : "Send OTP"}
                {!sendingOtp && (
                  <ArrowRight
                    size={18}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                )}
              </motion.button>
            </motion.div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <motion.div
              key="step-two"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              {/* OTP */}
              <div className="relative">
                <ShieldCheck
                  className="absolute left-4 top-4 text-white/70"
                  size={19}
                />

                <input
                  id="otp"
                  name="otp"
                  type="text"
                  placeholder="Enter OTP"
                  value={otp}
                  onChange={(e) => {
                    clearAlerts();
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                  }}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className={inputClass}
                />

                <label htmlFor="otp" className={labelClass}>
                  Enter OTP
                </label>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white/85 backdrop-blur-xl">
                {timer > 0 ? (
                  <span>OTP expires in {formatTime(timer)}</span>
                ) : (
                  <span>OTP expired</span>
                )}

                <button
                  type="button"
                  onClick={handleSendOTP}
                  disabled={sendingOtp}
                  className="inline-flex items-center gap-1 font-bold text-white underline disabled:opacity-60"
                >
                  <RotateCcw size={14} />
                  {sendingOtp ? "Sending..." : "Resend"}
                </button>
              </div>

              {/* New Password */}
              <div>
                <div className="relative">
                  <Lock className="absolute left-4 top-4 text-white/70" size={19} />

                  <input
                    id="newPassword"
                    name="newPassword"
                    type={showNewPass ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => {
                      clearAlerts();
                      setNewPassword(e.target.value);
                    }}
                    placeholder="New Password"
                    autoComplete="new-password"
                    className="peer w-full rounded-2xl border border-white/30 bg-white/20 px-12 pb-3 pt-5 pr-12 text-white placeholder-transparent shadow-inner outline-none backdrop-blur-xl transition focus:border-white/70 focus:ring-2 focus:ring-white/40"
                  />

                  <label htmlFor="newPassword" className={labelClass}>
                    New Password
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowNewPass((prev) => !prev)}
                    aria-label={showNewPass ? "Hide new password" : "Show new password"}
                    className="absolute right-4 top-4 text-white/70 transition hover:text-white"
                  >
                    {showNewPass ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                {newPassword && (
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
                <Lock className="absolute left-4 top-4 text-white/70" size={19} />

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPass ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    clearAlerts();
                    setConfirmPassword(e.target.value);
                  }}
                  placeholder="Confirm Password"
                  autoComplete="new-password"
                  className="peer w-full rounded-2xl border border-white/30 bg-white/20 px-12 pb-3 pt-5 pr-12 text-white placeholder-transparent shadow-inner outline-none backdrop-blur-xl transition focus:border-white/70 focus:ring-2 focus:ring-white/40"
                />

                <label htmlFor="confirmPassword" className={labelClass}>
                  Confirm Password
                </label>

                <button
                  type="button"
                  onClick={() => setShowConfirmPass((prev) => !prev)}
                  aria-label={
                    showConfirmPass ? "Hide confirm password" : "Show confirm password"
                  }
                  className="absolute right-4 top-4 text-white/70 transition hover:text-white"
                >
                  {showConfirmPass ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              <motion.button
                whileHover={!resetting ? { scale: 1.02, y: -1 } : {}}
                whileTap={!resetting ? { scale: 0.97 } : {}}
                onClick={handleResetPassword}
                disabled={resetting || timer <= 0}
                className={`group flex w-full items-center justify-center gap-3 rounded-2xl py-4 font-black text-white transition ${
                  resetting || timer <= 0
                    ? "cursor-not-allowed bg-gray-400"
                    : "bg-gradient-to-r from-green-500 to-emerald-600 shadow-xl shadow-emerald-700/20 hover:shadow-2xl"
                }`}
              >
                {resetting ? "Resetting..." : "Reset Password"}
                {!resetting && timer > 0 && (
                  <ArrowRight
                    size={18}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                )}
              </motion.button>

              <button
                type="button"
                onClick={() => {
                  clearAlerts();
                  setStep(1);
                  setTimer(0);
                  setOtp("");
                  setNewPassword("");
                  setConfirmPassword("");
                }}
                className="w-full text-center text-sm font-semibold text-white/85 hover:text-white hover:underline"
              >
                Change email address
              </button>
            </motion.div>
          )}
        </AnimatePresence>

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

export default ForgotPassword;