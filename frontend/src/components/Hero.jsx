import { FaCheckCircle } from "react-icons/fa";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Clock, MapPin, ShieldCheck, Sparkles } from "lucide-react";

const images = [
  "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80",
];

export default function Hero() {
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();

  const token = localStorage.getItem("token");

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  const handleOrder = () => {
    if (token) {
      navigate("/customer/dashboard");
    } else {
      navigate("/login");
    }
  };

  const handlePlans = () => {
    navigate("/register?role=customer");
  };

  const features = [
    "30 min delivery",
    "No minimum order",
    "Live tracking",
  ];

  return (
    <section className="relative flex min-h-[92vh] items-center overflow-hidden bg-black">
      {/* Background Video */}
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        poster={images[0]}
        className="absolute inset-0 h-full w-full object-cover"
      >
        <source
          src="https://videos.pexels.com/video-files/854180/854180-hd_1920_1080_25fps.mp4"
          type="video/mp4"
        />
      </video>

      {/* Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/65 to-black/80" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,107,53,0.25),transparent_35%),radial-gradient(circle_at_80%_30%,rgba(255,255,255,0.12),transparent_28%)]" />

      {/* Animated Glow */}
      <motion.div
        animate={{ x: [0, 40, 0], y: [0, -25, 0], scale: [1, 1.1, 1] }}
        transition={{ repeat: Infinity, duration: 13, ease: "easeInOut" }}
        className="absolute -left-24 top-20 h-80 w-80 rounded-full bg-[#ff6b35]/25 blur-3xl"
      />

      <motion.div
        animate={{ x: [0, -35, 0], y: [0, 25, 0], scale: [1, 1.08, 1] }}
        transition={{ repeat: Infinity, duration: 15, ease: "easeInOut" }}
        className="absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-orange-400/20 blur-3xl"
      />

      {/* Content */}
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 text-white sm:px-6 lg:grid-cols-2 lg:px-20">
        {/* LEFT */}
        <motion.div
          initial={{ opacity: 0, y: 35 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
        >
          <motion.span
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold tracking-wider text-orange-300 shadow-lg backdrop-blur-xl"
          >
            <Sparkles size={15} />
            MODERN FOOD DELIVERY
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.65 }}
            className="mt-8 max-w-3xl text-5xl font-black leading-tight tracking-tight sm:text-6xl lg:text-7xl"
          >
            Fresh Meals
            <br />
            <span className="bg-gradient-to-r from-[#ff6b35] via-orange-400 to-amber-300 bg-clip-text text-transparent">
              Delivered Fast
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.65 }}
            className="mt-6 max-w-xl text-base leading-8 text-gray-200 sm:text-lg"
          >
            Discover curated restaurants, flexible meal subscriptions, and
            lightning-fast delivery — built for students, families, and busy
            food lovers.
          </motion.p>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.65 }}
            className="mt-10 flex flex-wrap gap-5"
          >
            <motion.button
              whileHover={{ scale: 1.06, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleOrder}
              className="group inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#ff6b35] to-orange-500 px-8 py-4 font-bold text-white shadow-2xl shadow-orange-500/30 transition duration-300"
            >
              Order Now
              <ArrowRight
                size={18}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.06, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={handlePlans}
              className="rounded-2xl border border-white/25 bg-white/10 px-8 py-4 font-bold text-white shadow-xl backdrop-blur-xl transition duration-300 hover:bg-white/15"
            >
              Explore Plans
            </motion.button>
          </motion.div>

          {/* Features */}
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.65 }}
            className="mt-8 flex flex-wrap items-center gap-5 text-sm text-gray-200"
          >
            {features.map((item) => (
              <span
                key={item}
                className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 backdrop-blur-xl"
              >
                <FaCheckCircle className="text-lg text-green-400" />
                {item}
              </span>
            ))}
          </motion.div>
        </motion.div>

        {/* RIGHT SLIDER */}
        <motion.div
          initial={{ opacity: 0, x: 45, rotateY: -8 }}
          animate={{ opacity: 1, x: 0, rotateY: 0 }}
          transition={{ delay: 0.35, duration: 0.8, ease: "easeOut" }}
          className="relative hidden lg:block"
        >
          {/* Floating Stats */}
          <motion.div
            animate={{ y: [0, -12, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            className="absolute -left-10 top-12 z-20 rounded-3xl border border-white/20 bg-white/15 p-5 shadow-2xl backdrop-blur-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-green-400/20 p-3 text-green-300">
                <Clock size={22} />
              </div>
              <div>
                <p className="text-xs text-white/70">Average Time</p>
                <h4 className="text-xl font-black">30 min</h4>
              </div>
            </div>
          </motion.div>

          <motion.div
            animate={{ y: [0, 12, 0] }}
            transition={{ repeat: Infinity, duration: 4.5, ease: "easeInOut" }}
            className="absolute -right-8 bottom-16 z-20 rounded-3xl border border-white/20 bg-white/15 p-5 shadow-2xl backdrop-blur-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-orange-400/20 p-3 text-orange-300">
                <MapPin size={22} />
              </div>
              <div>
                <p className="text-xs text-white/70">Restaurants</p>
                <h4 className="text-xl font-black">100+</h4>
              </div>
            </div>
          </motion.div>

          <motion.div
            animate={{ x: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
            className="absolute left-20 -bottom-8 z-20 rounded-3xl border border-white/20 bg-white/15 p-5 shadow-2xl backdrop-blur-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-blue-400/20 p-3 text-blue-300">
                <ShieldCheck size={22} />
              </div>
              <div>
                <p className="text-xs text-white/70">Safe Delivery</p>
                <h4 className="text-xl font-black">Verified</h4>
              </div>
            </div>
          </motion.div>

          {/* 3D Glass Image Card */}
          <motion.div
            whileHover={{
              y: -10,
              rotateX: 2,
              rotateY: -3,
              scale: 1.015,
            }}
            transition={{ type: "spring", stiffness: 180, damping: 18 }}
            className="relative h-[450px] w-full overflow-hidden rounded-[2rem] border border-white/20 bg-white/10 p-3 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl [transform-style:preserve-3d]"
          >
            <div className="relative h-full overflow-hidden rounded-[1.5rem]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={current}
                  src={images[current]}
                  alt="Delicious food from QuickBite"
                  initial={{ opacity: 0, scale: 1.08 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.04 }}
                  transition={{ duration: 0.9, ease: "easeOut" }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </AnimatePresence>

              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

              <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/20 bg-black/25 p-5 backdrop-blur-xl">
                <p className="text-sm text-white/75">Today’s Special</p>
                <h3 className="mt-1 text-2xl font-black">
                  Hot meals near you
                </h3>
              </div>
            </div>
          </motion.div>

          {/* Slider Dots */}
          <div className="mt-7 flex justify-center gap-3">
            {images.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrent(index)}
                aria-label={`Show food image ${index + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  index === current
                    ? "w-8 bg-[#ff6b35]"
                    : "w-2.5 bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}