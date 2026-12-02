const express = require("express");
const router = express.Router();

const {
    getPendingHostels,
    getAllHostels,
    getDashboardStats,
    updateHostelStatus,
    deleteHostel
} = require("../controllers/adminController");

const { protect } = require("../middleware/authMiddleware");

// Get pending hostels
router.get("/pending-hostels", protect, getPendingHostels);

// Get all hostels
router.get("/all-hostels", protect, getAllHostels);

router.get("/stats", protect, getDashboardStats);

// Approve or reject hostel
router.put("/hostel/:id/status", protect, updateHostelStatus);

// Delete hostel
router.delete("/hostel/:id", protect, deleteHostel);

module.exports = router;
