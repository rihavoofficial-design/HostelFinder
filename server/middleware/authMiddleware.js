const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Protect Routes
const protect = async (req, res, next) => {
    try {
        let token;

        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer ")
        ) {
            token = req.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized. Please login first."
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing.");
            return res.status(500).json({
                success: false,
                message: "Server authentication configuration error."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User no longer exists."
            });
        }

        req.user = user;
        next();

    } catch (error) {
        console.error("Authentication Error:", error.message);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired token. Please login again."
        });
    }
};
// Authorize Roles
const authorizeRoles = (...roles) => {
    return (req, res, next) => {

        console.log("========== ROLE DEBUG ==========");
        console.log("User ID:", req.user?._id);
        console.log("User Role:", req.user?.role);
        console.log("Allowed Roles:", roles);
        console.log("================================");

        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized.",
                debug: {
                    actualRole: req.user?.role || "No role found",
                    allowedRoles: roles
                }
            });
        }

        next();
    };
};

module.exports = {
    protect,
    authorizeRoles
};