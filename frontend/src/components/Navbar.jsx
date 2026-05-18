import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { scrollToSection } from "@/utils/scrollToSection";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
  { name: "How it Works", sectionId: "how-it-works" },
  { name: "Browse Restaurants", sectionId: "meal-plans" },
  { name: "For Partners", sectionId: "partners" },
];

  const handleSectionClick = (sectionId) => {
    setIsOpen(false);

    if (location.pathname !== "/") {
      navigate("/", {
        state: {
          scrollTo: sectionId,
        },
      });
      return;
    }

    scrollToSection(sectionId);
  };

  const navLinkStyle =
    "relative text-sm font-semibold text-gray-700 hover:text-[#ff6b35] transition-all duration-300 after:absolute after:-bottom-2 after:left-1/2 after:-translate-x-1/2 after:w-0 after:h-[3px] after:rounded-full after:bg-gradient-to-r after:from-[#ff6b35] after:to-orange-500 after:transition-all after:duration-300 hover:after:w-full";

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="sticky top-0 z-50 border-b border-white/40 bg-white/70 backdrop-blur-2xl shadow-[0_10px_40px_rgba(0,0,0,0.08)]"
    >
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-20 py-3">
        <div className="absolute inset-x-4 top-2 -z-10 h-16 rounded-3xl bg-gradient-to-r from-orange-100/70 via-white/40 to-orange-50/70 blur-xl" />

        <div className="flex items-center justify-between">
          {/* LOGO */}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);

              if (location.pathname !== "/") {
                navigate("/");
              } else {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            className="group flex items-center gap-3 transition-all duration-300"
          >
            <motion.div
              whileHover={{ rotate: -3, scale: 1.08 }}
              transition={{ type: "spring", stiffness: 250 }}
              className="relative"
            >
              <div className="absolute inset-0 rounded-full bg-orange-300/30 blur-xl opacity-0 group-hover:opacity-100 transition duration-300" />

              
            </motion.div>

            <motion.span
              whileHover={{ scale: 1.03 }}
              className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-none text-gray-900"
            >
              Quick
              <span className="bg-gradient-to-r from-[#ff6b35] via-orange-500 to-amber-500 bg-clip-text text-transparent">
                Bite
              </span>
            </motion.span>
          </button>

          {/* DESKTOP NAV */}
          <div className="hidden md:flex items-center gap-9 rounded-2xl bg-white/45 border border-white/60 px-7 py-3 shadow-inner backdrop-blur-xl">
            {navItems.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => handleSectionClick(item.sectionId)}
                className={navLinkStyle}
              >
                {item.name}
              </button>
            ))}
          </div>

          {/* AUTH BUTTONS */}
          <div className="hidden md:flex items-center gap-4">
            <NavLink
              to="/login"
              className={({ isActive }) =>
                `relative overflow-hidden px-5 py-2.5 rounded-xl border font-semibold transition-all duration-300
                ${
                  isActive
                    ? "bg-[#ff6b35] text-white border-[#ff6b35] shadow-lg"
                    : "border-[#ff6b35]/70 text-[#ff6b35] bg-white/60 hover:bg-[#ff6b35] hover:text-white hover:shadow-xl"
                }`
              }
            >
              Login
            </NavLink>

            <NavLink
              to="/register"
              className={({ isActive }) =>
                `relative overflow-hidden px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#ff6b35] to-orange-500 text-white font-semibold shadow-lg shadow-orange-300/40 transition-all duration-300 hover:scale-[1.05] hover:shadow-orange-400/50 active:scale-95
                ${isActive ? "ring-2 ring-orange-300" : ""}`
              }
            >
              <span className="relative z-10">Sign Up</span>
            </NavLink>
          </div>

          {/* MOBILE MENU BUTTON */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle menu"
            className="md:hidden flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70 border border-white/60 shadow-md backdrop-blur-xl text-gray-800 hover:text-[#ff6b35] transition"
          >
            <AnimatePresence mode="wait">
              {isOpen ? (
                <motion.div
                  key="close"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <X size={24} />
                </motion.div>
              ) : (
                <motion.div
                  key="menu"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Menu size={24} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* MOBILE MENU */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.98 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="md:hidden mx-4 mb-4 rounded-3xl border border-white/60 bg-white/80 backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.12)] overflow-hidden"
          >
            <div className="px-5 py-5 space-y-2">
              {navItems.map((item, index) => (
                <motion.button
                  key={item.name}
                  type="button"
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.06 }}
                  onClick={() => handleSectionClick(item.sectionId)}
                  className="group flex w-full items-center justify-between rounded-2xl px-4 py-3 text-gray-700 font-semibold hover:bg-orange-50 hover:text-[#ff6b35] transition-all duration-300"
                >
                  {item.name}
                  <span className="h-2 w-2 rounded-full bg-[#ff6b35] opacity-0 group-hover:opacity-100 transition" />
                </motion.button>
              ))}

              <div className="pt-4 mt-3 border-t border-gray-200/70 flex flex-col gap-3">
                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="border border-[#ff6b35]/70 text-[#ff6b35] bg-white/60 px-4 py-3 rounded-2xl text-center font-semibold hover:bg-[#ff6b35] hover:text-white hover:shadow-lg transition-all duration-300"
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  onClick={() => setIsOpen(false)}
                  className="bg-gradient-to-r from-[#ff6b35] to-orange-500 text-white px-4 py-3 rounded-2xl text-center font-semibold shadow-lg shadow-orange-300/40 hover:scale-[1.02] active:scale-95 transition-all duration-300"
                >
                  Sign Up
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}