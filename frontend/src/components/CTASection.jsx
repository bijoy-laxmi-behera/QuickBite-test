import { motion } from "framer-motion";
import {
  Store,
  Handshake,
  ArrowRight,
  Sparkles,
  Bike,
  Utensils,
} from "lucide-react";

export default function CTASection() {
  const floatingIcon = {
    animate: {
      y: [0, -14, 0],
      rotate: [0, 6, -6, 0],
      transition: {
        duration: 5,
        repeat: Infinity,
        ease: "easeInOut",
      },
    },
  };

  const cardAnimation = {
    hidden: { opacity: 0, y: 60, scale: 0.96 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.75, ease: "easeOut" },
    },
  };

  return (
    <section 
    id="partners"
    className="relative overflow-hidden bg-[#f6f2ef] px-5 py-24 sm:px-6 lg:px-20 lg:py-32">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-[0.35]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,107,53,0.18)_1px,transparent_0)] [background-size:28px_28px]" />
      </div>

      {/* Animated Background Glow */}
      <motion.div
        animate={{ x: [0, 40, 0], y: [0, -25, 0], scale: [1, 1.08, 1] }}
        transition={{ repeat: Infinity, duration: 13, ease: "easeInOut" }}
        className="absolute -top-28 -left-28 h-80 w-80 rounded-full bg-orange-300/30 blur-3xl"
      />

      <motion.div
        animate={{ x: [0, -45, 0], y: [0, 25, 0], scale: [1, 1.12, 1] }}
        transition={{ repeat: Infinity, duration: 15, ease: "easeInOut" }}
        className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#ff6b35]/25 blur-3xl"
      />

      <motion.div
        animate={{ y: [0, -20, 0], opacity: [0.35, 0.65, 0.35] }}
        transition={{ repeat: Infinity, duration: 10, ease: "easeInOut" }}
        className="absolute left-1/2 top-20 h-72 w-72 -translate-x-1/2 rounded-full bg-white/60 blur-3xl"
      />

      {/* Floating Icons */}
      <motion.div
        variants={floatingIcon}
        animate="animate"
        className="absolute left-8 top-24 hidden rounded-3xl border border-white/60 bg-white/50 p-4 text-[#ff6b35] shadow-xl backdrop-blur-xl lg:block"
      >
        <Utensils size={28} />
      </motion.div>

      <motion.div
        variants={floatingIcon}
        animate="animate"
        transition={{ delay: 0.4 }}
        className="absolute right-10 top-36 hidden rounded-3xl border border-white/60 bg-white/50 p-4 text-[#ff6b35] shadow-xl backdrop-blur-xl lg:block"
      >
        <Bike size={30} />
      </motion.div>

      <div className="relative mx-auto max-w-7xl">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65 }}
          className="mx-auto mb-14 max-w-3xl text-center"
        >
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/60 px-5 py-2 text-sm font-semibold text-[#ff6b35] shadow-sm backdrop-blur-xl">
            <Sparkles size={16} />
            QuickBite for Customers & Partners
          </div>

          <h2 className="text-4xl font-black tracking-tight text-gray-950 sm:text-5xl">
            Eat better. Sell smarter.
          </h2>

          <p className="mt-5 text-base leading-7 text-gray-600 sm:text-lg">
            A modern food delivery experience built for hungry customers and
            growing restaurant partners.
          </p>
        </motion.div>

        <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
          {/* LEFT CARD */}
          <motion.div
            variants={cardAnimation}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.35 }}
            whileHover={{
              y: -12,
              rotateX: 2,
              rotateY: -2,
              scale: 1.015,
            }}
            transition={{ type: "spring", stiffness: 180, damping: 18 }}
            className="group relative rounded-[2rem] p-[1px] shadow-2xl shadow-orange-500/20 [transform-style:preserve-3d]"
          >
            {/* Border Glow */}
            <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-br from-white/70 via-orange-200/80 to-[#ff6b35]/90 opacity-90" />

            <div className="relative overflow-hidden rounded-[2rem] border border-white/50 bg-gradient-to-br from-[#ff6b35] via-orange-500 to-amber-500 p-8 text-white backdrop-blur-xl sm:p-10 lg:p-14">
              {/* Shine */}
              <div className="absolute -left-24 top-0 h-full w-24 skew-x-[-18deg] bg-white/30 opacity-0 blur-sm transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100" />

              {/* Decorative Circles */}
              <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
              <div className="absolute -bottom-24 left-10 h-60 w-60 rounded-full bg-black/10 blur-3xl" />

              <div className="relative z-10">
                <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-3xl border border-white/30 bg-white/20 shadow-lg backdrop-blur-xl">
                  <Store size={28} />
                </div>

                <h3 className="mb-6 text-3xl font-black leading-tight sm:text-4xl">
                  Hungry right now?
                  <br />
                  Subscribe & Save Big.
                </h3>

                <p className="mb-8 max-w-md text-white/85 leading-7">
                  Unlock exclusive student deals, faster delivery, priority
                  support, and special offers from nearby restaurants.
                </p>

                <div className="mb-8 grid grid-cols-3 gap-3">
                  {["Fast Delivery", "Student Deals", "Priority Support"].map(
                    (item) => (
                      <div
                        key={item}
                        className="rounded-2xl border border-white/25 bg-white/15 px-3 py-3 text-center text-xs font-semibold text-white/90 backdrop-blur-xl"
                      >
                        {item}
                      </div>
                    )
                  )}
                </div>

                <motion.button
                  whileHover={{ scale: 1.06, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  className="group/btn inline-flex items-center gap-3 rounded-2xl bg-white px-7 py-4 font-bold text-[#ff6b35] shadow-xl shadow-black/10 transition-all duration-300 hover:shadow-2xl"
                >
                  <Store size={18} />
                  Get the App
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-300 group-hover/btn:translate-x-1"
                  />
                </motion.button>
              </div>
            </div>
          </motion.div>

          {/* RIGHT CARD */}
          <motion.div
            variants={cardAnimation}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.75, delay: 0.15, ease: "easeOut" }}
            whileHover={{
              y: -12,
              rotateX: 2,
              rotateY: 2,
              scale: 1.015,
            }}
            className="group relative rounded-[2rem] border border-white/60 bg-white/55 p-8 shadow-2xl shadow-orange-900/10 backdrop-blur-2xl [transform-style:preserve-3d] sm:p-10 lg:p-14"
          >
            {/* Glass Layers */}
            <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-br from-white/80 via-white/55 to-orange-100/50" />
            <div className="absolute inset-0 rounded-[2rem] opacity-0 transition-opacity duration-500 group-hover:opacity-100 bg-gradient-to-br from-[#ff6b35]/10 via-orange-100/20 to-white/40" />

            {/* Top Highlight */}
            <div className="absolute left-8 right-8 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />

            <div className="relative z-10">
              <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-3xl border border-orange-100 bg-orange-50 text-[#ff6b35] shadow-lg">
                <Handshake size={28} />
              </div>

              <h3 className="mb-6 text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
                Grow your business with{" "}
                <span className="bg-gradient-to-r from-[#ff6b35] to-orange-500 bg-clip-text text-transparent">
                  QuickBite
                </span>
              </h3>

              <p className="mb-8 max-w-md leading-7 text-gray-600">
                Reach more customers, manage orders easily, boost revenue, and
                streamline restaurant operations from one smart dashboard.
              </p>

              <div className="mb-8 grid grid-cols-3 gap-3">
                {["More Orders", "Easy Dashboard", "Revenue Growth"].map(
                  (item) => (
                    <div
                      key={item}
                      className="rounded-2xl border border-orange-100 bg-white/70 px-3 py-3 text-center text-xs font-bold text-gray-700 shadow-sm backdrop-blur-xl"
                    >
                      {item}
                    </div>
                  )
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.06, y: -2 }}
                whileTap={{ scale: 0.95 }}
                className="group/btn inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#ff6b35] to-orange-500 px-7 py-4 font-bold text-white shadow-xl shadow-orange-300/40 transition-all duration-300 hover:shadow-2xl"
              >
                <Handshake size={18} />
                Become a Partner
                <ArrowRight
                  size={17}
                  className="transition-transform duration-300 group-hover/btn:translate-x-1"
                />
              </motion.button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}