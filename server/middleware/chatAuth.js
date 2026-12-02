const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

// =====================================
// CHAT AUTHENTICATION
// =====================================

const allowedRoles = [
    "student",
    "owner",
    "service_provider"
];

// =====================================
// EXPRESS CHAT PROTECTION
// =====================================

const protectChat = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Please login first."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        if (
            !decoded.id ||
            !mongoose.Types.ObjectId.isValid(decoded.id)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        const user = await User.findById(decoded.id)
            .select("_id role fullName");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User account not found."
            });
        }

        if (!allowedRoles.includes(user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to use chat."
            });
        }

        req.user = {
            id: user._id.toString(),
            role: user.role
        };

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token."
        });
    }
};

// =====================================
// SOCKET.IO AUTHENTICATION
// =====================================

const authenticateSocket = async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;

        if (!token) {
            return next(new Error("Authentication required."));
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        if (
            !decoded.id ||
            !mongoose.Types.ObjectId.isValid(decoded.id)
        ) {
            return next(new Error("Invalid authentication token."));
        }

        const user = await User.findById(decoded.id)
            .select("_id fullName role");

        if (!user) {
            return next(new Error("User account not found."));
        }

        if (!allowedRoles.includes(user.role)) {
            return next(new Error("Chat access denied."));
        }

        socket.user = {
            id: user._id.toString(),
            fullName: user.fullName,
            role: user.role
        };

        next();

    } catch (error) {
        next(new Error("Invalid or expired authentication token."));
    }
};

module.exports = {
    protectChat,
    authenticateSocket
};