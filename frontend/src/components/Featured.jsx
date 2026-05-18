import { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { Quote, Star, Sparkles } from "lucide-react";

const API = import.meta.env.VITE_API_URL;

export default function Featured() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fallbackImage =
    "https://ui-avatars.com/api/?name=QuickBite+User&background=ff6b35&color=fff&bold=true";

  useEffect(() => {
    const fetchFeedbacks = async () => {
      try {
        const res = await axios.get(`${API}/feedback/testimonials`);
        setFeedbacks(res.data?.data || []);
      } catch (error) {
        console.error("Failed to fetch testimonials", error);
      } finally {
        setLoading(false);
      }
    };

    fetchFeedbacks();
  }, []);

  const sectionAnimation = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.16,
      },
    },
  };

  const cardAnimation = {
    hidden: { opacity: 0, y: 45, scale: 0.96 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.65,
        ease: "easeOut",
      },
    },
  };

  if (loading) {
    return (
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-orange-50 to-white px-6 py-28 lg:px-20">
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-orange-300/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#ff6b35]/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <div className="mx-auto mb-16 max-w-xl text-center">
            <div className="mx-auto mb-5 h-10 w-72 animate-pulse rounded-full bg-orange-100" />
            <div className="mx-auto h-5 w-96 max-w-full animate-pulse rounded-full bg-gray-100" />
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="rounded-3xl border border-orange-100 bg-white/70 p-8 shadow-lg backdrop-blur-xl"
              >
                <div className="mb-6 flex items-center gap-4">
                  <div className="h-14 w-14 animate-pulse rounded-full bg-orange-100" />
                  <div className="space-y-3">
                    <div className="h-4 w-32 animate-pulse rounded-full bg-gray-100" />
                    <div className="h-3 w-24 animate-pulse rounded-full bg-gray-100" />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="h-3 w-full animate-pulse rounded-full bg-gray-100" />
                  <div className="h-3 w-11/12 animate-pulse rounded-full bg-gray-100" />
                  <div className="h-3 w-9/12 animate-pulse rounded-full bg-gray-100" />
                </div>

                <div className="mt-7 h-5 w-32 animate-pulse rounded-full bg-orange-100" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-orange-50 to-white px-5 py-24 sm:px-6 lg:px-20 lg:py-28">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-[0.35]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,107,53,0.16)_1px,transparent_0)] [background-size:30px_30px]" />
      </div>

      {/* Soft Background Glow */}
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

      <div className="relative mx-auto max-w-7xl">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65 }}
          className="mx-auto mb-16 max-w-3xl text-center"
        >
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/70 px-5 py-2 text-sm font-semibold text-[#ff6b35] shadow-sm backdrop-blur-xl">
            <Sparkles size={16} />
            Customer Stories
          </div>

          <h2 className="text-4xl font-black tracking-tight text-gray-950 sm:text-5xl lg:text-6xl">
            Loved by Our Users
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-gray-600 sm:text-lg">
            Real reviews from people enjoying faster food delivery, better
            deals, and a smoother QuickBite experience.
          </p>
        </motion.div>

        {/* Empty State */}
        {feedbacks.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto max-w-xl rounded-3xl border border-orange-100 bg-white/70 p-10 text-center shadow-xl backdrop-blur-xl"
          >
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-orange-50 text-[#ff6b35]">
              <Quote size={28} />
            </div>

            <h3 className="mb-3 text-2xl font-black text-gray-900">
              No testimonials yet
            </h3>

            <p className="text-gray-500">
              Once users share their feedback, their reviews will appear here.
            </p>
          </motion.div>
        ) : (
          <motion.div
            variants={sectionAnimation}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="grid gap-8 md:grid-cols-2 xl:grid-cols-3"
          >
            {feedbacks.map((f) => (
              <motion.div
                key={f._id}
                variants={cardAnimation}
                whileHover={{
                  y: -12,
                  rotateX: 2,
                  rotateY: -2,
                  scale: 1.015,
                }}
                transition={{ type: "spring", stiffness: 180, damping: 18 }}
                className="group relative rounded-[2rem] p-[1px] shadow-xl shadow-orange-900/10 [transform-style:preserve-3d]"
              >
                {/* Gradient Border */}
                <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-br from-white via-orange-100 to-[#ff6b35]/40 opacity-80 transition duration-500 group-hover:opacity-100" />

                <div className="relative h-full overflow-hidden rounded-[2rem] border border-white/60 bg-white/75 p-8 backdrop-blur-2xl">
                  {/* Shine */}
                  <div className="absolute -left-24 top-0 h-full w-24 skew-x-[-18deg] bg-white/50 opacity-0 blur-sm transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100" />

                  {/* Quote Icon */}
                  <div className="absolute right-7 top-7 text-[#ff6b35]/10 transition duration-300 group-hover:text-[#ff6b35]/20">
                    <Quote size={64} />
                  </div>

                  <div className="relative z-10">
                    {/* Profile */}
                    <div className="mb-7 flex items-center gap-4">
                      <div className="relative">
                        <div className="absolute inset-0 rounded-full bg-[#ff6b35]/30 blur-md opacity-0 transition duration-300 group-hover:opacity-100" />
                        <img
                          src={f.image || fallbackImage}
                          alt={f.name || "QuickBite user"}
                          onError={(e) => {
                            e.currentTarget.src = fallbackImage;
                          }}
                          className="relative h-15 w-15 rounded-full object-cover ring-4 ring-orange-100"
                        />
                      </div>

                      <div>
                        <h3 className="font-black text-gray-950">
                          {f.name || "QuickBite User"}
                        </h3>
                        <p className="text-sm font-medium text-gray-500">
                          {f.role || "Customer"}
                        </p>
                      </div>
                    </div>

                    {/* Review */}
                    <p className="mb-7 min-h-24 text-sm leading-7 text-gray-600">
                      “{f.review || "Great food delivery experience with QuickBite."}”
                    </p>

                    {/* Rating */}
                    <div className="flex items-center justify-between border-t border-orange-100 pt-5">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={18}
                            className={
                              i < Math.floor(Number(f.rating) || 0)
                                ? "fill-yellow-400 text-yellow-400"
                                : "fill-gray-200 text-gray-200"
                            }
                          />
                        ))}
                      </div>

                      <span className="rounded-full bg-orange-50 px-3 py-1 text-sm font-black text-[#ff6b35]">
                        {Number(f.rating || 0).toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </section>
  );
}