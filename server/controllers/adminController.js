const Hostel = require("../models/Hostel");
const Booking = require("../models/Booking");
const User = require("../models/User");

// GET ALL PENDING HOSTELS
const getPendingHostels = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access required."
            });
        }

        const hostels = await Hostel.find({
            status: "pending"
        }).populate("owner", "fullName email phone");

        res.status(200).json({
            success: true,
            count: hostels.length,
            hostels
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// GET ALL HOSTELS WITH OPTIONAL STATUS FILTER
const getAllHostels = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access required."
            });
        }

        const { status } = req.query;

        const allowedStatuses = [
            "pending",
            "approved",
            "rejected"
        ];

        const filter = {};

        if (status && status !== "all") {
            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid hostel status."
                });
            }

            filter.status = status;
        }

        const hostels = await Hostel.find(filter)
            .populate("owner", "fullName email phone")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: hostels.length,
            hostels
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ADMIN DASHBOARD STATISTICS
const getDashboardStats = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access required."
            });
        }

        const [
            totalHostels,
            pendingHostels,
            approvedHostels,
            rejectedHostels,
            totalStudents,
            totalOwners
        ] = await Promise.all([
            Hostel.countDocuments(),
            Hostel.countDocuments({ status: "pending" }),
            Hostel.countDocuments({ status: "approved" }),
            Hostel.countDocuments({ status: "rejected" }),
            User.countDocuments({ role: "student" }),
            User.countDocuments({ role: "owner" })
        ]);

        res.status(200).json({
            success: true,
            stats: {
                totalHostels,
                pendingHostels,
                approvedHostels,
                rejectedHostels,
                totalStudents,
                totalOwners
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// APPROVE OR REJECT HOSTEL
const updateHostelStatus = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access required."
            });
        }

        const { status } = req.body;

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be approved or rejected."
            });
        }

        const hostel = await Hostel.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: "Hostel not found."
            });
        }

        res.status(200).json({
            success: true,
            message: `Hostel ${status} successfully!`,
            hostel
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ADMIN DELETE ANY HOSTEL
const deleteHostel = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access required."
            });
        }

        const hostel = await Hostel.findById(req.params.id);

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: "Hostel not found."
            });
        }

        const existingBookings = await Booking.exists({
            hostel: hostel._id
        });

        if (existingBookings) {
            return res.status(409).json({
                success: false,
                message: "This hostel has booking records. Resolve them before deleting."
            });
        }

        await Hostel.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: "Hostel deleted successfully by admin."
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    getPendingHostels,
    getAllHostels,
    getDashboardStats,
    updateHostelStatus,
    deleteHostel
};