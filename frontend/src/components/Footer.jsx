import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Facebook,
  Instagram,
  Twitter,
  Share2,
} from "lucide-react";

export default function Footer() {
  const year = new Date().getFullYear();

  const footerLinks = {
    Company: [
      { label: "About Us", path: "/about" },
      { label: "Careers", path: "/careers" },
      { label: "Press", path: "/press" },
      { label: "Blog", path: "/blog" },
    ],
    Support: [
      { label: "Help Center", path: "/help-center" },
      { label: "Safety", path: "/safety" },
      { label: "Contact Us", path: "/contact" },
      { label: "Refund Policy", path: "/refund-policy" },
    ],
    "Partner With Us": [
      { label: "Restaurants", path: "/partner/restaurants" },
      { label: "Couriers", path: "/partner/couriers" },
      { label: "Merchant Help", path: "/partner/merchant-help" },
      { label: "Enterprise", path: "/partner/enterprise" },
    ],
  };

  const bottomLinks = [
    { label: "Privacy Policy", path: "/privacy-policy" },
    { label: "Terms of Service", path: "/terms-of-service" },
    { label: "Cookie Settings", path: "/cookie-settings" },
  ];

  const socialIcons = [
    {
      icon: <Facebook size={18} />,
      label: "Facebook",
      url: "https://facebook.com",
    },
    {
      icon: <Instagram size={18} />,
      label: "Instagram",
      url: "https://instagram.com",
    },
    {
      icon: <Twitter size={18} />,
      label: "Twitter",
      url: "https://twitter.com",
    },
    {
      icon: <Share2 size={18} />,
      label: "Share",
      url: "https://wa.me/?text=Check%20out%20QuickBite",
    },
  ];

  return (
    <footer className="relative overflow-hidden border-t border-orange-100 bg-gradient-to-b from-white to-orange-50 px-6 pb-12 pt-24 lg:px-20">
      {/* Soft glow background */}
      <div className="absolute -top-20 -left-20 h-80 w-80 rounded-full bg-orange-300/20 blur-3xl" />
      <div className="absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-[#ff6b35]/20 blur-3xl" />

      <div className="relative mx-auto max-w-7xl">
        {/* TOP GRID */}
        <div className="mb-20 grid grid-cols-1 gap-14 sm:grid-cols-2 lg:grid-cols-5">
          {/* BRAND */}
          <div className="lg:col-span-2">
            <Link to="/" className="mb-6 flex items-center gap-3 w-fit">
              <div className="rounded-xl bg-gradient-to-br from-[#ff6b35] to-orange-500 p-3 text-white shadow-md">
                🍔
              </div>

              <h2 className="text-2xl font-black tracking-tight">
                <span className="bg-gradient-to-r from-[#ff6b35] to-orange-500 bg-clip-text text-transparent">
                  QuickBite
                </span>
              </h2>
            </Link>

            <p className="mb-8 max-w-sm text-sm leading-relaxed text-gray-600">
              Connecting you to the best flavors in town. Fast, reliable,
              always fresh. Your next meal is just a tap away.
            </p>

            {/* SOCIAL ICONS */}
            <div className="flex gap-4">
              {socialIcons.map((item) => (
                <motion.a
                  key={item.label}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.15, rotate: 5 }}
                  whileTap={{ scale: 0.95 }}
                  aria-label={item.label}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-orange-100 bg-white text-[#ff6b35] shadow-md transition duration-300 hover:bg-gradient-to-br hover:from-[#ff6b35] hover:to-orange-500 hover:text-white"
                >
                  {item.icon}
                </motion.a>
              ))}
            </div>
          </div>

          {/* LINKS */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="mb-6 font-semibold tracking-wide text-gray-900">
                {title}
              </h4>

              <ul className="space-y-4 text-sm text-gray-600">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.path}
                      className="group relative transition hover:text-[#ff6b35]"
                    >
                      {link.label}
                      <span className="absolute left-0 -bottom-1 h-[2px] w-0 bg-[#ff6b35] transition-all group-hover:w-full" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* BOTTOM BAR */}
        <div className="flex flex-col items-center justify-between gap-6 border-t border-orange-100 pt-8 text-xs text-gray-500 md:flex-row">
          <p>© {year} QuickBite Inc. All rights reserved.</p>

          <div className="flex flex-wrap justify-center gap-6 md:gap-8">
            {bottomLinks.map((item) => (
              <Link
                key={item.label}
                to={item.path}
                className="transition hover:text-[#ff6b35]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}