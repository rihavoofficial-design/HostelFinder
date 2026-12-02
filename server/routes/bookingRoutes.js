const express = require("express");
const router = express.Router();

const {
  createBooking,
  getMyBookings,
  getOwnerBookings,
  updateBookingStatus,
  cancelBooking,
  createOfflineBooking,
  getAllBookings
} = require("../controllers/bookingController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");


// STUDENT ROUTES

router.post(
  "/",
  protect,
  authorizeRoles("student"),
  createBooking
);

router.get(
  "/my-bookings",
  protect,
  authorizeRoles("student"),
  getMyBookings
);

router.put(
  "/:id/cancel",
  protect,
  authorizeRoles("student"),
  cancelBooking
);


// OWNER AND ADMIN BOOKING MANAGEMENT

router.get(
  "/owner-requests",
  protect,
  authorizeRoles("owner", "admin"),
  getOwnerBookings
);

router.put(
  "/:id/status",
  protect,
  authorizeRoles("owner", "admin"),
  updateBookingStatus
);


// WALK-IN / OFFLINE BOOKING

router.post(
  "/offline",
  protect,
  authorizeRoles("owner", "admin"),
  createOfflineBooking
);


// ADMIN ROUTES

router.get(
  "/admin/all",
  protect,
  authorizeRoles("admin"),
  getAllBookings
);


module.exports = router;