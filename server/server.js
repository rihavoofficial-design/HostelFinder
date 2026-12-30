const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const http = require("http");

require("dotenv").config();

const { Server } = require("socket.io");
const attachChatSocket = require("./socket/chatSocket");

// Routes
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
const chatRoutes = require("./routes/chatRoutes");

// Express App
const app = express();

// HTTP Server
const httpServer = http.createServer(app);

// Allowed Frontend Origins
const allowedOrigins = [
    "http://localhost:5173",
    "https://hostel-finder-nine.vercel.app"
];

// CORS Configuration
const corsOptions = {
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            console.log("Blocked CORS Origin:", origin);
            callback(new Error("Not allowed by CORS"));
        }
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    optionsSuccessStatus: 204
};

// Apply CORS before other middleware
app.use(cors(corsOptions));

// Socket.IO
const io = new Server(httpServer, {
    cors: corsOptions
});

app.set("io", io);

// MongoDB Connection
let dbConnectionPromise;

function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return Promise.resolve();
    }

    if (!dbConnectionPromise) {
        if (!process.env.MONGO_URI) {
            return Promise.reject(
                new Error("MONGO_URI environment variable is missing.")
            );
        }

        dbConnectionPromise = mongoose.connect(process.env.MONGO_URI)
            .then(() => {
                console.log("MongoDB Connected Successfully!");
            })
            .catch((error) => {
                dbConnectionPromise = null;
                throw error;
            });
    }

    return dbConnectionPromise;
}

// Socket Authentication
io.use(async (socket, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Socket MongoDB Error:", error.message);
        next(new Error("Database connection failed."));
    }
});

// Initialize Chat
attachChatSocket(io);

// Connect MongoDB before API requests
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("MongoDB Connection Error:", error.message);

        res.status(503).json({
            success: false,
            message: "Database connection failed."
        });
    }
});

// Uploads
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// JSON Middleware
app.use(express.json());

// Safepay Webhook
app.use(
    "/api/webhooks/safepay",
    safepayWebhookRoutes
);

// API Routes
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
app.use("/api/chat", chatRoutes);

// Home
app.get("/", (req, res) => {
    res.send("RIHAVO API is running!");
});

// Health Check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Backend is running successfully!"
    });
});

// Error Handler
app.use((error, req, res, next) => {
    console.error("Server Error:", error);

    res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

// Local Development
const PORT = process.env.PORT || 5000;

if (require.main === module) {
    connectDB()
        .then(() => {
            httpServer.listen(PORT, () => {
                console.log(
                    `RIHAVO Server running at http://localhost:${PORT}`
                );
            });
        })
        .catch((error) => {
            console.error("Database connection failed:", error.message);
            process.exit(1);
        });
}

// Vercel Export
module.exports = app;