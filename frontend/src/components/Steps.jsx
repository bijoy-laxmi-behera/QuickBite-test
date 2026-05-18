import { CgBrowser } from "react-icons/cg";
import { FaShoppingCart } from "react-icons/fa";
import { MdDeliveryDining } from "react-icons/md";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";

export default function Steps() {
  const steps = [
    {
      title: "Browse",
      desc: "Explore curated, top-rated restaurants and meal plans near you.",
      icon: CgBrowser,
    },
    {
      title: "Order",
      desc: "Add your favorites to cart and checkout securely in seconds.",
      icon: FaShoppingCart,
    },
    {
      title: "Enjoy",
      desc: "Track your order live and enjoy fresh meals at your doorstep.",
      icon: MdDeliveryDining,
    },
  ];

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.22,
      },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 45, scale: 0.96 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.65, ease: "easeOut" },
    },
  };

  return (
    <section
      id="how-it-works"
      className="relative overflow-hidden bg-gradient-to-b from-white via-orange-50 to-white px-5 py-24 sm:px-6 lg:py-28"
    >
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-[0.35]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,107,53,0.16)_1px,transparent_0)] [background-size:30px_30px]" />
      </div>

      {/* Animated Background Blobs */}
      <motion.div
        animate={{ x: [0, 35, 0], y: [0, -25, 0], scale: [1, 1.08, 1] }}
        transition={{ repeat: Infinity, duration: 13, ease: "easeInOut" }}
        className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-orange-300/25 blur-3xl"
      />

      <motion.div
        animate={{ x: [0, -35, 0], y: [0, 25, 0], scale: [1, 1.1, 1] }}
        transition={{ repeat: Infinity, duration: 15, ease: "easeInOut" }}
        className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#ff6b35]/20 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl text-center">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65 }}
          className="mx-auto mb-16 max-w-3xl"
        >
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/70 px-5 py-2 text-sm font-semibold text-[#ff6b35] shadow-sm backdrop-blur-xl">
            <Sparkles size={16} />
            How QuickBite Works
          </div>

          <h2 className="text-4xl font-black tracking-tight text-gray-950 sm:text-5xl lg:text-6xl">
            Hungry in 3 Simple Steps
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-gray-600 sm:text-lg">
            From craving to delivery — browse, order, and enjoy your favorite
            food with a smooth QuickBite experience.
          </p>
        </motion.div>

        {/* Steps Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          className="relative grid gap-8 md:grid-cols-3"
        >
          {/* Desktop connecting line behind cards */}
          <div className="absolute left-[16%] right-[16%] top-[6.2rem] hidden h-[3px] rounded-full bg-gradient-to-r from-transparent via-orange-300 to-transparent md:block" />

          {steps.map((step, i) => {
            const Icon = step.icon;

            return (
              <motion.div
                key={step.title}
                variants={cardVariants}
                whileHover={{
                  y: -12,
                  rotateX: 2,
                  rotateY: i === 1 ? 0 : i === 0 ? -2 : 2,
                  scale: 1.015,
                }}
                transition={{ type: "spring", stiffness: 180, damping: 18 }}
                className="group relative rounded-[2rem] p-[1px] shadow-xl shadow-orange-900/10 [transform-style:preserve-3d]"
              >
                {/* Gradient Border */}
                <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-br from-white via-orange-100 to-[#ff6b35]/40 opacity-80 transition duration-500 group-hover:opacity-100" />

                <div className="relative h-full overflow-hidden rounded-[2rem] border border-white/60 bg-white/75 p-8 backdrop-blur-2xl sm:p-10">
                  {/* Shine */}
                  <div className="absolute -left-24 top-0 h-full w-24 skew-x-[-18deg] bg-white/50 opacity-0 blur-sm transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100" />

                  {/* Step Number */}
                  <div className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full bg-orange-50 text-sm font-black text-[#ff6b35] shadow-sm ring-1 ring-orange-100">
                    0{i + 1}
                  </div>

                  {/* Icon Container */}
                  <motion.div
                    whileHover={{ rotate: 8, scale: 1.08 }}
                    transition={{ type: "spring", stiffness: 220, damping: 14 }}
                    className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-[#ff6b35]/15 to-orange-100 text-[#ff6b35] shadow-inner"
                  >
                    <Icon className="text-5xl" />

                    <span className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-r from-[#ff6b35] to-orange-500 text-sm font-black text-white shadow-lg">
                      {i + 1}
                    </span>
                  </motion.div>

                  <h3 className="mt-8 text-2xl font-black text-gray-950">
                    {step.title}
                  </h3>

                  <p className="mx-auto mt-4 max-w-xs text-sm leading-7 text-gray-600">
                    {step.desc}
                  </p>

                  <div className="mt-7 flex justify-center">
                    <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-xs font-bold text-[#ff6b35] opacity-0 transition duration-300 group-hover:opacity-100">
                      Step {i + 1}
                      <ArrowRight size={14} />
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}