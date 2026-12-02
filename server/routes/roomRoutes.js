const express = require("express");
const router = express.Router();

const {
  addRoom,
  updateRoom,
  deleteRoom,
  updateBedStatus
} = require("../controllers/roomController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");

// Add Room
router.post(
  "/add",
  protect,
  authorizeRoles("owner", "admin"),
  upload.array("images", 5),
  addRoom
);

// Update Room
router.put(
  "/:hostelId/:roomId",
  protect,
  authorizeRoles("owner", "admin"),
  upload.array("images", 5),
  updateRoom
);

// Delete Room
router.delete(
  "/:hostelId/:roomId",
  protect,
  authorizeRoles("owner", "admin"),
  deleteRoom
);

// Update Bed Status
router.put(
  "/:hostelId/:roomId/beds/:bedId",
  protect,
  authorizeRoles("owner", "admin"),
  updateBedStatus
);

module.exports = router;