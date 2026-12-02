const upload = require("../middleware/upload");
const express = require("express");
const router = express.Router();

const {
    addHostel,
    getAllHostels,
    getHostelById,
    getMyHostels,
    deleteMyHostel
} = require("../controllers/hostelController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Add New Hostel — Owner or Admin
router.post(
    "/add",
    protect,
    authorizeRoles("owner"),
    upload.array("images", 5),
    addHostel
);

// Owner's Listings
router.get(
    "/my-listings",
    protect,
    authorizeRoles("owner"),
    getMyHostels
);

// Owner Delete Own Hostel
router.delete(
    "/:id",
    protect,
    authorizeRoles("owner"),
    deleteMyHostel
);

// Get All Approved Hostels — Public
router.get("/", getAllHostels);

// Get Single Hostel — Public
router.get("/:id", getHostelById);

module.exports = router;