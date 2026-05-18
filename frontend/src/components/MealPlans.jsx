import { TiTick } from "react-icons/ti";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Flame,
  PauseCircle,
  Sparkles,
  Wallet,
} from "lucide-react";

export default function MealPlans() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const handleExplore = () => {
    if (token) {
      navigate("/customer/subscriptions");
    } else {
      navigate("/register?role=customer&redirect=plans");
    }
  };

  const benefits = [
    {
      text: "Starting at",
      highlight: "₹4,999/month",
      icon: <Wallet size={17} />,
    },
    {
      text: "Flexible delivery slots",
      highlight: "",
      icon: <Clock size={17} />,
    },
    {
      text: "Pause or modify anytime",
      highlight: "",
      icon: <PauseCircle size={17} />,
    },
  ];

  const plans = [
    {
      title: "Weekly Lite",
      subtitle: "7 Dinners / Week",
      price: "₹2,499",
      badge: "Starter",
    },
    {
      title: "Monthly Pro",
      subtitle: "Lunch & Dinner Daily",
      price: "₹4,999 / month",
      badge: "Save 30%",
      featured: true,
    },
  ];

  return (
    <section 
    id="meal-plans" className="relative overflow-hidden bg-[#f1eae6] px-5 py-24 sm:px-6 lg:px-20">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-[0.35]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,107,53,0.16)_1px,transparent_0)] [background-size:30px_30px]" />
      </div>

      {/* Background Glow */}
      <motion.div
        animate={{ x: [0, 35, 0], y: [0, -20, 0], scale: [1, 1.08, 1] }}
        transition={{ repeat: Infinity, duration: 13, ease: "easeInOut" }}
        className="absolute -left-24 top-16 h-80 w-80 rounded-full bg-orange-300/25 blur-3xl"
      />

      <motion.div
        animate={{ x: [0, -35, 0], y: [0, 20, 0], scale: [1, 1.1, 1] }}
        transition={{ repeat: Infinity, duration: 15, ease: "easeInOut" }}
        className="absolute -right-24 bottom-16 h-96 w-96 rounded-full bg-[#ff6b35]/20 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2">
        {/* LEFT CONTENT */}
        <motion.div
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/60 px-5 py-2 text-sm font-semibold text-[#ff6b35] shadow-sm backdrop-blur-xl">
            <Sparkles size={16} />
            Affordable Daily Meals
          </div>

          <h2 className="text-4xl font-black leading-tight tracking-tight text-gray-950 sm:text-5xl lg:text-6xl">
            Student & Bachelor
            <br />
            <span className="bg-gradient-to-r from-[#ff6b35] to-orange-500 bg-clip-text text-transparent">
              Meal Plans
            </span>
          </h2>

          <p className="mt-6 max-w-xl text-base leading-8 text-gray-600 sm:text-lg">
            Affordable, nutritious daily meal subscriptions designed for
            students, bachelors, and young professionals who want reliable food
            without daily ordering stress.
          </p>

          <ul className="mt-8 space-y-4">
            {benefits.map((item) => (
              <li
                key={item.text}
                className="flex items-center gap-4 rounded-2xl border border-white/60 bg-white/55 px-4 py-3 text-sm font-medium text-gray-700 shadow-sm backdrop-blur-xl"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-green-600">
                  {item.icon || <TiTick className="text-sm" />}
                </div>

                <span>
                  {item.text}{" "}
                  {item.highlight && (
                    <span className="font-black text-gray-950">
                      {item.highlight}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <motion.button
              whileHover={{ scale: 1.06, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleExplore}
              className="group inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#ff6b35] to-orange-500 px-8 py-4 font-bold text-white shadow-xl shadow-orange-300/40 transition duration-300 hover:shadow-2xl"
            >
              Explore Plans
              <ArrowRight
                size={18}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </motion.button>

            <div className="flex items-center gap-2 text-sm font-semibold text-gray-600">
              <CalendarCheck size={18} className="text-[#ff6b35]" />
              Cancel or pause anytime
            </div>
          </div>
        </motion.div>

        {/* RIGHT GRID */}
        <motion.div
          initial={{ opacity: 0, x: 45 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.75, ease: "easeOut" }}
          className="grid grid-cols-2 gap-5 sm:gap-6"
        >
          {/* Column 1 */}
          <div className="space-y-5 sm:space-y-6">
            <motion.div
              whileHover={{ scale: 1.04, rotate: -1 }}
              transition={{ type: "spring", stiffness: 180, damping: 16 }}
              className="relative h-60 overflow-hidden rounded-[2rem] border border-white/60 bg-white/40 p-2 shadow-xl backdrop-blur-xl sm:h-72"
            >
              <img
                alt="Healthy meal"
                className="h-full w-full rounded-[1.5rem] object-cover"
                src="https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=700&q=80"
              />

              <div className="absolute inset-2 rounded-[1.5rem] bg-gradient-to-t from-black/45 via-transparent to-transparent" />

              <div className="absolute bottom-5 left-5 rounded-2xl border border-white/20 bg-white/15 px-4 py-2 text-sm font-bold text-white backdrop-blur-xl">
                Fresh & Balanced
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -8, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 180, damping: 16 }}
              className="group relative overflow-hidden rounded-[2rem] border border-white/60 bg-white/70 p-6 shadow-xl backdrop-blur-2xl"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-[#ff6b35]/5 to-orange-200/20 opacity-0 transition duration-300 group-hover:opacity-100" />

              <div className="relative z-10">
                <div className="mb-4 inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#ff6b35]">
                  {plans[0].badge}
                </div>

                <h4 className="mb-2 text-lg font-black text-gray-950">
                  {plans[0].title}
                </h4>

                <p className="text-sm font-medium text-gray-500">
                  {plans[0].subtitle}
                </p>

                <p className="mt-4 text-2xl font-black text-[#ff6b35]">
                  {plans[0].price}
                </p>
              </div>
            </motion.div>
          </div>

          {/* Column 2 */}
          <div className="mt-8 space-y-5 sm:space-y-6">
            <motion.div
              whileHover={{ y: -8, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 180, damping: 16 }}
              className="group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#ff6b35] to-orange-500 p-7 text-white shadow-2xl shadow-orange-400/30"
            >
              <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
              <div className="absolute -bottom-20 left-4 h-44 w-44 rounded-full bg-black/10 blur-3xl" />

              <div className="relative z-10">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-xl">
                  <Flame size={14} />
                  {plans[1].badge}
                </div>

                <h4 className="mb-2 text-xl font-black">{plans[1].title}</h4>

                <p className="text-sm font-medium text-white/80">
                  {plans[1].subtitle}
                </p>

                <p className="mt-7 text-4xl font-black">Save 30%</p>

                <p className="mt-3 text-lg font-bold">{plans[1].price}</p>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.04, rotate: 1 }}
              transition={{ type: "spring", stiffness: 180, damping: 16 }}
              className="relative h-60 overflow-hidden rounded-[2rem] border border-white/60 bg-white/40 p-2 shadow-xl backdrop-blur-xl sm:h-72"
            >
              <img
                alt="Healthy bowl"
                className="h-full w-full rounded-[1.5rem] object-cover"
                src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=700&q=80"
              />

              <div className="absolute inset-2 rounded-[1.5rem] bg-gradient-to-t from-black/45 via-transparent to-transparent" />

              <div className="absolute bottom-5 left-5 rounded-2xl border border-white/20 bg-white/15 px-4 py-2 text-sm font-bold text-white backdrop-blur-xl">
                Daily Nutrition
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}