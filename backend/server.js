require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const http = require("http");

// ================= DB =================
const connectDB = require("./config/db");

// ================= ROUTES =================
const authRoutes     = require("./routes/authRoutes");
const vendorRoutes   = require("./routes/vendorRoutes");
const adminRoutes    = require("./routes/adminRoutes");
const customerRoutes = require("./routes/customerRoutes");
const deliveryRoutes = require("./routes/deliveryRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");

const app = express();

// ================= DB CONNECTION =================
console.log("🔄 Connecting to database...");
connectDB().catch(err => {
  console.error("❌ Database connection failed:", err);
  process.exit(1);
});

// ================= CORS CONFIGURATION =================
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  "https://food-delivery-tawny-zeta.vercel.app",
  "https://food-delivery-qjqi.onrender.com",
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    } else {
      console.log(`❌ CORS blocked origin: ${origin}`);
      return callback(null, true); // Temporarily allow all for debugging
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
}));

// ================= MIDDLEWARE =================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ================= ROUTES =================
console.log("📦 Registering routes...");
app.use("/api/auth",     authRoutes);
app.use("/api/vendor",   vendorRoutes);
app.use("/api/admin",    adminRoutes);
app.use("/api/customer", customerRoutes);
app.use("/api/delivery", deliveryRoutes);
app.use("/api/feedback", feedbackRoutes);

// ================= STATIC =================
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ================= TEST ROUTES =================
app.get("/", (req, res) => {
  res.json({ 
    status: "OK", 
    message: "🚀 QuickBite API Running...",
    timestamp: new Date()
  });
});

app.get("/api/health", (req, res) => {
  res.json({ 
    status: "OK", 
    message: "Server is healthy",
    timestamp: new Date(),
    uptime: process.uptime()
  });
});

// ================= SOCKET.IO SETUP =================
const { Server } = require("socket.io");
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, true); // Allow all for now
      }
    },
    credentials: true,
    methods: ["GET", "POST"],
  },
});

app.set("io", io);

// Store active delivery partners
const activeDeliveryPartners = new Map();
const orderTrackingRooms = new Map();

io.on("connection", (socket) => {
  console.log("🔌 User connected:", socket.id);

  socket.on("register", ({ userId, role }) => {
    if (!userId) return;
    socket.join(userId.toString());
    console.log(`✅ ${role || "user"} registered: ${userId}`);
  });

  socket.on("join-order-tracking", ({ orderId, userId }) => {
    if (!orderId) return;
    socket.join(`order-${orderId}`);
    console.log(`📍 User ${userId} tracking order ${orderId}`);
  });

  socket.on("update-location", ({ deliveryPartnerId, orderId, location }) => {
    if (!deliveryPartnerId || !orderId || !location) return;
    io.to(`order-${orderId}`).emit("delivery-location-update", {
      orderId, location, timestamp: new Date()
    });
  });

  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
  });
});

// ================= ERROR HANDLING =================
app.use((err, req, res, next) => {
  console.error("❌ Error:", err.stack);
  res.status(500).json({ 
    success: false, 
    message: err.message || "Internal Server Error" 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: `Route ${req.method} ${req.url} not found` 
  });
});

// ================= START SERVER =================
const PORT = process.env.PORT || 4000;

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
  console.log(`✅ CORS enabled for: ${allowedOrigins.join(", ")}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});