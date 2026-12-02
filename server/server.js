const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const http = require("http");

require("dotenv").config();

// =====================================
// SOCKET.IO
// =====================================

const { Server } = require("socket.io");
const attachChatSocket = require("./socket/chatSocket");

// =====================================
// EXISTING ROUTES
// =====================================

const authRoutes = require("./routes/authRoutes");
const hostelRoutes = require("./routes/hostelRoutes");
const adminRoutes = require("./routes/adminRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const roomRoutes = require("./routes/roomRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const aiAgentRoutes = require("./routes/aiAgentRoutes");

const bedListingRoutes = require("./routes/bedListingRoutes");
const safepayWebhookRoutes = require("./routes/safepayWebhookRoutes");

// =====================================
// CHAT ROUTES
// =====================================

const chatRoutes = require("./routes/chatRoutes");

// =====================================
// CREATE APP
// =====================================

const app = express();

app.use(cors());

app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// =====================================
// SAFEPAY WEBHOOK
// MUST BE BEFORE express.json()
// =====================================

app.use(
    "/api/webhooks/safepay",
    safepayWebhookRoutes
);

// =====================================
// JSON MIDDLEWARE
// =====================================

app.use(express.json());

// =====================================
// EXISTING API ROUTES
// =====================================

app.use("/api/auth", authRoutes);
app.use("/api/hostels", hostelRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/bed-listings", bedListingRoutes);
app.use("/api/ai-agent", aiAgentRoutes);

// =====================================
// CHAT API
// =====================================

app.use("/api/chat", chatRoutes);

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
    res.send("RIHAVO API is running!");
});

// =====================================
// HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Backend is running successfully!"
    });
});

// =====================================
// CREATE HTTP SERVER
// =====================================

const httpServer = http.createServer(app);

// =====================================
// INITIALIZE SOCKET.IO
// =====================================

const io = new Server(httpServer, {
    cors: {
        origin: process.env.CLIENT_URL || "*",
        methods: ["GET", "POST"]
    }
});

// Make Socket.IO available inside Express routes.
app.set("io", io);

// Initialize real-time chat events.
attachChatSocket(io);

// =====================================
// MONGODB CONNECTION
// =====================================

mongoose.connect(process.env.MONGO_URI)
    .then(() => {

        console.log("MongoDB Connected Successfully!");

        const PORT = process.env.PORT || 5000;

        httpServer.listen(PORT, () => {
            console.log(
                `RIHAVO Backend running at http://localhost:${PORT}`
            );

            console.log(
                "Socket.IO Chat Server is ready!"
            );
        });

    })
    .catch((error) => {

        console.error(
            "MongoDB Connection Error:",
            error.message
        );

    });